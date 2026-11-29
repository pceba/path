# R1 Visual audit (wave 4)

Read-only audit: nothing in `src/` was changed, so every finding below is **not fixed**.
Feeds U1 (primitives) and U2 (tokens 2.0).

- Build: `next build` + `next start -p 3100` on branch `claude/ws4-r1-ui-audit-7ed33f` (from `main` at `6249489`).
- Captures: `docs/screenshots/v5/<route-slug>_<1280|375>_<light|dark>.jpg` (JPEG q45 full page,
  ~25 MB for 209 files; the brief says PNG, JPEG was needed to stay under the size cap), plus
  `state-*` open states and `metrics.json` (per page: status, overflow, console errors, text under
  contrast, h1 size and top offset). Reproduce with `node e2e/capture-v5.mjs`.
- Dark is forced with `localStorage.theme = "dark"` (what `THEME_SCRIPT` reads); `metrics.json`
  confirms `data-theme="dark"` on every dark capture.
- Coverage: every route in the brief at both widths and themes (the 3 industry hubs and every
  subpage, one `/preparacion/[guia]`). Open states: header dropdown (1280), mobile menu (375),
  palette, compare dialog, "Enlace copiado" toast.
- Automated checks that came out clean: no horizontal scroll at 375 on any route except
  `/encaje` (P1 below); no console errors on any route except the expected 404s; the contrast
  scan (WCAG AA, gradient backgrounds skipped) found no failing visible text in light or dark.
  Its one hit (`progressText` on `/industrias/consultoria/caso-practico`) is a visually hidden
  screen-reader span, a false positive.
- Not audited: `/cuenta/*` behind login (the redirect to `/entrar?next=%2Fcuenta` works),
  hover/drag states, tablet widths.

## P0

None found.

## P1

### P1-1 `/encaje` overflows horizontally at 375 px (not fixed)

`documentElement.scrollWidth` is 443 for a 375 viewport, so the page scrolls sideways and the
panels are 426 px wide with the text clipped. Root cause (confirmed by hiding the node: width goes
back to 375): the native file input at `src/components/match/Encaje.tsx:177` (class `.file`,
`src/components/match/encaje.module.css:18`). `max-width: 100%` does not shrink it because its
parent is a grid item (`Panel`, `src/components/ui/form.module.css:84`) with `min-width: auto`.
Fix: `min-width: 0` on the panel's grid children (or `.panel > *`) and restyle the input (also the
P2-3 below). Same in light and dark.

### P1-2 Three different h1 sizes and three different top offsets for the same kind of page

From `metrics.json` at 1280 (the 375 pattern matches):

| h1 size               | Routes                                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 96 px (`--text-hero`) | `/`, `/industrias`, `/practica`                                                                                           |
| 68 px                 | `/preparacion`, `/preparacion/[guia]`, `/recursos`, `/ofertas`, `/entrar`, `/cuenta`, all `/legal/*`                      |
| 46 px (`--text-3xl`)  | `/empezar`, `/diagnostico`, `/encaje`, `/candidaturas`, `/calendario`, `/contribuir`, `/alertas/baja`, 404, industry hubs |

`/practica` (a tool) is as loud as the home page, while `/candidaturas`, `/calendario` and
`/diagnostico` (also tools) are 46 px, and `/ofertas` (a list) is 68 px. The h1's top offset also
varies (150, 185, 221-229 px), so the content "jumps" when moving between sibling pages. There
is no single page header: see the cross-cutting section. Fix in U1: one `PageHeader` with a
`size` prop and one padding rule; decide which pages are "hero".

### P1-3 `/calendario`: the same "Fechas aún no publicadas" message repeated 30+ times

