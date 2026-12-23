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
Inter or Geist-style sans, system stack fallback. Editorial headline, tight tracking, left aligned. Numbers tabular where scores and counts appear. No monospace decoration; mono only for literal paths like `/.env`.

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
Hover and focus states only. No scroll animations, no loops. Respect prefers-reduced-motion.
