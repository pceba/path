import { expect, test } from "@playwright/test";
import { closeFilters, openFilters } from "./helpers";

test("Shell mounts persistent empty polite and assertive live regions on initial load", async ({
  page,
}) => {
  await page.goto("/");
  const polite = page.locator('[data-live-region="polite"]');
  const assertive = page.locator('[data-live-region="assertive"]');

  await expect(polite).toHaveAttribute("role", "status");
  await expect(polite).toHaveAttribute("aria-live", "polite");
  await expect(polite).toHaveAttribute("aria-atomic", "true");
  await expect(polite).toHaveText("");

  await expect(assertive).toHaveAttribute("role", "alert");
  await expect(assertive).toHaveAttribute("aria-live", "assertive");
  await expect(assertive).toHaveAttribute("aria-atomic", "true");
  await expect(assertive).toHaveText("");
});

test("TrackerView announces sector filter counts politely without moving focus", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "path.applications.v1",
      JSON.stringify({
        version: 1,
        items: [
          { id: "a1", firm: "Alfa", stage: "enviada", industry: "consulting" },
          { id: "b2", firm: "Beta", stage: "pruebas", industry: "big-law" },
          { id: "c3", firm: "Gamma", stage: "interes" },
        ],
      }),
    );
  });

  await page.goto("/candidaturas");
  const polite = page.locator('[data-live-region="polite"]');
  await expect(polite).toHaveText("");

  const select = page.getByLabel("Filtrar por sector");
  await select.focus();
  await select.selectOption("big-law");
  await expect(polite).toHaveText("1 de 3 candidaturas en Big Law.");
  await expect(select).toBeFocused();

  await select.selectOption("all");
  await expect(polite).toHaveText("Mostrando todas las candidaturas (3).");
  await expect(select).toBeFocused();
});

test("CalendarView announces industry and watched filter counts politely", async ({ page }) => {
  await page.goto("/calendario");
  const polite = page.locator('[data-live-region="polite"]');
  await expect(polite).toHaveText("");

  await openFilters(page);
  await page
    .getByRole("group", { name: "Industria" })
    .getByRole("button", { name: "Big Law" })
    .click();
  await expect(polite).toContainText(/Mostrando \d+ programas? en Big Law\./);
  await closeFilters(page);

  const watchBtn = page.getByRole("button", { name: /Avísame cuando abra/ }).first();
  await watchBtn.click();
  await expect(polite).toHaveText("Sigues 1 programa en este navegador.");

  await page.getByRole("button", { name: /Ver solo seguidos/ }).click();
  await expect(polite).toContainText(/Mostrando 1 programa seguido en Big Law\./);
});

test("QuestionRehearsal announces timer expiration at 0:00 once and save confirmation reliably", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/preparacion/preguntas");
  const polite = page.locator('[data-live-region="polite"]');

  const firstToggle = page.locator('[data-testid^="rehearsal-toggle-"]').first();
  await firstToggle.click();

  await page.getByRole("button", { name: "Iniciar", exact: true }).click();
  for (let i = 0; i < 121; i++) {
    await page.clock.runFor(1000);
  }
  await expect(polite).toHaveText("Tiempo terminado. Han pasado 2 minutos.");

  const firstScore = page.locator('[data-testid^="rehearsal-panel-"] fieldset button').first();
  await firstScore.click();
  await page.getByRole("button", { name: "Guardar autoevaluación" }).click();
  await expect(polite).toHaveText("Autoevaluación guardada en este navegador.");
  await expect(page.locator('[data-testid^="rehearsal-panel-"] [aria-live]')).toHaveCount(0);
});

test("PostingsBrowser omits aria-live on results section and announces concise search counts", async ({
  page,
}) => {
  await page.goto("/ofertas?nivel=intern");
  const results = page.locator('section[aria-label="Resultados"]');
  await expect(results).not.toHaveAttribute("aria-live");

  const polite = page.locator('[data-live-region="polite"]');
  await expect(polite).toHaveText("");

  await page.getByPlaceholder("Empresa, puesto o ciudad").fill("zzzz-no-existe");
  await expect(polite).toHaveText("Nada coincide con tu búsqueda.");
});