`src/components/calendar/CalendarView.tsx` (styles `calendar.module.css`). Since every programme
has `date: null`, the page shows: a lead paragraph saying no dates are published, a dashed banner
saying it again, a "Fechas aún no publicadas" heading, then each of ~14 cards with a "Sin fechas"
chip, a "Fechas aún no publicadas · ver la web oficial" line, and a disabled "Añadir al
calendario" button. 6,239 px at 375 for no dated content; the disabled button is the lowest
contrast control on the site. Fix: collapse to one notice and a compact list (name, kind chip,
official link); hide "Añadir al calendario" until a date exists. Content owner (R4/wave 6) decides
the copy.

### P1-4 `/ofertas` is empty in production and the posting dialog is unreachable

`PostingsBrowser.tsx:259`: the table has no rows, so the page is filters + a dashed "Aún no hay
ofertas" box + disclaimer. Not a visual bug, but the filter panel (4 chip groups, ~450 px tall at
1280, ~700 px at 375) dominates an empty page. The brief's "posting detail dialog" could not be
captured; `state-compare-dialog_*` stands in for it (same `Dialog`). Suggest the filter panel
collapse behind a "Filtros" disclosure at 375 and hide when there are zero rows, and a fixture or
`?demo` path for screenshots in a later wave.

### P1-5 Heavy pages on phone

At 375: `/recursos` 10,357 px (all 32 resources, no pagination), `/` 9,139 px, `/industrias`
6,137 px (six full cards with illustrations plus the comparison block), `/calendario` 6,239 px,
`/legal/privacidad` 7,267 px. `/recursos` is a plain list of look-alike cards; paginate or
group with "Mostrar más". The `/industrias` illustrations take ~250 px each before any text on a
phone.

## P2

### Header and shell

- **Mobile menu in dark** (`state-mobile-menu_375_dark`): the symbol looks different from light
  (no filled square); worth checking in a zoomed capture. Check
  `PathSymbol`/`wordmark.module.css:18`, which hardcodes `stroke: #2c333d` instead of a token, so
  it cannot adapt to dark. Same hard-coded colour is the only non-token colour in any CSS module
  besides a `mask-image` stop in `src/app/(public)/home.module.css:32`.
- The "NUEVO · TRACKER DE CANDIDATURAS" announcement bar sits on every page (including `/entrar`
  and 404) and pushes the h1 down 36 px.
- Palette (`state-palette_*`) works in both themes; the result rows truncate descriptions with an
  ellipsis mid-sentence ("Ordena las seis industrias según tu perfil. Tu…"), acceptable but
  inconsistent with the full text in the header dropdown.
- Toast ("Enlace copiado") is a dark pill in both themes and overlaps the page content at the
  bottom of the 375 viewport (`state-toast_375_*`); No issue at 1280.

### Home `/`

- Tabs (Encaje / Candidaturas / Ofertas) in the hero are visually a different tab style from
  `Tabs` on `/entrar` (underline at 375 vs pill segmented control).
- Logo wall at 375: a 2-column grid of text-only wordmarks with inconsistent font treatment
  (serif, caps, mono) is intentional as fake logos but reads as a rendering bug at first glance;
  the "Path no está afiliado" disclaimer line is 12 px.

### `/industrias` and industry pages

- Comparison table (`/industrias`, `CompareTable`): dense, 11-12 px mono labels and small body
  text at 1280; at 375 the dialog and table scroll horizontally inside the panel (intentional,
  but the second column is cut mid-word with no scroll hint, `state-compare-dialog_375_*`).
- Section pages: sidebar TOC at 1280 uses 11 px text; the "Fuentes (8)" list is ~11 px with
  tiny mono secondary lines, close to unreadable on dark.
- Subpage header card (illustration + title + meta tags) is a bordered 24 px radius card
  (`guide.module.css:41`) while every other page header is unboxed: guides look like a different
  product from tools.
- Previous/next cards and "Relacionado" list are consistent across the three industries.

### `/preparacion`, `/recursos`

- Filter chips and card layout re-implemented in each page (see cross-cutting). At 375 the
  `/recursos` chip rows scroll sideways without a visible affordance (chips cut at the edge
  mid-word).
- `/recursos` cards: title is an underlined link, but `/preparacion` card titles are not
  underlined; the same "Guardar" button is a pill on one and a rectangle on the other.

