import { createHmac } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

/**
 * Axe (WCAG 2.2 AA) on the signed-in pages: /cuenta, /cuenta/alertas (with its delete dialog),
 * /cuenta/bienvenida, /cuenta/guardados, the synced /candidaturas board and the /cuenta/encaje
 * redirect, plus what «Guardar oferta» writes to `saved_items` (list, remove, import, export).
 *
 * Run it with `--workers=1`: the desktop and phone projects share the same seeded users and board,
 * and `beforeAll` resets their passwords and rows, so two workers in parallel invalidate each other
 * (`invalid_credentials`, "3 cards" counts). One worker runs the projects one after the other.
 *
 * Runs only with SUPABASE_E2E=1 against the LOCAL Supabase stack (`npx supabase start`; the
 * seeded fictional users of supabase/seed.sql, never real data) and a Path server built AND
 * started with NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY pointing at that stack
 * (NEXT_PUBLIC_* values are inlined at build time). The CI job `supabase-rls` does exactly that.
 *
 *   SUPABASE_E2E=1 SUPABASE_E2E_ANON_KEY=… SUPABASE_E2E_SERVICE_KEY=… BASE_URL=http://localhost:4300 \
 *     npx playwright test e2e/a11y-signed-in.spec.ts
 *
 * `npx supabase status -o env` prints the local keys (ANON_KEY, SERVICE_ROLE_KEY, API_URL). They are
 * the CLI's fixed development keys, not project secrets.
 *
 * No session is created through the UI (sign-in is a magic link). Instead the test gives the seeded
 * users a throwaway local password through the admin API, signs in with it, and writes the same
 * chunked `sb-<ref>-auth-token` cookie @supabase/ssr would, so the server sees a normal session.
 */
test.skip(process.env.SUPABASE_E2E !== "1", "needs the local Supabase stack (SUPABASE_E2E=1)");

const API = process.env.SUPABASE_E2E_URL ?? "http://127.0.0.1:54321";
const ANON = process.env.SUPABASE_E2E_ANON_KEY ?? "";
const SERVICE = process.env.SUPABASE_E2E_SERVICE_KEY ?? "";
const ANA = "00000000-0000-0000-0000-0000000000a1"; // onboarded, has applications and a subscription
const BETO = "00000000-0000-0000-0000-0000000000b2"; // not onboarded yet
// Local-only throwaway credential for the fictional seed users (the stack is wiped after CI).
const PASSWORD = "contrasena-ficticia-local-1";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const admin = {
  apikey: SERVICE,
  Authorization: `Bearer ${SERVICE}`,
  "Content-Type": "application/json",
};

async function rest(path: string, init: RequestInit & { headers?: Record<string, string> } = {}) {
  const res = await fetch(`${API}${path}`, { ...init, headers: { ...admin, ...init.headers } });
  if (!res.ok)
    throw new Error(`${init.method ?? "GET"} ${path}: ${res.status} ${await res.text()}`);
  return res;
}

