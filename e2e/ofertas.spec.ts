import { expect, test } from "@playwright/test";
import { openFilters } from "./helpers";

// The page reads postings on the server, so these tests do not depend on the table having rows:
// they check the chips, the URL sync, the search box and the calm empty states. With no rows and
// no filter the whole filter panel is hidden (R1 P1-4), so the filter tests start from a URL that
// already carries a filter (`?nivel=intern`), which keeps the panel on screen.

test("with no rows and no filter, the page is the empty state and nothing to filter", async ({
  page,
}) => {
  await page.goto("/ofertas");
  const rows = await page.getByTestId("posting").count();
  test.skip(rows > 0, "this environment has postings: the panel is expected to show");
  await expect(page.getByRole("heading", { name: "Aún no hay ofertas" })).toBeVisible();
  await expect(page.getByPlaceholder("Empresa, puesto o ciudad")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Industria" })).toHaveCount(0);
  await expect(page.getByRole("radiogroup", { name: "Densidad de la lista" })).toHaveCount(0);
});

test("filter chips are links that sync the URL and mark the active one", async ({ page }) => {
  await page.goto("/ofertas?nivel=intern");
  await expect(page.getByRole("heading", { level: 1, name: /Ofertas junior/ })).toBeVisible();

  await openFilters(page);
  const industria = page.getByRole("group", { name: "Industria" });
  await expect(industria.getByRole("link", { name: "Todas" })).toHaveAttribute(
    "aria-current",
    "true",
  );

  await industria.getByRole("link", { name: "Consultoría" }).click();
  await expect(page).toHaveURL(/industria=consulting/);
  await openFilters(page);
  await expect(
    page.getByRole("group", { name: "Industria" }).getByRole("link", { name: "Consultoría" }),
  ).toHaveAttribute("aria-current", "true");

  // A second group combines with the first.
  await openFilters(page);
  await page.getByRole("group", { name: "Ciudad" }).getByRole("link", { name: "Madrid" }).click();
  await expect(page).toHaveURL(/industria=consulting/);
  await expect(page).toHaveURL(/ciudad=Madrid/);

  await openFilters(page);
  await page.getByRole("group", { name: "Modalidad" }).getByRole("link").click();
  await expect(page).toHaveURL(/remoto=1/);
});

test("Emprendimiento is an industry filter that uses the engine's name", async ({ page }) => {
  await page.goto("/ofertas?nivel=intern");
  await openFilters(page);
  await page
    .getByRole("group", { name: "Industria" })
    .getByRole("link", { name: "Emprendimiento" })
    .click();
  await expect(page).toHaveURL(/industria=entrepreneurship/);
  await openFilters(page);
  await expect(
    page.getByRole("group", { name: "Industria" }).getByRole("link", { name: "Emprendimiento" }),
  ).toHaveAttribute("aria-current", "true");
});

test("search writes q to the URL and shows a calm empty state for no match", async ({ page }) => {
  await page.goto("/ofertas?nivel=intern");
  await page.getByPlaceholder("Empresa, puesto o ciudad").fill("zzzz-no-existe");
  await expect(page).toHaveURL(/q=zzzz-no-existe/);
  await expect(page.getByRole("heading", { name: "Nada coincide con tu búsqueda" })).toBeVisible();
  await page.getByRole("link", { name: "Quitar filtros" }).first().click();
  await expect(page).toHaveURL(/\/ofertas$/);
});

test("filters and search come back from the URL", async ({ page }) => {
  await page.goto("/ofertas?nivel=intern&q=analista");
  await expect(page.getByPlaceholder("Empresa, puesto o ciudad")).toHaveValue("analista");
  await expect(async () => {
    await openFilters(page);
    await expect(
      page.getByRole("group", { name: "Nivel" }).getByRole("link", { name: "Todos" }),
    ).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(
    page.getByRole("group", { name: "Nivel" }).getByRole("link", { name: /Prácticas/ }),
  ).toHaveAttribute("aria-current", "true");
});

test("'Encaje' sorting only appears with a local profile", async ({ page }) => {
  await page.goto("/ofertas?nivel=intern");
  await expect(page.getByLabel("Ordenar").locator("option")).toHaveText(["Más recientes"]);

  await page.evaluate(() =>
    localStorage.setItem(
      "carrera-web.profile.v1",
      JSON.stringify({
        industries: ["consulting"],
        roles: [],
        skills: ["SQL"],
        languages: [],
        education: [],
        locations: [],
        remote: "any",
      }),
    ),
  );
  await page.reload();
  await expect(page.getByLabel("Ordenar").locator("option")).toHaveText([
    "Más recientes",
    "Encaje con tu perfil",
  ]);
});

test("375 px: no horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/ofertas");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

// «Guardar oferta», signed out: the save lives in this browser (`path.saved.v1`) with the shape of
// a `saved_items` row. These tests need postings, so they use the fixture server (fictional rows
// from e2e/mock-postgrest.mjs); with BASE_URL the server you point at must read the same mock.
test.describe("save a posting, signed out", () => {
  test.use({ baseURL: process.env.BASE_URL ?? "http://localhost:3250" });

  const SAVE = { name: /^Guardar oferta/ };
  const SAVED = { name: /^Guardada/ };

  test.beforeEach(async ({ page }) => {
    await page.goto("/ofertas");
    test.skip((await page.getByTestId("posting").count()) === 0, "needs postings (fixture server)");
  });

  test("the button saves in this browser, shows the saved state and survives a reload", async ({
    page,
  }) => {
    const writes: string[] = [];
    page.on("request", (r) => {
      if (r.method() !== "GET") writes.push(`${r.method()} ${r.url()}`);
    });

    const first = page.getByTestId("posting").first();
    await first.getByRole("button", SAVE).click();
    await expect(first.getByRole("button", SAVED)).toBeVisible();

    const stored = await page.evaluate(() => localStorage.getItem("path.saved.v1"));
    const parsed = JSON.parse(stored ?? "{}") as { items: Record<string, unknown>[] };
    expect(parsed.items).toHaveLength(1);
    // The row shape, and nothing beyond the link, the title and the company.
    expect(Object.keys(parsed.items[0]!).sort()).toEqual(["created_at", "data", "kind", "ref"]);
    expect(parsed.items[0]).toMatchObject({
      kind: "posting",
      ref: expect.stringMatching(/^https:/),
    });
    expect(Object.keys(parsed.items[0]!.data as object).sort()).toEqual(["company", "title"]);
    expect(writes).toEqual([]);

    await page.reload();
    await expect(page.getByTestId("posting").first().getByRole("button", SAVED)).toBeVisible();

    // Pressing it again removes the save.
    await page.getByTestId("posting").first().getByRole("button", SAVED).click();
    await expect(page.getByTestId("posting").first().getByRole("button", SAVE)).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("path.saved.v1"))).toContain(
      '"items":[]',
    );
  });

  test("works from the keyboard", async ({ page }) => {
    const button = page.getByTestId("posting").first().getByRole("button", SAVE);
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("posting").first().getByRole("button", SAVED)).toBeFocused();
  });

  test("«Solo guardadas» is a link that keeps only the saved ones", async ({ page }) => {
    const total = await page.getByTestId("posting").count();
    await page.getByTestId("posting").nth(1).getByRole("button", SAVE).click();
    await expect(page.getByTestId("posting").nth(1).getByRole("button", SAVED)).toBeVisible();

    await openFilters(page);
    await page
      .getByRole("group", { name: "Guardadas" })
      .getByRole("link", { name: "Solo guardadas" })
      .click();
    await expect(page).toHaveURL(/guardadas=1/);
    await expect(page.getByTestId("posting")).toHaveCount(1);
    expect(total).toBeGreaterThan(1);
    await openFilters(page);
    await expect(
      page.getByRole("group", { name: "Guardadas" }).getByRole("link", { name: "Solo guardadas" }),
    ).toHaveAttribute("aria-current", "true");

    // The filter comes back from the URL after a reload, and removing the save empties it.
    await page.reload();
    await expect(page.getByTestId("posting")).toHaveCount(1);
    await page.getByTestId("posting").first().getByRole("button", SAVED).click();
    await expect(
      page.getByRole("heading", { name: "Aún no has guardado ninguna oferta" }),
    ).toBeVisible();
  });

  test("«Solo guardadas» with nothing saved says so and offers the way out", async ({ page }) => {
    await page.goto("/ofertas?guardadas=1");
    await expect(
      page.getByRole("heading", { name: "Aún no has guardado ninguna oferta" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Quitar filtros" }).first().click();
    await expect(page).toHaveURL(/\/ofertas$/);
  });

  test("the detail dialog saves too, and the compact rows keep the button", async ({ page }) => {
    await page.getByTestId("posting").first().getByRole("button").first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", SAVE).click();
    await expect(dialog.getByRole("button", SAVED)).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("radio", { name: "Compacto" }).check({ force: true });
    await expect(page.getByTestId("posting").first().getByRole("button", SAVED)).toBeVisible();
    await expect(
      page
        .getByTestId("posting")
        .nth(1)
        .getByRole("button", { name: /^Guardar/ }),
    ).toBeVisible();
  });

  test("a hand-edited storage entry cannot put a javascript: link in the page", async ({
    page,
  }) => {
    await page.evaluate(() =>
      localStorage.setItem(
        "path.saved.v1",
        JSON.stringify({
          version: 1,
          items: [
            { kind: "posting", ref: "javascript:alert(1)", data: { title: "x", company: "y" } },
          ],
        }),
      ),
    );
    await page.goto("/ofertas?guardadas=1");
    await expect(page.getByTestId("posting")).toHaveCount(0);
  });

  test("375 px: still no horizontal scroll with the save buttons", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/ofertas");
    await page.getByTestId("posting").first().getByRole("button", SAVE).click();
    for (const density of ["Cómodo", "Compacto"]) {
      await page.getByRole("radio", { name: density }).check({ force: true });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, density).toBeLessThanOrEqual(0);
      // 44 px targets for the save button.
      const box = await page
        .getByTestId("posting")
        .first()
        .getByRole("button", { name: /^(Guardada|Guardar)/ })
        .boundingBox();
      expect(box!.height, density).toBeGreaterThanOrEqual(44);
    }
  });
});
