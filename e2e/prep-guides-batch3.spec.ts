import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const GUIDES = [
  {
    path: "/preparacion/guias/fit-y-comportamiento",
    title: "Fit y comportamiento",
    sections: [
      "En 30 segundos",
      "Qué miden las preguntas de fit y comportamiento",
      "El método STAR sin sonar a guion",
      "Construye un banco de cinco historias",
      "Las tres preguntas que siempre vuelven",
      "Cómo practicar antes de la entrevista",
      "Errores habituales",
    ],
    expectedSources: 5,
    expectedLinks: ["/preparacion/preguntas", "/preparacion/practica-ia", "/preparacion/cv"],
    expectedTemplates: 0,
  },
  {
    path: "/preparacion/guias/networking",
    title: "Networking",
    sections: [
      "En 30 segundos",
      "Para qué sirve el networking y qué no es",
      "Dónde encontrar a personas que responden",
      "Tres plantillas listas para adaptar",
      "Cómo llevar un coffee chat de 15 minutos",
      "Dónde empezar hoy",
      "Errores habituales",
    ],
    expectedSources: 5,
    expectedLinks: ["/comunidad/asociaciones", "/eventos", "/industrias/consultoria/personas"],
    expectedTemplates: 3,
  },
] as const;

for (const guide of GUIDES) {
  test(`${guide.path} renders full cited article, sources drawer, review metadata, error report and JSON-LD`, async ({
    page,
  }) => {
    await page.goto(guide.path);
    const main = page.getByRole("main");

    await expect(main.getByRole("heading", { level: 1, name: guide.title })).toBeVisible();
    await expect(main.getByText(/\d+ min de lectura/)).toBeVisible();
    await expect(main.getByText(/Revisada el/).first()).toBeVisible();

    // Full article renders; outline placeholder and draft status must not appear.
    const article = main.locator("article#guia-articulo");
    await expect(article).toBeVisible();
    await expect(main.getByRole("heading", { name: "Qué cubre esta página" })).toHaveCount(0);
    await expect(main.getByText("En preparación")).toHaveCount(0);

    for (const section of guide.sections) {
      await expect(article.getByRole("heading", { level: 2, name: section })).toBeVisible();
    }

    // Every table-of-contents anchor points at a unique heading id on the page.
    const missingTocTargets = await page.evaluate(() =>
      [...document.querySelectorAll('nav[aria-label="En esta página"] a')]
        .map((a) => a.getAttribute("href")?.slice(1) ?? "")
        .filter((id) => !document.getElementById(id)),
    );
    expect(missingTocTargets).toEqual([]);

    const h2Ids = await page.evaluate(() =>
      [...document.querySelectorAll("article h2[id]:not(dialog h2)")].map((h) => h.id),
    );
    expect(h2Ids.length).toBe(guide.sections.length);
    expect(new Set(h2Ids).size).toBe(h2Ids.length);

    if (guide.expectedTemplates > 0) {
      await expect(article.getByText("Plantilla: cambia lo que va entre corchetes")).toHaveCount(
        guide.expectedTemplates,
      );
      await expect(article.getByRole("button", { name: "Copiar" })).toHaveCount(
        guide.expectedTemplates,
      );
    }

    // Citations and sources drawer work together.
    const inlineCites = article.locator('a[href^="#fuente-"]:visible');
    expect(await inlineCites.count()).toBeGreaterThanOrEqual(guide.expectedSources);

    const sourcesRegion = article.getByRole("region", { name: "Fuentes" });
    await expect(sourcesRegion).toBeVisible();
    await sourcesRegion.getByRole("button", { name: /Ver las \d+ fuentes/ }).click();

    const drawer = page.getByRole("dialog", { name: /^Fuentes/ });
    await expect(drawer).toBeVisible();
    expect(await drawer.getByRole("link").count()).toBe(guide.expectedSources);
    await expect(drawer.getByRole("link").first()).toHaveAttribute("href", /^https?:\/\//);
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();

    // Clicking an in-text citation opens the drawer focused on that source.
    await inlineCites.first().click();
    await expect(drawer).toBeVisible();
    await expect(drawer.locator("li[data-hit]")).toHaveCount(1);
    await drawer.getByRole("button", { name: "Cerrar" }).click();
    await expect(drawer).toBeHidden();

    // Review metadata and error report strip are present inside the article footer.
    await expect(article.getByText(/Revisado por el equipo fundador/i)).toBeVisible();
    const errorReport = article.locator('aside[aria-label="Informar de un error"]');
    await expect(errorReport).toBeVisible();
    await expect(errorReport.getByRole("link", { name: "Avisar de un error" })).toBeVisible();

    // Direct workflow links to Path's tools and community pages.
    for (const href of guide.expectedLinks) {
      await expect(article.locator(`a[href="${href}"]`)).toBeVisible();
    }

    // Structured data includes BreadcrumbList and Article.
    const ldTypes = await page.evaluate(() =>
      [...document.querySelectorAll('script[type="application/ld+json"]')]
        .map((s) => {
          try {
            return JSON.parse(s.textContent ?? "{}")["@type"];
          } catch {
            return null;
          }
        })
        .filter(Boolean),
    );
    expect(ldTypes).toContain("BreadcrumbList");
    expect(ldTypes).toContain("Article");
  });

  test(`${guide.path} passes WCAG 2.2 AA and has zero horizontal overflow at desktop and 375 px`, async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 375, height: 812 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(guide.path);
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
}
