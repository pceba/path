---
slug: consulting-claims-ledger
model: agy (research) + deepseek-flash (extraction)
reviewer: check script + Pablo
needs-decisions: [D2]
deps-approved: false
port: none
owned:
  - docs/research/consultoria/** # new
  - content/industrias/consultoria/claims.yaml # new
  - content/industrias/consultoria/meta.ts # append to `sources` only; no prose edits
  - scripts/content/** # new
  - .gitignore # add `.cache/claims/` only
read-only:
  - content/industrias/consultoria/*.mdx
  - docs/strategy/07-content-system.md
  - docs/research/gemini-deep-research.md
  - docs/contributing-content.md
---

# Consulting claims ledger: research with traceability

## Why

The consulting guide becomes the launch guide. Before friends rewrite it, every fact it will state
needs a tier-1/2 source and a verbatim quote that a script can verify (`07` §1-§3). This is how
AI speeds research without inventing anything.

## Do

1. **Questions**: if `docs/research/consultoria/questions.md` exists (written by the friend
   writer), use it; otherwise draft 10 per chapter from the chapter outlines and mark the file
   «borrador: validar con Pablo».
2. **Leads** (`agy`, web search): `docs/research/consultoria/leads.md`, one row per candidate:
   URL, publisher, tier (`07` §1), which questions it may answer, why. Spain first. Never cite
   chatbots, forums, prep-company blogs or the Deep Research PDF as evidence (they can be leads).
3. **Fetch politely**: `scripts/content/fetch-page.mjs <url>` (Node built-ins only) saves the
   page's visible text to `.cache/claims/<hash>.txt` with the URL and date on the first line;
   one request per URL; respect `robots.txt` (skip and mark "manual" if disallowed); a 5-second
   pause between requests. The cache is git-ignored.
4. **Extract** (`deepseek-flash`): for each question, find sentences in the cached text that
   answer it; write `claims.yaml` entries in the format of `07` §2 with a **verbatim** quote (25
   words max). If a source is not yet in `meta.ts`, append it to `sources` (title, url,
   publisher, accessed) and use its index. Experience-type knowledge is not extracted here.
5. **Check script** `scripts/content/check-claims.mjs`: validates the schema; quote length;
   `kind: fact` only with tier 1-2 sources (tier stored in `leads.md` or a `tier` field); the
   quote appears verbatim in the cached text after normalising whitespace and quotes (not
   accents); `checked_at` is a valid date; every `source` index exists in `meta.ts`. Exit 1 on any
   failure. Node built-in tests in `scripts/content/*.test.mjs`.
6. **Coverage report** `docs/research/consultoria/coverage.md`: per chapter, questions answered,
   questions with no tier-1/2 source (these become «la firma no lo publica» or experience
   content), sources marked "manual".

## Do not

- Edit the MDX prose or invent claims, quotes, URLs or dates.
- Fetch more than 60 pages in total or any page behind a login.
- Cite any firm's pay; pay comes only from named studies, by level.

## Done when

- `claims.yaml` has 60+ entries across the ten chapters.
- `node scripts/content/check-claims.mjs content/industrias/consultoria/claims.yaml` passes.
- `coverage.md` lists the gaps the writers must handle.

## Checks

```powershell
node --test scripts/content/
node scripts/content/check-claims.mjs content/industrias/consultoria/claims.yaml
npx prettier --check .
node scripts/agent/check-ownership.mjs docs/strategy/17-agent-briefs/05-consulting-claims-ledger.md
```

## Stop and ask if

- A key firm's careers site blocks automated access (list it for a manual check by Pablo).
- Sources conflict on a fact (record both in `coverage.md`; do not pick one).
