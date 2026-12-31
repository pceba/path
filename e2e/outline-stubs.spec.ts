import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const STUB_CASES = [
  {
    path: "/comunidad/universidades",
    heading: "Tu universidad y entorno",
    links: [
      { name: "Ver asociaciones y comunidades", href: "/comunidad/asociaciones" },
      { name: "Ver eventos", href: "/eventos" },
    ],
  },
  {
    path: "/comunidad/practica-en-pareja",
    heading: "Práctica en pareja (18+)",
    links: [
      { name: "Practicar con IA", href: "/preparacion/practica-ia" },
      { name: "Ver banco de preguntas", href: "/preparacion/preguntas" },
    ],
  },
  {
    path: "/comunidad/preguntas",
    heading: "Preguntas y respuestas",
    links: [
      { name: "Ver banco de preguntas", href: "/preparacion/preguntas" },
      { name: "Contribuir a Path", href: "/contribuir" },
    ],
  },
] as const;

for (const stub of STUB_CASES) {
  test(`${stub.path} discloses in-construction status, offers working links, and sets noindex`, async ({
    page,
  }) => {
    await page.goto(stub.path);
    const main = page.getByRole("main");

    await expect(main.getByRole("heading", { level: 1, name: stub.heading })).toBeVisible();
    await expect(main.getByText("En construcción", { exact: true })).toBeVisible();
    await expect(main.getByText(/Esta sección está en construcción\./)).toBeVisible();

    const header = main.locator("header").first();
    for (const link of stub.links) {
      await expect(header.getByRole("link", { name: link.name })).toHaveAttribute(
        "href",
        link.href,
      );
    }

    // Planned sections render as a plain unordered hairline list, not a numbered card grid.
    const plannedSection = main.locator('section[aria-labelledby="outline-sections"]');
    await expect(plannedSection.locator("ul > li")).not.toHaveCount(0);
    await expect(plannedSection.locator("ol")).toHaveCount(0);

    // Search engines receive noindex, follow.
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toMatch(/noindex/i);
    expect(robots).toMatch(/follow/i);

    // Static notice must not trigger unsolicited live-region announcements on page load.
    await expect(page.locator('[data-live-region="polite"]')).toHaveText("");
    await expect(page.locator('[data-live-region="assertive"]')).toHaveText("");

    const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(violations).toEqual([]);
  });
}

test("/comunidad marks unbuilt destinations as En construcción and leaves live ones unmarked", async ({
  page,
}) => {
  await page.goto("/comunidad");
  const main = page.getByRole("main");

  const cards = main.locator('section[aria-labelledby="dentro"] li');

  for (const unbuilt of ["Preguntas y respuestas", "Práctica en pareja (18+)", "Universidades"]) {
    const card = cards.filter({ has: page.getByRole("link", { name: unbuilt, exact: true }) });
    await expect(card.getByText("En construcción", { exact: true })).toBeVisible();
  }

  for (const live of ["Asociaciones y comunidades", "Reto Path", "Contribuir"]) {
    const card = cards.filter({ has: page.getByRole("link", { name: live, exact: true }) });
    await expect(card.getByText("En construcción", { exact: true })).toHaveCount(0);
  }
});

test("sitemap.xml excludes the three unbuilt community stubs", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/comunidad</loc>");
  expect(xml).toContain("/comunidad/asociaciones</loc>");
  expect(xml).not.toContain("/comunidad/preguntas</loc>");
  expect(xml).not.toContain("/comunidad/practica-en-pareja</loc>");
  expect(xml).not.toContain("/comunidad/universidades</loc>");
});
