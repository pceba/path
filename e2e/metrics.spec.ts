import { expect, test, type APIRequestContext } from "@playwright/test";

const MOCK_POSTGREST = "http://127.0.0.1:3259";

test.skip(!!process.env.BASE_URL, "needs the fixture server from playwright.config.ts");
test.use({ baseURL: "http://localhost:3250" });
test.describe.configure({ mode: "serial" });

async function clearMetrics(request: APIRequestContext) {
  const res = await request.delete(`${MOCK_POSTGREST}/__metrics`);
  expect(res.status()).toBe(204);
}

async function readMetrics(request: APIRequestContext): Promise<string[]> {
  const res = await request.get(`${MOCK_POSTGREST}/__metrics`);
  expect(res.status()).toBe(200);
  return (await res.json()) as string[];
}

test.beforeEach(async ({ request, isMobile }) => {
  test.skip(isMobile, "server-side aggregate counting is independent of viewport");
  await clearMetrics(request);
});

test("visiting a guide page records page:/industrias/consultoria and sets no cookie", async ({
  request,
}) => {
  const res = await request.get("/industrias/consultoria");
  expect(res.status()).toBe(200);
  expect(res.headers()["set-cookie"]).toBeUndefined();

  await expect.poll(() => readMetrics(request)).toContain("page:/industrias/consultoria");
});

test("visiting a tool page records tool:encaje without setting a cookie", async ({ request }) => {
  const res = await request.get("/encaje");
  expect(res.status()).toBe(200);
  expect(res.headers()["set-cookie"]).toBeUndefined();

  await expect.poll(() => readMetrics(request)).toContain("tool:encaje");
});

test("short link /c/consultoria redirects with 307 and records campaign:consultoria", async ({
  request,
}) => {
  const res = await request.get("/c/consultoria", { maxRedirects: 0 });
  expect(res.status()).toBe(307);
  expect(res.headers()["cache-control"]).toBe("no-store");
  expect(res.headers()["set-cookie"]).toBeUndefined();
  expect(new URL(res.headers()["location"] ?? "", "http://x").pathname).toBe(
    "/industrias/consultoria",
  );

  await expect.poll(() => readMetrics(request)).toContain("campaign:consultoria");
});

test("unknown short link /c/no-existe returns 404 and records nothing", async ({ request }) => {
  const res = await request.get("/c/no-existe", { maxRedirects: 0 });
  expect(res.status()).toBe(404);

  const sentinel = await request.get("/empezar");
  expect(sentinel.status()).toBe(200);
  await expect.poll(() => readMetrics(request)).toContain("page:/empezar");

  const recorded = await readMetrics(request);
  expect(recorded).not.toContain("campaign:no-existe");
});

test("/entrar, /robots.txt, and /cuenta do not record metrics", async ({ request }) => {
  expect((await request.get("/entrar")).status()).toBe(200);
  expect((await request.get("/robots.txt")).status()).toBe(200);

  const cuentaRes = await request.get("/cuenta", { maxRedirects: 0 });
  expect(cuentaRes.status()).toBe(307);
  expect(new URL(cuentaRes.headers()["location"] ?? "", "http://x").pathname).toBe("/entrar");

  // Flush the proxy waitUntil queue with one counted page, then assert excluded routes stay absent.
  expect((await request.get("/empresas")).status()).toBe(200);
  await expect.poll(() => readMetrics(request)).toContain("page:/empresas");

  const recorded = await readMetrics(request);
  expect(recorded.some((k) => /entrar|robots|cuenta/.test(k))).toBe(false);
});
