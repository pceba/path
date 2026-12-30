import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PREP_GUIDES } from "../content/catalog";
import { PROVIDER_IDS, PROVIDERS } from "../src/lib/byok/providers";

/**
 * R6: security headers, a CSP that every route survives, and the BYOK promise (the user's key
 * goes only to the chosen provider's host, in a header, and lives only in the browser store the
 * code documents). Runs against the production build (`next start`) or a deployed BASE_URL.
 */

// --- headers -----------------------------------------------------------------------------------

function parseCsp(value: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const part of value.split(";")) {
    const [name, ...sources] = part.trim().split(/\s+/);
    if (name) map.set(name, sources);
  }
  return map;
}

const HEADER_PAGES = [
  "/",
  "/industrias",
  "/preparacion/practica-ia",
  "/legal/privacidad",
  "/no-existe",
];

for (const path of HEADER_PAGES) {
  test(`security headers on ${path}`, async ({ request }) => {
    const res = await request.get(path);
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["cross-origin-opener-policy"]).toBe("same-origin");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["strict-transport-security"]).toMatch(/max-age=\d{7,}/);
    // Camera, microphone and geolocation are off for us and for any embedded frame.
    for (const feature of ["camera", "microphone", "geolocation"]) {
      expect(h["permissions-policy"]).toContain(`${feature}=()`);
    }
    // Exactly one CSP: two would be intersected and could silently block something.
    expect(h["content-security-policy"]).toBeTruthy();
    expect(h["content-security-policy"]).not.toContain(",");
  });
}

test("/alertas/baja keeps no-referrer (its URL carries the unsubscribe token) and one CSP", async ({
  request,
}) => {
  const res = await request.get("/alertas/baja?token=00000000-0000-4000-8000-000000000000");
  const h = res.headers();
  expect(h["referrer-policy"]).toBe("no-referrer");
  expect(h["content-security-policy"]).toBeTruthy();
  expect(h["content-security-policy"]).not.toContain(",");
  expect(h["x-frame-options"]).toBe("DENY");

  const unsub = await request.post("/alertas/baja/unsubscribe?token=audit-invalid-token");
  expect(unsub.status()).toBe(400);
  const uh = unsub.headers();
  expect(uh["referrer-policy"]).toBe("no-referrer");
  expect(uh["strict-transport-security"]).toMatch(/max-age=\d{7,}/);
  expect(uh["x-content-type-options"]).toBe("nosniff");
  expect(uh["x-frame-options"]).toBe("DENY");
  expect(uh["cross-origin-opener-policy"]).toBe("same-origin");
  for (const feature of ["camera", "microphone", "geolocation"]) {
    expect(uh["permissions-policy"]).toContain(`${feature}=()`);
  }
  expect(uh["content-security-policy"]).toBeTruthy();
  expect(uh["content-security-policy"]).not.toContain(",");
});

test("CSP: closed by default, connect-src is exactly us plus the three BYOK providers", async ({
  request,
}) => {
  const csp = parseCsp(
    (await request.get("/industrias")).headers()["content-security-policy"] ?? "",
  );
  expect(csp.get("default-src")).toEqual(["'self'"]);
  expect(csp.get("object-src")).toEqual(["'none'"]);
  expect(csp.get("base-uri")).toEqual(["'self'"]);
  expect(csp.get("form-action")).toEqual(["'self'"]);
  expect(csp.get("frame-ancestors")).toEqual(["'none'"]);
  expect(csp.get("connect-src")?.slice().sort()).toEqual(
    ["'self'", ...PROVIDER_IDS.map((id) => `https://${PROVIDERS[id].host}`)].sort(),
  );
  // No wildcards, no remote scripts, no eval in production.
  const all = [...csp.values()].flat();
  expect(all).not.toContain("*");
  expect(
    all.filter(
      (s) =>
        /^https?:/.test(s) &&
        !s.includes("googleapis") &&
        !s.includes("anthropic") &&
        !s.includes("openai"),
    ),
  ).toEqual([]);
  // No eval of strings. WebAssembly compilation is allowed everywhere on purpose (next test).
  expect(csp.get("script-src")).not.toContain("'unsafe-eval'");
  expect(csp.get("script-src")).toContain("'wasm-unsafe-eval'");
});

