# F3 handover: `/cv`, CV review with your key (BYOK)

Branch `claude/w6-f3-cv-aa101f` (from main `d1f9aeb`, not pushed). 2026-11-29.

## What it does

- Read the CV in the tab (PDF/DOCX/TXT or pasted text) with the new WASM export `cv_sections` (`cw-cv::cv_sections`: education, experience, skills, languages, other; ES/EN headings, tests on the fictional fixture). The WASM glue is `import()`ed only after a file is chosen.
- One industry (six chips), the user's key/provider from `src/lib/byok/` (own `KeyBox`, Segmented), then **exact preview** of the text that leaves (`payload.ts`), "quitar datos personales" (default on: name, email, phone, links, address, ID → `[email]`…, counts shown), destination host + model, **Cancelar**.
- Result: one card per section (level always in words, concrete fixes, guide link), next steps. Guide links are slugs from the page list given to the model, never URLs; unknown slugs are dropped. Non-JSON replies show as plain text.
- Optional local copy `path.cvreview.v1` (feedback only; never CV or key), parsed/validated on read.

## Files

`src/lib/cv-review/` (prompt `prompts/review.v1.ts`, `redact`, `payload`, `review`, `saved`, 28 unit tests), `src/components/cv-review/`, `src/app/(public)/cv/`, `crates/cw-cv`, `crates/cw-wasm`, `src/lib/wasm/` (rebuilt, 842 KB gz), `e2e/cv.spec.ts` (28 tests, mocked provider, axe light/dark, CSP, no own-origin writes).

## Outside owned files (please keep)

- `next.config.mjs`: `/cv` gets the `wasm-unsafe-eval` CSP (like `/encaje` and `/`), and is excluded from the catch-all source. Without it the engine cannot compile in production.

## Requests

- **Nav entry**: label "Revisar CV", href `/cv`, group TOOLS (next to Encaje) and a palette entry; footer "Herramientas".
- **`scripts/bundle-budget.mjs` is order-dependent**: the loop that adds "chunks that import the WASM glue" grows the set while iterating, so a hash change can flag `/` and `/ofertas` (it does on this branch; main passes by luck). Fix: iterate over a snapshot (`const glue = [...wasmChunks]`, test against `glue`). With that, 31 routes OK, `/cv` 171.9 kB.
- F2/F4: nothing needed. `cvKind` is re-implemented in `sections.ts` (`cvFileKind`) so `/cv` does not pull `match/engine.ts`.

## Not done / caveats

- Not tried against a real provider (no keys). Prompt gives general sector expectations only: the guides say almost nothing about CVs (`/preparacion/cv-y-carta` has no content yet), so no firm-specific claims are made.
- Redaction is heuristic (a surname in free text or a street without a number can slip through): the UI says to read the preview.
- Windows wasm build: `RUSTUP_TOOLCHAIN=stable-x86_64-pc-windows-gnu` + WinLibs on PATH before `sh crates/cw-wasm/build.sh`.
