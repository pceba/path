import { expect, test, type Page } from "@playwright/test";

/**
 * Screen-reader pass, reasoned from the accessibility tree (Playwright `ariaSnapshot`, the same
 * tree NVDA / VoiceOver read) for the three interactive demos: the home tour, "Prueba Encaje aquí"
 * and the kanban. No screen reader is available here, so these assert what one would rely on:
 * names, roles, live regions, and where focus is after an action.
 */

const day = (offset: number) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

async function seedTracker(page: Page) {
  const items = [
    { id: "a1", firm: "Alfa", stage: "enviada", industry: "consulting" },
    { id: "b2", firm: "Beta", stage: "pruebas", industry: "big-law", next_step_on: day(3) },
    { id: "c3", firm: "Gamma", stage: "interes" },
  ];
  await page.addInitScript((data) => {
    if (!localStorage.getItem("path.applications.v1")) {
      localStorage.setItem("path.applications.v1", JSON.stringify({ version: 1, items: data }));
    }
  }, items);
}

const focusedName = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return "<body>";
    const label = el.closest("label")?.textContent?.replace(/\s+/g, " ").trim();
    return label ?? el.getAttribute("aria-label") ?? el.textContent?.trim() ?? el.tagName;
  });

test.describe("home tour", () => {
  test("is a labelled radio group; only the active step is in the accessibility tree", async ({
    page,
  }) => {
    await page.goto("/");
    const radios = page.getByRole("radiogroup");
    await expect(radios.first()).toBeVisible();
    // Four steps exist, exactly one is exposed (the others are inert: no reading, no tabbing).
    const steps = page.locator('[aria-roledescription="paso"]');
    await expect(steps).toHaveCount(4);
    await expect(page.locator('[aria-roledescription="paso"]:not([inert])')).toHaveCount(1);
    await expect(page.getByRole("group", { name: /^1 de 4/ })).toBeVisible();
    await expect(page.getByRole("group", { name: /^2 de 4/ })).toHaveCount(0);
  });

  test("choosing a step by keyboard exposes it, keeps focus on the picker and stops auto-advance", async ({
    page,
  }) => {
    await page.goto("/");
    const first = page.getByRole("radio", { name: /1\. / }).first();
    await first.scrollIntoViewIfNeeded();
    await first.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("group", { name: /^2 de 4/ })).toBeVisible();
    await expect(page.getByRole("group", { name: /^1 de 4/ })).toHaveCount(0);
    // Focus stays on the picker (a radio), so a screen-reader user keeps their place.
    expect(
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute("role") ??
          document.activeElement?.getAttribute("type"),
      ),
    ).toMatch(/radio/);
    // A manual choice ends the automatic cycle for good: the pause control is gone.
    await expect(page.getByRole("button", { name: "Pausar recorrido" })).toHaveCount(0);
  });

  test("has a keyboard-reachable control to pause the automatic cycle (WCAG 2.2.2)", async ({
    page,
  }) => {
    await page.goto("/");
    const pause = page.getByRole("button", { name: "Pausar recorrido" });
    await pause.scrollIntoViewIfNeeded();
    await pause.focus();
    await expect(pause).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(pause).toHaveCount(0);
  });
});

test.describe("Prueba Encaje aquí", () => {
  test("announces the result in a live region and keeps focus on the button", async ({ page }) => {
    await page.goto("/");
    const analyse = page.getByRole("button", { name: "Analizar este CV" });
    await analyse.scrollIntoViewIfNeeded();
    await analyse.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status").filter({ hasText: /^Análisis hecho/ })).toBeVisible({
      timeout: 15_000,
    });
    // Focus must not be dropped to <body> while the engine loads (a disabled focused button
    // would do that): the user stays on "Analizar" and hears the status.
    expect(await focusedName(page)).toMatch(/Analizar/);
    // The result list has a name and a heading structure for the cards.
    await expect(page.getByRole("list", { name: "Por qué aparece aquí" }).first()).toBeVisible();
    await expect(page.getByRole("group", { name: "Industria con la que comparar" })).toBeVisible();
  });

  test("industry chips expose their pressed state and re-announce the new order", async ({
    page,
  }) => {
    await page.goto("/");
    const group = page.getByRole("group", { name: "Industria con la que comparar" });
    await group.scrollIntoViewIfNeeded();
    const chips = group.getByRole("button");
    await expect(chips.first()).toHaveAttribute("aria-pressed", /true|false/);
    await expect(group.locator('[aria-pressed="true"]')).toHaveCount(1);
    await page.getByRole("button", { name: "Analizar este CV" }).click();
    const status = page.getByRole("status").filter({ hasText: /^Análisis hecho/ });
    await expect(status).toBeVisible({ timeout: 15_000 });
    const before = await status.textContent();
    await chips.nth(1).click();
    await expect(group.locator('[aria-pressed="true"]')).toHaveCount(1);
    await expect(status).not.toHaveText(before ?? "");
  });
});

test.describe("kanban", () => {
  test("columns are named regions and each card is a heading with a named stage select", async ({
    page,
  }) => {
    await seedTracker(page);
    await page.goto("/candidaturas");
    await expect(page.getByRole("region", { name: /^Enviada/ })).toBeVisible();
    await expect(page.getByRole("heading", { level: 3, name: "Alfa" })).toBeVisible();
    // The select's name carries the firm, so a list of controls is not "Mover a… ×3".
    await expect(page.getByRole("combobox", { name: /Fase de Alfa/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Editar Alfa" })).toBeVisible();
  });

  test("a move is announced and focus stays on the moved card's control", async ({ page }) => {
    await seedTracker(page);
    await page.goto("/candidaturas");
    const select = page.getByRole("combobox", { name: /Fase de Gamma/ });
    await select.focus();
    await select.selectOption("enviada");
    // 1. Announced in the polite live region.
    await expect(page.getByRole("status").filter({ hasText: "Gamma movida a" })).toBeVisible();
    // 2. The card now lives in the new column...
    await expect(
      page.getByRole("region", { name: /^Enviada/ }).getByRole("heading", { name: "Gamma" }),
    ).toBeVisible();
    // 3. ...and focus is still on a control of that card, not dropped to <body>.
    expect(await focusedName(page), "focus after the card changed column").toMatch(/Gamma/);
  });
});
