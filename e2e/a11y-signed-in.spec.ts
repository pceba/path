import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

/**
 * Axe (WCAG 2.2 AA) on the signed-in pages: /cuenta, /cuenta/alertas (with its delete dialog),
 * /cuenta/encaje, /cuenta/bienvenida and the synced /candidaturas board.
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

async function sessionFor(id: string, email: string) {
  await rest(`/auth/v1/admin/users/${id}`, {
    method: "PUT",
    body: JSON.stringify({ password: PASSWORD, email_confirm: true }),
  });
  const res = await fetch(`${API}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`password sign-in failed: ${res.status} ${await res.text()}`);
  return res.json();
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

test.beforeAll(async () => {
  expect(ANON && SERVICE, "set SUPABASE_E2E_ANON_KEY and SUPABASE_E2E_SERVICE_KEY").toBeTruthy();
  anaSession = await sessionFor(ANA, "ana.ficticia@example.test");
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
});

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

for (const theme of ["light", "dark"] as const) {
  test.describe(`signed in ${theme}`, () => {
    test.use({ colorScheme: theme, reducedMotion: "reduce" });
    test.beforeEach(async ({ page, context, baseURL }) => {
      await page.addInitScript((t) => {
        try {
          if (t === "dark") localStorage.setItem("theme", "dark");
          else localStorage.removeItem("theme");
        } catch {}
      }, theme);
      await signIn(context, anaSession, baseURL!);
    });

    test("/cuenta", async ({ page }) => {
      await page.goto("/cuenta");
      await expect(page).toHaveURL(/\/cuenta$/);
      await expectClean(page, `/cuenta (${theme})`);
    });

    test("/cuenta/encaje", async ({ page }) => {
      await page.goto("/cuenta/encaje");
      await expect(page).toHaveURL(/\/cuenta\/encaje/);
      await expectClean(page, `/cuenta/encaje (${theme})`);
    });

    test("/cuenta/alertas and its delete dialog", async ({ page }) => {
      await page.goto("/cuenta/alertas");
      await expect(page.getByRole("heading", { name: "Avisos por email" })).toBeVisible();
      await expectClean(page, `/cuenta/alertas (${theme})`);
      const opener = page.getByRole("button", { name: "Eliminar suscripción" });
      await opener.click();
      const dialog = page.getByRole("dialog", { name: "¿Eliminar tu suscripción?" });
      await expect(dialog).toBeVisible();
      await expectClean(page, `delete subscription dialog (${theme})`);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    });

    test("/cuenta/exportar downloads a file, not a page", async ({ page }) => {
      const res = await page.request.get("/cuenta/exportar");
      expect(res.status()).toBe(200);
      expect(res.headers()["content-disposition"] ?? "").toContain("attachment");
    });

    test("synced /candidaturas: board, edit form and the move announcement", async ({ page }) => {
      await page.goto("/candidaturas");
      await expect(page.getByTestId("application")).toHaveCount(3);
      await expectClean(page, `synced /candidaturas (${theme})`);

      await page.getByRole("button", { name: "Editar Consultora Ficticia" }).click();
      await expect(page.locator("form[aria-labelledby=tracker-form-title]")).toBeVisible();
      await expectClean(page, `synced edit form (${theme})`);
      await page.getByRole("button", { name: "Cancelar" }).click();

      // The board is shared by the four runs (themes x projects): always pick a different stage.
      const stage = page.getByRole("combobox", { name: /Fase de Consultora Ficticia/ });
      const next = (await stage.inputValue()) === "enviada" ? "pruebas" : "enviada";
      await stage.selectOption(next);
      await expect(page.getByRole("status").filter({ hasText: "movida a" })).toBeVisible();
    });
  });
}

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
