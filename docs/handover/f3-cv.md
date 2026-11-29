# F3 handover: `/cv`, CV review with your key (BYOK)

Branch `claude/w6-f3-cv-aa101f` (from `d1f9aeb`, not pushed), 2026-11-29. Not tried against a real provider.

- **Flow**: CV read in the tab by new WASM `cv_sections` (education, experience, skills, languages, other; ES/EN headings; Rust tests on the fictional fixture; glue loaded only after a file is chosen) → one of six industries → own key via `src/lib/byok/` (own `KeyBox`) → exact preview of what leaves (`payload.ts`), "quitar datos personales" (default on, `[email]`-style placeholders), host + model, Cancelar → section cards with a level in words, fixes and guide links. Guide links are slugs from the page list given to the model, never URLs. Non-JSON replies show as text.
- **Storage**: only the optional feedback copy `path.cvreview.v1` (never the CV or the key), validated on read.
- **Files**: `src/lib/cv-review/` (28 unit tests), `src/components/cv-review/`, `src/app/(public)/cv/`, `crates/cw-cv`, `crates/cw-wasm`, `src/lib/wasm/` (rebuilt, 842 KB gz), `e2e/cv.spec.ts` (28 tests: mocked provider, axe light/dark, CSP, no own-origin writes).
- **Outside owned**: `next.config.mjs`: `/cv` gets the `wasm-unsafe-eval` CSP like `/encaje` (engine cannot compile otherwise) and leaves the catch-all source.
- **Nav entry**: "Revisar CV" → `/cv`, TOOLS next to Encaje, plus palette and footer.
- **Request**: `scripts/bundle-budget.mjs` is order-dependent (the glue-chunk loop grows its set while iterating), so chunk hashes can flag `/` and `/ofertas` (does on this branch). Iterate over a snapshot: `const glue = [...wasmChunks]`. With that: 31 routes OK, `/cv` 171.9 kB.
- **Caveats**: guides say little about CVs (`/preparacion/cv-y-carta` has no content), so the prompt gives general sector expectations only. Redaction is heuristic; the UI says to read the preview. Windows WASM build needs `RUSTUP_TOOLCHAIN=stable-x86_64-pc-windows-gnu` + WinLibs on PATH.
