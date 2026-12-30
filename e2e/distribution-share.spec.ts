import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("E29 Reto Path and E25 calendar/events distribution", () => {
  test("Reto Path page renders format, rules, club CTA, labeled sponsor block, and is axe-clean", async ({
    page,
  }) => {
    await page.goto("/comunidad/reto-path");
    await expect(page.getByRole("heading", { level: 1, name: "Reto Path" })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Cómo funciona una edición" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Reglas transparentes" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Ver directorio de asociaciones" }),
    ).toHaveAttribute("href", "/comunidad/asociaciones");
    await expect(page.getByRole("link", { name: "Leer política de patrocinio" })).toHaveAttribute(
      "href",
      "/legal/patrocinio",
    );
    await expect(page.getByText("Colaboración etiquetada")).toBeVisible();

    const axe = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("Comunidad and Asociaciones link cleanly to Reto Path", async ({ page }) => {
    await page.goto("/comunidad");
    await expect(page.locator('main a[href="/comunidad/reto-path"]').first()).toBeVisible();

    await page.goto("/comunidad/asociaciones");
    await expect(page.locator('main a[href="/comunidad/reto-path"]').first()).toBeVisible();
  });

  test("Calendar cross-links to industry-filtered events .ics radar", async ({ page }) => {
    await page.goto("/calendario?industria=consultoria");
    await expect(page.getByRole("link", { name: /Ver eventos de Consultoría/ })).toHaveAttribute(
      "href",
      "/eventos?industria=consultoria",
    );
  });

  test("Diagnostic result renders zero-tracking share summary and Copiar resultado button", async ({
    page,
  }) => {
    await page.goto("/diagnostico#r=11111111");
    const shareCard = page.getByTestId("diagnostic-share-card");
    await expect(shareCard).toBeVisible();
    await expect(shareCard).toContainText("https://pathcareers.app/diagnostico");
    await expect(shareCard.getByRole("button", { name: "Copiar resultado" })).toBeVisible();
    await expect(shareCard.getByRole("button", { name: "Copiar enlace" })).toBeVisible();
  });
});
