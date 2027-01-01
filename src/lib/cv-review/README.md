# src/lib/cv-review

**Owner:** wave 6 stream F3 (CV review with your key). Pure TypeScript, unit-tested; no React.

- `engine.ts`: reads a CV into sections with the Rust engine (`cw_wasm.cv_sections`), in the tab.
- `sections.ts`, `redact.ts`: section types and the "quitar datos personales" pass (placeholders such as `[email]`).
- `industries.ts`, `prompts/review.v2.ts`, `payload.ts`: the prompt and the exact text that is sent (the UI previews `userText`).
- `review.ts`: validates the model's JSON (`parseReview`); guide links are slugs from the page list we offered, never URLs.
- `saved.ts`: optional local history of the feedback only (`path.cvreview.v2`, with automatic migration from `path.cvreview.v1`), parsed and validated on read.

The key and the provider call come from `src/lib/byok/` (F4 owns it; import only).
