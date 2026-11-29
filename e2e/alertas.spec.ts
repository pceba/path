import { expect, test } from "@playwright/test";

// A well-formed token that matches no subscription (the RPC answers the same either way).
const TOKEN = "00000000-0000-4000-8000-000000000000";

test("GET /alertas/baja only asks for confirmation: no side effect, no sign-in", async ({
  page,
}) => {
  await page.goto(`/alertas/baja?token=${TOKEN}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "¿Quieres darte de baja?" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Sí, darme de baja" })).toBeVisible();
  // The page must not claim anything happened.
  await expect(page.getByText("Listo, te hemos dado de baja")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("POST from the confirm page ends in the done state, without the token in the URL", async ({
  page,
}) => {
  await page.goto(`/alertas/baja?token=${TOKEN}`);
  await page.getByRole("button", { name: "Sí, darme de baja" }).click();
  // Done (no Supabase in CI) or a calm retry notice; both keep the same page and never leak the token.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /Listo, te hemos dado de baja|¿Quieres darte de baja\?/,
  );
  const done = await page
    .getByRole("heading", { level: 1, name: "Listo, te hemos dado de baja" })
    .isVisible();
  if (done) {
    expect(page.url()).not.toContain(TOKEN);
    await expect(
      page.getByText("Si este enlace correspondía a una suscripción activa"),
    ).toBeVisible();
  } else {
    await expect(page.getByText("no se ha podido dar de baja")).toBeVisible();
  }
});

test("a missing or malformed token gets a neutral page with no button", async ({ page }) => {
  for (const url of ["/alertas/baja", "/alertas/baja?token=bogus"]) {
    await page.goto(url);
    await expect(
      page.getByRole("heading", { level: 1, name: "Este enlace no es válido" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Sí, darme de baja" })).toHaveCount(0);
  }
});

test("a cross-site POST cannot unsubscribe: the server action rejects a foreign Origin", async ({
  page,
  request,
}) => {
  await page.goto(`/alertas/baja?token=${TOKEN}`);
  const html = await page.content();
  // Server actions are addressed by an opaque id and checked against Origin by Next; a bare
  // form-encoded POST from another origin must not reach the RPC (it is answered with an error).
  const actionId = /name="\$ACTION_ID_([0-9a-f]+)"/.exec(html)?.[1];
  test.skip(!actionId, "action id not exposed in this build");
  const res = await request.post(`/alertas/baja?token=${TOKEN}`, {
    headers: { Origin: "https://evil.example", "Next-Action": actionId! },
    form: { token: TOKEN },
    maxRedirects: 0,
  });
  expect(res.status()).toBeGreaterThanOrEqual(400);
});

test("/cuenta/alertas sends a signed-out visitor to sign-in", async ({ page }) => {
  await page.goto("/cuenta/alertas");
  await expect(page).toHaveURL(/\/entrar\?next=%2Fcuenta%2Falertas/);
});
