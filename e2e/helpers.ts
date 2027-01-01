import { expect, type Page } from "@playwright/test";

/**
 * Below 40 rem the FilterBar keeps its chip groups behind a "Filtros" button. Call this before
 * touching a chip: it opens the disclosure when it is shown and closed, and does nothing on desktop.
 */
export async function openFilters(page: Page) {
  const toggle = page.getByRole("button", { name: /^Filtros/ }).first();
  if ((await toggle.isVisible()) && (await toggle.getAttribute("aria-expanded")) === "false") {
    await expect(async () => {
      if ((await toggle.getAttribute("aria-expanded")) === "false") {
        await toggle.click();
      }
      await expect(toggle).toHaveAttribute("aria-expanded", "true", { timeout: 500 });
    }).toPass();
  }
}

/**
 * Below 40 rem the filters are a modal sheet: it makes the rest of the page inert. Call this after
 * the last chip and before touching anything outside the sheet. No-op on desktop.
 */
export async function closeFilters(page: Page) {
  const done = page.getByRole("button", { name: "Ver resultados" });
  // A chip that navigates can close the sheet on its own while we reach for the button.
  await expect(async () => {
    if (await done.isVisible()) await done.click({ timeout: 1000 });
    await expect(done).toBeHidden({ timeout: 1000 });
  }).toPass();
}

/**
 * Call this before an axe scan that follows a click. Playwright scrolls to what it clicks, which can
 * leave a 44 px control half under the sticky header; axe then reports it as a `target-size` failure.
 */
export async function scrollToTop(page: Page) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
}