### `/empezar`, `/diagnostico`

- `/empezar`: the "Hecho" checkbox row repeats four times next to each CTA at the same weight.
- `/diagnostico`: the "Siguiente" button is disabled-grey until an answer is picked, and the
  disabled colour looks like the secondary button; the answer cards have 16 px type inside 12 px
  radius while the form panels elsewhere use 8 px (`--radius-md`).

### `/encaje`

- Native `Choose File / No file chosen` input is unstyled (`encaje.module.css:18`), the only
  unstyled control on the site, in both themes.
- Page is `<Page narrow>` while `/candidaturas`, `/calendario`, `/practica` are full width.
- Checkbox list for "Sectores" is a plain unstyled vertical list, but `/diagnostico` uses card
  choices for the same pattern.
- Section 3 "Ofertas, ordenadas para ti" is rendered with no card, so it looks unfinished next
  to the two panels above.

### `/candidaturas`

- Empty state: 150 px h1, lead and an empty dashed panel; on dark the footer sits very close to
  it (page is 1,057 px tall at 1280). Lead text and the "Sin cuenta..." line are tight (h1 →
  lead gap ~8 px, tighter than `/empezar` or `/ofertas`).

### `/practica`

- h1 is hero-sized (P1-2). Three intro callouts use a left blue bar (`Callout`) while the form
  below uses `Panel`: two surface styles in one view.
- The provider choice (Gemini / Anthropic / OpenAI) is a stack of black/grey buttons, the
  practice-type choice another stack of cards: two different "choose one" patterns on one page.

### `/contribuir`, `/entrar`, `/alertas/baja`, 404

- `/contribuir`: five identical cards with generic headings; "Revisar una página" (blue) and
  "Proponer una fuente" (white pill) use the blue accent button, which appears nowhere else as a
  primary CTA (primary is dark everywhere else): `/empezar` "Hacer el diagnóstico", 404 "Ir al
  inicio" also use blue. Two primary-button looks.
- `/entrar` and `/cuenta` (redirect) share the page; tabs inside a card on a grey page with the
  footer overlapping the grey: card is flush with the lead text bar, 12 px of space above the
  footer on 375 (page is only 2,018 px tall).
- 404 and `/alertas/baja` are short (934 / 872 px at 1280) and leave a large empty band above the
  footer on desktop; consider vertical centring or related links.

### `/legal/*`

- All four legal pages have a "Borrador" callout and unreplaced `{{CONTROLLER_NAME}}` /
  `{{CONTACT_EMAIL}}` placeholders in the rendered text (known, "legal placeholders" in PROGRESS).
  Visually, the data table in `/legal/privacidad` (375) wraps to 6-line cells with 12 px text.
- Headings `h2` have two line-heights ("3. Qué datos tratamos si creas una cuenta" shows a looser
  second line than the paragraphs): set a heading line-height token.

### Dark mode

- No failing text contrast found (see top). Dark surfaces are consistent; the illustrations on
  `/industrias` keep their light-mode blue accent which is brighter than every other accent in
  dark.
- Secondary text (`--color-text-muted` on `--color-bg`) in dark is the weakest; it passes but is
  mostly 11-12 px, which hurts legibility more than the ratio suggests.
- The announcement bar is the same near-black in both themes, so in dark it blends into the page
  and loses its separation from the header.

## Cross-cutting (feeds U1 primitives and U2 tokens)

There are `Tag` (`src/components/ui/tag.module.css:1`), `Card` (`src/components/ui/card.module.css:1`),
`Panel`/`Field`/`Notice` (`src/components/ui/form.module.css`) and `Page`/`Kicker`/`Eyebrow`
primitives, but pages mostly do not use them. Line numbers are from `HEAD` of this branch.

### Filter chips (pill toggle): 8 copies

All are `border-radius` pill + `background: var(--color-surface)` + `font-size: var(--text-sm)`,
with differing padding, border colour and active state. No shared `FilterChip` primitive.

