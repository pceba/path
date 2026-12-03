# Coverage matrix: Consultoría en España

Readiness report mapping the 100 student questions (`docs/research/consultoria/questions.md`) to verified claims in `content/industrias/consultoria/claims.yaml`, cached `meta.ts` sources, and remaining gaps.

**Current ledger state:** `123` verbatim-verified claims in `content/industrias/consultoria/claims.yaml` (`114` Tier 1, `9` Tier 2; `0` errors in `check-claims.mjs --strict-count`). Extracted from `21` of the `24` cached `meta.ts` sources (`#5`-`#15`, `#18`-`#20`, `#22`-`#28`); cached `meta.ts` sources `#2`, `#3`, and `#4` remain queued for a follow-up extraction pass.

---

## 1. Verified claims & chapter-by-chapter readiness matrix

| Chapter         | Questions        | Verified Claims (`claims.yaml`) | Cached `meta.ts` Sources Used                                     | Expected «No publicado» / `kind: experience`                                                                | Readiness & Primary Gaps                                                                                                                                                                                                                                               |
| --------------- | ---------------- | ------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `como-funciona` | `CF-01`..`CF-10` | **12**                          | `#6`, `#8`, `#10`, `#23`, `#27`                                   | `CF-03` (internal up-or-out % rates), `CF-04` (internal staffing mechanics), `CF-05` (firm billing rates)   | **Ready for rewrite.** AEC 2025 sector totals (`23.635 M EUR`, `+7,5%`, `1,40%` PIB, `7.121 M EUR` exports, `298k` professionals) and BOE XIX Convenio scope, validity, probation, and Area 3 progression verified.                                                    |
| `subsectores`   | `SS-01`..`SS-10` | **13**                          | `#6`, `#7`, `#9`, `#10`, `#11`, `#12`, `#13`, `#22`, `#23`, `#27` | `SS-04` (day-to-day feel), `SS-09` (informal exit patterns)                                                 | **Ready for rewrite.** Big 4, Capgemini, Accenture, Oliver Wyman, BCG X/Platinion, AEC IT weight (`67%`) and innovation (`6,1%`), plus BOE Areas 3 (software/systems), 4 (Consultoría), and 5 (Ciberseguridad) verified.                                               |
| `empresas`      | `EM-01`..`EM-10` | **20**                          | `#5`-`#14`, `#22`                                                 | `EM-09` (practical heuristics)                                                                              | Confirmed Spain offices for Bain (Madrid), BCG (Madrid/BCN, >600 staff), KPMG (Madrid/BCN, 20 offices), EY (15 offices), Oliver Wyman (Madrid/BCN). Still need McKinsey/PwC (`manual`), Bain BCN, Deloitte/Accenture/Capgemini addresses.                              |
| `perfiles`      | `PF-01`..`PF-10` | **13**                          | `#5`-`#7`, `#11`, `#12`, `#15`, `#19`, `#22`, `#23`, `#26`        | `PF-06` (CV weighting nuances), `PF-08` (compensation strategies), `PF-10` (career timing advice)           | **Ready for rewrite.** Strong coverage of degree backgrounds, STEM focus, FP/university tracks, competencies (BCG, Bain, IE), and AEC `72%` first-job junior share. Spanish university internship BOE framework still open.                                            |
| `el-trabajo`    | `TR-01`..`TR-10` | **11**                          | `#6`, `#7`, `#10`, `#11`, `#12`, `#27`                            | `TR-01`, `TR-02`, `TR-04`..`TR-10` (weekly hours, bench, travel, evaluations, exits)                        | **Ready for rewrite.** Verified BOE statutory rules: `1.800h`/year max, August intensive schedule (`36h`/week max), `23` working days vacation, voluntary telework & digital disconnection, and `15` working days notice.                                              |
| `sueldos`       | `SU-01`..`SU-10` | **19**                          | `#27`, `#28`                                                      | `SU-04` (why firms don't publish), `SU-10` (firm-by-firm packages & exact bonuses)                          | **Statutory floor ready.** BOE XIX Convenio (`BOE-A-2025-7766` & `BOE-A-2026-9024`) verified: 2026-2027 tables for Areas 3, 4, 5, SMI `+80 EUR` clause, 14 pagas, telework allowance, dietas, mileage, IPC 2028 clause. Market guides (Hays/Page/Walters) remain open. |
| `proceso`       | `PR-01`..`PR-10` | **22**                          | `#15`, `#18`, `#19`, `#20`, `#22`, `#24`, `#25`, `#26`            | `PR-02` (CV conventions), `PR-09` (local interview language mix), `PR-10` (unpublished cooling-off windows) | **Ready for rewrite.** Full Bain hiring workflow, objective scoring, bias reduction, behavioral/case/take-home formats, Sova/TestGorilla rules, and BCG interview stages, year-round window, and GenAI policy. McKinsey `#21` is `manual`.                             |
| `personas`      | `PE-01`..`PE-10` | **6**                           | `#5`, `#7`, `#15`, `#22`                                          | `PE-01`, `PE-03`, `PE-04`, `PE-06`..`PE-10` (networking, referrals, cold messages, coffee chats)            | Factual anchors verified for Bain campus events, Capgemini (>100 centers, Women Talent Days), Oliver Wyman Mentorship Madrid, and BCG Strategy Cup. Queued `#2` (BCG Women's Boot Camp Spain) for follow-up pass.                                                      |
| `recursos`      | `RE-01`..`RE-10` | **7**                           | `#7`, `#18`, `#22`, `#23`, `#26`, `#27`, `#28`                    | `RE-04`..`RE-10` (study plans, mental math drills, case partner etiquette)                                  | **Ready for rewrite.** Covers Sova prep hub, Bain Digital & Case hubs, `OneDay@BCG`, Capgemini Webinar, AEC annual report, and official BOE texts (`BOE-A-2025-7766`, `BOE-A-2026-9024`). Queued `#4` (IE guide) for follow-up.                                        |
| `ejercicio`     | `EJ-01`..`EJ-10` | **0**                           | _(none)_                                                          | `EJ-01`..`EJ-10` (pedagogical exercise design and rubric)                                                   | Not a factual source chapter. Can reference verified AEC 2025 Spanish sector figures (`#23`) in case context or mark prompt figures explicitly as illustrative.                                                                                                        |

---

## 2. `meta.ts` sources status (`28` total; `24` cached, `21` extracted)

- **Extracted into `claims.yaml` (`21` sources, `123` claims):**
  - `#5` Bain Estudiantes (`3`), `#6` IE Business School Big 4 (`9`), `#7` Capgemini Elige Futuro (`7`), `#8` Bain Madrid (`4`), `#9` KPMG Oficinas (`5`), `#10` Deloitte Glow Up (`5`), `#11` EY España Newsroom (`5`), `#12` Accenture Prácticas (`4`), `#13` Oliver Wyman Madrid (`2`), `#14` Oliver Wyman Barcelona (`1`), `#15` Oliver Wyman Mentorship Spain (`6`), `#18` Bain Digital Assessment (`7`), `#19` BCG Interview Process (`3`), `#20` BCG Using AI (`2`), `#22` BCG Spain (`7`), `#23` AEC Datos sectoriales 2025 (`8`), `#24` Bain Hiring Process (`2`), `#25` Bain Interview Preparation (`1`), `#26` Bain Case Interview / Interviewing (`8`), `#27` BOE XIX Convenio Colectivo 2025-2027 (`20`), `#28` BOE Tablas Salariales 2026-2027 (`14`).
- **Cached in `.cache/claims/` and queued for follow-up extraction (`3` sources):**
  - `#2` BCG Women's Boot Camp Spain (`bcg.com/press/...`), `#3` KPMG Estudiantes y recién graduados (`kpmg.com/es/es/carreras/...`), `#4` IE University Career Services consulting guide (`ieconnects.ie.edu/...`).
- **Not cached in `.cache/claims/` (`4` sources in `meta.ts`):**
  - `#1` Consultancy.eu (Tier 3 context only), `#16` PwC Excellence 2022 PDF (`manual`), `#17` McKinsey Business Analyst Intern (`manual`), `#21` McKinsey Interviewing (`manual`).

---

## 3. BOE XIX Convenio area-number clarification (verified from `#27` & `#28`)

In the official XIX Convenio Colectivo (`BOE-A-2025-7766` Art. 15 and Anexo II; `BOE-A-2026-9024` Anexo I):

- **Área 3:** Desarrollo de software, Programación y Explotación de Sistemas (`E2`: 17.819,00 EUR in 2026 / 18.353,57 EUR in 2027; `A1`: 30.904,37 EUR / 31.831,50 EUR).
- **Área 4:** Consultoría (Consultoría de Negocio y Tecnológica) (`E2`: 18.210,40 EUR in 2026 / 18.756,71 EUR in 2027; `D1`: 20.686,62 / 21.307,22; `C1`: 28.970,97 / 29.840,10; `B1`: 30.853,02 / 31.778,61; `A1`: 31.021,24 / 31.951,88).
- **Área 5:** Ciberseguridad (nueva área funcional) (`E2`: 20.031,44 EUR in 2026 / 20.632,38 EUR in 2027; `A1`: 35.674,43 EUR / 36.744,66 EUR).

Never pair any firm name with any pay figure.

---

## 4. Explicit `meta.ts` `todoVerify` & remaining gaps

1. **Independent Spanish market salary guides (`sueldos`, partial gap):**
   - Statutory minimums (BOE XIX Convenio 2026-2027 tables, telework allowance, dietas, mileage, SMI `+80 EUR` guarantee, IPC 2028 clause) are fully verified (`19` claims).
   - Independent market salary studies (Hays, Michael Page, Robert Walters dated Spain editions) remain open for market-rate bands above statutory convenio minimums (`SU-01`, `SU-03`, `SU-06`, `SU-07`). Never pair a firm name with a pay figure.
2. **Script-blocked / manual firm pages (`McKinsey` & `PwC`):**
   - `mckinsey.com` (`#17`, `#21`) and `pwc.es` (`#16`) require manual browser text extraction into `.cache/claims/<sha256(url)>.txt`.
3. **Unconfirmed Madrid / Barcelona office addresses (`todoVerify` #4):**
   - Still unconfirmed in cached `meta.ts` sources: Bain Barcelona, Deloitte Madrid/Barcelona, PwC Barcelona, Accenture Madrid/Barcelona, and Capgemini Madrid/Barcelona. Keep `null` («No confirmado oficialmente») in `firms.ts` until cited.
4. **BCG Casey & AI-assisted case interviews (`todoVerify` #5):**
   - Checked BCG pages (`#19`, `#20`) name neither Casey nor AI-assisted case interviews; keep unconfirmed unless an official BCG source states otherwise.
5. **Experience-only & unpublished topics (`kind: experience` / «La firma no lo publica»):**
   - Illustrative weekly hours, internal up-or-out promotion rates, staffing mechanics, firm billing rates, bench time, informal exit patterns, cooling-off periods, CV formatting heuristics, cold outreach, and exercise pedagogy remain `kind: experience` (attributed to professional reviewers) or explicitly marked unpublished.