test("WebAssembly compiles on every page, so client-side navigation keeps the engine usable", async ({
  page,
}) => {
  // Smallest valid module: magic number + version.
  const compile = () =>
    page.evaluate(async () => {
      try {
        await WebAssembly.compile(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
        return "ok";
      } catch (e) {
        return String(e);
      }
    });
  for (const path of ["/", "/industrias", "/encaje", "/preparacion/cv/revisar"]) {
    await page.goto(path);
    expect(await compile(), path).toBe("ok");
  }
});

// A `<Link>` navigation keeps the CSP of the page it started from, so the engine used to fail
// when /encaje or the CV review was reached from another page (a direct load worked). UX audit A2, F1.
const CV_FIXTURE = path.join(__dirname, "fixtures", "cv_lucia_ficticia.txt");

test("home -> «Encaje» by link: the engine loads and a CV is read", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Encaje" }).click();
  await expect(page).toHaveURL(/\/encaje$/);
  await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles(CV_FIXTURE);
  await expect(page.getByRole("main").getByText("Hemos leído tu CV en este navegador")).toBeVisible(
    {
      timeout: 20_000,
    },
  );
  await expect(page.getByText("No hemos podido cargar el motor de ordenación")).toHaveCount(0);
});

test("Preparación -> CV y carta -> «Revisar CV» by link: the CV is read, no raw CSP error", async ({
  page,
}) => {
  await page.goto("/preparacion");
  await page
    .getByRole("main")
    .getByRole("link", { name: /^CV y carta/ })
    .click();
  await expect(page).toHaveURL(/\/preparacion\/cv$/);
  await page
    .getByRole("main")
    .getByRole("link", { name: /^Revisar CV/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/preparacion\/cv\/revisar$/);
  await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles(CV_FIXTURE);
  await expect(page.getByRole("main").getByText("Hemos leído tu CV en este navegador")).toBeVisible(
    {
      timeout: 20_000,
    },
  );
  await expect(page.getByText(/WebAssembly\.instantiateStreaming/)).toHaveCount(0);
});

// --- no CSP violation anywhere -----------------------------------------------------------------

/** Collects every CSP complaint of the page: console "Refused to…" lines and violation events. */
function watchCsp(page: Page) {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|Refused to|CSPV /.test(m.text())) violations.push(m.text());
  });
  void page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) =>
      console.error(`CSPV ${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  return violations;
}

const EXTRA_ROUTES = [
  "/empezar",
  "/contribuir",
  "/entrar",
  "/cuenta",
  "/alertas/baja",
  "/no-existe",
];

test("no route breaks the CSP (sitemap + account, sign-in, 404)", async ({
  page,
  request,
  isMobile,
}) => {
  test.skip(isMobile, "the CSP does not depend on the viewport; the desktop run covers it");
  test.setTimeout(240_000);
  const xml = await (await request.get("/sitemap.xml")).text();
  const fromSitemap = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1] ?? "").pathname,
  );
  const routes = [...new Set([...fromSitemap, ...EXTRA_ROUTES])];
  expect(routes.length).toBeGreaterThan(20);

  const violations = watchCsp(page);
  for (const route of routes) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    expect(violations, `CSP violation on ${route}`).toEqual([]);
  }
});

test("interactive chrome works under the CSP: palette, mobile menu, dialog", async ({
  page,
  isMobile,
}) => {
  const violations = watchCsp(page);
  await page.goto("/ofertas");
  await page.waitForLoadState("networkidle");
  if (isMobile) await page.getByRole("button", { name: "Menú" }).click();
  if (!isMobile) {
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await page.goto("/encaje");
  await page.waitForLoadState("networkidle");
  expect(violations).toEqual([]);
});

// --- BYOK: where the key goes ------------------------------------------------------------------

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "POST, OPTIONS",
};

const KEYS = {
  gemini: "AIzaSyTESTKEY-gemini-1234567890",
  anthropic: "sk-ant-TESTKEY-anthropic-1234567890",
  openai: "sk-TESTKEY-openai-1234567890",
} as const;

const REPLY = {
  gemini: JSON.stringify({ candidates: [{ content: { parts: [{ text: "Hola, empezamos." }] } }] }),
  anthropic: JSON.stringify({ type: "content_block_delta", delta: { text: "Hola, empezamos." } }),
  openai: JSON.stringify({ choices: [{ delta: { content: "Hola, empezamos." } }] }),
} as const;

for (const id of PROVIDER_IDS) {
  test(`BYOK ${id}: the key only reaches ${PROVIDERS[id].host}, in a header, and stays in session storage`, async ({
    page,
    context,
    baseURL,
  }) => {
    const key = KEYS[id];
    const ownOrigin = new URL(baseURL ?? "http://localhost:3000").origin;
    const seen: { url: string; method: string; headers: Record<string, string>; body: string }[] =
      [];
    const logs: string[] = [];
    page.on("request", (r) =>
      seen.push({
        url: r.url(),
        method: r.method(),
        headers: r.headers(),
        body: r.postData() ?? "",
      }),
    );
    page.on("console", (m) => logs.push(m.text()));
    page.on("pageerror", (e) => logs.push(e.message));

    const violations = watchCsp(page);
    // Every provider host is mocked; only the chosen one must ever be called.
    for (const other of PROVIDER_IDS) {
      await page.route(`https://${PROVIDERS[other].host}/**`, async (route) => {
        if (route.request().method() === "OPTIONS") {
          await route.fulfill({ status: 204, headers: CORS });
          return;
        }
        await route.fulfill({
          status: 200,
          headers: { ...CORS, "content-type": "text/event-stream" },
          body: `data: ${REPLY[other]}\n\n`,
        });
      });
    }

    await page.goto("/preparacion/practica-ia");
    if (id !== "gemini")
      await page
        .getByRole("radio", { name: id === "anthropic" ? "Claude" : PROVIDERS[id].label })
        .click();
    await page.getByLabel(`Clave de ${PROVIDERS[id].label}`).fill(key);
    await page.getByRole("button", { name: "Guardar clave" }).click();
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("Hola, empezamos.");

    // 1) Network: every request that carries the key goes to the chosen host, in a header.
    const carrying = seen.filter((r) => JSON.stringify(r).includes(key));
    expect(carrying.length).toBeGreaterThan(0);
    for (const r of carrying) {
      expect(new URL(r.url).host).toBe(PROVIDERS[id].host);
      expect(r.url).not.toContain(key);
      expect(r.body).not.toContain(key);
      expect(JSON.stringify(r.headers)).toContain(key);
      expect(r.headers["cookie"]).toBeUndefined();
      expect(r.headers["referer"]).toBeUndefined();
    }
    // 2) Nothing but our own origin and the chosen provider was contacted.
    const hosts = new Set(
      seen
        .map((r) => r.url)
        .filter((u) => /^https?:/.test(u))
        .map((u) => new URL(u).origin),
    );
    hosts.delete(ownOrigin);
    expect([...hosts]).toEqual([`https://${PROVIDERS[id].host}`]);
    // 3) Our server never saw a write, and the browser's address bar never held the key.
    expect(seen.filter((r) => r.url.startsWith(ownOrigin) && r.method !== "GET")).toEqual([]);
    expect(page.url()).not.toContain(key);

    // 4) Storage: only the documented session-storage entry; not localStorage, cookies or logs.
    const storage = await page.evaluate(() => ({
      session: Object.fromEntries(Object.entries(sessionStorage)),
      local: JSON.stringify({ ...localStorage }),
      cookie: document.cookie,
    }));
    expect(storage.session).toEqual({ [`path.byok.key.${id}`]: key });
    expect(storage.local).not.toContain(key);
    expect(storage.cookie).not.toContain(key);
    expect(JSON.stringify(await context.cookies())).not.toContain(key);
    expect(logs.join("\n")).not.toContain(key);
    expect(violations).toEqual([]);
  });
}

