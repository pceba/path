import type { Page } from "@playwright/test";

/**
 * Below 40 rem the FilterBar keeps its chip groups behind a "Filtros" button. Call this before
 * touching a chip: it opens the disclosure when it is shown and closed, and does nothing on desktop.
 */
export async function openFilters(page: Page) {
  const toggle = page.getByRole("button", { name: /^Filtros/ }).first();
  if ((await toggle.isVisible()) && (await toggle.getAttribute("aria-expanded")) === "false") {
    await toggle.click();
  }
}
