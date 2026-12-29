# src/components/ui

**Owner:** WS-A Design system + shell (M1). Redesigned by WS-UI (2026-11-27).

Shared UI primitives. Read tokens only from `src/styles/tokens.css`; see every primitive live at
`/dev/ui`.

## Direction

v7 (2026-11-30): palette C "Piedra y salvia" (stone ground, ink text, one deep teal accent for
links and focus, a salvia fill for highlights) and the pair Newsreader (display) + Source Sans 3
(text). No mono in the UI: eyebrows, counters and chapter numbers are sentence case in the text
face with tabular figures; `--font-mono` is for `code` and `pre`. Fonts are self-hosted by
`next/font` at build time, so visitors never contact Google. Earlier direction ("precise tool",
P3) is in `docs/naming.md`.

## Theme

- Light only (v8): no dark mode, no theme toggle, one plain value per colour token.
- `.inverse` (global, in tokens.css) is an ink panel on the light page.
  Use it for one emphatic block per page (the consulting case, the home closing band).

## Page widths (v7, rolled out in Phase 3)

Phase 3 moves every inner page to `Page wide` so header, footer and page share one column; reading
text keeps its measure with `Prose` (66ch, about 68), wide is for layout. The table below is the
rule for anything still on the narrower columns. Width by page type, never by taste. `Page` sets the column; the header and footer follow it
(a wide page widens them through `data-page-width` and `:root:has()`, no JavaScript).

| Page type                     | `Page` prop | Max width              | Side gutter      | Routes                                                                                                   |
| ----------------------------- | ----------- | ---------------------- | ---------------- | -------------------------------------------------------------------------------------------------------- |
| Reading (guides, legal, hubs) | none        | `--page-max` (72 rem)  | `--gutter`       | `/industrias/*`, `/preparacion/*`, `/recursos`, `/legal/*`, `/contribuir`, `/entrar`, home (own `.wrap`) |
| Tool or listing               | `wide`      | `--page-wide` (90 rem) | `--gutter-fluid` | `/candidaturas`, `/encaje`, `/ofertas`, `/practica`, `/calendario`, `/semana`, `/cv`, `/cuenta`          |
| Form                          | `narrow`    | 40 rem                 | `--gutter`       | `/cuenta/alertas`, `/cuenta/bienvenida`                                                                  |

A tool whose widget still caps itself (the `/encaje` steps, the `/cv` form) keeps that inner
measure until its page is redesigned (home v7 plan, Phase 3); the wide column is the frame it
grows into.

## Pieces

| Component                                                                                                             | Use                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `Shell`, `Page` (`narrow`)                                                                                            | Skip link, header, main, footer; centred page column                                                                       |
| `Header`, `Footer`, `Wordmark`                                                                                        | Navigation (Popover API menu on phones), brand lockup (compass rose + "Path")                                              |
| `Heading`, `Kicker`, `Text`, `Prose`                                                                                  | Type scale; `Prose` keeps text at a readable measure, widgets go wide                                                      |
| `Button`, `ButtonLink` (`primary`/`accent`/`secondary`/`ghost`/`danger`, `arrow`)                                     | Actions; use `accent` once per view                                                                                        |
| `Card`, `Tag`, `Callout`, `Stat`                                                                                      | Content blocks                                                                                                             |
| `Accordion`, `Tabs`, `Timeline`                                                                                       | Disclosure, tabbed panels (deep-link a tab with `#<id>`), ordered steps                                                    |
| `Cite`, `SourceList`, `ReviewedBy`                                                                                    | Sources and review dates (AGENTS.md rule 8)                                                                                |
| `Dialog`, `Toast` (`toast()` + `Toaster`), `Reveal`/`useReveal`, `WindowFrame`, `Eyebrow`, `ToolIcon`, `Announcement` | P3: native `<dialog>` modal, provider-free toasts, scroll reveal (off under reduced motion), product window, eyebrow label |
| `Field`, `Input`, `Checkbox`, `Fieldset`, `Notice`, `Panel`                                                           | Forms (account pages)                                                                                                      |

## Presentation v9 (blocks)

How a page is laid out since v9 (`docs/decisions.md` 013). Three pieces, always in this order:

- `KeyFacts`: the three or four figures to know first, each with an icon and its source.
- `Block` (inside `BlockLayout` when there is an aside): one idea per surface, with an icon, a title,
  an optional note and an optional action. Never a block inside a block.
- `SceneCards` (`src/components/art`): the overview of a section. The grid keeps its rows full, so
  five cards make two plus three; do not hand-write another grid of links.

A list of things is a list of cards with fixed zones (what, facts, actions), and the actions of a row
line up at the foot. When a firm is named, show `CompanyLogo` and link its profile.

## U1 primitives (wave 5)

One line each: purpose, props, when **not** to use it. Every one is on `/dev/ui` (on the page and on the ink panel).

