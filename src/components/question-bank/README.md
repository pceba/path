# src/components/question-bank

**Owner:** advance 1, session Q. The `/preparacion/preguntas` page: a bank of the questions the
Práctica con IA interviewers ask, each with the rubric criteria that score an answer.

- `QuestionBank.tsx` (server): breadcrumbs, header, filters, list. Filters are `Chip` links and a
  GET form (`?industria=&tipo=&q=`), so the URL is the state and it works without JavaScript.
- `QuestionBlock.tsx`: one question, its rubric and its actions (rehearse alone, «Practicar con IA»).
  Each card spans two subgrid rows, so the actions of a row line up.
- `PrintButton.tsx` (client): `window.print()`. The print view is the page itself, cleaned by
  `@media print` in `question-bank.module.css` (no shell, one block per question, rubric as a
  checklist with a 1 to 5 blank per criterion).
- Data and filtering live in `src/lib/question-bank/`. The bank adds no claims: every question is
  the opening of a practice demo or a topic named in a practice prompt, and `questions.test.ts`
  checks that it still is.
