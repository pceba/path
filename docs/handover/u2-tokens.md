# U2 Tokens 2.0 (handover)

Rules, scales and the contrast table: `docs/design/tokens.md`. Source: `src/styles/tokens.css`.
Proof: `src/lib/design/contrast.test.ts` (parses `tokens.css`; light, dark and `.inverse`).

- **Added** (no name removed or renamed; old names are aliases): `--text-2xs|caption|lead|stat`,
  `--space-0|0-5|1-5|7|20|24`, `--radius-xs`, `--elevation-0..4` (+ `-border`), `--z-*` scale,
  `--dur-instant|base|slower|loop`, `--stagger`, `--ease-standard|enter|exit|spring`,
  `--color-border-control|border-dashed|warning`.
- **Reduced motion**: one block at the end of `tokens.css` collapses `--dur-*` and `--stagger`.
- **Sweep**: z-index, durations, exact-value spacing, shadows and font sizes in module CSS now
  use tokens; `#2c333d` and the tag warning oklch literals are tokens (`999px` was already gone).
- **Visible shifts**: field edges (input, select, textarea, filter-bar) are darker (3:1, WCAG
  1.4.11); dashed edges (muted Card/Tag, tracker slot, guide visuals) use `--color-rule`; dark
  level-1 shadow is heavier (tabs, segmented, account cards); dark `--color-scrim` darker;
  `.inverse` accent-soft 16% to 12% (needed for 4.5:1); light warning tint slightly deeper;
  logo-wall caption 14 to 15 px; onboarding finish 400 to 360 ms, quiz bar 700 to 720 ms.
- **Left as is** (documented): wordmark lockup sizes, `#000` mask in `home.module.css`, optical
  paddings between steps, media-query breakpoints (CSS cannot read variables there).
- **For U3/U7**: use `--dur-*`/`--ease-*`; reduced motion is already handled in the tokens.
