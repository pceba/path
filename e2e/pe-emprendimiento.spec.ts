import { expect, test } from "@playwright/test";

test.describe("E35 Private Equity v2 and Emprendimiento v2 guides", () => {
  test("Private Equity hub, sueldos, 4-step LBO exercise, and noindex work cleanly", async ({
    page,
  }) => {
    await page.goto("/industrias/private-equity");
    await expect(page.getByRole("heading", { level: 1, name: /Private equity/i })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);

    await page.goto("/industrias/private-equity/sueldos");
    await expect(page.getByRole("cell", { name: "35-55K €" })).toBeVisible();
    await expect(page.getByText(/50 %/).first()).toBeVisible();

    await page.goto("/industrias/private-equity/ejercicio");
    await expect(page.getByText("Iberia Envases Industriales S.L.").first()).toBeVisible();
    const step1 = page.locator("summary", { hasText: "Solución del paso 1" });
    await step1.click();
    await expect(page.getByText("160 M€").first()).toBeVisible();
    const step3 = page.locator("summary", { hasText: "Solución del paso 3" });
    await step3.click();
    await expect(page.getByText("2,65x").first()).toBeVisible();
  });

  test("Emprendimiento hub, proceso, 4-step startup exercise, and noindex work cleanly", async ({
    page,
  }) => {
    await page.goto("/industrias/emprendimiento");
    await expect(page.getByRole("heading", { level: 1, name: /Emprendimiento/i })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);

    await page.goto("/industrias/emprendimiento/proceso");
    await expect(page.getByText(/60 €.*40 €/).first()).toBeVisible();
    await expect(page.getByText(/6 horas hábiles/).first()).toBeVisible();

    await page.goto("/industrias/emprendimiento/ejercicio");
    await expect(page.getByText("NubeTaller SaaS S.L.").first()).toBeVisible();
    const step1 = page.locator("summary", { hasText: "Solución del paso 1" });
    await step1.click();
    await expect(page.getByText("4.800 €").first()).toBeVisible();
    const step4 = page.locator("summary", { hasText: "Solución del paso 4" });
    await step4.click();
    await expect(page.getByText("35,0 % cada cofundador").first()).toBeVisible();
  });
});
