import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const SIMULATOR_PAGES = [
  {
    path: "/industrias/banca-de-inversion/ejercicio",
    name: "Banca de inversión",
    svgLabel: /Puente de valoración/,
  },
  {
    path: "/industrias/private-equity/ejercicio",
    name: "Private equity",
    svgLabel: /Returns Waterfall|creación de valor/i,
  },
  {
    path: "/industrias/emprendimiento/ejercicio",
    name: "Emprendimiento",
    svgLabel: /Cap Table|NubeTaller/i,
  },
  {
    path: "/industrias/big-law/ejercicio",
    name: "Big Law",
    svgLabel: /riesgo|Due Diligence|matriz/i,
  },
  {
    path: "/industrias/inteligencia-artificial/ejercicio",
    name: "Inteligencia artificial",
    svgLabel: /Pipeline|RAG/i,
  },
  {
    path: "/industrias/data-science/ejercicio",
    name: "Data science",
    svgLabel: /BiciSur|Conversión/i,
  },
] as const;

test.describe("interactive industry simulators (7/7)", () => {
  test("every simulator page renders an inline SVG visual, no informative <img>, and keeps written accordions intact", async ({
    page,
  }) => {
    for (const sim of SIMULATOR_PAGES) {
      await page.goto(sim.path);
      await expect(page.getByRole("heading", { level: 1, name: "Ejercicio" })).toBeVisible();
      // The only image is the chapter's photo, decorative: the exercise itself never needs one.
      const meaningful = page.getByRole("main").locator("img:not([alt=''])");
      expect(await meaningful.count(), sim.path).toBe(0);
      // Inline SVG visual renders inside the simulator shell.
      expect(await page.getByRole("main").locator("svg").count(), sim.path).toBeGreaterThan(0);
      // Written accordion fallback stays intact.
      await expect(page.locator("summary").first()).toBeVisible();
    }
  });

  test("Banca de inversión: solves Step 1 (EBITDA 18 M€) and validates live bridge feedback", async ({
    page,
  }) => {
    await page.goto("/industrias/banca-de-inversion/ejercicio");
    await page.getByLabel("EBITDA anual").fill("18");
    await page
      .getByLabel(/Porque el Enterprise Value corresponde a acreedores y accionistas/)
      .check();
    await page.getByRole("button", { name: /Comprobar/ }).click();
    await expect(page.getByText(/Correcto: 120 M€ × 15 % = 18 M€/)).toBeVisible();
  });

  test("Private equity: solves Step 1 (Entry EV 160, Debt 80, Equity 80)", async ({ page }) => {
    await page.goto("/industrias/private-equity/ejercicio");
    await page.getByLabel(/Valor de Empresa.*entrada|EV de entrada/i).fill("160");
    await page.getByLabel(/Deuda inicial/i).fill("80");
    await page.getByLabel(/Equity inicial/i).fill("80");
    await page.getByRole("button", { name: /Comprobar/ }).click();
    await expect(page.getByText(/EV de entrada 160 M€/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Siguiente/ })).toBeEnabled();
  });

  test("Emprendimiento: solves Step 1 Unit Economics (120, 40, 4800, 4, 10)", async ({ page }) => {
    await page.goto("/industrias/emprendimiento/ejercicio");
    await page.getByLabel(/Margen bruto \/ cliente/i).fill("120");
    await page.getByLabel(/Vida media/i).fill("40");
    await page.getByLabel(/^LTV\b/i).fill("4800");
    await page.getByLabel(/Ratio LTV/i).fill("4");
    await page.getByLabel(/Payback/i).fill("10");
    await page.getByRole("button", { name: /Comprobar/ }).click();
    await expect(page.getByRole("button", { name: /Siguiente/ })).toBeEnabled();
  });

  test("Big Law: solves Step 1 Change of Control triage", async ({ page }) => {
    await page.goto("/industrias/big-law/ejercicio");
    await page.getByLabel(/Riesgo rojo \(bloqueo de cierre\)/).check();
    await page.getByLabel(/Separar firma y cierre/).check();
    await page.getByRole("button", { name: /Comprobar/ }).click();
    await expect(page.getByRole("button", { name: /Siguiente/ })).toBeEnabled();
  });

  test("Inteligencia artificial: solves Step 1 RAG vs Fine-tuning", async ({ page }) => {
    await page.goto("/industrias/inteligencia-artificial/ejercicio");
    await page.getByLabel(/RAG como arquitectura principal/).check();
    await page.getByRole("button", { name: /Comprobar/ }).click();
    await expect(page.getByRole("button", { name: /Siguiente/ })).toBeEnabled();
  });

  test("Data science: solves Step 1 SQL builder clauses", async ({ page }) => {
    await page.goto("/industrias/data-science/ejercicio");
    const selects = page.locator("article select");
    await expect(selects).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const options = await selects
        .nth(i)
        .locator("option")
        .evaluateAll((els) => els.map((e) => (e as HTMLOptionElement).value));
      const match = options.find((v) => ["distinct", "left-on", "mature-7d"].includes(v));
      expect(match, `select ${i} options: ${options.join(",")}`).toBeTruthy();
      await selects.nth(i).selectOption(match!);
    }
    await page.getByRole("button", { name: /Comprobar/ }).click();
    await expect(page.getByRole("button", { name: /Siguiente/ })).toBeEnabled();
  });

  test("local completion badge persists across reload on /industrias/banca-de-inversion and /preparacion/ejercicios", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("path:exercise-done.v1", JSON.stringify(["banca-de-inversion"]));
    });
    await page.goto("/industrias/banca-de-inversion");
    await expect(page.getByText("Completado en este navegador").first()).toBeVisible();

    await page.goto("/preparacion/ejercicios");
    const bancaCard = page.locator('a[href="/industrias/banca-de-inversion/ejercicio"]').first();
    await expect(bancaCard).toContainText("Completado en este navegador");
  });

  test("stopwatch, Notas rápidas scratchpad, mid-case reload recovery, and clean reset work end-to-end", async ({
    page,
  }) => {
    await page.goto("/industrias/banca-de-inversion/ejercicio");

    // Stopwatch and collapsed Notas rápidas toggle are visible on load.
    const timer = page.getByRole("timer", { name: "Tiempo de práctica" });
    await expect(timer).toHaveText("00:00");
    const notesToggle = page.getByRole("button", { name: /Notas rápidas/ });
    await expect(notesToggle).toHaveAttribute("aria-expanded", "false");

    // Solve Step 1 and advance to Step 2; stopwatch auto-starts on interaction.
    await page.getByLabel("EBITDA anual").fill("18");
    await expect(page.getByRole("button", { name: "Pausar cronómetro" })).toBeVisible();
    await page
      .getByLabel(/Porque el Enterprise Value corresponde a acreedores y accionistas/)
      .check();
    await page.getByRole("button", { name: /Comprobar/ }).click();
    await page.getByRole("button", { name: /Siguiente paso/ }).click();

    // Open Notas rápidas and write a quick note, then pause the stopwatch.
    await notesToggle.click();
    await expect(notesToggle).toHaveAttribute("aria-expanded", "true");
    const notesBox = page.getByLabel("Notas rápidas");
    await notesBox.fill("Mediana comparables = 9,0x");
    await page.getByLabel(/Mediana EV\/EBITDA/i).fill("9,0");
    await page.getByRole("button", { name: "Pausar cronómetro" }).click();
    await expect(
      page.getByRole("button", { name: /Reanudar cronómetro|Iniciar cronómetro/ }),
    ).toBeVisible();

    // Reload the tab mid-case (dismissing beforeunload dialog automatically via Playwright).
    page.on("dialog", (dialog) => dialog.accept());
    await page.reload();

    // Recovery banner appears with Spanish tú copy.
    const recovery = page.getByRole("region", { name: "Recuperar sesión anterior" });
    await expect(recovery).toBeVisible();
    await expect(recovery).toContainText("Tienes una sesión sin terminar");

    // Clicking "Reanudar sesión" restores step 2, inputs, notes, and keeps stopwatch paused.
    await page.getByRole("button", { name: "Reanudar sesión" }).click();
    await expect(recovery).toBeHidden();
    await expect(page.getByLabel(/Mediana EV\/EBITDA/i)).toHaveValue("9,0");
    await expect(page.getByLabel("Notas rápidas")).toHaveValue("Mediana comparables = 9,0x");
    await expect(page.getByRole("button", { name: "Pausar cronómetro" })).toHaveCount(0);

    // Clicking "Reiniciar" wipes answers, notes, stopwatch, and sessionStorage draft.
    await page.getByRole("button", { name: "Reiniciar" }).click();
    await expect(timer).toHaveText("00:00");
    await expect(page.getByLabel("EBITDA anual")).toHaveValue("");
    const storedDraft = await page.evaluate(() =>
      sessionStorage.getItem("path.simulator.draft.v1:banca-de-inversion"),
    );
    expect(storedDraft).toBeNull();
  });

  test("zero horizontal overflow and WCAG 2.2 AA clean on all 6 simulator pages (1280 px & 375 px)", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1280, height: 800, label: "desktop-1280" },
      { width: 375, height: 812, label: "mobile-375" },
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const sim of SIMULATOR_PAGES) {
        await page.goto(sim.path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `${viewport.label} overflow on ${sim.path}`).toBe(false);

        const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        const summary = axe.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
        }));
        expect(summary, `${viewport.label} axe on ${sim.path}`).toEqual([]);
      }
    }
  });
});
