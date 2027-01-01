import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const GUIDES = [
  {
    path: "/preparacion/guias/assessment-centres",
    title: "Assessment centres",
    sections: [
      "En 30 segundos",
      "Qué pruebas suele combinar una jornada de evaluación",
      "Cómo aportar en una dinámica de grupo sin dominar ni desaparecer",
      "Ejercicios con tiempo limitado y presentaciones",
      "Cómo prepararte antes de la jornada",
      "Errores habituales",
    ],
    expectedSources: 5,
    expectedLinks: [
      "/preparacion/guias/entrevistas-de-caso",
      "/preparacion/ejercicios",
      "/preparacion/preguntas",
    ],
  },
  {
    path: "/preparacion/guias/pruebas-de-modelizacion",
    title: "Pruebas de modelización",
    sections: [
      "En 30 segundos",
      "Dónde aparecen y qué evalúan",
      "Los cuatro bloques que conviene dominar",
      "Reglas de orden en hoja de cálculo bajo presión",
      "Cómo practicar en bloques cortos",
      "Errores habituales",
    ],
    expectedSources: 6,
    expectedLinks: [
      "/preparacion/ejercicios",
      "/industrias/banca-de-inversion/proceso",
      "/industrias/banca-de-inversion/ejercicio",
      "/preparacion/practica-ia?industria=banca-de-inversion",
    ],
  },
  {
    path: "/preparacion/guias/entrevistas-tecnicas",
    title: "Entrevistas técnicas",
    sections: [
      "En 30 segundos",
      "Dos familias distintas bajo el mismo nombre",
      "Cómo pensar en voz alta cuando no sabes la respuesta al instante",
      "Checklist práctico por perfil",
      "Plan de práctica con herramientas de Path",
      "Errores habituales",
    ],
    expectedSources: 6,
    expectedLinks: [
      "/preparacion/preguntas",
      "/preparacion/ejercicios",
      "/preparacion/practica-ia",
      "/industrias/inteligencia-artificial/ejercicio",
      "/industrias/data-science/ejercicio",
    ],
  },
] as const;

for (const guide of GUIDES) {
  test(`${guide.path} renders full cited article, ToC, sources drawer, review metadata, error report and JSON-LD`, async ({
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

    // Direct workflow links to Path's tools and industry exercises.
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
