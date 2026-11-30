# src/components/home

**Owner:** home v7 streams (H1: hero, background, route; H2: `industries/`, `tools/`). Wired into
`/` by the orchestrator (`src/app/(public)/page.tsx`); previewed on `/dev/home-v7` (dev only).

| Piece                     | Use                                                                                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Hero` (+ `HeroHeadline`) | The home h1 "Quiero centrar mi carrera en …" with a rotating industry (2.5 s, pauses on hover, focus and the "Pausar" control, off under reduced motion), the purpose lead and four entry tiles. |
| `HomeBackdrop`            | Wraps the hero: paper wash, grain and the route line motif (inline SVG, wide and phone versions).                                                                                                |
| `TonalBand`               | Full-bleed sunken band with feathered edges and grain, for one section between plain ones.                                                                                                       |
| `RouteSection`            | "De tu primer paso a tu primera candidatura": six stops on a line that draws on scroll (`view()` timeline; static without support or with reduced motion).                                       |

The hero and the route use the wide container (`--page-wide`, `--gutter-fluid`); put
`data-page-width="wide"` on the home so the header lines up with them.
