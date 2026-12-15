(function () {
  "use strict";

  var I18N = window.I18N || { en: {}, ar: {} };
  var DATA = window.ELITEC_DATA || { events: [], gallery: [] };
  var STORAGE_KEY = "elitec-lang";
  var html = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var numberFormat = new Intl.NumberFormat("en-US");

  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };

  var lang = "en";
  try {
    var requested = new URLSearchParams(window.location.search).get("lang");
    if (requested === "ar" || requested === "en") {
      lang = requested;
    } else {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "ar" || saved === "en") lang = saved;
    }
  } catch (error) { /* storage can be unavailable on file:// */ }
  if (!I18N[lang]) lang = "en";

  function t(key, vars) {
    var dict = I18N[lang] || {};
    var value = dict[key] != null ? dict[key] : (I18N.en[key] != null ? I18N.en[key] : key);
    if (typeof value === "string" && vars) {
      Object.keys(vars).forEach(function (name) {
        value = value.replace(new RegExp("\\{" + name + "\\}", "g"), vars[name]);
      });
    }
    return value;
  }

  function localised(value) {
    if (!value) return "";
    return value[lang] != null ? value[lang] : (value.en || "");
  }

  var iconArrow = '<svg class="icon" aria-hidden="true"><use href="#i-arrow"></use></svg>';
  var iconUp = '<svg class="icon" aria-hidden="true"><use href="#i-arrow-up"></use></svg>';
  var iconPlus = '<svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg>';

  var header = $("#site-header");
  var progressBar = $("#progress-bar");
  var menuDialog = $("#menu-dialog");
  var menuToggle = $("#menu-toggle");
  var eventDialog = $("#event-dialog");
  var eventMedia = $("#event-media");
  var eventFile = $("#event-file");
  var eventTitle = $("#event-title");
  var eventSummary = $("#event-summary");
  var eventContent = $("#event-content");
  var eventLinks = $("#event-links");
  var lightbox = $("#lightbox");
  var lightboxImg = $("#lightbox-img");
  var lightboxTitle = $("#lightbox-title");
  var lightboxMeta = $("#lightbox-meta");
  var lightboxCount = $("#lightbox-count");
  var eventGrid = $("#event-grid");
  var galleryGrid = $("#gallery-grid");
  var filtersBar = $(".filters");
  var archiveCount = $("#archive-count");
  var archiveEmpty = $("#archive-empty");

  var activeFilter = "all";
  var currentEventId = null;
  var galleryIndex = 0;

  function plateMarkup(item, titleOverride) {
    var variant = item.plate === "light" ? " plate--light" : item.plate === "mid" ? " plate--mid" : "";
    var category = t("filter." + item.category);
    var title = titleOverride || localised(item.title);
    var seal = item.seal
      ? '<img class="plate__seal" src="' + item.seal + '" alt="" width="50" height="50" loading="lazy">'
      : '<svg class="plate__mark" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"></use></svg>';
    return '<span class="plate' + variant + '">' +
      '<span class="plate__top"><span class="plate__file">' + t("event.file") + " " + item.file + " &middot; " + category + '</span>' + seal + '</span>' +
      '<span class="plate__mono" aria-hidden="true">' + (item.mono || "EL") + '</span>' +
      '<span class="plate__bottom"><span class="plate__kicker">' + category + '</span><span class="plate__name">' + title + '</span></span>' +
      '</span>';
  }

  function eventCardMarkup(item, index) {
    var title = localised(item.title);
    var summary = localised(item.summary);
    var category = t("filter." + item.category);
    var media = item.kind === "photo" && item.image
      ? '<span class="event-card__media event-card__media--photo" aria-hidden="true"><img src="' + item.image + '" alt="" loading="lazy" width="512" height="640" style="object-position:' + (item.pos || "50% 30%") + '"></span>'
      : '<span class="event-card__media" aria-hidden="true">' + plateMarkup(item) + '</span>';
    return '<button class="event-card" type="button" data-open-event="' + item.id + '" data-category="' + item.category +
      '" aria-haspopup="dialog" style="--d:' + (((index || 0) % 9) * 70) + 'ms">' +
      media +
      '<span class="event-card__body">' +
        '<span class="event-card__meta"><span class="event-card__type">' + category + '</span><span>' + localised(item.cardDate) + '</span></span>' +
        '<span class="event-card__title">' + title + '</span>' +
        '<span class="event-card__summary">' + summary + '</span>' +
        '<span class="event-card__open"><span>' + t("card.open") + '</span>' + iconArrow + '</span>' +
      '</span></button>';
  }

  function updateFilterCounts() {
    var counts = { all: DATA.events.length };
    DATA.events.forEach(function (item) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    $$("[data-count-for]").forEach(function (node) {
      node.textContent = String(counts[node.getAttribute("data-count-for")] || 0);
    });
  }

  function applyFilter(filter) {
    activeFilter = filter || "all";
    if (filtersBar) {
      $$(".filter", filtersBar).forEach(function (button) {
        var isActive = button.getAttribute("data-filter") === activeFilter;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    }
    var shown = 0;
    $$(".event-card", eventGrid).forEach(function (card) {
      var visible = activeFilter === "all" || card.getAttribute("data-category") === activeFilter;
      card.classList.toggle("is-hidden", !visible);
      if (visible) shown += 1;
    });
    if (archiveEmpty) archiveEmpty.hidden = shown > 0;
    if (archiveCount) {
      archiveCount.textContent = t("archive.showing", {
        shown: String(shown),
        total: String(DATA.events.length)
      });
    }
  }

  function renderEvents() {
    if (!eventGrid) return;
    eventGrid.innerHTML = DATA.events.map(eventCardMarkup).join("");
    applyFilter(activeFilter);
  }

  function galleryMarkup(item, index, dup) {
    var title = localised(item.title);
    var meta = localised(item.meta);
    return '<button class="shot film__card" type="button" data-gallery-index="' + index + '" aria-haspopup="dialog"' +
      (dup ? ' tabindex="-1" aria-hidden="true"' : "") + '>' +
      '<span class="film__frame"><img src="' + item.image + '" alt="' + localised(item.alt) + '" loading="lazy" style="--pos:' + (item.pos || "50% 30%") + '">' +
      '<span class="film__cap"><span class="shot__title">' + title + '</span><span class="shot__meta">' + meta + '</span></span></span>' +
      '</button>';
  }

  function filmRow(items, offset) {
    var once = items.map(function (item, i) { return galleryMarkup(item, offset + i, false); }).join("");
    var twice = items.map(function (item, i) { return galleryMarkup(item, offset + i, true); }).join("");
    return '<div class="film__track">' + once + twice + "</div>";
  }

  function renderGallery() {
    if (!galleryGrid) return;
    var half = Math.ceil(DATA.gallery.length / 2);
    galleryGrid.innerHTML =
      '<div class="film__row">' + filmRow(DATA.gallery.slice(0, half), 0) + "</div>" +
      '<div class="film__row film__row--rev">' + filmRow(DATA.gallery.slice(half), half) + "</div>";
  }

  function showGalleryItem(index) {
    var total = DATA.gallery.length;
    if (!total) return;
    galleryIndex = ((index % total) + total) % total;
    var item = DATA.gallery[galleryIndex];
    if (lightboxImg) {
      lightboxImg.src = item.image;
      lightboxImg.alt = localised(item.alt);
    }
    if (lightboxTitle) lightboxTitle.textContent = localised(item.title);
    if (lightboxMeta) lightboxMeta.textContent = localised(item.meta);
    if (lightboxCount) {
      lightboxCount.textContent = String(galleryIndex + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0");
    }
  }

  function openLightbox(index) {
    showGalleryItem(index);
    if (lightbox && !lightbox.open) {
      lightbox.showModal();
      html.classList.add("is-locked");
    }
  }

  function renderEventDialog(item) {
    if (!item) return;
    var title = localised(item.title);
    var facts = item.facts ? (item.facts[lang] || item.facts.en) : [];
    var story = item.story ? (item.story[lang] || item.story.en) : [];
    var tags = item.tags ? (item.tags[lang] || item.tags.en) : [];
    if (eventFile) eventFile.textContent = t("event.file") + " " + item.file + " · " + t("filter." + item.category);
    if (eventTitle) eventTitle.textContent = title;
    if (eventSummary) eventSummary.textContent = localised(item.summary);
    if (eventMedia) {
      eventMedia.innerHTML = item.kind === "photo" && item.image
        ? '<img src="' + item.image + '" alt="' + localised(item.alt) + '">'
        : plateMarkup(item);
    }
    var body = "";
    if (story.length) {
      body += '<div class="event-dialog__section"><h3>' + t("event.story") + '</h3>' +
        story.map(function (paragraph) { return "<p>" + paragraph + "</p>"; }).join("") + '</div>';
    }
    if (facts.length) {
      body += '<div class="event-dialog__section"><h3>' + t("event.details") + '</h3><dl class="event-dialog__facts">' +
        facts.map(function (fact) {
          return '<div class="fact"><dt>' + fact.label + '</dt><dd>' + fact.value + '</dd></div>';
        }).join("") + '</dl></div>';
    }
    if (item.schedule && item.schedule.length) {
      body += '<div class="event-dialog__section"><h3>' + t("event.schedule") + '</h3><ul class="event-dialog__schedule">' +
        item.schedule.map(function (slot) {
          return '<li><span class="mono">' + slot.time + '</span><span>' + localised(slot.label) + '</span></li>';
        }).join("") + '</ul></div>';
    }
    if (tags.length) {
      body += '<div class="event-dialog__tags" aria-label="' + t("event.tags") + '">' +
        tags.map(function (tag) { return '<span class="tag">' + tag + '</span>'; }).join("") + '</div>';
    }
    if (item.archiveNote) {
      body += '<p class="event-dialog__note">' + t("event.archiveNote") + '</p>';
    }
    if (eventContent) eventContent.innerHTML = body;
    if (eventLinks) {
      eventLinks.innerHTML = (item.links || []).map(function (link) {
        return '<a class="link-arrow" href="' + link.href + '" target="_blank" rel="noopener">' + t(link.labelKey) + iconUp + '</a>';
      }).join("");
    }
  }

  function openEvent(id) {
    var item = DATA.events.filter(function (entry) { return entry.id === id; })[0];
    if (!item) return;
    currentEventId = id;
    renderEventDialog(item);
    if (eventDialog && !eventDialog.open) {
      eventDialog.showModal();
      html.classList.add("is-locked");
    }
  }

  function applyTranslations() {
    document.title = t("meta.title");
    var description = $('meta[name="description"]');
    if (description) description.setAttribute("content", t("meta.description"));
    var ogTitle = $('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", t("meta.title"));
    var ogDescription = $('meta[property="og:description"]');
    if (ogDescription) ogDescription.setAttribute("content", t("meta.description"));

    $$("[data-i18n]").forEach(function (node) {
      var key = node.getAttribute("data-i18n");
      if (key === "marquee.items") return;
      var value = t(key);
      if (typeof value === "string") node.textContent = value;
    });

    $$(".filters").forEach(function (group) { group.setAttribute("aria-label", t("filter.label")); });
    $$("[data-close-dialog]").forEach(function (button) {
      var dialog = button.closest("dialog");
      var key = dialog && dialog.id === "menu-dialog" ? "menu.close" : dialog && dialog.id === "event-dialog" ? "dialog.closeCase" : "dialog.closeImage";
      button.setAttribute("aria-label", t(key));
    });
    var lightboxPrev = $("#lightbox-prev");
    var lightboxNext = $("#lightbox-next");
    if (lightboxPrev) lightboxPrev.setAttribute("aria-label", t("lightbox.prev"));
    if (lightboxNext) lightboxNext.setAttribute("aria-label", t("lightbox.next"));

    var brand = $(".brand");
    if (brand) brand.removeAttribute("aria-label");
    var primaryNav = $(".nav");
    if (primaryNav) primaryNav.setAttribute("aria-label", lang === "ar" ? "التنقل الرئيسي" : "Primary");
    var footerNav = $(".footer__nav");
    if (footerNav) footerNav.setAttribute("aria-label", lang === "ar" ? "تذييل الصفحة" : "Footer");
    var menuNav = $(".menu-dialog__nav");
    if (menuNav) menuNav.setAttribute("aria-label", lang === "ar" ? "التنقل الرئيسي للجوال" : "Mobile primary");
  }

  function updateLanguageControls() {
    $$("[data-lang-toggle]").forEach(function (button) {
      var options = $$(".lang-toggle__opt", button);
      if (options[0]) options[0].classList.toggle("is-active", lang === "en");
      if (options[1]) options[1].classList.toggle("is-active", lang === "ar");
      button.setAttribute("aria-label", "EN / ع: " + t(lang === "en" ? "lang.switchToAr" : "lang.switchToEn"));
    });
  }

  function renderMarquee() {
    var items = I18N[lang] && I18N[lang]["marquee.items"];
    if (!items) items = I18N.en["marquee.items"] || [];
    var markup = items.map(function (item) { return '<span class="marquee__item">' + item + "</span>"; }).join("");
    $$("[data-marquee-group]").forEach(function (group) { group.innerHTML = markup; });
  }

  function setLanguage(next) {
    lang = next === "ar" ? "ar" : "en";
    html.setAttribute("lang", lang);
    html.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (error) { /* no-op */ }
    try {
      var url = new URL(window.location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.set("lang", lang);
        window.history.replaceState(null, "", url);
      }
    } catch (error) { /* no-op */ }
    applyTranslations();
    updateLanguageControls();
    renderMarquee();
    updateFilterCounts();
    renderEvents();
    renderGallery();
    if (eventDialog && eventDialog.open && currentEventId) {
      renderEventDialog(DATA.events.filter(function (entry) { return entry.id === currentEventId; })[0]);
    }
    if (lightbox && lightbox.open) showGalleryItem(galleryIndex);
  }

  function wireDialogs() {
    [menuDialog, eventDialog, lightbox].forEach(function (dialog) {
      if (!dialog) return;
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) dialog.close();
      });
      dialog.addEventListener("close", function () {
        if (dialog === menuDialog && menuToggle) menuToggle.setAttribute("aria-expanded", "false");
        if (!document.querySelector("dialog[open]")) html.classList.remove("is-locked");
      });
    });

    $$("[data-close-dialog]").forEach(function (button) {
      button.addEventListener("click", function () {
        var dialog = button.closest("dialog");
        if (dialog && dialog.open) dialog.close();
      });
    });

    if (menuToggle && menuDialog) {
      menuToggle.addEventListener("click", function () {
        if (menuDialog.open) return;
        menuDialog.showModal();
        menuToggle.setAttribute("aria-expanded", "true");
        html.classList.add("is-locked");
      });
    }

    $$("[data-menu-link]").forEach(function (link) {
      link.addEventListener("click", function () {
        if (menuDialog && menuDialog.open) {
          html.classList.remove("is-locked");
          menuDialog.close();
        }
      });
    });

    if (eventGrid) {
      eventGrid.addEventListener("click", function (event) {
        var trigger = event.target.closest("[data-open-event]");
        if (trigger) openEvent(trigger.getAttribute("data-open-event"));
      });
    }

    $$("[data-open-event]").forEach(function (trigger) {
      if (trigger.closest("#event-grid")) return;
      trigger.addEventListener("click", function () { openEvent(trigger.getAttribute("data-open-event")); });
    });

    if (galleryGrid) {
      galleryGrid.addEventListener("click", function (event) {
        var trigger = event.target.closest("[data-gallery-index]");
        if (trigger) openLightbox(Number(trigger.getAttribute("data-gallery-index")));
      });
    }

    var prev = $("#lightbox-prev");
    var next = $("#lightbox-next");
    if (prev) prev.addEventListener("click", function () { showGalleryItem(galleryIndex - 1); });
    if (next) next.addEventListener("click", function () { showGalleryItem(galleryIndex + 1); });

    if (lightbox) {
      lightbox.addEventListener("keydown", function (event) {
        var direction = html.getAttribute("dir") === "rtl" ? -1 : 1;
        if (event.key === "ArrowRight") {
          event.preventDefault();
          showGalleryItem(galleryIndex + direction);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          showGalleryItem(galleryIndex - direction);
        }
      });
    }
  }

  function wireFilters() {
    if (!filtersBar) return;
    filtersBar.addEventListener("click", function (event) {
      var button = event.target.closest("[data-filter]");
      if (button) applyFilter(button.getAttribute("data-filter"));
    });
  }

  function wireLanguage() {
    $$("[data-lang-toggle]").forEach(function (button) {
      button.addEventListener("click", function () {
        setLanguage(lang === "en" ? "ar" : "en");
      });
    });
  }

  function wireScroll() {
    var ticking = false;
    var parallaxEls = $$("[data-parallax]");
    function update() {
      var top = window.scrollY || document.documentElement.scrollTop || 0;
      if (header) header.classList.toggle("is-scrolled", top > 8);
      if (progressBar) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var ratio = max > 0 ? Math.min(top / max, 1) : 0;
        progressBar.style.transform = "scaleX(" + ratio + ")";
      }
      if (!reduceMotion && parallaxEls.length) {
        var vh = window.innerHeight;
        parallaxEls.forEach(function (el) {
          var f = parseFloat(el.getAttribute("data-parallax")) || 0;
          var r = el.getBoundingClientRect();
          if (r.bottom < -80 || r.top > vh + 80) return;
          var mid = r.top + r.height / 2 - vh / 2;
          el.style.transform = "translateY(" + (mid * -f).toFixed(1) + "px)";
        });
      }
      ticking = false;
    }
    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
  }

  function wireReveals() {
    var elements = $$(".reveal");
    if (!elements.length) return;
    if (!("IntersectionObserver" in window) || reduceMotion) {
      elements.forEach(function (element) { element.classList.add("is-visible"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries, instance) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          instance.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    elements.forEach(function (element) { observer.observe(element); });
  }

  function wireCounters() {
    var counters = $$("[data-count]");
    if (!counters.length) return;
    function animate(counter) {
      var target = Number(counter.getAttribute("data-count")) || 0;
      var suffix = counter.getAttribute("data-suffix") || "";
      if (reduceMotion) {
        counter.textContent = numberFormat.format(target) + suffix;
        return;
      }
      var duration = 1250;
      var start = performance.now();
      function frame(now) {
        var progress = Math.min((now - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        counter.textContent = numberFormat.format(Math.round(target * eased)) + suffix;
        if (progress < 1) window.requestAnimationFrame(frame);
      }
      window.requestAnimationFrame(frame);
    }
    if (!("IntersectionObserver" in window)) {
      counters.forEach(animate);
      return;
    }
    var observer = new IntersectionObserver(function (entries, instance) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !entry.target.getAttribute("data-counted")) {
          entry.target.setAttribute("data-counted", "true");
          animate(entry.target);
          instance.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35 });
    counters.forEach(function (counter) { observer.observe(counter); });
  }

  function wireNavObserver() {
    if (!("IntersectionObserver" in window)) return;
    var ids = ["club", "archive", "lab", "field-notes", "community"];
    var sections = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!sections.length) return;
    var links = $$(".nav__link");
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-42% 0px -50% 0px", threshold: 0 });
    sections.forEach(function (section) { observer.observe(section); });
  }

  function wireTilt() {
    if (reduceMotion || !eventGrid) return;
    if (!window.matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    eventGrid.addEventListener("pointermove", function (event) {
      var card = event.target.closest ? event.target.closest(".event-card") : null;
      if (!card || card.classList.contains("is-hidden")) return;
      var r = card.getBoundingClientRect();
      var x = (event.clientX - r.left) / r.width - 0.5;
      var y = (event.clientY - r.top) / r.height - 0.5;
      card.style.transform = "translateY(-5px) perspective(850px) rotateX(" + (-y * 5).toFixed(2) + "deg) rotateY(" + (x * 6).toFixed(2) + "deg)";
    });
    eventGrid.addEventListener("pointerout", function (event) {
      var card = event.target.closest ? event.target.closest(".event-card") : null;
      if (card && !(event.relatedTarget && card.contains(event.relatedTarget))) card.style.transform = "";
    });
  }

  function wireCleanAnchors() {
    document.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
      if (!link) return;
      var hash = link.getAttribute("href");
      if (!hash || hash === "#") return;
      var target = document.querySelector(hash);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      try {
        window.history.pushState(null, "", window.location.pathname + window.location.search);
      } catch (error) { /* file:// histories can refuse pushState */ }
    });
  }

  function init() {
    if (window.location.hash && window.history && window.history.replaceState) {
      try {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch (error) { /* no-op */ }
    }
    html.setAttribute("lang", lang);
    html.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    applyTranslations();
    updateLanguageControls();
    renderMarquee();
    updateFilterCounts();
    renderEvents();
    renderGallery();
    wireDialogs();
    wireFilters();
    wireLanguage();
    wireScroll();
    wireCleanAnchors();
    wireTilt();
    wireReveals();
    wireCounters();
    wireNavObserver();
  }

  init();
})();
