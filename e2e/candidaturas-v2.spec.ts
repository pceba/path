import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const day = (offset: number) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

async function seed(page: Page) {
  const items = [
    {
      id: "a1",
      firm: "Alfa",
      stage: "enviada",
      industry: "consulting",
      next_step: "Llamada",
      next_step_on: day(-2),
    },
    {
      id: "b2",
      firm: "Beta",
      stage: "pruebas",
      industry: "big-law",
      next_step: "Test online",
      next_step_on: day(3),
    },
    { id: "c3", firm: "Gamma", stage: "interes", notes: "=SUMA(1)" },
  ];
  await page.addInitScript((data) => {
    if (!localStorage.getItem("path.applications.v1")) {
      localStorage.setItem("path.applications.v1", JSON.stringify({ version: 1, items: data }));
    }
  }, items);
}

test("stats bar, sector filter and deadline highlighting", async ({ page }) => {
  await seed(page);
  await page.goto("/candidaturas");
  await expect(page.getByTestId("stat-total")).toHaveText("3");
  await expect(page.getByTestId("stat-progress")).toHaveText("2");
  await expect(page.getByTestId("stat-rate")).toHaveText("50%"); // 1 of 2 sent reached pruebas

  const alfa = page.getByTestId("application").filter({ hasText: "Alfa" });
  await expect(alfa.getByText("Vencido")).toBeVisible();
  await expect(
    page.getByTestId("application").filter({ hasText: "Beta" }).getByText("Esta semana"),
  ).toBeVisible();

  await page.getByLabel("Filtrar por sector").selectOption("big-law");
  await expect(page.getByTestId("application")).toHaveCount(1);
  await expect(page.getByRole("main").getByText("1 de 3")).toBeVisible();
  await page.getByLabel("Filtrar por sector").selectOption("all");
  await expect(page.getByTestId("application")).toHaveCount(3);
});

test("moving by keyboard menu is announced; drag and drop works on desktop", async ({
  page,
}, testInfo) => {
  await seed(page);
  await page.goto("/candidaturas");

  await page.getByLabel("Fase de Gamma").selectOption("enviada");
  await expect(
    page.getByRole("status").filter({ hasText: "Gamma movida a Enviada." }),
  ).toBeAttached();
  await expect(page.getByLabel("Fase de Gamma")).toHaveValue("enviada");

  test.skip(testInfo.project.name !== "desktop", "pointer drag is desktop only");
  await page.setViewportSize({ width: 1280, height: 1600 }); // no scrolling mid-drag (sticky header)
  const card = page.getByTestId("application").filter({ hasText: "Gamma" });
  await card.dragTo(page.getByRole("region", { name: /^Entrevista/ }), {
    sourcePosition: { x: 20, y: 12 }, // grab the card by its title, not by the select
  });
  await expect(page.getByLabel("Fase de Gamma")).toHaveValue("entrevista");
  await expect(
    page.getByRole("status").filter({ hasText: "Gamma movida a Entrevista." }),
  ).toBeAttached();
});