async function passwordSessionFor(email: string) {
  const res = await fetch(`${API}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`password sign-in failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function sessionFor(id: string, email: string) {
  await rest(`/auth/v1/admin/users/${id}`, {
    method: "PUT",
    body: JSON.stringify({ password: PASSWORD, email_confirm: true }),
  });
  return passwordSessionFor(email);
}

function base32Decode(input: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    value = (value << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function totpCode(secret: string, nowMs = Date.now()): string {
  const counter = Math.floor(nowMs / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", base32Decode(secret)).update(buf).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const code =
    (((digest[offset]! & 0x7f) << 24) |
      ((digest[offset + 1]! & 0xff) << 16) |
      ((digest[offset + 2]! & 0xff) << 8) |
      (digest[offset + 3]! & 0xff)) %
    1_000_000;
  return String(code).padStart(6, "0");
}

async function aal2SessionFor(id: string, email: string) {
  const existingFactors = (await (await rest(`/auth/v1/admin/users/${id}/factors`)).json()) as {
    id: string;
  }[];
  for (const factor of existingFactors) {
    await rest(`/auth/v1/admin/users/${id}/factors/${factor.id}`, { method: "DELETE" });
  }

  const aal1 = (await sessionFor(id, email)) as { access_token: string };
  const userHeaders = {
    apikey: ANON,
    Authorization: `Bearer ${aal1.access_token}`,
    "Content-Type": "application/json",
  };

  const enrollRes = await fetch(`${API}/auth/v1/factors`, {
    method: "POST",
    headers: userHeaders,
    body: JSON.stringify({ factor_type: "totp", friendly_name: "e2e-admin" }),
  });
  if (!enrollRes.ok) {
    throw new Error(`MFA enroll failed: ${enrollRes.status} ${await enrollRes.text()}`);
  }
  const enrolled = (await enrollRes.json()) as { id: string; totp: { secret: string } };

  const challengeRes = await fetch(`${API}/auth/v1/factors/${enrolled.id}/challenge`, {
    method: "POST",
    headers: userHeaders,
    body: JSON.stringify({}),
  });
  if (!challengeRes.ok) {
    throw new Error(`MFA challenge failed: ${challengeRes.status} ${await challengeRes.text()}`);
  }
  const challenge = (await challengeRes.json()) as { id: string };

  const verifyRes = await fetch(`${API}/auth/v1/factors/${enrolled.id}/verify`, {
    method: "POST",
    headers: userHeaders,
    body: JSON.stringify({
      challenge_id: challenge.id,
      code: totpCode(enrolled.totp.secret),
    }),
  });
  if (!verifyRes.ok) {
    throw new Error(`MFA verify failed: ${verifyRes.status} ${await verifyRes.text()}`);
  }
  return { session: await verifyRes.json(), secret: enrolled.totp.secret };
}

/** The cookie(s) @supabase/ssr writes: "base64-" + base64url(session), split in 3180-char chunks. */
function authCookies(session: unknown, baseURL: string) {
  const ref = new URL(API).hostname.split(".")[0];
  const key = `sb-${ref}-auth-token`;
  const value = "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
  const chunks = value.match(/.{1,3180}/g) ?? [value];
  return chunks.map((chunk, i) => ({
    name: chunks.length === 1 ? key : `${key}.${i}`,
    value: chunk,
    url: baseURL,
  }));
}

let anaSession: unknown;
let betoSession: unknown;
let adminSession: unknown;
let anaTotpSecret = "";

const ADMIN_SUBMISSION_ID = "00000000-0000-0000-0000-000000000101";
const ADMIN_SUBMISSION_TITLE = "Club de Consultoría Ficticio";
const ADMIN_REPORT_ID = "00000000-0000-0000-0000-000000000201";
const ADMIN_REPORT_TARGET_ID = "00000000-0000-0000-0000-000000000299";
const ADMIN_SPONSORSHIP_ID = "e2e-patrocinio-demo";

test.beforeAll(async () => {
  expect(ANON && SERVICE, "set SUPABASE_E2E_ANON_KEY and SUPABASE_E2E_SERVICE_KEY").toBeTruthy();
  // Enroll & verify TOTP for Ana first (GoTrue revokes prior sessions on MFA verify), then mint a
  // fresh aal1 session for Ana so both anaSession (aal1) and adminSession (aal2) remain valid.
  const enrolledAdmin = await aal2SessionFor(ANA, "ana.ficticia@example.test");
  adminSession = enrolledAdmin.session;
  anaTotpSecret = enrolledAdmin.secret;
  anaSession = await passwordSessionFor("ana.ficticia@example.test");
  betoSession = await sessionFor(BETO, "beto.ficticio@example.test");

  await rest(`/rest/v1/profiles?id=eq.${ANA}`, {
    method: "PATCH",
    body: JSON.stringify({ onboarded_at: new Date().toISOString() }),
  });
  // Fictional board: one card per interesting column.
  await rest(`/rest/v1/applications?user_id=eq.${ANA}`, { method: "DELETE" });
  await rest("/rest/v1/applications", {
    method: "POST",
    body: JSON.stringify([
      // PostgREST bulk inserts need the same keys in every object.
      {
        user_id: ANA,
        firm: "Consultora Ficticia",
        stage: "interes",
        industry: "consulting",
        next_step: null,
      },
      {
        user_id: ANA,
        firm: "Bufete Imaginario",
        stage: "enviada",
        industry: "big-law",
        next_step: null,
      },
      {
        user_id: ANA,
        firm: "Banco de Mentira",
        stage: "pruebas",
        industry: null,
        next_step: "Test online",
      },
    ]),
  });
  // A subscription (so /cuenta/alertas shows the delete dialog). Consent rows are append-only.
  const existing = await (await rest(`/rest/v1/consents?user_id=eq.${ANA}&select=id`)).json();
  let consentId: string | undefined = existing[0]?.id;
  if (!consentId) {
    const made = await (
      await rest("/rest/v1/consents", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          user_id: ANA,
          privacy_version: "e2e",
          terms_version: "e2e",
          marketing_opt_in: true,
        }),
      })
    ).json();
    consentId = made[0].id;
  }
  await rest(`/rest/v1/alert_subscriptions?user_id=eq.${ANA}`, { method: "DELETE" });
  await rest("/rest/v1/alert_subscriptions", {
    method: "POST",
    body: JSON.stringify({ user_id: ANA, consent_id: consentId, industries: ["consulting"] }),
  });

  // Admin role + representative rows for all six /admin tabs.
  await rest(`/rest/v1/admin_roles`, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ user_id: ANA, role: "owner", granted_by: ANA }),
  });

  await rest("/rest/v1/submissions", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({
      id: ADMIN_SUBMISSION_ID,
      kind: "asociacion",
      title: ADMIN_SUBMISSION_TITLE,
      organization: "Universidad Ficticia",
      industry_slug: "consultoria",
      url: "https://example.test/club-ficticio",
      details: "Envío de prueba local para auditar accesibilidad del panel de administración.",
      contact_email: "club.ficticio@example.test",
      status: "pending",
    }),
  });

  await rest("/rest/v1/community_reports", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({
      id: ADMIN_REPORT_ID,
      reporter_id: ANA,
      target_type: "question",
      target_id: ADMIN_REPORT_TARGET_ID,
      category: "spam",
      details: "Aviso de prueba local para auditar moderación DSA en el panel.",
      status: "open",
    }),
  });

  const existingActions = (await (
    await rest(`/rest/v1/moderation_actions?target_id=eq.${ADMIN_REPORT_TARGET_ID}&select=id`)
  ).json()) as { id: number }[];
  if (existingActions.length === 0) {
    await rest("/rest/v1/moderation_actions", {
      method: "POST",
      body: JSON.stringify({
        report_id: ADMIN_REPORT_ID,
        actor_id: ANA,
        target_type: "question",
        target_id: ADMIN_REPORT_TARGET_ID,
        action: "dismiss",
        reason_code: "spam",
        statement_of_reasons: "Registro de prueba local para auditar la tabla de moderación DSA.",
      }),
    });
  }

  const now = Date.now();
  await rest("/rest/v1/sponsorships", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({
      id: ADMIN_SPONSORSHIP_ID,
      sponsor: "Firma Ficticia",
      title: "Programa de prácticas de verano",
      summary: "Bloque patrocinado de prueba local para el panel interno.",
      href: "https://example.test/patrocinio-demo",
      cta_label: "Ver programa",
      kind: "programa",
      industry_slugs: ["consultoria"],
      disclosure_label: "Patrocinado",
      active: true,
      starts_at: new Date(now - 86_400_000).toISOString(),
      expires_at: new Date(now + 7 * 86_400_000).toISOString(),
    }),
  });

  await rest("/rest/v1/rpc/bump_metric", {
    method: "POST",
    body: JSON.stringify({ p_key: "page:/industrias/consultoria" }),
  });

  const existingAudit = (await (
    await rest(`/rest/v1/audit_log?target_id=eq.${ADMIN_SUBMISSION_ID}&select=id`)
  ).json()) as { id: number }[];
  if (existingAudit.length === 0) {
    await rest("/rest/v1/audit_log", {
      method: "POST",
      body: JSON.stringify({
        actor_id: ANA,
        role: "owner",
        action: "submission.pending",
        target_table: "submissions",
        target_id: ADMIN_SUBMISSION_ID,
        reason: "Entrada de prueba local para auditar la tabla de auditoría.",
      }),
    });
  }
});

