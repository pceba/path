import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { openFilters } from "./helpers";

/**
 * R2: read-only checks against the production deployment. Runs only when LIVE_URL is set, so CI
 * (which has no such variable) skips it. It never signs in, never creates an account and never
 * submits an email address. Every request is a GET, except the page's own client navigation.
 *
 *   LIVE_URL=https://path-ten-theta.vercel.app npx playwright test e2e/live.spec.ts
 */
const LIVE_URL = process.env.LIVE_URL?.replace(/\/$/, "");

test.skip(!LIVE_URL, "set LIVE_URL to run the production checks");
test.use({ baseURL: LIVE_URL });

/** Collects console errors, page errors and CSP violations of the page. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" || /Content Security Policy|Refused to|CSPV /.test(m.text())) {
      problems.push(`console: ${m.text()}`);
    }
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  void page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      console.error(`CSPV ${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  return problems;
}

async function sitemapPaths(request: import("@playwright/test").APIRequestContext) {
  const xml = await (await request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1] ?? "").pathname);
}

// 1. routes --------------------------------------------------------------------------------------

test("every sitemap route returns 200, with no console errors or CSP violations", async ({
  page,
  request,
  isMobile,
}) => {
  test.skip(isMobile, "routes do not depend on the viewport; the desktop run covers them");
  test.setTimeout(300_000);
  const routes = await sitemapPaths(request);
  expect(routes.length).toBeGreaterThan(20);

  const problems = watch(page);
  const bad: string[] = [];
  for (const route of routes) {
    problems.length = 0;
    const res = await page.goto(route);
    await page.waitForLoadState("networkidle");
    if (res?.status() !== 200) bad.push(`${route}: HTTP ${res?.status()}`);
    if (problems.length) bad.push(`${route}: ${problems.join(" | ")}`);
  }
  expect(bad).toEqual([]);
});

test("moved routes redirect with a 308 and /dev/* is not served", async ({ request }) => {
  const moved: [string, string][] = [
    ["/cv", "/preparacion/cv/revisar"],
    ["/practica", "/preparacion/practica-ia"],
    ["/semana", "/empezar"],
    ["/preparacion/entrevistas-de-caso", "/preparacion/guias/entrevistas-de-caso"],
  ];
  for (const [from, to] of moved) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(new URL(res.headers()["location"] ?? "", "http://x").pathname, from).toBe(to);
  }
  for (const route of ["/dev/ui", "/dev/art"]) {
    expect((await request.get(route)).status(), route).toBe(404);
  }
});

test("the 404 page returns 404 and stays in the site shell", async ({ page }) => {
  const problems = watch(page);
  const res = await page.goto("/esto-no-existe");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("banner")).toBeVisible();
  await page.waitForLoadState("load");
  // The browser logs the 404 itself as a console error; anything else is a real problem.
  expect(problems.filter((p) => !p.includes("404"))).toEqual([]);
});

// 2. headers -------------------------------------------------------------------------------------

for (const route of [
  "/",
  "/industrias",
  "/preparacion/practica-ia",
  "/legal/privacidad",
  "/no-existe",
]) {
  test(`security headers on ${route}`, async ({ request }) => {
    const h = (await request.get(route)).headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["cross-origin-opener-policy"]).toBe("same-origin");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["strict-transport-security"]).toMatch(/max-age=\d{7,}/);
    for (const feature of ["camera", "microphone", "geolocation"]) {
      expect(h["permissions-policy"]).toContain(`${feature}=()`);
    }
    const csp = h["content-security-policy"] ?? "";
    expect(csp).toBeTruthy();
    expect(csp).not.toContain(",");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });
}

test("production CSP: connect-src is us, the three BYOK providers and the Supabase project", async ({
  request,
}) => {
  const csp = (await request.get("/industrias")).headers()["content-security-policy"] ?? "";
  const connect = (csp.split(";").find((p) => p.trim().startsWith("connect-src")) ?? "")
    .trim()
    .split(/\s+/)
    .slice(1);
  expect(connect).toContain("'self'");
  expect(connect).not.toContain("*");
  // Everything else must be https and one of the known hosts (Supabase *.supabase.co or a BYOK API).
  const extra = connect.filter((s) => s !== "'self'");
  for (const s of extra) {
    expect(s).toMatch(
      /^https:\/\/([a-z0-9-]+\.supabase\.co|generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.openai\.com)$/,
    );
  }
});

// 3. noindex -------------------------------------------------------------------------------------

test("robots.txt disallows everything and pages carry noindex", async ({ request, page }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/User-Agent:\s*\*/i);
  expect(robots).toMatch(/Disallow:\s*\/\s*$/m);
  expect(robots).not.toMatch(/^Allow:/im);
  expect(robots).not.toMatch(/Sitemap:/i);

  for (const route of ["/", "/industrias", "/ofertas"]) {
    await page.goto(route);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
});

// 4. /ofertas ------------------------------------------------------------------------------------

