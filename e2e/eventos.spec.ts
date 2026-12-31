import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { closeFilters, openFilters } from "./helpers";

test("eventos: list from YAML with sources, honest dates and a calendar file", async ({ page }) => {
  await page.goto("/eventos");
  await expect(
    page.getByRole("heading", { level: 1, name: "Eventos para estudiantes" }),
  ).toBeVisible();

  // Every card has one official link to an https page.
  const cards = page.locator('section[aria-labelledby^="ev-"] li');
  const count = await cards.count();
  expect(count).toBeGreaterThanOrEqual(8);
  const official = page.getByRole("link", { name: /^Web oficial/ });
  expect(await official.count()).toBe(count);
  await expect(official.first()).toHaveAttribute("href", /^https:\/\//);

  // Without dates: the card says so and there is no calendar link; no date is invented.
  const forempleo = cards.filter({ hasText: "Forempleo UC3M" });
  await expect(forempleo).toContainText("Fechas en la web oficial");
  await expect(forempleo.getByRole("link", { name: /Añadir al calendario/ })).toHaveCount(0);

  // With future dates: the date as published and an .ics download that matches it.
  const hackudc = cards.filter({ hasText: "HackUDC" });
  await expect(hackudc).toContainText("26 al 28 de febrero de 2027");
  const link = hackudc.getByRole("link", { name: /Añadir al calendario/ });
  const res = await page.request.get((await link.getAttribute("href"))!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/calendar");
  const ics = await res.text();
  expect(ics).toContain("DTSTART;VALUE=DATE:20270226");
  expect(ics).toContain("DTEND;VALUE=DATE:20270301");

  // Past events are grouped apart and offer no calendar file.
  const past = page.locator('section[aria-labelledby="ev-pasados"]');
  await expect(past.getByRole("link", { name: /Añadir al calendario/ })).toHaveCount(0);
  await expect(past).toContainText("Última edición");

  // An id without dates has no file.
  expect((await page.request.get("/eventos/ics/uc3m-forempleo")).status()).toBe(404);
});

test("eventos: static fallback renders full catalog without JS and URL params filter on hydration", async ({
  browser,
  page,
}) => {
  // With JavaScript off, the statically prerendered HTML displays the complete unfiltered catalog.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const noJsPage = await context.newPage();
  const res = await noJsPage.goto("/eventos");
  expect(res?.status()).toBe(200);
  const noJsCards = noJsPage.locator('section[aria-labelledby^="ev-"] li');
  expect(await noJsCards.count()).toBeGreaterThanOrEqual(8);
  await context.close();

  // With JavaScript on, deep-linked URL params filter immediately on hydration and keep .ics synced.
  await page.goto("/eventos?industria=big-law");
  const cards = page.locator('section[aria-labelledby^="ev-"] li');
  await expect(cards.filter({ hasText: "Feria del Empleo ICAB" })).toHaveCount(1);
  await expect(cards.filter({ hasText: "HackUDC" })).toHaveCount(0);
  // An event open to every industry stays under any industry.
  await expect(cards.filter({ hasText: "Forempleo UC3M" })).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Descargar calendario \(\.ics\)/ })).toHaveAttribute(
    "href",
    "/eventos/ics/industria/big-law",
  );

  await page.goto("/eventos?ciudad=Barcelona&formato=presencial");
  await expect(cards.filter({ hasText: "HackUPC" })).toHaveCount(1);
  await expect(cards.filter({ hasText: "HackUDC" })).toHaveCount(0);

  // Unknown values are ignored instead of emptying the page.
  await page.goto("/eventos?industria=nope&ciudad=Atlantis");
  expect(await cards.count()).toBeGreaterThanOrEqual(8);
  // Secondary /alertas link carries active industry context and filtered .ics reflects active filters.
  await page.goto("/eventos");
  await expect(
    page.getByRole("link", { name: "Activar alertas semanales por email" }),
  ).toHaveAttribute("href", "/alertas");

  await page.goto("/eventos?industria=consultoria&ciudad=Madrid&formato=presencial");
  await expect(
    page.getByRole("link", { name: "Activar alertas semanales de Consultoría" }),
  ).toHaveAttribute("href", "/alertas?industria=consultoria");
  const filteredIcsLink = page.getByRole("link", {
    name: "Descargar calendario (.ics) de Consultoría (Madrid, presencial)",
  });
  await expect(filteredIcsLink).toHaveAttribute(
    "href",
    "/eventos/ics/industria/consultoria?ciudad=Madrid&formato=presencial",
  );
  const filteredRes = await page.request.get((await filteredIcsLink.getAttribute("href"))!);
  expect(filteredRes.status()).toBe(200);
  const filteredIcs = await filteredRes.text();
  expect(filteredIcs).toContain("X-WR-CALNAME:Path: Eventos de Consultoría (Madrid\\, presencial)");
  expect(filteredIcs).not.toContain("HackUDC");
  expect(filteredIcs).not.toContain("South Summit");
});

test("eventos: chips navigate, mark the active filter and the empty state links back", async ({
  page,
}) => {
  await page.goto("/eventos");
  await openFilters(page);
  await page
    .getByRole("group", { name: "Industria" })
    .getByRole("link", { name: "Big Law" })
    .click();
  await closeFilters(page);
  await expect(page).toHaveURL(/industria=big-law/);
  await openFilters(page);
  await expect(
    page.getByRole("group", { name: "Industria" }).getByRole("link", { name: "Big Law" }),
  ).toHaveAttribute("aria-current", "true");
  await closeFilters(page);

  await page.goto("/eventos?industria=emprendimiento&ciudad=Barcelona");
  await expect(
    page.getByRole("heading", { name: "Ningún evento con estos filtros" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Quitar todos los filtros" }).click();
  await expect(page).toHaveURL(/\/eventos$/);
});

test("eventos: no horizontal scroll and axe clean", async ({ page }) => {
  await page.goto("/eventos");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