const SAVED_A = "https://example.test/ofertas/guardada-a";
const SAVED_B = "https://example.test/ofertas/guardada-b";

/** Ana's saves, reset to exactly these rows (every test seeds what it needs, none depends on another). */
async function seedSaved(rows: { ref: string; title: string; company: string }[]) {
  await rest(`/rest/v1/saved_items?user_id=eq.${ANA}`, { method: "DELETE" });
  if (rows.length === 0) return;
  await rest("/rest/v1/saved_items", {
    method: "POST",
    body: JSON.stringify(
      rows.map((r) => ({
        user_id: ANA,
        kind: "posting",
        ref: r.ref,
        data: { title: r.title, company: r.company },
      })),
    ),
  });
}
const TWO = [
  { ref: SAVED_A, title: "Business Analyst Intern", company: "Consultora Ficticia" },
  { ref: SAVED_B, title: "Data Analyst", company: "Datos Inventados" },
];
const savedRefs = async () =>
  (
    (await (
      await rest(`/rest/v1/saved_items?user_id=eq.${ANA}&kind=eq.posting&select=ref&order=ref`)
    ).json()) as { ref: string }[]
  ).map((r) => r.ref);

async function signIn(context: BrowserContext, session: unknown, baseURL: string) {
  await context.addCookies(authCookies(session, baseURL));
}

