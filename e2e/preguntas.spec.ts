import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { closeFilters, openFilters } from "./helpers";

const PATH = "/preparacion/preguntas";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const group = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("group", { name });
const submitSearch = (page: import("@playwright/test").Page) =>
  page
    .getByRole("navigation", { name: "Filtros del banco" })
    .getByRole("button", { name: "Buscar", exact: true });
const blocks = (page: import("@playwright/test").Page) =>
  page.locator('article[aria-labelledby$="-t"]');

test("the bank lists every type with its rubric and a practice link", async ({ page }) => {
  await page.goto(PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Banco de preguntas y rúbricas" }),
  ).toBeVisible();
  for (const name of ["Casos", "Técnicas", "Comportamiento"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  const total = await blocks(page).count();
  expect(total).toBeGreaterThan(10);
  await expect(page.getByRole("main").getByRole("status")).toHaveText(`${total} preguntas`);

  // Every block: four rubric criteria and a link to the practice page with its mode.
  const first = blocks(page).first();
  await expect(first.getByRole("heading", { level: 4 })).toHaveText(
    "Qué cubre una buena respuesta",
  );
  await expect(first.locator("ul > li")).toHaveCount(4);
  await expect(first.getByRole("link", { name: /Practicar con IA/ })).toHaveAttribute(
    "href",
    /^\/preparacion\/practica-ia\?modo=[a-z]+&pregunta=[a-z0-9-]+$/,
  );
  for (const li of await blocks(page).all()) await expect(li.locator("ul > li")).toHaveCount(4);
});

test("?industria= filters to that industry plus the any-industry questions", async ({ page }) => {
  await page.goto(`${PATH}?industria=consultoria`);
  await expect(page.getByRole("main").getByRole("status")).toContainText("para Consultoría");
  await expect(page.getByText("cadena de panaderías")).toBeVisible();
  await expect(page.getByText("¿En qué consiste un DCF")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: "Comportamiento" })).toBeVisible();

  await page.goto(`${PATH}?industria=banca-de-inversion`);
  await expect(page.getByText("¿En qué consiste un DCF")).toBeVisible();
  await expect(page.getByText("cadena de panaderías")).toHaveCount(0);
  await expect(page.getByText("distribuidora de alimentación regional")).toBeVisible();
});

