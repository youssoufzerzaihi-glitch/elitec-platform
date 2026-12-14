# ELITEC Platform — Design Direction

## POV
A warm paper dossier from an engineering lab: editorial serif headlines on a beige blueprint, with cobalt blue as the signal colour. Archival club imagery is framed like evidence, not decoration.

**Reference:** Swiss editorial layouts + aerospace technical manuals + annual reports from engineering schools.
**Anti-references:** generic SaaS hero, purple gradient, glass cards on glass, centered everything, stock-photo handshakes.

## Palette (tokens in `assets/css/styles.css`)
- Paper: `#F2E9D8` / raised `#F8F2E6` / deep `#E7DAC3`
- Ink: `#0B1A2B` (text), soft `#405067`
- Signal cobalt: `#1D3FE0`; deep navy `#071B3A`; bright `#2E5BFF`; sky wash `#DCE4FF`
- Orange appears only inside authentic club posters, never as UI chrome.

## Type
- Display (Latin): **Instrument Serif** 400 + italic, tight leading.
- Text (Latin): **Space Grotesk** 300–700.
- Technical labels: **JetBrains Mono** 400–600.
- Arabic: **Alexandria** 300–700 for display and body; mono labels fall back to Alexandria with relaxed tracking.
- Scale via `clamp()`: hero 64→148px, section title 44→92px, card title 22→28px, body 16→18px.

## Texture & motion
- Paper grain overlay (SVG noise, low opacity) + blueprint grid in hero and blue sections.
- Motion character: calm, precise. Reveal on scroll (opacity + 20px rise), image scale 1.03 on hover, marquee ribbon, one slow-rotating club stamp. All disabled under `prefers-reduced-motion`.
- Radii: 3px print radius, pills only for tags/status. Hairline borders, offset paper shadows.

## Layout
- 12-column grid, max width 1360px, fluid gutters.
- Sections: Hero (00) → Marquee → The Club (01) → Latest Case File (02, cobalt) → Archive (03) → Field Notes (04) → Community (05, cobalt→navy) → Footer.
- Beige canvas carries blue gradients that intensify toward the featured case file and community panel.

## Content rules
- Every fact comes from ELITEC's public channels (Instagram, the Creator vs Creation microsite, LinkedIn). Unknown dates are labelled "Archive" or by edition; no invented dates, speakers, emails or registration links.
- Registration status is honestly shown as closed (2026 intake).
- Bilingual EN / AR with full RTL support and `localStorage` persistence.

## Sources
- Instagram `@_.elitec._` (profile, captions, highlights, public embeds)
- `https://elitec-club.vercel.app/` (Creator vs Creation schedule, speaker, jury, themes)
- ELITEC LinkedIn company page and public search snippets for partner events
