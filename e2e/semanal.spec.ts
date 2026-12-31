import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("/semanal (Path Semanal)", () => {
  test("renders H1, the 5 weekly blocks, privacy guarantees, honest gated state, and empty archive on desktop", async ({
    page,
  }) => {
    await page.goto("/semanal");

    await expect(page.getByRole("heading", { level: 1, name: "Path Semanal" })).toBeVisible();

    const main = page.getByRole("main");
    await expect(main).toContainText("Convocatorias que abren esta semana");
    await expect(main).toContainText("Eventos y sesiones cercanas");
    await expect(main).toContainText("Un capítulo de guía destacado");
    await expect(main).toContainText("Un dato con fuente");
    await expect(main).toContainText("Un consejo práctico");

    await expect(main).toContainText("Sin píxeles de apertura ni rastreo de clics.");
    await expect(main).toContainText("Doble confirmación.");
    await expect(main).not.toContainText("double opt-in");
    await expect(main).toContainText("Baja en un clic");
    await expect(main).toContainText(
      "Tus intereses por industria solo se agregan de forma anónima.",
    );

    // Default-off flag notice + link to /alertas
    await expect(main).toContainText("Path Semanal abrirá con el lanzamiento de 2027");
    await expect(main.getByRole("link", { name: "Ir a alertas de ofertas" })).toHaveAttribute(
      "href",
      "/alertas",
    );

    // Honest empty archive
    await expect(main).toContainText(
      "Los números publicados aparecerán aquí a partir del lanzamiento de 2027.",
    );

    // No horizontal overflow
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );

    // Axe WCAG 2.2 AA clean
    const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("fits at 375 px mobile width with zero horizontal overflow and passes axe", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/semanal");

    await expect(page.getByRole("heading", { level: 1, name: "Path Semanal" })).toBeVisible();
    await expect(
      page.getByText("Sin píxeles de apertura ni rastreo de clics.").first(),
    ).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );

    const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("renders status banners for confirmado, baja, and enlace-no-valido", async ({ page }) => {
    await page.goto("/semanal?estado=confirmado");
    await expect(page.getByRole("status").first()).toContainText("Suscripción confirmada");

    await page.goto("/semanal?estado=baja");
    await expect(page.getByRole("status").first()).toContainText("Baja completada");

    await page.goto("/semanal?estado=enlace-no-valido");
    await expect(page.getByRole("alert").first()).toContainText("Ese enlace ya no es válido");
  });

  test("newsletter API routes enforce flag gating, no-store/no-referrer headers, and UUID validation", async ({
    request,
  }) => {
    const subRes = await request.post("/api/newsletter/subscribe", {
      data: {
        email: "persona@ejemplo.es",
        industries: ["consultoria"],
        acceptedPrivacy: true,
      },
    });
    expect(subRes.status()).toBe(503);
    expect(subRes.headers()["cache-control"]).toContain("no-store");
    expect(subRes.headers()["referrer-policy"]).toBe("no-referrer");

    const confirmRes = await request.get("/api/newsletter/confirm?token=bogus", {
      maxRedirects: 0,
    });
    expect(confirmRes.status()).toBe(303);
    expect(confirmRes.headers()["location"]).toBe("/semanal?estado=enlace-no-valido");
    expect(confirmRes.headers()["cache-control"]).toContain("no-store");
    expect(confirmRes.headers()["referrer-policy"]).toBe("no-referrer");

    const bajaPostRes = await request.post("/api/newsletter/baja?token=bogus", {
      form: { "List-Unsubscribe": "One-Click" },
    });
    expect(bajaPostRes.status()).toBe(400);
    expect(await bajaPostRes.text()).toBe("Enlace no válido");
    expect(bajaPostRes.headers()["cache-control"]).toContain("no-store");
    expect(bajaPostRes.headers()["referrer-policy"]).toBe("no-referrer");

    const validToken = "00000000-0000-4000-8000-000000000000";
    const bajaValidRes = await request.post(`/api/newsletter/baja?token=${validToken}`, {
      form: { "List-Unsubscribe": "One-Click" },
    });
    expect([200, 503]).toContain(bajaValidRes.status());
    const bajaValidBody = await bajaValidRes.text();
    expect(bajaValidBody).toBe(
      bajaValidRes.status() === 503 ? "Inténtalo de nuevo más tarde" : "OK",
    );
    expect(bajaValidBody).not.toContain(validToken);
    expect(bajaValidRes.headers()["cache-control"]).toContain("no-store");
    expect(bajaValidRes.headers()["referrer-policy"]).toBe("no-referrer");
  });
});