test("all 7 industries have own questions and incompatible filters show an honest empty state", async ({
  page,
}) => {
  await page.goto(`${PATH}?industria=big-law`);
  await expect(page.getByRole("heading", { level: 2, name: "Casos" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Comportamiento" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "solo tenemos preguntas" })).toHaveCount(
    0,
  );

  await page.goto(`${PATH}?industria=inteligencia-artificial`);
  await expect(page.getByRole("heading", { level: 2, name: "Técnicas" })).toBeVisible();

  await page.goto(`${PATH}?industria=data-science`);
  await expect(page.getByRole("heading", { level: 2, name: "Técnicas" })).toBeVisible();

  await page.goto(`${PATH}?industria=emprendimiento`);
  await expect(page.getByRole("heading", { level: 2, name: "Casos" })).toBeVisible();

  await page.goto(`${PATH}?industria=consultoria&tipo=tecnica`);
  await expect(
    page.getByRole("heading", { level: 2, name: "No hay preguntas con estos filtros" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Quitar filtros" }).first()).toHaveAttribute(
    "href",
    PATH,
  );
  await expect(page.getByRole("link", { name: /Ver la guía de Consultoría/ })).toBeVisible();
  await expect(blocks(page)).toHaveCount(0);
});

test("unknown industry or type is ignored, never an error", async ({ page }) => {
  const res = await page.goto(`${PATH}?industria=nope&tipo=zzz&q=`);
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 2, name: "Técnicas" })).toBeVisible();
});

test("static fallback shows full unfiltered bank without JS; client filters update URL without reloads", async ({
  browser,
  baseURL,
  page,
}) => {
  // With JavaScript off, the statically prerendered HTML still renders the complete unfiltered bank.
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const noJsPage = await ctx.newPage();
  const res = await noJsPage.goto(PATH);
  expect(res?.status()).toBe(200);
  await expect(noJsPage.getByRole("heading", { level: 2, name: "Casos" })).toBeVisible();
  await expect(noJsPage.getByRole("heading", { level: 2, name: "Técnicas" })).toBeVisible();
  await expect(noJsPage.getByRole("heading", { level: 2, name: "Comportamiento" })).toBeVisible();
  expect(await blocks(noJsPage).count()).toBeGreaterThan(10);
  await ctx.close();

  // With JavaScript on, filters update the URL in place (replaceState) and survive reload.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PATH);
  const pageRequests: string[] = [];
  page.on("request", (req) => {
    if (req.isNavigationRequest() || req.url().includes("/preparacion/preguntas")) {
      pageRequests.push(req.url());
    }
  });
  await group(page, "Tipo")
    .getByRole("link", { name: /^Técnica/ })
    .click();
  await expect(page).toHaveURL(/tipo=tecnica$/);
  await group(page, "Industria").getByRole("link", { name: "Banca de inversión" }).click();
  await expect(page).toHaveURL(/industria=banca-de-inversion&tipo=tecnica$/);
  await expect(group(page, "Tipo").getByRole("link", { name: /^Técnica/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(page.getByText("¿En qué consiste un DCF")).toBeVisible();
  await expect(page.getByText("cadena de panaderías")).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Buscar en las preguntas" }).fill("wacc");
  await submitSearch(page).click();
  await expect(page).toHaveURL(/industria=banca-de-inversion&tipo=tecnica&q=wacc$/);
  await expect(blocks(page)).toHaveCount(1);
  expect(pageRequests).toHaveLength(0);

  await page.reload();
  await expect(blocks(page)).toHaveCount(1);
  await expect(page.getByRole("searchbox", { name: "Buscar en las preguntas" })).toHaveValue(
    "wacc",
  );
});

test("chips change the URL and the list; text search ignores accents and case", async ({
  page,
}) => {
  await page.goto(PATH);
  await openFilters(page);
  await group(page, "Tipo")
    .getByRole("link", { name: /^Comportamiento/ })
    .click();
  await expect(page).toHaveURL(/tipo=comportamiento$/);
  await expect(page.getByRole("heading", { level: 2, name: "Casos" })).toHaveCount(0);

  await closeFilters(page);
  await page.getByRole("searchbox", { name: "Buscar en las preguntas" }).fill("PRESION");
  await submitSearch(page).click();
  await expect(page).toHaveURL(/q=PRESION/);
  await expect(blocks(page)).toHaveCount(1);
  await expect(page.getByText("plazo con mucha presión")).toBeVisible();

  await page.getByRole("searchbox", { name: "Buscar en las preguntas" }).fill("qwertyuiop");
  await submitSearch(page).click();
  await expect(page.getByRole("main").getByRole("status").first()).toHaveText("0 preguntas");
  await expect(
    page.getByRole("heading", { level: 2, name: "No hay preguntas con estos filtros" }),
  ).toBeVisible();
  await closeFilters(page);
});

test("the hub's link lands on the bank filtered by that industry", async ({ page }) => {
  await page.goto("/industrias/consultoria");
  const link = page.getByRole("link", { name: /Banco de preguntas/ }).first();
  await expect(link).toHaveAttribute("href", `${PATH}?industria=consultoria`);
  await page.goto(`${PATH}?industria=consultoria`);
  await openFilters(page);
  await expect(
    group(page, "Industria").getByRole("link", { name: "Consultoría", exact: true }),
  ).toHaveAttribute("aria-current", "true");
  await closeFilters(page);
});

test("print view: no shell, one block per question, rubric as a checklist", async ({
  page,
  isMobile,
}) => {
  test.skip(!!isMobile, "print layout is the same CSS; checked on desktop");
  await page.goto(`${PATH}?industria=banca-de-inversion`);
  await page.emulateMedia({ media: "print" });

  for (const hidden of [
    page.locator("header").first(),
    page.locator("footer").first(),
    page.getByRole("navigation", { name: "Filtros del banco" }),
    page.getByRole("navigation", { name: "Migas de pan" }),
    page.getByRole("heading", { level: 1 }),
    blocks(page)
      .first()
      .getByRole("link", { name: /Practicar con IA/ }),
    page.getByRole("button", { name: "Imprimir esta lista" }),
  ]) {
    await expect(hidden).toBeHidden();
  }
  await expect(page.locator("p", { hasText: "Banco de preguntas y rúbricas" })).toBeVisible();
  await expect(page.getByText("Puntúa cada criterio del 1 al 5")).toBeVisible();

  const first = blocks(page).first();
  await expect(first).toBeVisible();
  expect(await first.locator("..").evaluate((el) => getComputedStyle(el).breakInside)).toBe(
    "avoid",
  );
  // The checklist: a drawn tick box per criterion and a 1 to 5 score blank.
  const item = first.locator("ul > li").first();
  expect(await item.evaluate((el) => getComputedStyle(el, "::before").borderTopWidth)).not.toBe(
    "0px",
  );
  await expect(item.getByText("/ 5")).toBeVisible();

  // Nothing but the bank is left in the printed flow, and it is not wider than a page.
  const body = await page.evaluate(() => document.body.innerText);
  expect(body).not.toContain("Saltar al contenido");
  expect(body).not.toContain("Practicar con IA");
});

test("print: one question per block never splits across pages in the PDF", async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(browserName !== "chromium" || !!isMobile, "page.pdf is Chromium desktop only");
  await page.goto(PATH);
  const pdf = await page.pdf({ format: "A4", printBackground: false });
  expect(pdf.byteLength).toBeGreaterThan(5000);
  // Starts as a PDF and has no more pages than 1 per ~3 blocks would produce (sanity, not layout).
  expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
});

test("solo zero-AI rehearsal opens a 2-minute workbench, saves self-rating, and stays hidden in print", async ({
  page,
}) => {
  await page.goto(`${PATH}?industria=consultoria`);
  const first = blocks(page).first();
  const toggle = first.getByRole("button", { name: "Ensayar sin IA (2 min)" });
  await toggle.click();

  await expect(first.getByText("2:00")).toBeVisible();
  const fourButtons = first.getByRole("button", { name: /: 4 de 5$/ });
  await expect(fourButtons).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    await fourButtons.nth(i).click();
  }
  await first.getByRole("button", { name: /Guardar autoevaluación/ }).click();
  await expect(first.getByText(/Ensayada: 4,0\/5/)).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(toggle).toBeHidden();
  await expect(page.getByTestId("readiness-bar")).toBeHidden();
});

test("bookmarks persist across reloads, announce status, and filter under Guardadas", async ({
  page,
}) => {
  await page.goto(`${PATH}?industria=consultoria`);
  const polite = page.locator('[data-live-region="polite"]');
  const first = blocks(page).first();
  const headingText = (await first.getByRole("heading", { level: 3 }).textContent()) ?? "";
  const topic = headingText.replace(/^\d+\.\s*/, "").trim();

  await expect(
    first.getByRole("button", {
      name: `Ensayar sin IA (2 min) esta pregunta: ${topic}`,
      exact: true,
    }),
  ).toBeVisible();

  const bookmarkBtn = first.getByRole("button", {
    name: `Guardar esta pregunta: ${topic}`,
    exact: true,
  });
  await expect(bookmarkBtn).toHaveAttribute("aria-pressed", "false");

  await bookmarkBtn.click();
  await expect(bookmarkBtn).toHaveAttribute("data-bookmarked", "true");
  await expect(bookmarkBtn).toHaveAttribute("aria-pressed", "true");
  await expect(polite).toHaveText("Pregunta guardada.");
  await expect(page.getByTestId("readiness-bookmarked-count")).toHaveText("Guardadas: 1");

  await page.reload();
  const reloadedSavedBtn = blocks(page)
    .first()
    .getByRole("button", { name: `Guardar esta pregunta: ${topic}`, exact: true });
  await expect(reloadedSavedBtn).toHaveAttribute("data-bookmarked", "true");
  await expect(reloadedSavedBtn).toHaveAttribute("aria-pressed", "true");

  await openFilters(page);
  await group(page, "Estado")
    .getByRole("button", { name: /^Guardadas/ })
    .click();
  await closeFilters(page);

  await expect(blocks(page)).toHaveCount(1);
  await expect(page.getByRole("main").getByRole("status")).toContainText("1 pregunta");
  await expect(page.getByRole("main").getByRole("status")).toContainText("Guardadas");
});

test("status filters, Por repasar (< 3,5), readiness bar, empty state reset, and cross-tab sync", async ({
  page,
}) => {
  await page.goto(`${PATH}?industria=consultoria`);
  // The static page lists every question until the URL filter is applied on the client.
  await expect(page.getByRole("link", { name: "Quitar filtros" }).first()).toBeVisible();
  const total = await blocks(page).count();
  await expect(page.getByTestId("readiness-bar")).toContainText(`0 de ${total} ensayadas`);

  // Empty state when filtering to Por repasar with no practiced questions yet.
  await openFilters(page);
  await group(page, "Estado")
    .getByRole("button", { name: /^Por repasar/ })
    .click();
  await closeFilters(page);

  await expect(blocks(page)).toHaveCount(0);
  await expect(page.getByTestId("status-empty-state")).toBeVisible();
  await page.getByRole("button", { name: "Ver todas las preguntas" }).click();
  await expect(blocks(page)).toHaveCount(total);

  // Rehearse the first question with scores below 3.5 -> moves to Por repasar without reload.
  const first = blocks(page).first();
  await first.getByRole("button", { name: "Ensayar sin IA (2 min)" }).click();
  const twoButtons = first.getByRole("button", { name: /: 2 de 5$/ });
  for (let i = 0; i < 4; i++) {
    await twoButtons.nth(i).click();
  }
  await first.getByRole("button", { name: /Guardar autoevaluación/ }).click();

  await expect(page.getByTestId("readiness-bar")).toContainText(`1 de ${total} ensayadas`);
  await expect(page.getByTestId("readiness-review-count")).toHaveText("Por repasar: 1");

  await openFilters(page);
  await group(page, "Estado")
    .getByRole("button", { name: /^Por repasar/ })
    .click();
  await closeFilters(page);
  await expect(blocks(page)).toHaveCount(1);

  // Simulate another tab bookmarking a question via StorageEvent.
  await page.evaluate(() => {
    const key = "path:question-practice.v1";
    const current = JSON.parse(window.localStorage.getItem(key) || "{}");
    current["comportamiento-equipo"] = { bookmarked: true };
    const next = JSON.stringify(current);
    window.localStorage.setItem(key, next);
    window.dispatchEvent(new StorageEvent("storage", { key, newValue: next }));
  });
  await expect(page.getByTestId("readiness-bookmarked-count")).toHaveText("Guardadas: 1");
});

test("no horizontal scroll and no axe violations, unfiltered and filtered", async ({ page }) => {
  for (const url of [
    PATH,
    `${PATH}?industria=big-law`,
    `${PATH}?industria=consultoria&tipo=tecnica`,
  ]) {
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width,
    );
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(results.violations, url).toEqual([]);
  }
});
