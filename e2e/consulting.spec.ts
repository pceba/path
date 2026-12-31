import { expect, test } from "@playwright/test";

test("consulting hub lists the chapters and links the first one", async ({ page }) => {
  await page.goto("/industrias/consultoria");
  await expect(page.getByRole("heading", { level: 1, name: "Consultoría" })).toBeVisible();
  const toc = page.getByRole("region", { name: "La guía, en orden" });
  // Seven numbered chapters plus the two annexes (Recursos, Personas). The exercise has its own band.
  await expect(toc.getByRole("listitem")).toHaveCount(9);
  await page.getByRole("link", { name: /Empieza por/ }).click();
  await expect(page).toHaveURL(/\/industrias\/consultoria\/como-funciona$/);
});

test("hub has five bands: header, chapters, firms, tools filtered for the industry, the exercise", async ({
  page,
}) => {
  await page.goto("/industrias/consultoria");
  const main = page.getByRole("main");
  await expect(main.locator("h2:not(aside h2)")).toHaveText([
    "La guía, en orden",
    "Empresas de Consultoría",
    "Herramientas para Consultoría",
    "Ejercicio sin IA",
  ]);
  await expect(main.getByText(/\d+ fuentes/)).toBeVisible();
  await expect(main.getByText(/Revisada el/)).toBeVisible();

  const firms = main.getByRole("region", { name: "Empresas de Consultoría" });
  await expect(firms.getByRole("link", { name: "Bain & Company" })).toHaveAttribute(
    "href",
    "/empresas/bain",
  );
  await expect(firms.getByRole("link", { name: "Ver todas las fichas" })).toHaveAttribute(
    "href",
    "/empresas?industria=consultoria",
  );

  const tools = main.getByRole("region", { name: "Herramientas para Consultoría" });
  await expect(tools.getByRole("link", { name: /^Encaje/ })).toHaveAttribute(
    "href",
    "/encaje?industria=consultoria",
  );
  await expect(tools.getByRole("link", { name: /^Calendario/ })).toHaveAttribute(
    "href",
    "/calendario?industria=consultoria",
  );
  // Ofertas filters by the engine's own industry name.
  await expect(tools.getByRole("link", { name: /^Ofertas/ })).toHaveAttribute(
    "href",
    "/ofertas?industria=consulting",
  );

  await main.getByRole("link", { name: "Hacer ejercicio" }).click();
  await expect(page).toHaveURL(/\/industrias\/consultoria\/ejercicio$/);
});