// --- moved and removed routes (nav Phase 1) ----------------------------------------------------

// One assertion per old path: a 308 (method and query survive) to the new home. The guide slugs
// are the ones in `GUIDE_SLUGS` of next.config.mjs, so this also catches drift with `PREP_GUIDES`.
const MOVED: [from: string, to: string][] = [
  ["/cv", "/preparacion/cv/revisar"],
  ["/practica", "/preparacion/practica-ia"],
  ["/semana", "/empezar"],
  ["/cuenta/encaje", "/encaje"],
  ["/preparacion/cv-y-carta", "/preparacion/cv"],
  ...PREP_GUIDES.filter((g) => g.slug !== "cv-y-carta").map((g): [string, string] => [
    `/preparacion/${g.slug}`,
    `/preparacion/guias/${g.slug}`,
  ]),
];

for (const [from, to] of MOVED) {
  test(`${from} redirects with a 308 to ${to}`, async ({ request }) => {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(new URL(res.headers()["location"] ?? "", "http://x").pathname).toBe(to);
  });
}

test("a redirect keeps the query string", async ({ request }) => {
  const res = await request.get("/cv?industria=consultoria", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toContain("/preparacion/cv/revisar?industria=consultoria");
});

test("/dev/ui and /dev/art are not served in production", async ({ request }) => {
  // `next dev` serves them (their specs run on :3100); the server under test is `next start`.
  for (const route of ["/dev/ui", "/dev/art"]) {
    expect((await request.get(route)).status(), route).toBe(404);
  }
});
