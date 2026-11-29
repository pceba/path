import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Local YYYY-MM-DD shifted by `days` from today, the way the app computes "today". */
function iso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function row(over: Record<string, unknown>) {
  const now = new Date().toISOString();
  return {
    industry: null,
    role: null,
    applied_on: null,
    url: null,
    notes: null,
    created_at: now,
    updated_at: now,
    ...over,
  };
}

async function seed(page: Page, items: Record<string, unknown>[]) {
  await page.addInitScript((payload) => {
    if (!localStorage.getItem("path.applications.v1")) {
      localStorage.setItem("path.applications.v1", JSON.stringify({ version: 1, items: payload }));
    }
  }, items);
}

const TYPICAL = () => [
  row({
    id: "a1",
    firm: "Acme",
    stage: "enviada",
    next_step: "Entrevista",
    next_step_on: iso(-2),
  }),
  row({ id: "a2", firm: "Beta", stage: "pruebas", next_step: "Caso", next_step_on: iso(2) }),
  row({ id: "a3", firm: "Gamma", stage: "interes" }),
];

test.describe("/semana", () => {
  test("a new visitor sees an empty state that points at /empezar", async ({ page }) => {
    await page.goto("/semana");
    await expect(page.getByRole("heading", { level: 1, name: "Mi semana" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tu semana está en blanco" })).toBeVisible();
    await page.getByRole("link", { name: /Empezar/ }).click();
    await expect(page).toHaveURL(/\/empezar$/);
  });

  test("ranks overdue first, shows why, and keeps ticks across reloads", async ({ page }) => {
    await seed(page, TYPICAL());
    await page.goto("/semana");

    const items = page.getByTestId("week-item");
    await expect(items.first()).toContainText("Acme: Entrevista");
    await expect(items.first()).toContainText("Tenía fecha");
    await expect(items.nth(1)).toContainText("Beta: Caso");
    await expect(items.nth(1)).toContainText("Toca en 2 días");
    expect(await items.count()).toBeLessThanOrEqual(5);

    // The "next best action" card repeats the first item.
    const next = page.getByRole("heading", { level: 2, name: "Acme: Entrevista" });
    await expect(next).toBeVisible();
    await expect(page.getByText(/^0 de \d hechas esta semana$/)).toBeVisible();

    await items.first().getByRole("checkbox").check();
    await expect(page.getByText(/^1 de \d hechas esta semana$/)).toBeVisible();
    // Ticking moves "Lo siguiente" to the next open action.
    await expect(page.getByRole("heading", { level: 2, name: "Beta: Caso" })).toBeVisible();

    const stored = await page.evaluate(() => localStorage.getItem("path.week.v1"));
    expect(stored).toContain('"done":["overdue:a1:');
    await page.reload();
    await expect(items.first().getByRole("checkbox")).toBeChecked();
    await expect(page.getByText(/^1 de \d hechas esta semana$/)).toBeVisible();
  });

  test("ticking everything shows the finished state", async ({ page }) => {
    await seed(page, [TYPICAL()[0]!]);
    await page.addInitScript(() => {
      localStorage.setItem("path.onboarding.v1", JSON.stringify({ diagnostico: true, guia: true }));
      localStorage.setItem("carrera-web.profile.v1", JSON.stringify({ industries: [] }));
    });
    await page.goto("/semana");
    await expect(page.getByTestId("week-item").first()).toBeVisible();
    const boxes = page.getByTestId("week-item").getByRole("checkbox");
    const n = await boxes.count();
    expect(n).toBe(2);
    for (let i = 0; i < n; i++) await boxes.nth(i).check();
    await expect(page.getByRole("heading", { name: "Semana completada" })).toBeVisible();
  });

  test("a broken stored value is ignored, not fatal", async ({ page }) => {
    await seed(page, TYPICAL());
    await page.addInitScript(() => localStorage.setItem("path.week.v1", "{not json"));
    await page.goto("/semana");
    await expect(page.getByTestId("week-item").first()).toContainText("Acme: Entrevista");
  });

  test("axe: empty, with data and finished, light and dark", async ({ page }) => {
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.addInitScript((s) => localStorage.setItem("theme", s), scheme);
      await page.goto("/semana");
      await expect(page.getByRole("heading", { name: "Tu semana está en blanco" })).toBeVisible();
      let results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(results.violations, `empty ${scheme}`).toEqual([]);

      await page.evaluate((items) => {
        localStorage.setItem("path.applications.v1", JSON.stringify({ version: 1, items }));
      }, TYPICAL());
      await page.reload();
      await expect(page.getByTestId("week-item").first()).toBeVisible();
      results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(results.violations, `list ${scheme}`).toEqual([]);

      await page.getByTestId("week-item").first().getByRole("checkbox").check();
      results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(results.violations, `ticked ${scheme}`).toEqual([]);
      await page.evaluate(() => localStorage.clear());
    }
  });

  test("no horizontal scroll at 375 px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await seed(page, TYPICAL());
    await page.goto("/semana");
    await expect(page.getByTestId("week-item").first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(overflow).toBe(false);
  });

  test("keyboard: the tick toggles with Space and keeps focus", async ({ page }) => {
    await seed(page, TYPICAL());
    await page.goto("/semana");
    const box = page.getByTestId("week-item").first().getByRole("checkbox");
    await box.focus();
    await page.keyboard.press("Space");
    await expect(box).toBeChecked();
    await expect(box).toBeFocused();
  });
});

test.describe("Lo siguiente card", () => {
  test("home shows nothing for a first-time visitor and the card for a returning one", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Lo siguiente", { exact: true })).toHaveCount(0);

    await seed(page, TYPICAL());
    await page.goto("/");
    const card = page.getByRole("article").filter({ hasText: "Lo siguiente" });
    await expect(card).toContainText("Acme: Entrevista");
    await card.getByRole("link", { name: "Ver mi semana" }).click();
    await expect(page).toHaveURL(/\/semana$/);
  });

  test("the tools menu and the command palette list Mi semana", async ({ page, isMobile }) => {
    test.skip(isMobile, "the desktop header menu and palette");
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const menu = page
      .getByRole("navigation", { name: "Principal" })
      .getByRole("button", { name: "Herramientas" });
    await menu.click();
    await expect(page.getByRole("link", { name: /^Mi semana/ }).first()).toBeVisible();
    await page.keyboard.press("Escape");

    await page.keyboard.press("ControlOrMeta+k");
    const input = page.getByRole("combobox", { name: /Buscar industrias/ });
    await input.fill("semana");
    await expect(page.getByRole("option", { name: /Mi semana/ })).toBeVisible();
  });
});