test("hub -> section -> next -> previous", async ({ page }) => {
  await page.goto("/industrias/consultoria");
  await page
    .getByRole("region", { name: "La guía, en orden" })
    .getByRole("link", { name: /Cómo funciona/ })
    .click();
  await expect(page).toHaveURL(/\/como-funciona$/);
  await expect(page.getByRole("heading", { level: 1, name: "Cómo funciona" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Fuentes" })).toBeVisible();

  const pn = page.getByRole("navigation", { name: "Anterior y siguiente" });
  await pn.getByRole("link", { name: /Siguiente/ }).click();
  await expect(page).toHaveURL(/\/subsectores$/);
  await expect(page.getByRole("heading", { level: 1, name: "Subsectores y roles" })).toBeVisible();

  await page
    .getByRole("navigation", { name: "Anterior y siguiente" })
    .getByRole("link", { name: /Anterior/ })
    .click();
  await expect(page).toHaveURL(/\/como-funciona$/);
});

test("the first section goes back to the hub", async ({ page }) => {
  await page.goto("/industrias/consultoria/como-funciona");
  await page
    .getByRole("navigation", { name: "Anterior y siguiente" })
    .getByRole("link", { name: /Anterior/ })
    .click();
  await expect(page).toHaveURL(/\/industrias\/consultoria$/);
});

test("section nav marks the current page and jumps to another section", async ({
  page,
  isMobile,
}) => {
  await page.goto("/industrias/consultoria/proceso");
  if (isMobile) await page.getByRole("button", { name: /Índice/ }).click();
  const nav = page.getByRole("navigation", { name: "En esta guía" });
  await expect(nav.getByRole("link", { name: /^Proceso de selección/ })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await nav.getByRole("link", { name: "Empresas en España" }).click();
  await expect(page).toHaveURL(/\/empresas$/);
});

test("estrategia lives in Subsectores y roles and is reachable from the section nav", async ({
  page,
  isMobile,
}) => {
  await page.goto("/industrias/consultoria");
  await page
    .getByRole("region", { name: "La guía, en orden" })
    .getByRole("link", { name: /Subsectores y roles/ })
    .click();
  await expect(page).toHaveURL(/\/industrias\/consultoria\/subsectores$/);
  await expect(page.getByRole("heading", { level: 1, name: "Subsectores y roles" })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Firmas de estrategia en España" }),
  ).toBeVisible();
  if (isMobile) await page.getByRole("button", { name: /Índice/ }).click();
  const nav = page.getByRole("navigation", { name: "En esta guía" });
  await expect(nav.getByRole("link", { name: "Subsectores y roles" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("the old slugs redirect (308) to the chapters that replaced them", async ({ request }) => {
  for (const [from, to] of [
    ["estrategia", "subsectores"],
    ["caso-practico", "ejercicio"],
  ]) {
    const res = await request.get(`/industrias/consultoria/${from}`, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(res.headers()["location"], from).toMatch(new RegExp(`/industrias/consultoria/${to}$`));
  }
  // Other industries never had those slugs: they stay a 404.
  const gone = await request.get("/industrias/big-law/estrategia", { maxRedirects: 0 });
  expect(gone.status()).toBe(404);
});

test("the old addresses end on the new pages when followed", async ({ page }) => {
  await page.goto("/industrias/consultoria/caso-practico");
  await expect(page).toHaveURL(/\/industrias\/consultoria\/ejercicio$/);
  await page.goto("/industrias/consultoria/estrategia");
  await expect(page).toHaveURL(/\/industrias\/consultoria\/subsectores$/);
});

test("firm filter narrows the list", async ({ page }) => {
  await page.goto("/industrias/consultoria/empresas");
  await page.getByText("Filtrar por tipo y oficina").click();
  // Filters are `Chip`s (aria-pressed buttons) since U7.
  await page.getByRole("button", { name: "Big Four" }).click();
  await expect(page.getByRole("button", { name: "Big Four" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("4 empresas")).toBeVisible();
  await page.getByRole("button", { name: "Barcelona" }).click();
  await expect(page.getByText("2 empresas")).toBeVisible();
});

test("case happy path with the keyboard-friendly controls", async ({ page }) => {
  await page.goto("/industrias/consultoria/ejercicio");
  const next = page.getByRole("button", { name: "Siguiente paso" });
  const viewSummary = page.getByRole("button", { name: "Ver resumen" });
  const back = page.getByRole("button", { name: "Atrás" });
  const reset = page.getByRole("button", { name: "Reiniciar" });
  const stepBody = (label: string) => page.locator(`div[tabindex="-1"][aria-label="${label}"]`);
  const resultPill = page.getByRole("button", { name: /^Resultado/ });

  // Resultado pill starts disabled until prior steps are completed.
  await expect(resultPill).toBeDisabled();

  // Step 0 -> 1, then back 1 -> 0 unmounts "Atrás" and moves focus to .body
  await next.click(); // prompt -> questions
  await expect(stepBody("Preguntas")).toBeFocused();
  await back.click(); // questions -> prompt
  await expect(stepBody("Enunciado")).toBeFocused();

  await next.click(); // prompt -> questions
  await page.getByLabel(/solo café, o cualquier bebida/).check();
  await next.click();
  await page.getByLabel(/Embudo de demanda/).check();
  await next.click();
  await next.click(); // exhibit -> maths
  await expect(next).toBeDisabled();

  // Exhibit 1 figures stay visible in the persistent visual panel on Cálculo.
  const simSection = page.getByRole("region", {
    name: "Estimación de mercado: cafetería en estación de tren",
  });
  await expect(simSection.getByText("40.000", { exact: true }).first()).toBeVisible();
  await expect(simSection.getByText("18 %", { exact: true })).toBeVisible();
  await expect(simSection.getByText("60 %", { exact: true })).toBeVisible();
  await expect(simSection.getByText("25 %", { exact: true })).toBeVisible();

  const answerInput = page.getByLabel(/cafés al día vendería/);
  const checkBtn = page.getByRole("button", { name: "Comprobar" });

  // Before checking: aria-invalid and aria-describedby are omitted
  await expect(answerInput).not.toHaveAttribute("aria-invalid");
  await expect(answerInput).not.toHaveAttribute("aria-describedby");

  // Invalid (non-numeric) input sets aria-invalid="true" and aria-describedby
  await answerInput.fill("abc");
  await checkBtn.click();
  await expect(answerInput).toHaveAttribute("aria-invalid", "true");
  const feedbackId = await answerInput.getAttribute("aria-describedby");
  expect(feedbackId).toBeTruthy();
  const feedback = page.locator(`[id="${feedbackId}"]`);
  await expect(feedback).toHaveAttribute("role", "status");
  await expect(feedback).toContainText("Escribe solo un número");

  // Editing clears both aria-invalid and aria-describedby
  await answerInput.fill("500");
  await expect(answerInput).not.toHaveAttribute("aria-invalid");
  await expect(answerInput).not.toHaveAttribute("aria-describedby");

  // Wrong numeric input submitted via Enter sets aria-invalid="true" and aria-describedby
  await answerInput.press("Enter");
  await expect(answerInput).toHaveAttribute("aria-invalid", "true");
  await expect(answerInput).toHaveAttribute("aria-describedby", feedbackId!);
  await expect(feedback).toContainText("No coincide.");

  // Valid input submitted via Enter omits aria-invalid while keeping aria-describedby
  await answerInput.fill("1.080");
  await answerInput.press("Enter");
  await expect(page.getByText("Correcto.")).toBeVisible();
  await expect(answerInput).not.toHaveAttribute("aria-invalid");
  await expect(answerInput).toHaveAttribute("aria-describedby", feedbackId!);

  // Completed step pills allow revisiting earlier steps without losing progress.
  await page.getByRole("button", { name: /Preguntas/ }).click();
  await expect(stepBody("Preguntas")).toBeFocused();
  await page.getByRole("button", { name: /Cálculo/ }).click();
  await expect(stepBody("Cálculo")).toBeFocused();

  await next.click();
  await page.getByLabel(/Unos 1.080 cafés al día/).check();
  await expect(resultPill).toBeEnabled();
  await viewSummary.click(); // step 5 -> 6 moves focus to .body
  await expect(stepBody("Resultado")).toBeFocused();
  await expect(page.getByText(/1\.080 cafés al día/)).toBeVisible();
  await expect(simSection.getByText("Completado en este navegador")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copiar resumen" })).toBeVisible();
  await page.getByLabel(/Dije cada supuesto/).check();
  await expect(page.getByText(/Autoevaluación: 20 %/)).toBeVisible();

  // Resetting moves focus to .body at step 0 and clears answers.
  await reset.click();
  await expect(stepBody("Enunciado")).toBeFocused();
});

test("proceso lists the 2026 online tests with their sources", async ({ page }) => {
  await page.goto("/industrias/consultoria/proceso");
  await expect(
    page.getByRole("heading", { level: 2, name: "Pruebas online y uso de IA" }),
  ).toBeVisible();
  await expect(page.getByText(/Sova o TestGorilla/).first()).toBeVisible();
  const sources = page.getByRole("region", { name: "Fuentes" });
  // Sources are a drawer since U7: open it from the button, then read the entry.
  await sources.getByRole("button", { name: /Ver las \d+ fuentes/ }).click();
  const drawer = page.getByRole("dialog", { name: /^Fuentes/ });
  await expect(drawer.getByRole("link", { name: /Digital assessment/ })).toBeVisible();
});

test("dated programs live on the subsectores page", async ({ page }) => {
  await page.goto("/industrias/consultoria/subsectores");
  await expect(page.getByText(/octava edición/)).toBeVisible();
});
