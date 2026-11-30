# Screenshots

Before and after the WS-UI redesign (2026-11-27). Pages: home, consulting, industry map, offers
(empty state: no database in local builds) and sign-in. Each at 375 px and 1280 px, light and dark,
full page, JPEG quality 70. Only fictional or public data appears.

Regenerate against a running build:

```powershell
npm run build
npm run start -- -p 3217
node e2e/capture-screenshots.mjs docs/screenshots/after http://localhost:3217
```

Pass a fourth argument to limit pages, e.g. `home,consultoria`.

## v2 (calm redesign + new IA, 2026-11-27)

`docs/screenshots/v2/`: home, industry map, consulting hub, `/industrias/consultoria/el-trabajo`,
`/preparacion` and `/recursos`, at 375 px and 1280 px, light, full page. The script prints each
page height. Regenerate with `node e2e/capture-screenshots.mjs docs/screenshots/v2 <baseURL>
home,industrias,consultoria,seccion,preparacion,recursos` (set `THEMES=light,dark` for both).

## v7 (visual foundation, 2026-11-30)

`docs/screenshots/v7/`: home, `/industrias/consultoria/el-trabajo` (a guide section), `/encaje`,
`/candidaturas` and `/ofertas` (empty state), at 375 px and 1280 px, light and dark, full page,
after palette C "Piedra y salvia", Newsreader + Source Sans 3, `--page-wide` and the page grain.
Regenerate with `THEMES=light,dark node e2e/capture-screenshots.mjs docs/screenshots/v7
<baseURL> home,seccion,encaje,candidaturas,ofertas`. The script now sets the stored theme, so
dark shots are really dark (before v7 they only emulated the OS scheme, which the site ignores).
