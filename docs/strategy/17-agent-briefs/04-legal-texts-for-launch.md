---
slug: legal-texts-for-launch
model: agy # Spanish legal prose; DeepSeek reviewer for consistency
reviewer: reviewer subagent + Pablo (+ lawyer before launch)
needs-decisions: [D4, D12, D16]
deps-approved: false
port: 5950
owned:
  - content/legal/**
  - src/app/(public)/legal/**
  - public/.well-known/security.txt # new
  - e2e/legal.spec.ts
read-only:
  - docs/strategy/05-privacy-and-compliance.md
  - docs/strategy/08-legal-and-company.md
  - docs/strategy/16-open-decisions.md
  - supabase/migrations/**
---

# Legal texts ready for a public launch (draft for lawyer review)

## Why

The live texts contain `{{CONTROLLER_NAME}}` / `{{CONTROLLER_ID}}` placeholders, describe a
non-profit natural person, and miss GitHub as a processor; there is no accessibility statement
and no `security.txt` (`05` §1, §5, §9, §11).

## Inputs Pablo provides (never invent them)

- Controller name, NIF, contact address for the legal notice (D4), and the public contact email
  (D12). Put them in `content/legal/controller.ts` as constants; until Pablo fills them, keep the
  placeholders.

## Do

1. **Privacy policy**: controller from `controller.ts`; one section per processing activity with
   purpose, legal basis and retention, matching the table in `05` §2 (only activities that exist
   today, plus "Comunicaciones con nosotros"); processors: Supabase, Vercel, Resend, **GitHub
   (Microsoft) for the alert job**, with the transfer mechanism marked «[pendiente de revisión
   legal]» where unknown; minors section (16+, why, no contact with adults); AI section (BYOK:
   the provider is chosen by the user; AI Act transparency; for Gemini, recommend a paid key per
   D16); rights and AEPD complaint; inactive accounts deleted after 24 months (as a commitment
   from launch).
2. **Legal notice**: identity, contact email for users and authorities (DSA art. 11-12 ready),
   purpose of the site; remove "sin ánimo de lucro".
3. **Terms**: what Path is and is not; BYOK responsibility; acceptable use; sponsored content will
   always be labelled and never influence guides (short version of `11` §3); limitation of
   liability "en la medida permitida por la ley".
4. **New page `/legal/accesibilidad`**: accessibility statement (target WCAG 2.2 AA, known
   limitation from decision 011 if it still applies, contact to report barriers, date).
5. **`public/.well-known/security.txt`**: `Contact:` the D12 email, `Expires:` one year ahead,
   `Preferred-Languages: es, en`, `Policy:` link to a short section in the legal notice.
6. Bump `LEGAL_VERSIONS` (in `src/app/(public)/legal/versions.ts`) for every text that changed.
7. Mark every sentence that needs a lawyer with «[pendiente de revisión legal]» in a code comment
   next to it, and list them in the handover.
8. Update `e2e/legal.spec.ts`: each page renders, has an H1, no `{{` in the output **when the
   env var `LAUNCH_CHECK=1` is set** (so CI stays green until Pablo fills the inputs), and the
   accessibility page is linked from the footer's legal column (request the footer change in the
   handover if you do not own it).

## Do not

- Invent identity data, addresses, transfer mechanisms or legal citations.
- Promise anything the product does not do.

## Done when

- The four texts and the accessibility page render at 1280 and 375 px; axe clean.
- `LAUNCH_CHECK=1` makes the spec fail while placeholders remain, and pass once filled.
- The handover lists every «[pendiente de revisión legal]» point for the lawyer session.

## Checks

```powershell
npm run typecheck; npm run lint; npx prettier --check .; npm test
npm run build; npx next start -p 5950
$env:BASE_URL="http://localhost:5950"; npx playwright test e2e/legal.spec.ts
node scripts/agent/check-ownership.mjs docs/strategy/17-agent-briefs/04-legal-texts-for-launch.md
```

## Stop and ask if

- A text would need to describe a processing activity that does not exist yet.
- D4 or D12 is still pending (write the texts with placeholders and stop before step 5).
