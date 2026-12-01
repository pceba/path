---
slug: launch-scope-and-trust
model: deepseek-v4-pro
reviewer: agy
needs-decisions: [D1, D12, D13]
deps-approved: false
port: 5940
owned:
  - src/lib/seo/** # new
  - src/app/sitemap.ts
  - src/app/(public)/industrias/[slug]/page.tsx # metadata and status line only
  - src/app/(public)/industrias/[slug]/[seccion]/page.tsx # metadata only
  - src/components/marketing/LogoWall.tsx
  - src/components/marketing/logo-wall.module.css
  - src/components/marketing/logos.test.ts
  - src/components/ui/Footer.tsx
  - src/components/ui/site-data.ts # only the REPO_URL link
  - src/app/(public)/contribuir/page.tsx
  - src/components/practice/ChatPanel.tsx # AI label only
  - src/components/cv-review/CvReview.tsx # AI label only
  - e2e/launch-scope.spec.ts # new
  - e2e/contribuir.spec.ts
  - e2e/home-v7-sections.spec.ts
read-only:
  - content/catalog.ts
  - config/logos.yaml
  - docs/strategy/05-privacy-and-compliance.md
  - docs/strategy/16-open-decisions.md
---

# Launch scope and trust fixes

## Why

Indexing outline pages hurts trust and search quality; the logo wall implies partnerships that do
not exist; the footer and `/contribuir` promise a public GitHub repo that is going private; the AI
tools need the AI Act art. 50 label (`05` §7, §10; `13` §4; decisions D1, D12, D13).

## Do

1. **`src/lib/seo/indexing.ts`**: export `INDEXED_INDUSTRIES` (start with `["consultoria"]`) and
   `isIndexablePath(path: string): boolean` (non-industry public pages: true; industry pages:
   true only if the slug is in the list). Unit tests next to it (`*.test.ts`, Vitest).
2. `sitemap.ts`: drop paths for which `isIndexablePath` is false.
3. Industry hub and chapter `generateMetadata`: add `robots: { index: false, follow: true }` when
   `isIndexablePath` is false. The global `NEXT_PUBLIC_INDEXABLE` gate stays as it is.
4. Industry hub of a non-indexed industry (D1 = b): show one line under the header, exact copy:
   «Guía en preparación: estos capítulos aún no tienen revisión profesional.» Reuse an existing
   text style from the hub; no new component.
5. **Logo wall (D13 = a)**: render firm **names as text** grouped by industry under the heading
   «Empresas de cada industria»; no images; keep reduced-motion and keyboard behaviour; update
   `logos.test.ts`. Keep `config/logos.yaml` as the data source (read-only).
6. **Footer**: replace the sentence that starts «Path es código abierto…» with «Path es una guía
   gratuita hecha desde España. Cada dato lleva su fuente.» and remove the «Código en GitHub»
   link (and `REPO_URL` if unused).
7. **`/contribuir`**: remove «código abierto» from the lead and the paragraph that says the process
   is public on GitHub; the contact channel becomes the address from D12, read from
   `process.env.NEXT_PUBLIC_CONTACT_EMAIL`; if unset, show «Escríbenos desde la página de contacto
   que publicaremos en el lanzamiento.» (no address invented).
8. **AI label** in Práctica con IA (chat panel) and Revisar CV (result area), exact copy:
   «Estás hablando con una IA: responde el modelo de tu proveedor con tu clave. Puede equivocarse;
   contrasta lo importante.» Visible without scrolling on 375 px when the tool is in use.
9. Specs in `e2e/launch-scope.spec.ts` (port 5940): sitemap excludes a non-indexed industry; a
   non-indexed chapter has `noindex` meta; the hub status line shows; the logo wall has no `img`;
   the footer has no GitHub link; the AI label is visible in both tools. Update the two existing
   specs that assert old copy.

## Do not

- Change catalogue statuses, guide text, or the global indexing switch.
- Add a «Pronto» badge anywhere else.

## Done when

- All new and updated specs pass on desktop and mobile-375 with axe clean.
- `npm run build` lists the sitemap without non-indexed industry pages.

## Checks

```powershell
npm run typecheck; npm run lint; npx prettier --check .; npm test
npm run build; npx next start -p 5940
$env:BASE_URL="http://localhost:5940"; npx playwright test e2e/launch-scope.spec.ts e2e/contribuir.spec.ts e2e/home-v7-sections.spec.ts
node scripts/agent/check-ownership.mjs docs/strategy/17-agent-briefs/03-launch-scope-and-trust.md
```

## Stop and ask if

- D1, D12 or D13 is still _pending_ (use the recommended option only if Pablo wrote "go with the
  recommendations").
- A spec you do not own fails because of these copy changes (list it in the handover).
