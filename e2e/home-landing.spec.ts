import { readFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { INDUSTRIES } from "../content/catalog";

// The home below the hero (docs/decisions.md 016): logo wall, sectors, stages, promises, the route
// that joins them and the closing scene. The hero has its own spec (home-v7-hero).
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const LOGOS_YAML = readFileSync(path.join(__dirname, "..", "config", "logos.yaml"), "utf8");
const FIRMS = (LOGOS_YAML.match(/^ {2}- id:/gm) ?? []).length;
const FIRM_INDUSTRIES = new Set(
  [...LOGOS_YAML.matchAll(/^ {4}industry: "([^"]+)"/gm)].map((m) => m[1]),
);

const region = (page: Page, name: string) => page.getByRole("region", { name });
const wall = (page: Page) => region(page, "Empresas que analizan las guías");
const sectors = (page: Page) => region(page, "¿En qué quieres trabajar?");
const stages = (page: Page) => region(page, "Un camino, tres etapas");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test.describe("logo wall", () => {
  test("every firm once, in four moving rows, linked to its profile", async ({ page }) => {
    await expect(wall(page).getByRole("link", { name: "Ver todas las empresas" })).toHaveAttribute(
      "href",
      "/empresas",
    );
    await expect(wall(page).getByRole("listitem")).toHaveCount(FIRMS);
    // One link per firm plus the directory; the moving ones stay out of the tab order.
    await expect(wall(page).getByRole("link")).toHaveCount(FIRMS + 1);
    await expect(wall(page).locator('li a[href^="/empresas/"][tabindex="-1"]')).toHaveCount(
      FIRMS * 2,
    );
    const rows = page.locator("[data-copy]");
    await expect(rows).toHaveCount(4);
    const all: string[] = [];
    for (let i = 0; i < 4; i++) {
      all.push(...(await rows.nth(i).locator("li").allTextContents()));
      const track = rows.nth(i).locator("..");
      await expect(track).toHaveCSS("animation-name", /marquee/);
      await expect(track).toHaveCSS("animation-direction", i % 2 ? "reverse" : "normal");
    }
    expect(all).toHaveLength(FIRMS);
    expect(new Set(all).size, "a firm is repeated").toBe(FIRMS);
    // Logos are local files painted by a CSS mask: nothing loads from another origin.
    const masks = await rows
      .first()
      .evaluate((ul) =>
        [...ul.querySelectorAll("span[aria-hidden]")].map((s) => getComputedStyle(s).maskImage),
      );
    expect(masks.length).toBeGreaterThan(0);
    for (const m of masks) expect(m).toMatch(/url\(".*\/logos\/[a-z]+\.svg"\)/);
  });

  test("every industry has firms on the wall", () => {
    for (const i of INDUSTRIES) expect(FIRM_INDUSTRIES, i.slug).toContain(i.slug);
  });

  test("a row stops while the mouse is on it", async ({ page, isMobile }) => {
    test.skip(isMobile, "needs a mouse");
    const track = page.locator("[data-copy]").first().locator("..");
    // The row is still while its track moves: hover the row, not a moving logo.
    await track.locator("..").hover();
    await expect(track).toHaveCSS("animation-play-state", "paused");
  });

  test("still, with every firm in sight, under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("[data-copy]").first().locator("..")).toHaveCSS(
      "animation-name",
      "none",
    );
    await expect(page.locator("[data-copy]").first()).toBeHidden();
    await expect(wall(page).getByRole("listitem").first()).toBeVisible();
    await expect(page.locator("[data-extra]:visible")).toHaveCount(3);
  });
});

test.describe("sectors", () => {
  const strips = (page: Page) => sectors(page).getByRole("listitem");
  const isOpen = (page: Page, k: number) =>
    strips(page)
      .nth(k)
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--open").trim() === "1");
  const onlyOpen = async (page: Page, k: number) => {
    for (let j = 0; j < INDUSTRIES.length; j++) {
      await expect.poll(() => isOpen(page, j), `strip ${j}`).toBe(j === k);
    }
  };

  test("one link per industry, named with its title and its line", async ({ page }) => {
    await expect(sectors(page).getByRole("link")).toHaveCount(INDUSTRIES.length);
    for (const i of INDUSTRIES) {
      const link = sectors(page).locator(`a[href="/industrias/${i.slug}"]`);
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAccessibleName(`${i.title} ${i.line} Abrir la guía`);
    }
  });

  test("the first is open; the keyboard opens the others one at a time", async ({ page }) => {
    await onlyOpen(page, 0);
    const height = (await sectors(page).getByRole("list").boundingBox())!.height;
    await sectors(page).getByRole("link").nth(0).focus();
    await page.keyboard.press("Tab");
    await onlyOpen(page, 1);
    // Opening another strip does not move the page.
    await expect
      .poll(async () => (await sectors(page).getByRole("list").boundingBox())!.height)
      .toBeCloseTo(height, 0);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/industrias\/[a-z-]+$/);
  });

  test("a mouse opens the strip under it, wider than the rest", async ({ page, isMobile }) => {
    test.skip(isMobile, "touch does not open strips");
    await sectors(page).scrollIntoViewIfNeeded();
    await strips(page).nth(3).hover();
    await onlyOpen(page, 3);
    await expect
      .poll(async () => {
        const [a, b] = await Promise.all([
          strips(page).nth(3).boundingBox(),
          strips(page).nth(0).boundingBox(),
        ]);
        return a!.width / b!.width;
      })
      .toBeGreaterThan(3);
  });

  test("on a phone the strips are stacked and a tap goes to the guide", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phone only");
    const tops: number[] = [];
    for (let k = 0; k < INDUSTRIES.length; k++) {
      tops.push((await strips(page).nth(k).boundingBox())!.y);
    }
    expect([...tops].sort((a, b) => a - b)).toEqual(tops);
    const last = sectors(page).getByRole("link").last();
    const href = await last.getAttribute("href");
    await last.tap();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });
});