test("/ofertas renders postings from the database and the filters work", async ({ page }) => {
  const problems = watch(page);
  await page.goto("/ofertas");
  await expect(page.getByRole("heading", { level: 1, name: /Ofertas junior/ })).toBeVisible();
  const cards = page.getByTestId("posting");
  await expect(cards.first()).toBeVisible();
  const total = await cards.count();
  expect(total).toBeGreaterThan(0);

  await page.getByPlaceholder("Empresa, puesto o ciudad").fill("zzzz-no-existe");
  await expect(page).toHaveURL(/q=zzzz-no-existe/);
  await expect(page.getByRole("heading", { name: "Nada coincide con tu búsqueda" })).toBeVisible();
  await page.getByRole("link", { name: "Quitar filtros" }).first().click();
  await expect(page).toHaveURL(/\/ofertas$/);
  await expect(page.getByTestId("posting").first()).toBeVisible();

  // A chip filter narrows (or empties) the list but never errors.
  await openFilters(page);
  await page
    .getByRole("group", { name: "Industria" })
    .getByRole("link", { name: "Consultoría" })
    .click();
  await expect(page).toHaveURL(/industria=consulting/);
  await page.waitForLoadState("networkidle");
  expect(await page.getByTestId("posting").count()).toBeLessThanOrEqual(total);
  expect(problems).toEqual([]);
});

// 5. account gate --------------------------------------------------------------------------------

test("/entrar renders both tabs", async ({ page }) => {
  await page.goto("/entrar");
  const tabs = page.getByRole("navigation", { name: "Entrar o crear cuenta" });
  await expect(tabs.getByRole("link", { name: "Entrar" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByLabel("Correo electrónico")).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviarme el enlace" })).toBeVisible();
  await tabs.getByRole("link", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/modo=crear/);
  await expect(page.getByLabel("Año de nacimiento")).toBeVisible();
  await expect(page.getByLabel("Confirmo que tengo 16 años o más")).toBeVisible();
  await expect(page.getByRole("button", { name: "Crear mi cuenta" })).toBeVisible();
  // Looking is all we do: nothing is typed or submitted.
});

for (const route of ["/cuenta", "/cuenta/alertas", "/cuenta/exportar", "/cuenta/bienvenida"]) {
  test(`${route} sends a signed-out visitor to /entrar`, async ({ request }) => {
    const res = await request.get(route, { maxRedirects: 0 });
    expect([302, 303, 307, 308]).toContain(res.status());
    const location = res.headers().location ?? "";
    expect(new URL(location, LIVE_URL).pathname).toBe("/entrar");
  });
}

test("/auth/callback without a code fails gracefully", async ({ request }) => {
  const res = await request.get("/auth/callback", { maxRedirects: 0 });
  expect([302, 303, 307, 308]).toContain(res.status());
  const location = new URL(res.headers().location ?? "", LIVE_URL);
  expect(location.origin).toBe(LIVE_URL);
  expect(location.pathname).toBe("/entrar");
  // A bogus code must not leak a stack trace either.
  const bogus = await request.get("/auth/callback?code=bogus", { maxRedirects: 0 });
  expect([302, 303, 307, 308]).toContain(bogus.status());
  expect(new URL(bogus.headers().location ?? "", LIVE_URL).pathname).toBe("/entrar");
  const body = await (await request.get("/auth/callback")).text();
  expect(body).not.toMatch(/at \w+ \(|node_modules|stack/i);
});

// 6. unsubscribe ---------------------------------------------------------------------------------

test("/alertas/baja with a bogus token is calm and changes nothing", async ({ page }) => {
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") writes.push(`${r.method()} ${r.url()}`);
  });
  const res = await page.goto("/alertas/baja?token=00000000-0000-0000-0000-000000000000");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/stack|exception|undefined|\[object/i);
  await expect(page.getByRole("link", { name: "Volver al inicio" })).toBeVisible();
  // Garbage that is not even a token: same calm page.
  const res2 = await page.goto("/alertas/baja?token=nope");
  expect(res2?.status()).toBe(200);
  expect(writes).toEqual([]);
});

// 7. /encaje + WASM ------------------------------------------------------------------------------

test("/encaje loads the WASM and scores the fictional CV", async ({ page }) => {
  const problems = watch(page);
  const requests: string[] = [];
  page.on("request", (r) => requests.push(`${r.method()} ${r.url()}`));

  await page.goto("/encaje");
  await expect(page.getByRole("heading", { level: 1, name: "Tu encaje" })).toBeVisible();
  const compiled = await page.evaluate(async () => {
    try {
      await WebAssembly.compile(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
      return "ok";
    } catch (e) {
      return String(e);
    }
  });
  expect(compiled).toBe("ok");

  const cv = path.join(__dirname, "fixtures", "cv_lucia_ficticia.txt");
  await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles(cv);
  await expect(
    page.getByRole("main").getByText("Hemos leído tu CV. Revisa lo detectado y corrígelo."),
  ).toBeVisible();
  await expect(page.getByLabel("Habilidades")).toHaveValue(/SQL/);
  await expect(page.getByLabel("Ciudades")).toHaveValue(/Madrid/);

  // Scoring ran: at least one ranked posting explains itself, if the table has rows.
  await page.getByLabel("Puestos que buscas").fill("analyst");
  await expect.poll(() => requests.some((r) => r.includes(".wasm"))).toBe(true);
  await expect(page.getByRole("list", { name: "Por qué aparece aquí" }).first()).toBeVisible();
  // The CV never leaves the browser.
  expect(requests.filter((r) => /^(POST|PUT|PATCH) /.test(r))).toEqual([]);
  expect(problems).toEqual([]);
});
