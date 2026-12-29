# src/components/cv-review

**Owner:** wave 6 stream F3, restyled in Phase 3 (P3). UI for `/preparacion/cv/revisar` (`src/app/(public)/preparacion/cv/revisar/`; `/cv` redirects there): `CvReview`
(flow and state), `KeyStep` from `src/components/byok` (provider, key, model), `ReviewResult` (next steps first, then one
hairline row per section). The four steps use `src/components/tool-steps`. Composes the U1
primitives; tokens only. Logic lives in `src/lib/cv-review/`.
