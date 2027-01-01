import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PATH = "/preparacion/cv";
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("CV guide renders heading, sections, before/after examples, sector cards, links, review meta and JSON-LD", async ({
  page,
}) => {
  await page.goto(PATH);
  const main = page.getByRole("main");

  await expect(
    main.getByRole("heading", { level: 1, name: "Prepara tu CV y carta" }),
  ).toBeVisible();

  // Outline stub placeholder must not appear anymore.
  await expect(main.getByRole("heading", { name: "Qué cubre esta página" })).toHaveCount(0);

  const article = main.locator("article#guia-articulo");
  await expect(article).toBeVisible();

  for (const heading of [
    "En 30 segundos",
    "Antes y después: cómo reescribir tus logros",
    "Qué cambia según el sector",
    "España frente a Londres o procesos en inglés",
    "Plantillas listas para copiar o descargar",
    "Último paso antes de enviar",
  ]) {
    await expect(article.getByRole("heading", { level: 2, name: heading })).toBeVisible();
  }

  // Before/after comparison cards.
  for (const example of [
    "Prácticas o beca de verano",
    "Asociación o proyecto universitario",
    "Trabajo a tiempo parcial o TFG",
  ]) {
    await expect(article.getByRole("heading", { level: 3, name: example })).toBeVisible();
  }

  // Four sector cards with direct links to industry selection process guides.
  for (const href of [
    "/industrias/consultoria/proceso",
    "/industrias/banca-de-inversion/proceso",
    "/industrias/big-law/proceso",
    "/industrias/inteligencia-artificial/proceso",
  ]) {
    await expect(article.locator(`a[href="${href}"]`)).toBeVisible();
  }

  // Quick links and final CTA links to CV review and fit checker.
  await expect(main.locator('a[href="/preparacion/cv/revisar"]').first()).toBeVisible();
  await expect(main.locator('a[href="/encaje"]').first()).toBeVisible();
  await expect(article.getByRole("link", { name: /^Revisar CV/ })).toHaveAttribute(
    "href",
    "/preparacion/cv/revisar",
  );
  await expect(article.getByRole("link", { name: /^Encaje/ })).toHaveAttribute("href", "/encaje");

  // Review metadata and error report strip inside article footer.
  await expect(article.getByText(/Revisado por el equipo fundador/i)).toBeVisible();
  const errorReport = article.locator('aside[aria-label="Informar de un error"]');
  await expect(errorReport).toBeVisible();
  await expect(errorReport.getByRole("link", { name: "Avisar de un error" })).toBeVisible();

  // Structured data includes BreadcrumbList and Article.
  const ldTypes = await page.evaluate(() =>
    [...document.querySelectorAll('script[type="application/ld+json"]')]
      .map((script) => {
        try {
          return JSON.parse(script.textContent ?? "{}")["@type"];
        } catch {
          return null;
        }
      })
      .filter(Boolean),
  );
  expect(ldTypes).toContain("BreadcrumbList");
  expect(ldTypes).toContain("Article");
});

