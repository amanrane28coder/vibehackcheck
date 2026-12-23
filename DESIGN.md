# VibeHackCheck design direction

Owner direction (Aman, Dec 23 2026). Anti-slop is the filter; this file is the direction.
Reading this as: a working security tool for indie builders who shipped with AI, in an editorial, print-like visual language. Dial: ENERGY 1 / RHYTHM 2 / MOTION 1.

## Palette
- Background warm off-white `#FAF9F6`: paper, not a tech dashboard.
- Ink charcoal `#191919`: all primary text.
- Muted `#77736E` for large or secondary text; `#6E6A64` where small text needs AA contrast on the background.
- Terracotta `#C87555` sparingly: one accent, used at the scan action and the score. Darker `#A85A3E` where white text sits on it (contrast).
- Borders `#EAE8E3`: hairlines do the separating, not shadows.
- Status colors only where they carry meaning: pass green, warn amber, fail red, always paired with the word PASS, WARN or FAIL.

## Type
Sans (Inter/Geist-style, system fallback) for UI and body; editorial serif (Iowan/Palatino/Georgia stack, no webfont) for headline, verdict, score and price, so display type is distinct from UI type. Left aligned, text-wrap balance on headings, pretty on body, measure capped near 64ch. Numbers tabular where scores and counts appear. Mono only for literal paths, the URL field, kickers and row numbers.

## Layout
- The working product is the hero: scan input first, a labeled sample result under it. No marketing sections before the tool.
- Generous whitespace, one column measure around 760px, hairline rules between sections.
- Checks render as ruled rows, not cards. No identical card grids, no badge pills, no icon tiles.
- Mobile is its own layout: input and button stack full width, tap targets at least 48px, score and verdict stack, rows keep status word visible.

## Bans (owner)
No gradients, neon, purple, glass, template sections, badge pills, fake stats, emoji icons, identical card grids, em dashes in copy.

## Copy
Plain and specific. Name the actual check, the actual risk, the actual fix. No hype words, no invented numbers, no testimonials. Price stated once, plainly.

## Motion
Emil Kowalski rules: custom ease-out `cubic-bezier(.23,1,.32,1)`, UI under 300ms, transform/opacity only, never `transition: all`, never scale(0), button press scale(.97) at 160ms. Motion only where it reports state: scan phase line plus progress sweep, score count-up (620ms, result is rare), staggered check-row reveal (36ms steps, capped), toast/error rise. No scroll animations, no decorative loops. prefers-reduced-motion kills all of it, including smooth scroll. Polish references (principles only, nothing installed): Emil design-eng, Impeccable (tinted neutrals, restrained accent, type hierarchy, no side-stripe/gradient text), Taste (real product UI over decoration; no photo, a security report is the visual), anti-slop gate.
