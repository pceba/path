# src/components/industries/hub

**Owner:** the industry hub stream (nav Phase 1, session H)

Bands 3 to 5 of the industry hub template. `HubCompanies` shows the industry's firms, each linked to
its profile (`src/lib/companies/data.ts`). `tools.ts` builds the shared-tool links for one industry
(`?industria=<slug>`; Ofertas takes the engine's own industry name) and `HubTools` renders them.
`hub.module.css` also styles the closing exercise band, written in the page itself. Names come from
the naming table in `docs/design/product-map-neon.md` §6.

Only the owning stream edits this folder. Anything else is a request in the PR description. See `docs/ownership.md`.
