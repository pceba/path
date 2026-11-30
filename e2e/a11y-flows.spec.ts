import { expect, test, type Page } from "@playwright/test";

/**
 * Screen-reader pass, reasoned from the accessibility tree (Playwright `ariaSnapshot`, the same
 * tree NVDA / VoiceOver read) for the kanban. No screen reader is available here, so these assert what one would rely on:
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