async function expectClean(page: Page, label: string) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
  }));
  expect(summary, `axe violations: ${label}`).toEqual([]);
}

test.describe("signed in", () => {
  test.use({ reducedMotion: "reduce" });
  test.beforeEach(async ({ context, baseURL }) => {
    await signIn(context, anaSession, baseURL!);
  });

  test("/cuenta", async ({ page }) => {
    await page.goto("/cuenta");
    await expect(page).toHaveURL(/\/cuenta$/);
    await expectClean(page, `/cuenta`);
  });

  test("/cuenta shows the Guardadas card with the count and the latest titles", async ({
    page,
  }) => {
    await seedSaved(TWO);
    await page.goto("/cuenta");
    await expect(page.getByRole("heading", { level: 2, name: "Guardadas" })).toBeVisible();
    await expect(page.locator("p", { hasText: "2 ofertas guardadas" })).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Últimas guardadas" }).getByText("Business Analyst Intern"),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Abrir mis guardadas" })).toHaveAttribute(
      "href",
      "/cuenta/guardados",
    );
    await expectClean(page, `/cuenta with saves`);
  });

  test("/cuenta/guardados lists the saves with their actions", async ({ page }) => {
    await seedSaved(TWO);
    await page.goto("/cuenta/guardados");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Guardados");
    await expect(page.getByRole("heading", { level: 2, name: "Ofertas guardadas" })).toBeVisible();
    await expect(page.getByTestId("saved-item")).toHaveCount(2);
    const first = page.getByTestId("saved-item").filter({ hasText: "Business Analyst Intern" });
    await expect(first.getByRole("link", { name: /Business Analyst Intern/ })).toHaveAttribute(
      "href",
      SAVED_A,
    );
    await expect(first.getByRole("button", { name: /Añadir a candidaturas/ })).toBeVisible();
    await expectClean(page, `/cuenta/guardados`);
  });

  test("/cuenta/guardados without saves is an honest empty state", async ({ page }) => {
    await seedSaved([]);
    await page.goto("/cuenta/guardados");
    await expect(
      page.getByRole("heading", { name: "Aún no has guardado ninguna oferta" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver ofertas" })).toBeVisible();
    await expectClean(page, `/cuenta/guardados empty`);
  });

  test("removing a save deletes the row", async ({ page }) => {
    await seedSaved(TWO);
    await page.goto("/cuenta/guardados");
    await page.getByRole("button", { name: /^Quitar Business Analyst Intern/ }).click();
    await expect(page.getByTestId("saved-item")).toHaveCount(1);
    await expect.poll(savedRefs).toEqual([SAVED_B]);
  });

  test("«Añadir a candidaturas» from a save adds one entry in «Me interesa»", async ({ page }) => {
    await seedSaved([TWO[0]!]);
    // Clean slate for this link, and again afterwards: the synced board test counts three cards.
    const clean = () =>
      rest(`/rest/v1/applications?user_id=eq.${ANA}&url=eq.${encodeURIComponent(SAVED_A)}`, {
        method: "DELETE",
      });
    await clean();
    try {
      await page.goto("/cuenta/guardados");
      await page.getByRole("button", { name: /^Añadir a candidaturas/ }).click();
      await expect(page.getByText("añadida a tus candidaturas")).toBeVisible();
      const rows = (await (
        await rest(
          `/rest/v1/applications?user_id=eq.${ANA}&url=eq.${encodeURIComponent(SAVED_A)}&select=firm,role,stage`,
        )
      ).json()) as { firm: string; role: string; stage: string }[];
      expect(rows).toEqual([
        { firm: "Consultora Ficticia", role: "Business Analyst Intern", stage: "interes" },
      ]);
      // The save stays: adding to the board does not unsave.
      expect(await savedRefs()).toEqual([SAVED_A]);
    } finally {
      await clean();
    }
  });

  test("saves held in this browser are offered for import, once and without duplicates", async ({
    page,
  }) => {
    await seedSaved([TWO[0]!]);
    await page.addInitScript(
      ([a, b]) => {
        const row = (ref: string, title: string) => ({
          kind: "posting",
          ref,
          data: { title, company: "Datos Inventados" },
          created_at: new Date().toISOString(),
        });
        if (!localStorage.getItem("path.saved.v1")) {
          localStorage.setItem(
            "path.saved.v1",
            JSON.stringify({
              version: 1,
              items: [row(a!, "Business Analyst Intern"), row(b!, "Data Analyst")],
            }),
          );
        }
      },
      [SAVED_A, SAVED_B],
    );
    await page.goto("/cuenta/guardados");
    const banner = page.getByRole("region", { name: "Importar ofertas guardadas" });
    await expect(banner).toContainText("2 ofertas guardadas en este navegador");
    await expectClean(page, `/cuenta/guardados with the import banner`);
    await banner.getByRole("button", { name: "Pasarlas a mi cuenta" }).click();
    await expect(banner).toBeHidden();
    await expect(page.getByTestId("saved-item")).toHaveCount(2);
    // One row per link in the database, and the browser copy is gone.
    await expect.poll(savedRefs).toEqual([SAVED_A, SAVED_B]);
    expect(await page.evaluate(() => localStorage.getItem("path.saved.v1"))).toBeNull();
  });

  test("/cuenta/exportar includes the saved postings", async ({ page }) => {
    await seedSaved(TWO);
    const res = await page.request.get("/cuenta/exportar");
    const body = (await res.json()) as {
      saved_items: { kind: string; ref: string; data: { title: string } }[];
    };
    expect(body.saved_items.map((i) => i.ref).sort()).toEqual([SAVED_A, SAVED_B]);
    expect(body.saved_items.every((i) => i.kind === "posting")).toBe(true);
    expect(body.saved_items.map((i) => i.data.title)).toContain("Data Analyst");
  });

  test("/cuenta/encaje redirects to the public /encaje (the page is gone)", async ({ page }) => {
    // next.config.mjs: permanent redirect. /encaje itself is covered by a11y.spec.ts.
    await page.goto("/cuenta/encaje");
    await expect(page).toHaveURL(/\/encaje$/);
  });

  test("/cuenta/alertas and its delete dialog", async ({ page }) => {
    await page.goto("/cuenta/alertas");
    await expect(page.getByRole("heading", { name: "Avisos por email" })).toBeVisible();
    await expectClean(page, `/cuenta/alertas`);
    const opener = page.getByRole("button", { name: "Eliminar suscripción" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "¿Eliminar tu suscripción?" });
    await expect(dialog).toBeVisible();
    await expectClean(page, `delete subscription dialog`);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("/cuenta no longer asks for the year of degree or links to Mi semana", async ({ page }) => {
    await page.goto("/cuenta");
    const main = page.getByRole("main");
    await expect(main.getByLabel("Estudios")).toBeVisible();
    await expect(main.getByLabel("Curso")).toHaveCount(0);
    await expect(main.getByText("Mi semana")).toHaveCount(0);
  });

  test("/cuenta/practica outlines the 18+ practice profile", async ({ page }) => {
    await page.goto("/cuenta/practica");
    await expect(
      page.getByRole("heading", { level: 1, name: "Práctica en pareja (18+)" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Quién puede participar" }),
    ).toBeVisible();
    await expectClean(page, `/cuenta/practica`);
  });

  test("/alertas points a signed-in visitor straight to their alerts", async ({ page }) => {
    await page.goto("/alertas");
    await expect(page.getByRole("link", { name: "Activar alertas" })).toHaveAttribute(
      "href",
      "/cuenta/alertas",
    );
    await expectClean(page, `/alertas signed in`);
  });

  test("/cuenta/exportar downloads a file, not a page", async ({ page }) => {
    const res = await page.request.get("/cuenta/exportar");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-disposition"] ?? "").toContain("attachment");
  });

  test("synced /candidaturas: board, edit form and the move announcement", async ({ page }) => {
    await page.goto("/candidaturas");
    await expect(page.getByTestId("application")).toHaveCount(3);
    await expectClean(page, `synced /candidaturas`);

    await page.getByRole("button", { name: "Editar Consultora Ficticia" }).click();
    await expect(page.locator("form[aria-labelledby=tracker-form-title]")).toBeVisible();
    await expectClean(page, `synced edit form`);
    await page.getByRole("button", { name: "Cancelar" }).click();

    // The board is shared by the four runs (projects): always pick a different stage.
    const stage = page.getByRole("combobox", { name: /Fase de Consultora Ficticia/ });
    const next = (await stage.inputValue()) === "enviada" ? "pruebas" : "enviada";
    await stage.selectOption(next);
    await expect(page.getByRole("status").filter({ hasText: "movida a" })).toBeVisible();
  });
});

test.describe("first sign-in", () => {
  test("/cuenta/bienvenida (Beto has not finished onboarding)", async ({
    page,
    context,
    baseURL,
  }) => {
    await signIn(context, betoSession, baseURL!);
    await page.goto("/cuenta");
    await expect(page).toHaveURL(/\/cuenta\/bienvenida/);
    await expectClean(page, "/cuenta/bienvenida");
  });
});

test.describe("admin accessibility", () => {
  test.use({ reducedMotion: "reduce" });

  test("/admin unauthenticated request redirects to /entrar?next=/admin", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/entrar\?next=%2Fadmin$/);
    await expectClean(page, "/admin unauthenticated redirect");
  });

  test("/admin signed-in aal1 gate with existing TOTP factor verifies inline and passes WCAG 2.2 AA", async ({
    page,
    context,
    baseURL,
  }) => {
    const freshAnaAal1 = await passwordSessionFor("ana.ficticia@example.test");
    await signIn(context, freshAnaAal1, baseURL!);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1, name: "Acceso restringido" })).toBeVisible();
    await expect(page.getByLabel("Código de verificación")).toBeVisible();
    await expect(page.getByRole("button", { name: "Verificar y entrar" })).toBeVisible();
    await expect(page.getByRole("img", { name: /Código QR/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Revisar mi cuenta" })).toHaveCount(0);
    await expect(page.getByRole("main")).not.toContainText(/aal2/i);

    const skip = page.getByRole("link", { name: "Saltar al contenido" });
    await skip.focus();
    await expect(skip).toBeVisible();
    await skip.press("Enter");
    await expect(page.locator("main#contenido")).toBeFocused();

    await expectClean(page, "/admin aal1 mfa verify gate");

    // Invalid code keeps the operator on the verification step with an accessible Spanish notice.
    await page.getByLabel("Código de verificación").fill("000000");
    await page.getByRole("button", { name: "Verificar y entrar" }).click();
    // `Field` owns this alert, so it must be linked to the input and not repeated in the shared region.
    const codeInput = page.getByLabel("Código de verificación");
    await expect(page.getByRole("alert").filter({ hasText: /no es válido/i })).toBeVisible();
    await expect(codeInput).toHaveAttribute("aria-invalid", "true");
    await expect(codeInput).toHaveAccessibleDescription(/no es válido/i);
    await expect(page.locator('[data-live-region="assertive"]')).toBeEmpty();

    // Valid code upgrades the session and opens AdminDashboard immediately.
    await page.getByLabel("Código de verificación").fill(totpCode(anaTotpSecret));
    await page.getByRole("button", { name: "Verificar y entrar" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Panel interno" })).toBeVisible();
  });

  test("/admin signed-in aal1 gate without TOTP factor enrolls inline, recovers after reload, and passes WCAG 2.2 AA", async ({
    page,
    context,
    baseURL,
  }) => {
    const cleanBetoFactors = async () => {
      const existingFactors = (await (
        await rest(`/auth/v1/admin/users/${BETO}/factors`)
      ).json()) as { id: string }[];
      for (const factor of existingFactors) {
        await rest(`/auth/v1/admin/users/${BETO}/factors/${factor.id}`, { method: "DELETE" });
      }
    };

    await cleanBetoFactors();
    // Inline MFA enrollment is restricted to accounts with a row in public.admin_roles.
    await rest("/rest/v1/admin_roles", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ user_id: BETO, role: "editor", granted_by: ANA }),
    });
    try {
      await signIn(context, betoSession, baseURL!);
      await page.goto("/admin");
      await expect(
        page.getByRole("heading", { level: 1, name: "Acceso restringido" }),
      ).toBeVisible();
      await expect(page.getByRole("img", { name: /Código QR/ })).toBeVisible();
      await expect(page.getByRole("button", { name: "Copiar clave" })).toBeVisible();
      await expect(page.getByLabel("Código de verificación")).toBeVisible();
      await expect(page.getByRole("button", { name: "Activar y entrar al panel" })).toBeVisible();
      await expect(page.getByRole("main")).not.toContainText(/aal2/i);

      await expectClean(page, "/admin aal1 mfa enroll gate");

      // Abandoning enrollment and reloading /admin cleans up the stale unverified factor cleanly.
      await page.reload();
      await expect(page.getByRole("img", { name: /Código QR/ })).toBeVisible();
      await expect(page.getByLabel("Código de verificación")).toBeVisible();
    } finally {
      await rest(`/rest/v1/admin_roles?user_id=eq.${BETO}`, { method: "DELETE" });
      await cleanBetoFactors();
    }
  });

  test("/admin authenticated aal2 dashboard: skip link, WAI-ARIA tabs, controls, tables, and axe across all 6 tabs", async ({
    page,
    context,
    baseURL,
  }) => {
    await signIn(context, adminSession, baseURL!);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { level: 1, name: "Panel interno" })).toBeVisible();

    // 1. Skip link moves focus to <main id="contenido"> without conflicting with Tabs hash listener.
    const skip = page.getByRole("link", { name: "Saltar al contenido" });
    await skip.focus();
    await skip.press("Enter");
    await expect(page.locator("main#contenido")).toBeFocused();

    // 2. Shared WAI-ARIA Tabs: roles, aria-controls, roving tabindex, and keyboard navigation.
    const tablist = page.getByRole("tablist", { name: "Secciones de administración" });
    await expect(tablist).toBeVisible();
    const tabs = tablist.getByRole("tab");
    await expect(tabs).toHaveCount(6);

    const firstTab = tabs.nth(0);
    await expect(firstTab).toHaveAttribute("aria-selected", "true");
    await expect(firstTab).toHaveAttribute("tabindex", "0");
    await expect(tabs.nth(1)).toHaveAttribute("tabindex", "-1");

    const firstPanelId = await firstTab.getAttribute("aria-controls");
    expect(firstPanelId).toBeTruthy();
    await expect(page.locator(`#${firstPanelId}`)).toHaveAttribute("role", "tabpanel");

    // 3. Submission status filter group exposes aria-pressed states.
    const filterGroup = page.getByRole("group", { name: "Filtrar envíos por estado" });
    await expect(filterGroup).toBeVisible();
    const pendingFilter = filterGroup.getByRole("button", { name: "Pendiente" });
    const allFilter = filterGroup.getByRole("button", { name: "Todos" });
    await expect(pendingFilter).toHaveAttribute("aria-pressed", "true");
    await expect(allFilter).toHaveAttribute("aria-pressed", "false");
    await allFilter.click();
    await expect(allFilter).toHaveAttribute("aria-pressed", "true");
    await expect(pendingFilter).toHaveAttribute("aria-pressed", "false");
    await pendingFilter.click();

    // 4. Item-specific submission action labels lead with visible button text.
    await expect(
      page.getByRole("button", { name: `Aprobar ${ADMIN_SUBMISSION_TITLE}` }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: `Rechazar ${ADMIN_SUBMISSION_TITLE}` }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: `Archivar ${ADMIN_SUBMISSION_TITLE}` }),
    ).toBeVisible();

    // Audit Tab 1: Bandeja
    await expectClean(page, "/admin tab 1: submissions");

    // Keyboard navigation: ArrowRight -> Tab 2 (Moderación DSA)
    await firstTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");

    await expect(
      page.getByRole("button", { name: `Ocultar contenido ${ADMIN_REPORT_TARGET_ID}` }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: `Descartar aviso ${ADMIN_REPORT_TARGET_ID}` }),
    ).toBeVisible();

    const modRegion = page.getByRole("region", {
      name: "Historial de decisiones de moderación DSA",
    });
    await expect(modRegion).toHaveAttribute("tabindex", "0");
    await expect(modRegion.locator("table caption")).toHaveText(
      "Historial de decisiones de moderación DSA",
    );
    expect(await modRegion.locator("table th:not([scope='col'])").count()).toBe(0);
    await expectClean(page, "/admin tab 2: moderation");

    // ArrowRight -> Tab 3 (Patrocinios)
    await tabs.nth(1).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(2)).toBeFocused();
    const sponsorRegion = page.getByRole("region", { name: "Bloques patrocinados" });
    await expect(sponsorRegion).toHaveAttribute("tabindex", "0");
    await expect(sponsorRegion.locator("table caption")).toHaveText("Bloques patrocinados");
    expect(await sponsorRegion.locator("table th:not([scope='col'])").count()).toBe(0);
    await expectClean(page, "/admin tab 3: sponsorships");

    // ArrowRight -> Tab 4 (Flags — localized Spanish label, no English "Feature flags")
    await tabs.nth(2).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(3)).toBeFocused();
    await expect(page.getByRole("region", { name: "Feature flags" })).toHaveCount(0);
    const flagsRegion = page.getByRole("region", { name: "Indicadores de funcionalidad" });
    await expect(flagsRegion).toBeVisible();
    await expect(flagsRegion).toHaveAttribute("tabindex", "0");
    await expect(flagsRegion.locator("table caption")).toHaveText("Indicadores de funcionalidad");
    expect(await flagsRegion.locator("table th:not([scope='col'])").count()).toBe(0);
    await expect(
      flagsRegion.getByRole("button", { name: /^(Activar|Desactivar) community_questions$/ }),
    ).toBeVisible();
    await expectClean(page, "/admin tab 4: flags");

    // ArrowRight -> Tab 5 (Métricas)
    await tabs.nth(3).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(4)).toBeFocused();
    const metricsRegion = page.getByRole("region", { name: "Métricas agregadas" });
    await expect(metricsRegion).toHaveAttribute("tabindex", "0");
    await expect(metricsRegion.locator("table caption")).toHaveText(
      "Métricas agregadas de los últimos 14 días",
    );
    expect(await metricsRegion.locator("table th:not([scope='col'])").count()).toBe(0);
    await expectClean(page, "/admin tab 5: metrics");

    // End -> Tab 6 (Auditoría), then Home -> Tab 1, ArrowLeft -> Tab 6
    await tabs.nth(4).focus();
    await page.keyboard.press("End");
    await expect(tabs.nth(5)).toBeFocused();
    const auditRegion = page.getByRole("region", { name: "Registro de auditoría" });
    await expect(auditRegion).toHaveAttribute("tabindex", "0");
    await expect(auditRegion.locator("table caption")).toHaveText("Registro de auditoría");
    expect(await auditRegion.locator("table th:not([scope='col'])").count()).toBe(0);
    await expectClean(page, "/admin tab 6: audit");

    await tabs.nth(5).focus();
    await page.keyboard.press("Home");
    await expect(tabs.nth(0)).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(tabs.nth(5)).toBeFocused();
  });
});