| File:line                                                                               | Notes                                                   |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `src/app/(public)/preparacion/preparacion.module.css:76` (`.chip`), `:68` (`.chips`)    | `--radius-full`                                         |
| `src/app/(public)/recursos/recursos.module.css:43` (`.chip`), `:22` (`.chips`)          | `--radius-full`                                         |
| `src/components/calendar/calendar.module.css:12` (`.chip`), `:7`                        | hard-coded `999px` (also `:156`), border `--color-rule` |
| `src/components/compare/compare.module.css:11` (`.chip`), `:6`                          | `padding: 0 var(--space-5)`, `--radius-pill`            |
| `src/components/library/library.module.css:37` (`.chip`), `:32`                         | same as compare                                         |
| `src/components/marketing/industry-filter.module.css:12` (`.chip`), `:6`                | same as compare                                         |
| `src/components/postings/postings.module.css:50` (`.chip`), `:45`, `:155` (`.chipsRow`) | surface + border                                        |
| `src/components/industries/consulting/firms.module.css:52` (`.chip`), `:35`, `:47`      | firm filter                                             |

Also `src/components/tracker/tracker.module.css:269` (`.filter`).
Tokens: `--radius-pill` and `--radius-full` are the same value
(`src/styles/tokens.css:91-92`) and both are used; `999px` also appears.

### Tags, status labels, badges: 7 copies

- `src/components/ui/tag.module.css:1` is the primitive; `src/components/ui/announcement.module.css:20`
  and `src/components/ui/header.module.css:199` (`.badge`, the "PRONTO" label) are local copies.
- `src/components/practice/practice.module.css:198` (`.tag`: bordered, uppercase, `--tracking-eyebrow`)
- `src/components/marketing/mockups.module.css:245` (`.tag`: no border, `--color-bg`, 0.75rem) and `:54`
  (`.chip`: `--color-accent-soft`, `--text-xs`). Fake UI; acceptable if mockups stay local.
- Status/result lines with the same mono 0.04em style: `src/app/(public)/preparacion/preparacion.module.css:8`,
  `src/components/compare/compare.module.css:42`, `src/components/marketing/industry-filter.module.css:54`,
  `src/components/library/library.module.css:71`.

### Cards: 12 local card styles

`border: 1px solid var(--color-border)` + surface, radii vary 8 px (`--radius-md`),
10 px (`--radius-lg`), 16 px (`--radius-xl`), 24 px (`--radius-2xl`):

| File:line                                                                                               | Radius         |
| ------------------------------------------------------------------------------------------------------- | -------------- |
| `src/components/compare/compare.module.css:96`                                                          | local          |
| `src/components/industries/consulting/firms.module.css:173`                                             | local          |
| `src/components/library/library.module.css:97`                                                          | `--radius-xl`  |
| `src/components/postings/postings.module.css:102`, `:1` (`.panel`)                                      | local          |
| `src/components/practice/practice.module.css:39`                                                        | local          |
| `src/components/tracker/tracker.module.css:101`                                                         | local          |
| `src/components/account/account-ui.module.css:55`                                                       | local          |
| `src/components/marketing/industry-card.module.css:1`, `bento.module.css:32`, `showcase.module.css:108` | marketing      |
| `src/components/match/encaje.module.css:65` (`.item`)                                                   | local          |
| `src/components/industries/consulting/resources.module.css:33` (`.item`)                                | local          |
| `src/components/guide/guide.module.css:41` (`.hero`)                                                    | `--radius-2xl` |

Panel (form) uses `--radius-md`; guide hero uses `--radius-2xl`; library cards `--radius-xl`:
one decision needed in U2 (which radius is "card", which is "panel", which is "dialog").

### Page headers: no shared `PageHeader` (11 variants)

Two eyebrow components (`Kicker`: plain 14 px sentence case on tools; `Eyebrow`: mono uppercase
on `/industrias`, `/practica`, guides, marketing bands) and per-page header classes:

