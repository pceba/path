# Copy pass v6 (wave 5b, I6)

Date: 2026-11-29. Scope: UI copy in `src/components/{account,calendar,compare,postings,match,practice,onboarding}/`
and their page shells. Done in the orchestrator session (not a worktree).

## Changed

| Where                                                               | Before                                                       | After / why                                                                                                                    |
| ------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `/cuenta` "Eliminar mi cuenta"                                      | cuenta, perfil, consentimientos, elementos guardados         | adds "las candidaturas sincronizadas y tus avisos de ofertas" (both `on delete cascade`, R2 P2)                                |
| `/ofertas` description and lead                                     | "recogidos cada día" / "Se actualizan cada día"              | "una vez al día": `postings.yml` cron is `17 5 * * *`, but GitHub runs it hours late (14:11, 15:04 UTC seen)                   |
| `/ofertas` empty state                                              | "se rellena sola cada mañana"                                | "una vez al día" (the run is not reliably in the morning, R4)                                                                  |
| Add-to-tracker failure toast (`/ofertas`, `/encaje`, `/calendario`) | three different wordings, no next step                       | one wording with the fix: "No la hemos añadido: tu navegador no deja guardar datos. Prueba en una ventana normal, no privada." |
| `/practica` unknown provider error                                  | "Algo falló al hablar con el proveedor. Inténtalo de nuevo." | "No nos ha llegado respuesta del proveedor. Revisa tu conexión y vuelve a enviar." (what happened + what to do)                |
| `/calendario` empty timeline                                        | ends at "aparecerán aquí en la línea de tiempo"              | adds the next step: add the programmes below to candidaturas                                                                   |

A pattern sweep (usted, "por favor", "lo sentimos", exclamations, hype words, "algo salió mal")
found nothing else in scope: the tools already use tú and direct sentences.

## Degree-year wording in `content/` (report only, for the content owner)

Rule: Path never segments users by year of degree. Quoting a named firm's own eligibility, with a
citation, is fine; a general claim is not.

- **Rephrase**: `content/industrias/big-law/proceso.mdx:5` "Los despachos abren prácticas … desde el
  penúltimo o el último año" generalises from two cited firms to all firms. Attribute it to them
  ("Uría y Cuatrecasas abren …") or drop the year.
- OK (firm-specific, cited): `big-law/proceso.mdx:28`, `big-law/empresas.mdx:7,13`,
  `banca-de-inversion/empresas.mdx:5`, `consultoria/personas.mdx:22,25`, `catalog.ts:655`,
  `calendario/programas.yaml:67,91`.
- Not about degree year: `banca-de-inversion/el-trabajo.mdx:3` (first-year analyst),
  `banca-de-inversion/{empresas.mdx:11,meta.ts:33}` ("decimocuarto año" of a ranking).

## For I7 / later

- The collector is scheduled at 05:17 UTC and alerts at 06:17 UTC, but scheduled runs start hours
  late, so alerts can run before that day's postings. Consider triggering alerts from the postings
  workflow (`workflow_run`) instead of a second cron.
