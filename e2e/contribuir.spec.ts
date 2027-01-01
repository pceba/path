import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("contribuir: renders intake form without launch-placeholder copy and passes axe", async ({
  page,
}) => {
  await page.goto("/contribuir");
  await expect(page.getByRole("heading", { level: 1, name: "Contribuir a Path" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Qué pedimos" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Licencia abierta" })).toBeVisible();
  await expect(page.locator("main").getByText(/código abierto/i)).toHaveCount(0);
  await expect(page.locator("main").getByText(/público en GitHub/i)).toHaveCount(0);
  await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);
  await expect(
    page.getByText("Escríbenos desde la página de contacto que publicaremos en el lanzamiento."),
  ).toHaveCount(0);

  await expect(page.locator("main form")).toHaveCount(1);
  await expect(page.getByLabel("Tipo de envío")).toHaveValue("correccion");
  await expect(page.locator('#sub-email-hint a[href="/legal/privacidad"]')).toBeVisible();

  await expect(page.getByRole("heading", { level: 2, name: "Formulario de envíos" })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Enviar una propuesta o corrección" }),
  ).toHaveCount(0);
  const hasAdjacentH2 = await page.evaluate(() => {
    const h2s = Array.from(document.querySelectorAll("main h2"));
    for (let i = 1; i < h2s.length; i += 1) {
      const prev = h2s[i - 1];
      const curr = h2s[i];
      if (!prev || !curr) continue;
      const range = document.createRange();
      range.setStartAfter(prev);
      range.setEndBefore(curr);
      if (range.toString().trim() === "") return true;
    }
    return false;
  });
  expect(hasAdjacentH2).toBe(false);

  const axe = await new AxeBuilder({ page }).include("main").withTags(TAGS).analyze();
  expect(axe.violations).toEqual([]);
});

test("contribuir: pre-selects ?tipo=asociacion from /comunidad/asociaciones CTA", async ({
  page,
}) => {
  await page.goto("/comunidad/asociaciones");
  const cta = page.locator('a[href="/contribuir?tipo=asociacion"]').first();
  await expect(cta).toBeVisible();
  await cta.click();
  await expect(page).toHaveURL(/\/contribuir\?tipo=asociacion$/);
  await expect(page.getByLabel("Tipo de envío")).toHaveValue("asociacion");
});

test("contribuir: shows inline fieldErrors, preserves values on 429/503, and confirms 201", async ({
  page,
}) => {
  await page.goto("/contribuir?tipo=evento");
  await expect(page.getByLabel("Tipo de envío")).toHaveValue("evento");

  // Invalid submission shows inline field errors.
  await page.getByLabel("Título").fill("AB");
  await page.getByLabel("Detalles y fuentes").fill("Corto");
  await page.getByLabel("Enlace oficial o fuente (opcional)").fill("http://no-seguro.test");
  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(page.locator("#sub-title")).toBeFocused();
  await expect(page.getByText("El título debe tener entre 3 y 160 caracteres.")).toBeVisible();
  await expect(page.getByText("Describe el envío con entre 10 y 2000 caracteres.")).toBeVisible();
  await expect(
    page.getByText("La URL debe empezar por https:// y tener menos de 500 caracteres."),
  ).toBeVisible();

  // Fill valid input and simulate 400 with out-of-order fieldErrors -> focuses first in DOM order.
  await page.getByLabel("Título").fill("Noche de casos UC3M");
  await page.getByLabel("Detalles y fuentes").fill("Taller abierto de casos para estudiantes.");
  await page.getByLabel("Enlace oficial o fuente (opcional)").fill("https://example.test/evento");

  await page.route("**/api/submissions", async (route) => {
    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({
        ok: false,
        error: "Revisa los campos marcados antes de enviar.",
        fieldErrors: {
          url: "La URL debe empezar por https:// y tener menos de 500 caracteres.",
          industrySlug: "La industria indicada no es válida.",
        },
      }),
    });
  });

  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(page.locator("#sub-industry")).toBeFocused();
  await expect(page.getByText("La industria indicada no es válida.")).toBeVisible();

  // Simulate 429 -> values preserved.
  await page.unroute("**/api/submissions");
  await page.route("**/api/submissions", async (route) => {
    await route.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({
        ok: false,
        error: "Hemos recibido demasiados envíos en la última hora. Inténtalo más tarde.",
      }),
    });
  });

  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(
    page
      .locator("main")
      .getByText("Hemos recibido demasiados envíos en la última hora. Inténtalo más tarde."),
  ).toBeVisible();
  await expect(page.getByLabel("Título")).toHaveValue("Noche de casos UC3M");

  // Simulate 503 -> values preserved.
  await page.unroute("**/api/submissions");
  await page.route("**/api/submissions", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        ok: false,
        error: "La bandeja de envíos no está disponible en este entorno.",
      }),
    });
  });

  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(
    page.locator("main").getByText("La bandeja de envíos no está disponible en este entorno."),
  ).toBeVisible();
  await expect(page.getByLabel("Título")).toHaveValue("Noche de casos UC3M");

  // Simulate 201 -> confirmation displayed and fields reset.
  await page.unroute("**/api/submissions");
  let postedBody: Record<string, unknown> | null = null;
  await page.route("**/api/submissions", async (route) => {
    postedBody = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, id: "00000000-0000-4000-8000-000000000001" }),
    });
  });

  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(page.locator("main").getByText(/Hemos recibido tu envío/)).toBeVisible();
  expect(postedBody).toMatchObject({
    kind: "evento",
    title: "Noche de casos UC3M",
    details: "Taller abierto de casos para estudiantes.",
    url: "https://example.test/evento",
    website: "",
  });
  await expect(page.getByLabel("Título")).toHaveValue("");
});

test("contribuir fits a 375 px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/contribuir");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