- `src/app/(public)/home.module.css:15` (`.hero`) and `:61` (`.title`, hero size)
- `src/app/(public)/industrias/hub.module.css:3` (`.head`), `:9` (`.title`, hero size)
- `src/app/(public)/practica/practica.module.css:1` (`.head`), `:7` (`.title`, hero size)
- `src/app/(public)/preparacion/preparacion.module.css:2` (`.head`)
- `src/app/(public)/recursos/recursos.module.css:2` (`.head`)
- `src/app/(public)/ofertas/ofertas.module.css:1` (`.hero`, own padding, also duplicated in `loading.tsx:8`)
- `src/app/(account)/account.module.css:1` (`.intro`), used by `entrar`, `cuenta`, `bienvenida`, `encaje`
- `src/components/guide/guide.module.css:41` (`.hero`, boxed card) via `GuideHero.tsx:30`
- `src/components/marketing/section-head.module.css:1` (`.head`) via `SectionHead.tsx:21`
- Plain `<Kicker>` + `<h1>` with no header wrapper: `calendario/page.tsx:16`, `candidaturas/page.tsx:33`,
  `diagnostico/page.tsx:14`, `empezar/page.tsx:14`, `contribuir/page.tsx:70`, `alertas/baja/page.tsx:31`,
  `not-found.tsx:10`, `error.tsx:8`, `legal/LegalDoc.tsx:25`, `cuenta/alertas/page.tsx:60`.

`Page` has a `narrow` prop used inconsistently (`/empezar`, `/encaje`, `/alertas/baja`, 404 narrow;
`/candidaturas`, `/calendario`, `/diagnostico` full).

### Empty states: 6 copies, no `EmptyState` primitive

All are dashed or plain boxes with different padding, border token and radius:

- `src/components/calendar/calendar.module.css:90` (dashed, `--color-rule`, `--radius-lg`)
- `src/components/library/library.module.css:76` (dashed, `--color-border`, `--radius-xl`, padding `--space-8`)
- `src/components/tracker/tracker.module.css:18` and `:31` (`.emptyTitle` 20 px; dashed, `--color-rule`, surface)
- `src/components/postings/PostingsBrowser.tsx:259` ("Aún no hay ofertas", styled by `postings.module.css`)
- `src/components/nav/nav.module.css:279` and `src/components/nav/palette.module.css:110` (menu/palette)

### Filter bars and toolbars: 7 copies

- `src/app/(public)/recursos/recursos.module.css:9` (`.filters`)
- `src/components/industries/consulting/firms.module.css:6` (`.filterBox`), `:31`
- `src/components/library/library.module.css:11` (`.search`)
- `src/components/postings/postings.module.css:14` (`.search`)
- `src/components/tracker/tracker.module.css:13`, `:245` (`.toolbar`)
- `src/components/practice/practice.module.css:288` (`.toolbar`)

`/ofertas` (grey panel with labelled groups), `/recursos` and `/preparacion` (bare chip rows under
a muted "Industria / Tipo" label) and `/calendario` (bare row, no label) look like four different
filter UIs.

### Tokens (U2)

- Duplicate token: `--radius-pill` = `--radius-full` (`tokens.css:91-92`); `999px` literals at
  `calendar.module.css:18,156`.
- Two border tokens (`--color-border`, `--color-rule`) used for the same dashed empty-state
  border in different files; pick one.
- Hard-coded colours: `src/components/ui/wordmark.module.css:18` (`#2c333d`), `home.module.css:32`
  (`#000` in a mask, harmless).
- Three h1 steps (hero 96 / 68 / 46) are three different tokens (`--text-hero`, an unnamed
  clamp, `--text-3xl`); name them (`--text-h1-hero|page|tool`) when `PageHeader` lands.
- Two primary-button looks (dark and blue accent) with no documented rule (`/contribuir`,
  `/empezar` CTA, 404 use blue).
- Native controls without styles: `input[type=file]` (`encaje.module.css:18`).
