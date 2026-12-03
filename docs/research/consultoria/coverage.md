# Coverage matrix: Consultoría en España

Readiness report mapping the 100 student questions (`docs/research/consultoria/questions.md`) to verified claims in `content/industrias/consultoria/claims.yaml`, cached `meta.ts` sources, ready-to-append cached sources, and remaining gaps.

**Current ledger state:** `70` verbatim-verified claims in `content/industrias/consultoria/claims.yaml` (`61` Tier 1, `9` Tier 2; `0` errors in `check-claims.mjs --strict-count`). Extracted from `15` of the `18` cached `meta.ts` sources (`#5`–`#15`, `#18`–`#20`, `#22`); cached `meta.ts` sources `#2`, `#3`, and `#4` remain queued for a follow-up extraction pass.

---

## 1. Verified claims & chapter-by-chapter readiness matrix

| Chapter         | Questions        | Verified Claims (`claims.yaml`) | Cached `meta.ts` Sources Used                       | Expected «No publicado» / `kind: experience`                                                                | Readiness & Primary Gaps                                                                                                                                                                                                       |
| --------------- | ---------------- | ------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `como-funciona` | `CF-01`..`CF-10` | **3**                           | `#6`, `#8`, `#10`                                   | `CF-03` (internal up-or-out % rates), `CF-04` (internal staffing mechanics), `CF-05` (firm billing rates)   | Append cached `aecconsultoras.com/` for 2025 Spain sector turnover (`23.635 M EUR`), headcount (`298k`), and `72%` junior first-job share (`CF-05`, `CF-07`). Need BOE XIX Convenio PDF (`CF-08`) and `#4` extraction.         |
| `subsectores`   | `SS-01`..`SS-10` | **8**                           | `#6`, `#7`, `#9`, `#10`, `#11`, `#12`, `#13`, `#22` | `SS-04` (day-to-day feel), `SS-09` (informal exit patterns)                                                 | Good Big 4, Capgemini, Accenture, Oliver Wyman, and BCG X/Platinion coverage. Corroborate Tier 2 strategy firms (Kearney, Roland Berger, Strategy&) and append `aecconsultoras.com/` for IT/consulting weight (`SS-03`).       |
| `empresas`      | `EM-01`..`EM-10` | **20**                          | `#5`–`#14`, `#22`                                   | `EM-09` (practical heuristics)                                                                              | Confirmed Spain offices for Bain (Madrid), BCG (Madrid/BCN), KPMG (Madrid/BCN/20 offices), EY (15 offices), Oliver Wyman (Madrid/BCN). Still need McKinsey/PwC (`manual`), Bain BCN, Deloitte/Accenture/Capgemini addresses.   |
| `perfiles`      | `PF-01`..`PF-10` | **11**                          | `#5`–`#7`, `#11`, `#12`, `#15`, `#19`, `#22`        | `PF-06` (CV weighting nuances), `PF-08` (compensation strategies), `PF-10` (career timing advice)           | Strong coverage of degree backgrounds, STEM focus, FP/university tracks, and competencies. Still need Spanish university/BOE internship framework rules (`PF-04`, `PF-05`) and `#3`/`#4` extraction.                           |
| `el-trabajo`    | `TR-01`..`TR-10` | **6**                           | `#6`, `#7`, `#10`, `#11`, `#12`                     | `TR-01`, `TR-02`, `TR-04`..`TR-10` (weekly hours, bench, travel, evaluations, exits)                        | Covers Big 4 busy season (Jan–Apr), remote internships (Capgemini), mentoring/onboarding (Deloitte, EY), and training/certifications (Accenture). Illustrative week remains `kind: experience`; BOE covers telework (`TR-03`). |
| `sueldos`       | `SU-01`..`SU-10` | **0**                           | _(none)_                                            | `SU-04` (why firms don't publish), `SU-10` (firm-by-firm packages & exact bonuses)                          | **Primary gap.** No salary study or BOE pay table is cached/linked in `meta.ts` yet. Must source from Hays, Michael Page, Robert Walters salary guides and BOE XIX Convenio PDF (`L24`–`L27`). Never pair firm + pay figure.   |
| `proceso`       | `PR-01`..`PR-10` | **13**                          | `#15`, `#18`, `#19`, `#20`, `#22`                   | `PR-02` (CV conventions), `PR-09` (local interview language mix), `PR-10` (unpublished cooling-off windows) | Strong Bain (Sova/TestGorilla, 30–40 min, calculator/AI ban, 60d reply) and BCG (4-step process, year-round internship window, GenAI policy) coverage. Append `bain.com/careers/hiring-process/`; McKinsey `#21` is `manual`.  |
| `personas`      | `PE-01`..`PE-10` | **6**                           | `#5`, `#7`, `#15`, `#22`                            | `PE-01`, `PE-03`, `PE-04`, `PE-06`..`PE-10` (networking, referrals, cold messages, coffee chats)            | Factual anchors verified for Bain campus events, Capgemini (>100 centers, Women Talent Days), Oliver Wyman Mentorship Madrid, and BCG Strategy Cup. Extract `#2` (BCG Women's Boot Camp Spain) next.                           |
| `recursos`      | `RE-01`..`RE-10` | **3**                           | `#7`, `#18`, `#22`                                  | `RE-04`..`RE-10` (study plans, mental math drills, case partner etiquette)                                  | Covers Sova candidate prep hub, `OneDay@BCG` virtual experience, and Capgemini Webinar Elige Futuro. Extract `#4` (IE Career Guide) and add AEC/Hays/Michael Page/Robert Walters/BOE once cached.                              |
| `ejercicio`     | `EJ-01`..`EJ-10` | **0**                           | _(none)_                                            | `EJ-01`..`EJ-10` (pedagogical exercise design and rubric)                                                   | Not a factual source chapter. Once `aecconsultoras.com/` is added to `meta.ts`, cite AEC 2025 Spanish sector figures in case prompts or mark figures explicitly as illustrative.                                               |

---

## 2. Cached `meta.ts` sources status (`18` cached of `22`)

- **Extracted into `claims.yaml` (`15` sources, `70` claims):**
  - `#5` Bain Estudiantes (`3`), `#6` IE Business School Big 4 (`9`), `#7` Capgemini Elige Futuro (`7`), `#8` Bain Madrid (`4`), `#9` KPMG Oficinas (`5`), `#10` Deloitte Glow Up (`5`), `#11` EY España Newsroom (`5`), `#12` Accenture Prácticas (`4`), `#13` Oliver Wyman Madrid (`2`), `#14` Oliver Wyman Barcelona (`1`), `#15` Oliver Wyman Mentorship Spain (`6`), `#18` Bain Digital Assessment (`7`), `#19` BCG Interview Process (`3`), `#20` BCG Using AI (`2`), `#22` BCG Spain (`7`).
- **Cached in `.cache/claims/` and queued for next extraction pass (`3` sources):**
  - `#2` BCG Women's Boot Camp Spain (`bcg.com/press/...`), `#3` KPMG Estudiantes y recién graduados (`kpmg.com/es/es/carreras/...`), `#4` IE University Career Services consulting guide (`ieconnects.ie.edu/...`).
- **Not cached in `.cache/claims/` (`4` sources in `meta.ts`):**
  - `#1` Consultancy.eu (Tier 3 context only), `#16` PwC Excellence 2022 PDF (`manual`), `#17` McKinsey Business Analyst Intern (`manual`), `#21` McKinsey Interviewing (`manual`).

---

## 3. Extra substantive cached sources ready to append to `meta.ts`

Two substantive Tier 1 sources are already cached in `.cache/claims/` and ready to append to `content/industrias/consultoria/meta.ts` in the next `meta.ts` update:

1. **`https://aecconsultoras.com/`** (Asociación Española de Empresas de Consultoría, Tier 1):
   - Covers 2025 Spanish consulting sector figures (`23.635` millones de EUR, `+7,5%` growth, `1,40` PIB share, `7.121` millones de EUR in external sales, `298k` professionals with `+4,7%` growth, `6,1` of revenue invested in innovation, `72%` of junior hires as first job, and AEC representing `67%` of the Spanish IT sector), directly resolving `CF-05`, `CF-07`, `SS-03`, and `RE-03`.
2. **`https://www.bain.com/careers/hiring-process/`** (Bain & Company Hiring Process, Tier 1):
   - Documents Bain's general hiring workflow (application review, possible recruiter call, several rounds of interviews, case interview for consultant roles), objective scoring system for candidate feedback, and questionnaire/behavioral/challenge formats (`PR-01`, `PR-06`, `PR-07`).

---

## 4. Explicit `meta.ts` `todoVerify` & remaining gaps

1. **Salary tables & legal minimums (`sueldos`, `0` claims):**
   - `todoVerify` #2 remains open for pay ranges. Still need dated Spanish salary studies (Hays, Michael Page, Robert Walters specific guide URLs/PDFs) and the BOE **XIX Convenio Colectivo** PDF (`L24`, `manual` download/text extraction) for legal base salary tables, IPC clauses, and remote-work allowance (`CF-08`, `TR-03`, `SU-01`–`SU-10`). Never pair a firm name with a pay figure.
2. **Script-blocked / manual firm pages (`McKinsey` & `PwC`):**
   - `mckinsey.com` (`#17`, `#21`, Madrid Client Capabilities Hub, `L28`–`L30`) and `pwc.es` (`#16`, `L35`, `L43`) require manual browser text extraction into `.cache/claims/<sha256(url)>.txt`.
3. **Unconfirmed Madrid / Barcelona office addresses (`todoVerify` #3):**
   - Still unconfirmed in cached `meta.ts` sources: Bain Barcelona, Deloitte Madrid/Barcelona addresses, PwC Madrid/Barcelona (`manual`), Accenture Madrid/Barcelona addresses, and Capgemini Madrid/Barcelona addresses. Keep `null` («No confirmado oficialmente») until cited.
4. **BCG Casey & AI-assisted case interviews (`todoVerify` #4):**
   - Checked BCG pages (`#19`, `#20`) name neither Casey nor AI-assisted case interviews; keep unconfirmed unless an official BCG source states otherwise.
5. **Experience-only & unpublished topics (`kind: experience` / «La firma no lo publica»):**
   - Illustrative weekly hours, internal up-or-out promotion rates, staffing mechanics, firm billing rates, bench time, informal exit patterns, cooling-off periods, CV formatting heuristics, cold outreach, and exercise pedagogy remain `kind: experience` (attributed to professional reviewers) or explicitly marked unpublished.