test("template workshop switches between Spanish CV, English CV and cover letter, copies with toast and downloads .txt", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await page.goto(PATH);

  const tablist = page.getByRole("tablist", { name: "Tipo de plantilla" });
  const tabs = tablist.getByRole("tab");
  const spanishTab = tablist.getByRole("tab", { name: "CV en español" });
  const englishTab = tablist.getByRole("tab", { name: "CV en inglés" });
  const letterTab = tablist.getByRole("tab", { name: "Carta de presentación" });
  const preview = page.getByTestId("cv-template-preview");

  // Every tab's aria-controls resolves to an existing role="tabpanel" in the DOM.
  await expect(tabs).toHaveCount(3);
  const tabCount = await tabs.count();
  for (let i = 0; i < tabCount; i++) {
    const tab = tabs.nth(i);
    const tabId = await tab.getAttribute("id");
    const panelId = await tab.getAttribute("aria-controls");
    expect(tabId).toBeTruthy();
    expect(panelId).toBeTruthy();

    const panel = page.locator(`[id="${panelId}"]`);
    await expect(panel).toHaveCount(1);
    await expect(panel).toHaveAttribute("role", "tabpanel");
    await expect(panel).toHaveAttribute("aria-labelledby", tabId!);
  }

  const spanishPanel = page.locator(`[id="${await spanishTab.getAttribute("aria-controls")}"]`);
  const englishPanel = page.locator(`[id="${await englishTab.getAttribute("aria-controls")}"]`);
  const letterPanel = page.locator(`[id="${await letterTab.getAttribute("aria-controls")}"]`);

  // Default: Spanish CV template is visible; inactive panels remain hidden in the DOM.
  await expect(spanishTab).toHaveAttribute("aria-selected", "true");
  await expect(englishTab).toHaveAttribute("aria-selected", "false");
  await expect(letterTab).toHaveAttribute("aria-selected", "false");
  await expect(spanishPanel).not.toHaveAttribute("hidden", "");
  await expect(spanishPanel).toBeVisible();
  await expect(englishPanel).toHaveAttribute("hidden", "");
  await expect(englishPanel).toBeHidden();
  await expect(letterPanel).toHaveAttribute("hidden", "");
  await expect(letterPanel).toBeHidden();
  await expect(preview).toContainText("FORMACIÓN ACADÉMICA");
  await expect(preview).toHaveAttribute("lang", "es");
  await expect(preview).toHaveAttribute("tabindex", "0");

  // Switch to English CV template.
  await englishTab.click();
  await expect(englishTab).toHaveAttribute("aria-selected", "true");
  await expect(spanishTab).toHaveAttribute("aria-selected", "false");
  await expect(letterTab).toHaveAttribute("aria-selected", "false");
  await expect(englishPanel).not.toHaveAttribute("hidden", "");
  await expect(englishPanel).toBeVisible();
  await expect(spanishPanel).toHaveAttribute("hidden", "");
  await expect(spanishPanel).toBeHidden();
  await expect(letterPanel).toHaveAttribute("hidden", "");
  await expect(letterPanel).toBeHidden();
  await expect(preview).toContainText("EXTRACURRICULARS & LEADERSHIP");
  await expect(preview).toHaveAttribute("lang", "en");

  // Download English template as .txt.
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Descargar .txt" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("plantilla-cv-en.txt");

  // Switch to Spanish cover letter template via keyboard ArrowRight.
  await englishTab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(letterTab).toBeFocused();
  await expect(letterTab).toHaveAttribute("aria-selected", "true");
  await expect(englishTab).toHaveAttribute("aria-selected", "false");
  await expect(spanishTab).toHaveAttribute("aria-selected", "false");
  await expect(letterPanel).not.toHaveAttribute("hidden", "");
  await expect(letterPanel).toBeVisible();
  await expect(spanishPanel).toHaveAttribute("hidden", "");
  await expect(spanishPanel).toBeHidden();
  await expect(englishPanel).toHaveAttribute("hidden", "");
  await expect(englishPanel).toBeHidden();
  await expect(preview).toContainText("Asunto: Candidatura para");

  // Copy template and verify toast notification appears.
  await page.getByRole("button", { name: "Copiar plantilla" }).click();
  const toastRegion = page.getByRole("region", { name: "Avisos" });
  await expect(toastRegion).toContainText(/Plantilla copiada/i);
});

test("template workshop shows fallback toast when clipboard write fails", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")),
      },
    });
  });

  await page.goto(PATH);

  const copyButton = page.getByRole("button", { name: "Copiar plantilla" });
  await copyButton.click();

  const toastRegion = page.getByRole("region", { name: "Avisos" });
  await expect(toastRegion).toContainText(
    "No se pudo copiar automáticamente. Selecciona el texto en el recuadro.",
  );
  await expect(copyButton).toBeVisible();
});

test("WCAG 2.2 AA check and zero horizontal overflow on desktop and 375 px", async ({ page }) => {
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 375, height: 812 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto(PATH);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(400);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow at ${viewport.width}px`).toBe(false);

    const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    const summary = violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
    }));
    expect(summary, `axe violations at ${viewport.width}px`).toEqual([]);
  }
});

test("?industria= highlights matching sector advice, shows banner, forwards CTAs, and ignores invalid slugs", async ({
  page,
}) => {
  await page.goto(`${PATH}?industria=banca-de-inversion`);
  const main = page.getByRole("main");

  const banner = main.getByRole("region", { name: "Sector activo" });
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("Banca de inversión");

  await expect(main.getByRole("link", { name: /^Revisar CV con IA/ })).toHaveAttribute(
    "href",
    "/preparacion/cv/revisar?industria=banca-de-inversion",
  );
  await expect(main.getByRole("link", { name: "Comprobar encaje" })).toHaveAttribute(
    "href",
    "/encaje?industria=banca-de-inversion",
  );

  const activeCard = main.locator('li[data-active="true"]');
  await expect(activeCard).toHaveCount(1);
  await expect(activeCard).toContainText("Banca de inversión y private equity");
  await expect(activeCard).toContainText("Tu sector");

  // Clearing the sector filter returns to the base guide URL.
  await banner.getByRole("link", { name: "Quitar filtro de sector" }).click();
  await expect(page).toHaveURL(/\/preparacion\/cv$/);
  await expect(main.getByRole("region", { name: "Sector activo" })).toHaveCount(0);

  // Unknown industry slug safely falls back to the unfiltered default view.
  await page.goto(`${PATH}?industria=invalid-slug`);
  await expect(main.getByRole("region", { name: "Sector activo" })).toHaveCount(0);
  await expect(main.locator('li[data-active="true"]')).toHaveCount(0);
  await expect(main.getByRole("link", { name: /^Revisar CV con IA/ })).toHaveAttribute(
    "href",
    "/preparacion/cv/revisar",
  );
});
