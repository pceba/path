# Handover: advance 1, Q (question bank)

Branch `claude/adv1-q-question-bank-b1942b`, not pushed, no PR. Page `/preparacion/preguntas`.

- 19 questions: 4 cases (opening of each practice demo, invented), 8 techniques and 7 behavioural
  (topics named in the practice prompts, put as questions). No model answers: «Qué cubre una buena
  respuesta» is the 4-criterion rubric from `modes.ts`. `questions.test.ts` fails if a question stops
  matching its demo or prompt.
- Filters are links and a GET form: `?industria=&tipo=<caso|tecnica|comportamiento>&q=`, accent and
  case insensitive, unknown values ignored, works with JS off. Cases follow the practice guide's
  industry, techniques go to banca de inversión and private equity (the prompt names both),
  behavioural fit any industry. Industries with none of their own (IA, Data science, Big Law,
  Emprendimiento) get a notice; an empty combination gets an empty state with links.
- Print: the page under `@media print` (shell, filters, next-step band, practice links hidden; one block
  per question; rubric as tick boxes plus a «/ 5» blank, scale from the feedback prompt).
- Specs: `e2e/preguntas.spec.ts` on 5910, desktop and mobile-375, axe, no x-scroll, print emulation.

**Request (file I do not own):** `src/components/practice/PracticeApp.tsx` should read `?modo=<ModeId>`
as the initial `mode`. The bank already links `/preparacion/practica-ia?modo=tecnicas`; today the
param is ignored. A single question cannot be preselected: the interviewer writes its own.

Gotcha: run `npm run typecheck` once after `npm ci` (generates image module types) before building.