| Component                                               | Purpose, props, when not to use                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PageHeader`                                            | The only page h1 and the standard top of an inner page. `size` by page type, never by taste: `hero` (96 px: landings `/`, `/industrias`) / `page` (68: reading pages, i.e. a guide, `preparacion/[guia]`, legal) / `tool` (46: everything you operate or browse: tools, listings `/ofertas` `/recursos` `/preparacion` `/calendario`, account, 404); `eyebrow` (the section, drawn with the route mark), `lead` (60ch), `actions`, `aside` (right slot from 64 rem; `asidePhone="show"` keeps it on phones), `align`, `titleId`. Not for section headings (`Heading`) |
| `RouteDivider`                                          | The dotted route line with one stop, as a section break. `tone` quiet/accent (accent once per page), `dot` start/end, `space` section/none, `inset`. Decorative (`aria-hidden`): put the real heading after it. Not a table or list separator (`border`)                                                                                                                                                                                                                                                                                                              |
| `Chip`                                                  | Filter pill. `pressed`, `count`, `onClick` (button, `aria-pressed`) or `href` (link, `aria-current`, works without JS). Not for navigation (`Tabs`) or one-of-few modes (`Segmented`)                                                                                                                                                                                                                                                                                                                                                                                 |
| `FilterBar`, `FilterGroup`, `SearchField`, `SortSelect` | Filter toolbar: `search`, `sort` and `extras` slots always visible, chip groups behind a "Filtros" disclosure in containers under 40 rem (container query). `activeCount`, `landmark` (`navigation` for link chips). Not for form fields (`Field`)                                                                                                                                                                                                                                                                                                                    |
| `useFilterParams`                                       | Hook: filter state in the URL (`get`, `set` via `history.replaceState`: no navigation, no scroll jump). The caller must sit in `<Suspense>` with the unfiltered view as fallback                                                                                                                                                                                                                                                                                                                                                                                      |
| `Tag`                                                   | Label. `tone` neutral/accent/success/warning/danger/muted, `variant` outline/mono/solid. Not clickable (use `Chip`)                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `Card`                                                  | `variant` default/link/stat/tool/posting/resource; slots `eyebrow`, `action`, `icon`, `value`, `meta`, `footer`. Not nested, not a form (`Panel`)                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `EmptyState`                                            | Dashed "nothing yet" box: `title`, text, `icon`, `action`, `compact`, `live`. Not for errors (`Notice`)                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `Skeleton`                                              | Loading placeholder: `lines` or `width`/`height`; shimmer off under reduced motion. Announce on the wrapper (`role="status"`)                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `StatBar`, `Progress`                                   | Row of small figures (`items`); progress `bar`/`ring` with a required `label`. One big sourced figure is `Stat`                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `Segmented`                                             | Radio group for 2 to 4 modes: `label`, `options`, `value`, `onChange`, arrow keys. Not for combinable filters (`Chip`)                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `Kbd`, `Tooltip`                                        | Keycap; hover/focus hint (`content`, Escape closes, `aria-describedby`). Never put essential info in a tooltip (touch)                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `Sheet`                                                 | `Dialog` that is a bottom sheet under 40 rem and a centred dialog above: `open`, `onClose`, `title`. Not for the main task of a page                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `Input type="file"`                                     | Styled native file chooser (in `form.module.css`); `Input` accepts `ref`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

## How to build an inner page

The recipe every page follows, so the site reads as one product. Reference: the v8 home.

1. **Frame.** `<Page wide>` (the shell's header and footer widen to match). Pages inside the
   public layout already get `Shell`.
2. **Top.** One `PageHeader`: `eyebrow` names the section ("Herramientas", "Industrias",
   "Preparación"), the title is a short noun phrase or a promise (Newsreader), `lead` is one or
   two sentences, `actions` holds the one thing to do next (a single `accent` button). Put art, a
   photo or one `Stat` in `aside` if it earns its place. Size: `hero` landings, `page` reading,
   `tool` everything else.
3. **Body.** Sections separated by space and, once or twice, a `RouteDivider`; section titles with
   `Heading` (Newsreader). Reading text in `Prose` (stays at its measure inside the wide column).
   Lists of things as hairline rows or `Card`s, steps as `Timeline`, modes as `Tabs` or
   `Segmented`, filters in one `FilterBar`, "nothing yet" as `EmptyState` with an `action`.
4. **Sources.** Facts cite a source: `Cite`, `SourceList`, `ReviewedBy`.
5. **Surfaces.** Hairlines over heavy borders, quiet fills, no shadows on resting cards; one
   `inverse` panel per page at most. Never restyle a primitive locally: ask for a prop here.
6. **Checks.** 375 px with no horizontal scroll, 44 px targets, AA contrast, keyboard path,
   motion off under `prefers-reduced-motion`, no layout shift.

```tsx
<Page wide>
  <PageHeader
    size="tool"
    eyebrow="Herramientas"
    title="Revisa tu CV"
    lead="Comentarios sección a sección, con tu propia clave. Tu CV no sale del navegador."
    actions={
      <ButtonLink href="#empezar" variant="accent">
        Empezar
      </ButtonLink>
    }
  />
  <RouteDivider />
  <section aria-labelledby="como">
    <Heading level="h2" id="como">
      Cómo funciona
    </Heading>
    <Timeline steps={[{ label: "Paso 1", title: "Sube tu CV" }]} />
  </section>
</Page>
```

Logo (v8): the compass rose with a teal north arm plus "Path" in Newsreader 500. `rose.tsx` holds
the geometry and the only logo hex values (shared by `PathSymbol`, `og-template.tsx` and
`og-light.tsx`); `PathSymbol` / `Wordmark` take `variant="inverse"` for the ink panel and teal
surfaces. Master drawing: `docs/design/v8-logo-compass.svg`. The wordmark reads `SITE.name`; when
the project gets its real name, change `src/lib/site.ts`, the favicon files if the mark changes,
and regenerate `og-fonts/newsreader-500-path.woff` (Google Fonts API, `text=` the new letters).

Only the owning stream edits this folder. Anything else is a request in the PR description. See `docs/ownership.md`.
