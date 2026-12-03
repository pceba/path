import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("Asociaciones y kit de clubes", () => {
  test("renders toolkit, 90-minute script, empty directory and passes axe on desktop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/comunidad/asociaciones");

    await expect(
      page.getByRole("heading", { level: 1, name: "Asociaciones y clubes universitarios" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Kit gratuito para asociaciones" }),
    ).toBeVisible();
    await expect(page.getByText("Página permanente del club")).toBeVisible();
    await expect(page.getByText("Enlace corto sin rastreo")).toBeVisible();
    await expect(page.getByText("Guion de Noche de Casos")).toBeVisible();
    await expect(page.getByText("Radar de eventos")).toBeVisible();

    await expect(
      page.getByRole("heading", {
        level: 2,
        name: /Guion práctico: cómo organizar una Noche de Casos en 90 minutos/,
      }),
    ).toBeVisible();
    await expect(
      page.getByText("Estamos verificando las primeras asociaciones para el lanzamiento de 2027"),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Registra tu asociación" }),
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("renders cleanly at 375 px without horizontal overflow and passes axe", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/comunidad/asociaciones");

    await expect(
      page.getByRole("heading", { level: 1, name: "Asociaciones y clubes universitarios" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Kit gratuito para asociaciones" }),
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });
});

test.describe("Calendario .ics por industria", () => {
  test("GET /eventos/ics/industria/consultoria returns valid text/calendar feed", async ({
    request,
  }) => {
    const res = await request.get("/eventos/ics/industria/consultoria");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/calendar");
    expect(res.headers()["content-disposition"]).toContain(
      'filename="path-eventos-consultoria.ics"',
    );

    const body = await res.text();
    expect(body).toContain("BEGIN:VCALENDAR");
    expect(body).toContain("X-WR-CALNAME:Path: Eventos de Consultoría");
    expect(body).toContain("END:VCALENDAR");
  });

  test("GET /eventos/ics/industria/todas returns valid calendar and invalid slug returns 404", async ({
    request,
  }) => {
    const allRes = await request.get("/eventos/ics/industria/todas");
    expect(allRes.status()).toBe(200);
    expect(allRes.headers()["content-type"]).toContain("text/calendar");
    expect(await allRes.text()).toContain("BEGIN:VCALENDAR");

    const invalidRes = await request.get("/eventos/ics/industria/no-existe");
    expect(invalidRes.status()).toBe(404);
  });

  test("/eventos exposes per-industry .ics download link", async ({ page }) => {
    await page.goto("/eventos");
    const allLink = page.getByRole("link", {
      name: "Descargar calendario (.ics) de todos los próximos",
    });
    await expect(allLink).toHaveAttribute("href", "/eventos/ics/industria/todas");

    await page.goto("/eventos?industria=consultoria");
    const consultingLink = page.getByRole("link", {
      name: "Descargar calendario (.ics) de Consultoría",
    });
    await expect(consultingLink).toHaveAttribute("href", "/eventos/ics/industria/consultoria");
  });
});