test.describe("stages", () => {
  test("three stages, each with links to its tools", async ({ page }) => {
    const expected = {
      "Entiende el sector": ["/industrias", "/empresas", "/diagnostico"],
      "Prepara las entrevistas": [
        "/preparacion/ejercicios",
        "/preparacion/preguntas",
        "/preparacion/practica-ia",
        "/preparacion/cv/revisar",
      ],
      "Preséntate sin perderte": ["/ofertas", "/eventos", "/calendario", "/candidaturas"],
    };
    await expect(stages(page).getByRole("heading", { level: 3 })).toHaveText(Object.keys(expected));
    const items = stages(page).locator("ol > li");
    for (const [k, hrefs] of Object.values(expected).entries()) {
      const links = items.nth(k).locator("div").first().getByRole("link");
      expect(await links.evaluateAll((els) => els.map((a) => a.getAttribute("href")))).toEqual(
        hrefs,
      );
    }
    await expect(stages(page).getByText("Ejemplo con datos ficticios.")).toBeVisible();
  });

  test("every chapter of the sample guide exists", async ({ page, request }) => {
    const hrefs = await stages(page)
      .locator('a[href^="/industrias/consultoria/"]')
      .evaluateAll((els) => els.map((a) => a.getAttribute("href")!));
    expect(hrefs).toHaveLength(5);
    for (const href of hrefs) expect((await request.get(href)).status(), href).toBe(200);
  });

  test("the question answers on the spot, by keyboard too, without moving the page", async ({
    page,
  }) => {
    const quiz = stages(page).getByRole("group", { name: /Una cadena de gimnasios/ });
    const feedback = quiz.locator("[aria-live=polite]");
    await expect(feedback).toHaveText("Elige una respuesta.");
    const height = (await quiz.boundingBox())!.height;
    for (const [answer, reply] of [
      ["Bajar los precios", /^Todavía no/],
      ["Separar ingresos y costes", /^Eso es/],
      ["Cerrar los gimnasios pequeños", /^Es una solución sin diagnóstico/],
    ] as const) {
      const button = quiz.getByRole("button", { name: answer });
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(quiz.locator('[aria-pressed="true"]')).toHaveCount(1);
      await expect(feedback).toHaveText(reply);
      expect((await quiz.boundingBox())!.height).toBeCloseTo(height, 0);
    }
  });
});

test("four promises and the two last steps", async ({ page }) => {
  await expect(
    region(page, "Lo que puedes esperar de Path").getByRole("heading", { level: 3 }),
  ).toHaveText([
    "Gratis",
    "Sin cuenta para empezar",
    "Tu CV se queda contigo",
    "Cada dato, con su fuente",
  ]);
  const end = region(page, "Tu primer paso, sabiendo a dónde llevas el segundo");
  await expect(end.getByRole("link", { name: "Elegir industria" })).toHaveAttribute(
    "href",
    "/industrias",
  );
  await expect(end.getByRole("link", { name: "Hacer el diagnóstico" })).toHaveAttribute(
    "href",
    "/diagnostico",
  );
});

test("one route passes through every stop and ends where the closing scene starts", async ({
  page,
}) => {
  const trail = page.getByTestId("route-trail");
  await expect(trail).toHaveAttribute("aria-hidden", "true");
  // Fonts and images settle first: the route is measured again when the page changes height.
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() =>
      trail.evaluate((svg) => {
        const line = svg.querySelector<SVGPathElement>("path[mask]")!;
        const box = svg.getBoundingClientRect();
        const length = line.getTotalLength();
        const points = Array.from({ length: 1200 }, (_, i) =>
          line.getPointAtLength((length * i) / 1199),
        );
        const gaps = [...svg.parentElement!.querySelectorAll("[data-stop]")].map((stop) => {
          const r = stop.getBoundingClientRect();
          const x = r.left + r.width / 2 - box.left;
          const y = r.top + r.height / 2 - box.top;
          return Math.min(...points.map((p) => Math.hypot(p.x - x, p.y - y)));
        });
        const end = points.at(-1)!;
        gaps.push(Math.hypot(end.x - box.width / 2, end.y - box.height));
        return Math.max(...gaps);
      }),
    )
    .toBeLessThan(5);
});

test("axe, with and without motion", async ({ page }) => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion });
    const { violations } = await new AxeBuilder({ page }).include("main").withTags(TAGS).analyze();
    expect(
      violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
      reducedMotion,
    ).toEqual([]);
  }
});
