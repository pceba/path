# Facts and rules audit (R4)

Scope: numbers and claims in UI code (not MDX). Rules: six industries only, no degree-year
segmentation, no target universities, pay by level from named studies, no invented dates,
fictional mockup data. Date: 2026-11-29.

## P1

- **Fixed** `src/lib/compare/data.ts` (big-law `perfil`): said "penúltimo o último curso", which
  segments by degree year. Now states only who the practices are for and sends to each firm's page.
  The MDX (`content/industrias/big-law/proceso.mdx:5,28`, `empresas.mdx`) still uses the
  "penúltimo/último curso" wording from the firms' own pages. **Request for content owner:** keep it
  as the firm's eligibility, never as a path by year.
- **Fixed** `src/components/marketing/Mockups.tsx`: tracker mock showed calendar dates ("Cierra 14
  feb", "Jue 20 feb", "Responder antes del 1 mar") that read like real deadlines. Now relative
  ("Cierra en 2 semanas"). The window already says "Datos de ejemplo".
- **Unverified, not owned** `src/app/(public)/ofertas/page.tsx:11,34`: "recogidos cada día" /
  "Se actualizan cada día". No cron schedule was checked here; confirm against the collector workflow
  or soften to "se actualizan con regularidad".
- **Content** `content/calendario/programas.yaml` (Alantra row): "para penúltimo curso" is
  degree-year wording, same request as above.

## P2

- `Bands.tsx` "Anuncios y rastreadores: 0" is a fixed claim, consistent with rule 7; not counted
  from data. Keep it only while no analytics script exists.
- Quiz (`src/lib/quiz/questions.ts`): weights are qualitative tendencies, no facts, no pay or hours
  figures, no firm names. The "Londres" option names a city, not a firm. Traced: nothing to fix.

## Traced (no change)

| Surface                            | Result                                                                                                                                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/industrias` comparison, banca    | Entry (8-10 weeks, off-cycle, 1-year graduate), profile and languages (Rothschild), cities, pay 45–50K / 50–65K (Michael Page 2026) match `proceso`, `empresas`, `sueldos`. Pay is by level, never per firm. |
| `/industrias` comparison, big law  | Pay 18.276 / 46.026 / 71.026 € (Signium and UFV, 2025) matches `big-law/sueldos`; Uría 80-minute English test, cities Madrid, Barcelona, Bilbao, Valencia match `proceso` and `empresas`.                    |
| `/industrias` comparison, consult. | 8,5/10 (IE careers guide), up-or-out, McKinsey/BCG/Bain offices match `como-funciona`, `estrategia`. Pay left empty on purpose.                                                                              |
| Preparing industries               | All cells empty with a reason (test enforces).                                                                                                                                                               |
| Home logo wall                     | All 20 firms appear in `content/industrias/*`. No logos; "no afiliado" note present.                                                                                                                         |
| Home stats                         | Counted from the catalogue.                                                                                                                                                                                  |
| Mockups                            | Fictional: no firm names, profile "ADE / Excel, SQL", fit percentages are drawings.                                                                                                                          |
| Practice prompts and demos         | Prompts forbid real firm names, pay and market figures; demos use an invented bakery chain and numbers. Rubrics are generic.                                                                                 |
| `/calendario`                      | All `opens`/`closes` are null and every row has an official `source_url` checked 2026-11-28; no dates are invented.                                                                                          |
| Rules sweep                        | `git grep` over owned folders: no university names or rankings, no "target", no per-firm pay, no seventh industry.                                                                                           |
