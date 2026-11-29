import { expect, test, type Page } from "@playwright/test";

/** Every request for a WebAssembly file the page makes from now on. */
function watchWasm(page: Page) {
  const urls: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes(".wasm")) urls.push(r.url());
  });
  return urls;
}

const picker = (page: Page) => page.getByRole("radiogroup", { name: "Paso del recorrido" });

test.describe("tour: Empezar, Diagnóstico, Encaje, Candidaturas", () => {
  test("four steps, each linking to its tool, operable with the keyboard", async ({ page }) => {
    await page.goto("/");
    const radios = picker(page).getByRole("radio");
    await expect(radios).toHaveCount(4);
    await expect(radios.first()).toHaveAttribute("aria-checked", "true");

    const tour = page.locator("section[aria-labelledby='recorrido-titulo']");
    const expected = [
      ["Empezar", "/empezar"],
      ["Diagnóstico", "/diagnostico"],
      ["Encaje", "/encaje"],
      ["Candidaturas", "/candidaturas"],
    ] as const;

    // "Siguiente" walks the steps in order and wraps; each visible step links to its tool.
    for (const [i, [name, href]] of expected.entries()) {
      await expect(radios.nth(i)).toHaveAttribute("aria-checked", "true");
      await expect(radios.nth(i)).toContainText(name);
      const visible = tour.locator("a[href]").filter({ visible: true });
      await expect(visible).toHaveCount(1);
      await expect(visible).toHaveAttribute("href", href);
      await tour.getByRole("button", { name: "Siguiente" }).click();
    }
    await expect(radios.first()).toHaveAttribute("aria-checked", "true");

    await tour.getByRole("button", { name: "Anterior" }).click();
    await expect(radios.nth(3)).toHaveAttribute("aria-checked", "true");

    // The picker is a radio group: one tab stop, arrows move and select, Home goes to the start.
    await radios.nth(3).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(radios.nth(2)).toHaveAttribute("aria-checked", "true");
    await expect(radios.nth(2)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(radios.first()).toHaveAttribute("aria-checked", "true");

    // Only the current step is exposed: the others are inert, so nothing in them takes focus.
    await expect(tour.locator("[role='group'][inert]")).toHaveCount(3);
  });

  test("every render says it is fictional and is hidden from assistive tech", async ({ page }) => {
    await page.goto("/");
    const labels = page.getByText("Ejemplo con datos ficticios");
    expect(await labels.count()).toBeGreaterThanOrEqual(5); // hero + four steps
    // No focusable element lives inside a demo render.
    expect(
      await page.locator("[aria-hidden='true'][inert] :is(a, button, input, [tabindex])").count(),
    ).toBe(0);
  });

  test("advances by itself while it is on screen, and a manual choice stops it", async ({
    page,
  }) => {
    await page.goto("/");
    const radios = picker(page).getByRole("radio");
    await picker(page).scrollIntoViewIfNeeded();
    await expect(radios.nth(1)).toHaveAttribute("aria-checked", "true", { timeout: 15_000 });
    await radios.nth(0).click();
    await expect(page.getByRole("button", { name: "Pausar recorrido" })).toHaveCount(0);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(500);
    await expect(radios.nth(0)).toHaveAttribute("aria-checked", "true");
  });
});

test.describe("tour with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("there is no animation, so nothing advances", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(600);
    const bar = page.locator("section[aria-labelledby='recorrido-titulo'] span[class*='bar'] i");
    expect(await bar.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await expect(page.getByRole("button", { name: "Pausar recorrido" })).toBeHidden();
  });

  test("the hero window is a flat, static window", async ({ page }) => {
    await page.goto("/");
    const win = page.locator("[class*='heroWindow']");
    expect(await win.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});

test("the hero window is scroll-linked where the browser supports it", async ({ page }) => {
  await page.goto("/");
  const win = page.locator("[class*='heroWindow']");
  const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
  const timeline = await win.evaluate((el) => getComputedStyle(el).animationName);
  // Supported: it animates against the view timeline. Unsupported: the static window stays.
  expect(timeline === "none").toBe(!supported);
});

test.describe("Prueba Encaje aquí", () => {
  test("the engine is not requested until the click, then ranks the fictional CV", async ({
    page,
  }) => {
    const wasm = watchWasm(page);
    await page.goto("/");
    await page.getByRole("heading", { name: "Prueba Encaje aquí." }).scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    expect(wasm, "no WASM before the click").toEqual([]);

    const section = page.locator("section[aria-labelledby='prueba-titulo']");
    await section.getByRole("button", { name: "Data science" }).click();
    expect(wasm, "choosing an industry does not load it either").toEqual([]);

    await section.getByRole("button", { name: "Analizar este CV" }).click();
    await expect(section.getByText("Lo que detecta")).toBeVisible({ timeout: 20_000 });
    expect(wasm.length).toBeGreaterThan(0);

    // The engine read the CV (skills, language, city) and ranked fictional postings.
    await expect(section.getByText("SQL").first()).toBeVisible();
    await expect(section.getByText("Madrid").first()).toBeVisible();
    const cards = section.getByRole("heading", { level: 3 });
    await expect(cards).toHaveCount(3);
    await expect(cards.first()).toContainText("Data Analyst");
    await expect(section.getByRole("list", { name: "Por qué aparece aquí" }).first()).toContainText(
      /SQL|Python/,
    );

    // Another industry re-ranks without loading anything again.
    const before = wasm.length;
    await section.getByRole("button", { name: "Banca de inversión" }).click();
    await expect(cards.first()).toContainText("Investment Banking", { timeout: 10_000 });
    expect(wasm.length).toBe(before);
    await expect(section.getByRole("status")).toContainText("Banca de inversión");
  });

  test("the CSP lets the home compile WebAssembly (needed only after the click)", async ({
    page,
  }) => {
    await page.goto("/");
    const csp = (await page.request.get("/")).headers()["content-security-policy"] ?? "";
    expect(csp).toContain("'wasm-unsafe-eval'");
    expect(csp).not.toContain("'unsafe-eval'");
  });
});

test("the home is shorter on a phone than before the redesign (9,139 px)", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "phone only");
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(height).toBeLessThan(9139);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
});
