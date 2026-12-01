# Hero: headline vs relief (handover)

Branch `claude/hero-overlap-9ce91d`, local only (no push, no PR). Screenshots at 1280: `docs/screenshots/home1/hero-overlap-{before,after}-1280.png` (after = «emprendimiento»).

- **Cut on the left, cause:** the height field was zeroed only on the outer grid ring, so the side summit's foothill (and the right hill) was still above the lowest cut next to the edge; marching squares closed the contour along the grid edge: a straight wall. The SVG never clipped it (`overflow: visible`).
- **Fix, at the source:** `scripts/hero-relief/generate.mjs`: `EDGE_FADE = 0.2` eases the field to zero over 20 % of the width, left and right; a guard throws if terrain reaches the grid edge. ViewBox refit to 640x554 (was 482); side summit a bit lower.
- **Headline, cause:** the word was sized `column / 6.2` (tuned for «inteligencia»); «emprendimiento» is 7.51 em and ran 40-100 px past the 6fr column at every width.
- **Fix:** `.rotator` is `min(1.5em, 100cqi / 7.7)`, grid 7fr / 5fr. Widest word right edge vs terrain left (px): 1024 541/616, 1280 690/766, 1440 783/859, 1920 1022/1098. Sizers still reserve the height: no shift.
- **Cost:** word 86 px at 1280 (was 99), relief ~9 % narrower; lead bottom 696 at 1280 (was 726), above the fold.
- **Checked:** 375 stacked, no horizontal scroll. New spec in `e2e/home-v7-hero.spec.ts` (1024, 1280, desktop): every word's widest line ends >= 24 px left of the terrace outline; fails with the old sizing.
- **Gotcha:** a longer word in the catalog needs a bigger divisor than 7.7. Visual baselines untouched.