test("CSV and .ics exports, delete with undo", async ({ page }) => {
  await seed(page);
  await page.goto("/candidaturas");

  const [csv] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Exportar CSV" }).click(),
  ]);
  expect(csv.suggestedFilename()).toBe("candidaturas.csv");
  const csvText = await readFile((await csv.path())!, "utf8");
  expect(csvText).toContain("Empresa,Sector");
  expect(csvText).toContain("Alfa");
  expect(csvText).toContain("'=SUMA(1)"); // formula defused

  const [ics] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Añadir pasos al calendario" }).click(),
  ]);
  const icsText = await readFile((await ics.path())!, "utf8");
  expect(icsText).toContain("BEGIN:VCALENDAR");
  expect(icsText.match(/BEGIN:VEVENT/g)).toHaveLength(2);

  await page.getByRole("button", { name: "Editar Gamma" }).click();
  await page.getByRole("button", { name: "Eliminar", exact: true }).click();
  await page.getByRole("button", { name: "Sí, eliminar" }).click();
  await expect(page.getByTestId("application")).toHaveCount(2);
  await expect(page.getByText("Has eliminado Gamma.")).toBeVisible();
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(page.getByTestId("application")).toHaveCount(3);
  await expect(page.getByTestId("application").filter({ hasText: "Gamma" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("toolbar actions stay hidden when the tracker has zero applications", async ({ page }) => {
  await page.goto("/candidaturas");
  await page.getByRole("button", { name: "Añadir la primera" }).click();

  await expect(page.getByRole("heading", { name: "Añadir candidatura" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Añadir candidatura" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Exportar CSV" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Añadir pasos al calendario" })).toHaveCount(0);

  // Once an undated application exists, Exportar CSV enables and the calendar button stays disabled with its tooltip.
  await page.getByLabel("Empresa").fill("McKinsey & Company");
  await page.getByRole("button", { name: "Guardar" }).click();

  await expect(page.getByRole("button", { name: "Exportar CSV" })).toBeEnabled();
  const calendarBtn = page.getByRole("button", { name: "Añadir pasos al calendario" });
  await expect(calendarBtn).toBeVisible();
  await expect(calendarBtn).toBeDisabled();
  await expect(calendarBtn).toHaveAttribute("title", "Añade fechas a tus próximos pasos");
});

test("desktop empty column badges stay inside column bounds and toolbar labels align vertically", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop board and toolbar layout only");
  await page.addInitScript(() => {
    if (!localStorage.getItem("path.applications.v1")) {
      localStorage.setItem(
        "path.applications.v1",
        JSON.stringify({
          version: 1,
          items: [{ id: "m1", firm: "McKinsey & Company", stage: "interes" }],
        }),
      );
    }
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/candidaturas");

  // All four toolbar labels share the same top baseline.
  const labelLocators = [
    page.locator("label").filter({ hasText: "Buscar candidaturas" }).locator("span").first(),
    page.locator("label").filter({ hasText: "Filtrar por sector" }).locator("span").first(),
    page.locator("label").filter({ hasText: "Ordenar por" }).locator("span").first(),
    page.locator("main span").filter({ hasText: /^Vista$/ }),
  ];
  const labelTops = await Promise.all(
    labelLocators.map(async (loc) => {
      await expect(loc).toBeVisible();
      const box = await loc.boundingBox();
      expect(box).not.toBeNull();
      return box!.y;
    }),
  );
  const [firstTop, ...otherTops] = labelTops;
  expect(firstTop).toBeDefined();
  for (const top of otherTops) {
    expect(Math.abs(top - firstTop!)).toBeLessThanOrEqual(1);
  }

  // Every empty column badge stays inside its column bounds (including longer Spanish labels).
  const checkEmptyColumnBadges = async (expectedEmptyStages: string[]) => {
    for (const stage of expectedEmptyStages) {
      const section = page.getByRole("region", { name: new RegExp(`^${stage}\\b`) });
      await expect(section).toBeVisible();
      const colBox = await section.boundingBox();
      const badge = section.locator("h2 span");
      const badgeBox = await badge.boundingBox();
      expect(colBox).not.toBeNull();
      expect(badgeBox).not.toBeNull();
      expect(badgeBox!.x).toBeGreaterThanOrEqual(colBox!.x);
      expect(badgeBox!.x + badgeBox!.width).toBeLessThanOrEqual(colBox!.x + colBox!.width + 0.5);
    }
  };

  await checkEmptyColumnBadges(["Enviada", "Pruebas", "Entrevista", "Oferta", "Descartada"]);

  // Move the card to Enviada so Me interesa is also checked as an empty column.
  await page.getByLabel("Fase de McKinsey & Company").selectOption("enviada");
  await checkEmptyColumnBadges(["Me interesa", "Pruebas", "Entrevista", "Oferta", "Descartada"]);
});

test("desktop board region is keyboard-focusable and scrolls horizontally with ArrowRight", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "horizontal Kanban scroll is desktop only");
  await seed(page);
  await page.setViewportSize({ width: 960, height: 900 });
  await page.goto("/candidaturas");

  const board = page.getByRole("region", { name: "Tablero de candidaturas por fase" });
  await expect(board).toBeVisible();
  await expect(board).toHaveAttribute("tabindex", "0");

  const initial = await board.evaluate((el) => ({
    scrollLeft: el.scrollLeft,
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
  }));
  expect(initial.scrollLeft).toBe(0);
  expect(initial.scrollWidth).toBeGreaterThan(initial.clientWidth);

  const calendarBtn = page.getByRole("button", { name: "Añadir pasos al calendario" });
  await calendarBtn.focus();
  await page.keyboard.press("Tab");
  await expect(board).toBeFocused();

  const focusRing = await board.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      outlineStyle: s.outlineStyle,
      outlineWidth: parseFloat(s.outlineWidth),
      matchesFocusVisible: el.matches(":focus-visible"),
    };
  });
  expect(focusRing.matchesFocusVisible).toBe(true);
  expect(focusRing.outlineStyle).not.toBe("none");
  expect(focusRing.outlineWidth).toBeGreaterThan(0);

  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => board.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(initial.scrollLeft);
});

test("search, sort, board/table toggle, note previews, focus preservation, and filter reset", async ({
  page,
}) => {
  const items = [
    {
      id: "a1",
      firm: "Zeta Consulting",
      role: "Business Analyst",
      stage: "enviada",
      industry: "consulting",
      applied_on: day(-10),
      next_step: "Caso práctico",
      next_step_on: day(4),
      notes: "Preparar estimación de mercado con Sofía",
      created_at: "2026-01-01T10:00:00Z",
    },
    {
      id: "b2",
      firm: "Ávila Capital",
      role: "Summer Analyst",
      stage: "enviada",
      industry: "investment-banking",
      applied_on: day(-2),
      next_step: "Entrevista técnica",
      next_step_on: day(-1),
      notes: "Repasar valoración DCF y múltiplos",
      created_at: "2026-01-02T10:00:00Z",
    },
    {
      id: "c3",
      firm: "Beta Legal",
      role: "Abogado Júnior",
      stage: "interes",
      industry: "big-law",
      applied_on: null,
      next_step: null,
      next_step_on: null,
      notes: null,
      created_at: "2026-01-03T10:00:00Z",
    },
  ];
  await page.addInitScript((data) => {
    if (!localStorage.getItem("path.applications.v1")) {
      localStorage.setItem("path.applications.v1", JSON.stringify({ version: 1, items: data }));
    }
  }, items);

  await page.goto("/candidaturas");

  // Note preview appears on cards with non-empty notes and is omitted when notes are empty.
  const zetaCard = page.getByTestId("application").filter({ hasText: "Zeta Consulting" });
  await expect(zetaCard.getByTestId("card-notes")).toContainText(
    "Preparar estimación de mercado con Sofía",
  );
  const betaCard = page.getByTestId("application").filter({ hasText: "Beta Legal" });
  await expect(betaCard.getByTestId("card-notes")).toHaveCount(0);

  // Instant search matches accent-insensitively inside notes and announces result count.
  const search = page.getByLabel("Buscar candidaturas");
  await search.fill("sofia");
  await expect(page.getByTestId("application")).toHaveCount(1);
  await expect(page.getByRole("main").getByText("1 de 3")).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "1 de 3 candidaturas coinciden con tu búsqueda." }),
  ).toBeAttached();

  // Switching to Tabla via Segmented keyboard arrow keeps active search filter.
  const boardRadio = page.getByRole("radio", { name: "Tablero" });
  await boardRadio.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Tabla" })).toBeChecked();
  await expect(page.getByRole("table", { name: "Listado de candidaturas" })).toBeVisible();
  await expect(page.getByTestId("application")).toHaveCount(1);
  await expect(
    page.getByRole("status").filter({ hasText: "Vista de tabla activada." }),
  ).toBeAttached();

  // Clearing search via empty state "Quitar filtros".
  await search.fill("sin-coincidencias");
  await expect(
    page.getByRole("heading", { name: "Ninguna candidatura coincide con tus filtros" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Quitar filtros" }).click();
  await expect(page.getByTestId("application")).toHaveCount(3);

  // Sorting by Próximo paso puts overdue (Ávila Capital) first, upcoming (Zeta) second, undated (Beta) last.
  await page.getByLabel("Ordenar por").selectOption("next_step");
  const rows = page.locator("tbody tr[data-testid='application']");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("Ávila Capital");
  await expect(rows.nth(0)).toContainText("Vencido");
  await expect(rows.nth(1)).toContainText("Zeta Consulting");
  await expect(rows.nth(1)).toContainText("Esta semana");
  await expect(rows.nth(2)).toContainText("Beta Legal");

  // Sorting by Empresa (A-Z) orders Spanish names alphabetically.
  await page.getByLabel("Ordenar por").selectOption("firm");
  await expect(rows.nth(0)).toContainText("Ávila Capital");
  await expect(rows.nth(1)).toContainText("Beta Legal");
  await expect(rows.nth(2)).toContainText("Zeta Consulting");

  // Changing stage in Tabla persists, announces move, and keeps keyboard focus on that row's stage select.
  const betaStage = page.getByLabel("Fase de Beta Legal");
  await betaStage.focus();
  await betaStage.selectOption("entrevista");
  await expect(betaStage).toHaveValue("entrevista");
  await expect(betaStage).toBeFocused();
  await expect(
    page.getByRole("status").filter({ hasText: "Beta Legal movida a Entrevista." }),
  ).toBeAttached();

  // No horizontal overflow on the page itself (table scrolls inside its own container).
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test("checklist editor and inline card/table toggles sync next_step and persist", async ({
  page,
}) => {
  await page.goto("/candidaturas");
  await page.getByRole("button", { name: "Añadir la primera" }).click();

  await page.getByLabel("Empresa *").fill("Bain & Company");
  await page.getByLabel("Puesto o programa").fill("Associate Consultant");
  await page.getByLabel("Sector").selectOption("consulting");

  // Add two checklist steps with dates (second date earlier to verify earliest-dated derivation).
  await page.getByRole("button", { name: "Añadir paso", exact: true }).click();
  await page.getByLabel("Paso 1", { exact: true }).fill("Caso con socio");
  await page.getByLabel("Fecha límite").nth(0).fill(day(6));

  await page.getByRole("button", { name: "Añadir paso", exact: true }).click();
  await page.getByLabel("Paso 2", { exact: true }).fill("Test online");
  await page.getByLabel("Fecha límite").nth(1).fill(day(2));

  await page.getByRole("button", { name: "Guardar", exact: true }).click();

  const card = page.getByTestId("application").filter({ hasText: "Bain & Company" });
  await expect(card).toBeVisible();
  await expect(card.getByTestId("checklist-progress")).toHaveText("0/2 pasos");
  await expect(card).toContainText("Test online");

  // Complete the earliest-dated step inline from the board card.
  await card
    .getByRole("checkbox", { name: "Marcar «Test online» como hecho en Bain & Company" })
    .click();
  await expect(card.getByTestId("checklist-progress")).toHaveText("1/2 pasos");
  await expect(card).toContainText("Caso con socio");
  await expect(
    page.getByRole("status").filter({
      hasText: "Paso «Test online» completado en Bain & Company. Siguiente paso: Caso con socio.",
    }),
  ).toBeAttached();

  // Search matches completed checklist step text too.
  const search = page.getByLabel("Buscar candidaturas");
  await search.fill("test online");
  await expect(page.getByTestId("application")).toHaveCount(1);
  await search.fill("");

  // Switch to Tabla and complete the remaining step inline.
  await page.getByRole("radio", { name: "Tabla" }).click();
  const row = page
    .locator("tbody tr[data-testid='application']")
    .filter({ hasText: "Bain & Company" });
  await expect(row.getByTestId("checklist-progress")).toHaveText("1/2 pasos");
  await row
    .getByRole("checkbox", { name: "Marcar «Caso con socio» como hecho en Bain & Company" })
    .click();
  await expect(row.getByTestId("checklist-progress")).toHaveText("2/2 pasos");
  await expect(row).toContainText("Todos los pasos completados");
  await expect(
    page.getByRole("status").filter({
      hasText: "Paso «Caso con socio» completado en Bain & Company. Todos los pasos completados.",
    }),
  ).toBeAttached();

  // Reload persists checklist completion state.
  await page.reload();
  const reloadedCard = page.getByTestId("application").filter({ hasText: "Bain & Company" });
  await expect(reloadedCard.getByTestId("checklist-progress")).toHaveText("2/2 pasos");
  await expect(reloadedCard).toContainText("Todos los pasos completados");

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});
