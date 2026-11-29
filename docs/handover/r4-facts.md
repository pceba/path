# R4 handover: facts and rules pass

- Report: `docs/audit/facts.md` (traced / fixed / requests).
- Fixed: big-law compare `perfil` no longer says "penúltimo o último curso"; tracker mockup uses
  relative, clearly fictional deadlines instead of calendar dates.
- Everything else in owned UI data traced to `content/` sources, no change needed.
- Requests outside my files: (1) `/ofertas` copy "cada día" needs a check against the collector
  schedule; (2) content owner: year-of-degree wording in `big-law/proceso.mdx`, `empresas.mdx` and
  the Alantra row of `content/calendario/programas.yaml` should read as firm eligibility only.
- Not done: no e2e expectation changed (none referenced the old strings).
