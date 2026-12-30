# src/components/home

The home page (`src/app/(public)/page.tsx`), decided in `docs/decisions.md` 016: one route from the
Madrid towers to the library.

| Piece                            | Use                                                                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Hero` (+ `HeroHeadline`)        | "Tu carrera en … empieza aquí" with a rotating industry (pauses on hover, still under reduced motion), one line, two actions and the towers. No figures here |
| `sectors.ts`                     | The order of the industries on the home and how each one reads inside the headline. A new industry works without touching it                                 |
| `SectorsSection`                 | One photo strip per industry. `--open` (0 or 1) drives everything; keyboard and mouse open strips, touch does not                                            |
| `StagesSection` (+ `StageQuiz`)  | Understand, prepare, apply: links to the tools and something to look at or try in each stage                                                                 |
| `PromisesSection`                | The four things a visitor can count on. Each one must be true on the site today                                                                              |
| `RouteTrail` (+ `trail-path.ts`) | The dotted route behind stages and promises. It measures `[data-trail-start]` and `[data-stop]`, so it follows the content at any width                      |
| `ClosingScene`                   | The library, the end of the route and the two first steps                                                                                                    |
| `industries/notes.ts`            | One photo and note per industry, used across the site                                                                                                        |

The moving wall of logos is `src/components/marketing/LogoWall.tsx`. The home is a wide page
(`data-page-width="wide"`), so the header lines up with the hero.

## Previous home, not used by the site

`HeroShowcase`, `hero-showcase*`, `HomeBackdrop`, `RouteSection`, `tools/`, the rest of `industries/`
and `src/components/marketing/Bands.tsx` belong to the previous home. `/dev/home-v7` still shows some
of them. They wait for Pablo's yes to be deleted.
