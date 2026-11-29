# U3 Motion system: handover

Branch `claude/ws5-u3-motion-359631`. No new dependency, no config flag (React 19.3 `<ViewTransition>` works in the App Router as is; `next.config.mjs` untouched).

- `src/lib/motion/`: `useReveal` (options `{delay, stagger}`), `useCountUp` + `CountUp`, pure `count.ts` (parse/format "1.200 €", "24 %", "3,5"), `PageTransition`.
- `src/styles/motion.css` (imported by `globals.css`): staggered reveal (`[data-reveal-stagger]`, `--stagger`, first 12 children), zero-specificity press/hover physics (`button`, `[role=button]`, `[data-press]`), view-transition CSS (`.page-fade` cross-fade, `.morph` for the card to hero). All inside `no-preference`.
- `Reveal` gained `stagger`; `useReveal` is still exported from `ui`. `Stat`/`StatBar` render `CountUp` for string/number values: once, only when the figure starts below the fold, final text in SSR, `aria-live="off"`, later value changes are shown directly.
- `Toast`: exit state (`data-leaving`, 220 ms, instant under reduced motion), older toasts recede via `--depth`.
- Card to hero morph: `<ViewTransition name="industry-<slug>" share="morph" default="none">` around the card art and `.heroArt` (not a bare CSS name: React only starts a transition when a `ViewTransition` exists). Checked in Chromium: `startViewTransition` fires on card click.
- `e2e/motion.spec.ts`: reduced-motion durations ~0, no-JS visibility, count-up ends on "24 %", toast exit.

## Touched outside owned files

- `src/app/(public)/layout.tsx`: wraps children in `<PageTransition>` (cross-fade needs a mount point; one import + one wrapper).

## Undone / notes

- Reveal's single-element CSS stays in `globals.css` (not mine to move). Dialog/Sheet motion is U6's; `button.module.css` untouched (its own `:active` wins over the global rule).
- Only pages using `Reveal stagger` get the group effect: U5/U7 can opt in. Safari/Firefox animate transitions only where the API ships; elsewhere navigation is instant.
- Duplicate `industry-<slug>` names on one page would skip the morph (browser rule); currently none.
