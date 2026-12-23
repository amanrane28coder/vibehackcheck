# VibeHackCheck design direction

Owner direction (Aman, Dec 23 2026): three reference screenshots, "ss use this". Anti-slop is the filter; this file is the direction.
Reading this as: a working security tool for indie builders who shipped with AI. References decoded, none copied (no logos, artwork or copy):
- Claude pricing (dark): warm near-black ground, huge editorial serif, quiet nav, large rounded cards with thin borders, line-art glyph, serif plan name, muted sub, big price, white pill CTA, checkmark lists, vast whitespace.
- Apple: centered huge headline, one-line sub, pill CTAs (filled + outline), product visual as hero, one idea per section.
- Hermes Agent: giant centered display type, one-line sub, white CTA, real product UI in a browser frame below the hero.
Dial: ENERGY 2 / RHYTHM 2 / MOTION 1.

## Palette (dark, warm charcoal; not navy, not purple)
- Ground `#141210`, card `#1E1B18`, raised card `#23201C`, field `#1B1815`: warm near-black, tinted neutrals, never pure black.
- Ink `#F5F0E8` (16.5:1 on ground), muted `#B8B0A4` (8.7:1), faint `#9A9284` (6.1:1): all AA on ground and card, computed.
- Terracotta accent `#E08A63` (7.1:1) sparingly: kicker, italic headline word, sample label, fix label, focus ring. `#C87555` only for the consent checkbox fill.
- Primary CTA is a white pill (`#FAF7F2`, ink text 16.5:1), Claude/Hermes style. Secondary is an outline pill.
- Borders `#2E2A25` / `#3D3831`: thin card borders and hairlines do the separating, not shadows or glow.
- Status colors only where they carry meaning, brightened for dark: pass `#7FBF92`, warn `#E3B25E`, fail `#F08A7D`, always paired with the word PASS, WARN or FAIL.

## Type
Editorial serif (Iowan/Palatino/Georgia stack, no webfont) for headline, section heads, verdict, score and plan names. Sans (Inter/Geist-style, system fallback) for UI and body. Mono only for literal paths, the URL field, kickers, row numbers and Auto/Manual tags. Centered hero and section heads, left-aligned report and lists. text-wrap balance on headings, pretty on body. Numbers tabular where scores and counts appear.

## Layout
- Quiet sticky nav: serif wordmark, three links, white pill "Scan free". Links hide on small screens, CTA stays.
- Hero: centered giant serif headline, one-line sub, scan form as the product action (pill URL input, white pill CTA, outline Demo pill), quiet consent line.
- Product as hero: the report lives in a framed panel below the form (browser chrome bar, ruled check rows, score). Sample result labeled; real scan results render into the same panel.
- Sections, one idea each, Apple whitespace (120px desktop): what a hacker tries (14 ruled rows, Auto/Manual tags), how it works (3 steps), pricing (two large rounded Claude-style cards: Free scan vs Full report ₹1,499/$19, checkmark lists, checkout-not-open stated plainly), FAQ (native details), footer.
- Line-art SVG glyphs are our own simple geometry, stroke only.
- Mobile is its own layout: form stacks full width, 58px targets, score and verdict stack, rows keep the status word, cards and steps single column.

## Bans (owner)
No gradients, neon, purple, glass, badge pills, fake stats, testimonials, emoji icons, identical card grids, em dashes in copy. No copied logos, artwork or text from the references.

## Copy
Plain and specific. Name the actual check, the actual risk, the actual fix. No hype words, no invented numbers. Price stated once per card, plainly. Checkout state honest until a payment link exists.

## Motion
Emil Kowalski rules: custom ease-out `cubic-bezier(.23,1,.32,1)`, UI under 300ms, transform/opacity only, never `transition: all`, never scale(0), button press scale(.97) at 160ms. Motion only where it reports state: scan phase line plus progress sweep, score count-up (620ms, result is rare), staggered check-row reveal (36ms steps, capped), toast/error rise. No scroll animations, no decorative loops. prefers-reduced-motion kills all of it, including smooth scroll.
