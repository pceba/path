import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("active learning reading workbench and /estudio cockpit", () => {
  test("chapter StudyToolbar toggles A+ size, Focus mode (Esc exits), and persists local notes", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/industrias/consultoria/como-funciona");

    // A / A+ text size toggle keeps a visible static Spanish label with aria-pressed
    const toolbar = page.getByRole("group", { name: "Herramientas de lectura" });
    const sizeBtn = toolbar.getByRole("button", { name: "Texto grande", exact: true });
    await expect(sizeBtn).toBeVisible();
    await expect(sizeBtn.getByText("Texto grande", { exact: true })).toBeVisible();
    await expect(sizeBtn).toHaveAttribute("aria-pressed", "false");
    await sizeBtn.click();
    await expect(sizeBtn).toHaveAttribute("aria-pressed", "true");
    await expect(sizeBtn).toHaveAccessibleName("Texto grande");
    await expect(page.locator("[data-reading-size='large']")).toHaveCount(1);

    // Focus mode toggle is hidden below 60rem (960px) and active on desktop (>= 960px)
    const focusBtn = toolbar.getByRole("button", { name: "Foco", exact: true });
    if (isMobile) {
      await expect(focusBtn).toBeHidden();
    } else {
      await expect(focusBtn).toBeVisible();
      await focusBtn.click();
      await expect(focusBtn).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("[data-focus-mode='true']")).toHaveCount(1);
      await expect(page.locator("[data-section-rail]")).toBeHidden();
      await page.keyboard.press("Escape");
      await expect(focusBtn).toHaveAttribute("aria-pressed", "false");
    }

    // Bookmark + personal note persistence
    const saveToggle = page
      .getByRole("group", { name: "Herramientas de lectura" })
      .getByRole("button", { name: /Guardar|Guardado/ });
    await saveToggle.click();
    const notesPanel = page.getByRole("region", { name: "Notas y marcador del capítulo" });
    await expect(notesPanel).toBeVisible();
    const bookmarkBtn = notesPanel.getByRole("button", { name: "Guardar capítulo" });
    await expect(bookmarkBtn).not.toHaveAttribute("aria-pressed");
    await bookmarkBtn.click();
    const bookmarkedBtn = notesPanel.getByRole("button", { name: "Capítulo guardado" });
    await expect(bookmarkedBtn).toBeVisible();
    await expect(bookmarkedBtn).not.toHaveAttribute("aria-pressed");
    const noteBox = notesPanel.getByRole("textbox");
    await noteBox.fill("Repasar cifra del 72 % primer empleo en AEC 2025.");
    await noteBox.blur();

    await page.reload();
    await expect(page.locator("[data-reading-size='large']")).toHaveCount(1);
    await page
      .getByRole("group", { name: "Herramientas de lectura" })
      .getByRole("button", { name: /Guardar|Guardado/ })
      .click();
    const reloadedPanel = page.getByRole("region", { name: "Notas y marcador del capítulo" });
    const reloadedNoteBox = reloadedPanel.getByRole("textbox");
    await expect(reloadedNoteBox).toHaveValue("Repasar cifra del 72 % primer empleo en AEC 2025.");

    // Clearing a note requires inline confirmation; Cancel and typing preserve the note.
    const clearTrigger = reloadedPanel.getByRole("button", { name: "Borrar nota" });
    await clearTrigger.click();
    const clearConfirm = reloadedPanel.getByRole("group", { name: "Confirmar borrado de nota" });
    await expect(clearConfirm).toBeVisible();
    await expect(reloadedNoteBox).toHaveValue("Repasar cifra del 72 % primer empleo en AEC 2025.");

    await clearConfirm.getByRole("button", { name: "Cancelar" }).click();
    await expect(clearConfirm).toHaveCount(0);
    await expect(clearTrigger).toBeFocused();
    await expect(reloadedNoteBox).toHaveValue("Repasar cifra del 72 % primer empleo en AEC 2025.");

    await clearTrigger.click();
    await expect(clearConfirm).toBeVisible();
    await reloadedNoteBox.click();
    await reloadedNoteBox.type(" Extra.");
    await expect(clearConfirm).toHaveCount(0);
    await expect(reloadedNoteBox).toBeFocused();

    await clearTrigger.click();
    await clearConfirm.getByRole("button", { name: "Sí, borrar nota" }).click();
    await expect(reloadedNoteBox).toHaveValue("");
    await expect(clearTrigger).toBeDisabled();
    await expect(reloadedNoteBox).toBeFocused();
  });

  test("StudyToolbar hides Foco below 960px, shows visible Texto grande everywhere, and preserves desktop focus prefs", async ({
    page,
  }) => {
    const routes = [
      "/industrias/consultoria/como-funciona",
      "/preparacion/guias/entrevistas-de-caso",
    ];

    for (const route of routes) {
      for (const viewport of [
        { width: 375, height: 812, label: "mobile-375" },
        { width: 390, height: 844, label: "mobile-390" },
      ]) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(route);

        const toolbar = page.getByRole("group", { name: "Herramientas de lectura" });
        const sizeBtn = toolbar.getByRole("button", { name: "Texto grande", exact: true });
        await expect(sizeBtn, `${viewport.label} ${route} Texto grande visible`).toBeVisible();
        await expect(sizeBtn.getByText("Texto grande", { exact: true })).toBeVisible();

        const box = await sizeBtn.boundingBox();
        expect(box?.height ?? 0, `${viewport.label} ${route} touch target`).toBeGreaterThanOrEqual(
          44,
        );

        // Foco is neither visible nor focusable below 960px.
        const focusBtn = toolbar.locator("button", { hasText: "Foco" });
        await expect(focusBtn, `${viewport.label} ${route} Foco hidden`).toBeHidden();
        const isFocusDisplayNone = await focusBtn.evaluate(
          (el) => window.getComputedStyle(el).display === "none",
        );
        expect(isFocusDisplayNone, `${viewport.label} ${route} Foco display:none`).toBe(true);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `${viewport.label} ${route} horizontal overflow`).toBe(false);
      }

      for (const viewport of [
        { width: 960, height: 800, label: "desktop-960" },
        { width: 1280, height: 800, label: "desktop-1280" },
      ]) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(route);

        const toolbar = page.getByRole("group", { name: "Herramientas de lectura" });
        const focusBtn = toolbar.getByRole("button", { name: "Foco", exact: true });
        await expect(focusBtn, `${viewport.label} ${route} Foco visible`).toBeVisible();

        await focusBtn.click();
        await expect(focusBtn).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator("[data-focus-mode='true']")).toHaveCount(1);
        await expect(page.locator("[data-section-rail]")).toBeHidden();

        // Resizing to mobile and back to desktop restores the saved desktop focus preference.
        await page.setViewportSize({ width: 375, height: 812 });
        await expect(toolbar.locator("button", { hasText: "Foco" })).toBeHidden();
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await expect(focusBtn).toBeVisible();
        await expect(focusBtn).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator("[data-section-rail]")).toBeHidden();

        await page.keyboard.press("Escape");
        await expect(focusBtn).toHaveAttribute("aria-pressed", "false");
        await expect(page.locator("[data-section-rail]")).toBeVisible();
      }
    }
  });

  test("ChapterQuickCheck reveals key answer and persists review status locally", async ({
    page,
  }) => {
    await page.goto("/industrias/consultoria/como-funciona");
    const section = page.getByRole("region", { name: "Comprueba que lo tienes claro" });
    await expect(section).toBeVisible();
    await section.getByRole("button", { name: "Ver respuesta clave" }).click();
    await expect(section.getByText(/72 %/)).toBeVisible();
    await section.getByRole("button", { name: "Repasar luego" }).click();
    await expect(section.getByText("Repasar luego").first()).toBeVisible();

    await page.reload();
    await expect(
      page
        .getByRole("region", { name: "Comprueba que lo tienes claro" })
        .getByText("Repasar luego")
        .first(),
    ).toBeVisible();
  });

  test("/estudio aggregates chapter read, note, and quick check, and updates sprint plan + countdown", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("path:guide-read", JSON.stringify({ consultoria: ["como-funciona"] }));
      localStorage.setItem(
        "path:study-notes.v1",
        JSON.stringify({
          "consultoria/como-funciona": {
            bookmarked: true,
            note: "Mi apunte clave de consultoría",
            title: "Consultoría: Cómo funciona",
            href: "/industrias/consultoria/como-funciona",
            updatedAt: "2026-12-28T10:00:00.000Z",
          },
        }),
      );
      localStorage.setItem(
        "path:quick-check.v1",
        JSON.stringify({ "consultoria-como-funciona": "review" }),
      );
    });

    await page.goto("/estudio");
    await expect(page.getByRole("heading", { level: 1, name: "Mi estudio" })).toBeVisible();
    await expect(page.getByText("Mi apunte clave de consultoría")).toBeVisible();

    // Pick horizon and interview date in the future
    await page
      .getByRole("radiogroup", { name: "Horizonte de preparación" })
      .getByText("1 semana")
      .click();
    const dateInput = page.getByLabel(/Fecha de entrevista/);
    await dateInput.fill("2099-01-10");
    await expect(page.getByText(/Faltan \d+ días/)).toBeVisible();

    // Check off first plan task and confirm progress bar updates
    const firstCheckbox = page.locator('input[type="checkbox"][id^="plan-task-"]').first();
    await firstCheckbox.check();
    await expect(firstCheckbox).toBeChecked();
    await expect(page.getByText(/1 de \d+ pasos completados/)).toBeVisible();

    await page.reload();
    await expect(page.locator('input[type="checkbox"][id^="plan-task-"]').first()).toBeChecked();
    await expect(page.getByText("Mi apunte clave de consultoría")).toBeVisible();
  });

  test("/estudio supports JSON export/reset/restore round trip, rejects invalid JSON, auto-syncs sprint tasks, and deep-links gym cards", async ({
    page,
  }) => {
    await page.goto("/estudio");
    await expect(page.getByRole("heading", { level: 1, name: "Mi estudio" })).toBeVisible();

    // Seed all 11 study keys in browser storage via evaluate, then reload so cockpit reads them.
    await page.evaluate(() => {
      localStorage.setItem(
        "path:guide-read",
        JSON.stringify({ consultoria: ["como-funciona", "proceso"] }),
      );
      localStorage.setItem("path:exercise-done.v1", JSON.stringify(["consultoria"]));
      localStorage.setItem(
        "path:flashcards.v1",
        JSON.stringify({ "fc-1": { box: 3, dueAt: Date.now() + 86_400_000, reviews: 3 } }),
      );
      localStorage.setItem(
        "path:math-drill.v1",
        JSON.stringify({
          bestStreak: 6,
          bestSprintScore: 10,
          totalAttempted: 15,
          totalCorrect: 13,
        }),
      );
      localStorage.setItem(
        "path.exhibit-drill.v1",
        JSON.stringify({ masteredIds: ["saas-retencion"], roundsCompleted: 1 }),
      );
      localStorage.setItem(
        "path:study-notes.v1",
        JSON.stringify({
          "consultoria/proceso": {
            bookmarked: true,
            note: "Apunte restaurable de consultoría",
            title: "Consultoría: Proceso",
            href: "/industrias/consultoria/proceso",
            updatedAt: "2026-12-28T10:00:00.000Z",
          },
        }),
      );
      localStorage.setItem("path:quick-check.v1", JSON.stringify({ "qc-1": "mastered" }));
      localStorage.setItem(
        "path:study-plan.v1",
        JSON.stringify({
          industry: "consultoria",
          horizon: "1-semana",
          interviewDate: "2099-01-10",
          completedTaskIds: ["consultoria:cv"],
        }),
      );
      localStorage.setItem("path:study-activity.v1", JSON.stringify(["2026-12-28"]));
      localStorage.setItem(
        "path:question-practice.v1",
        JSON.stringify({ "qb-1": { avgScore: 4, scores: { estructura: 4 }, attempts: 1 } }),
      );
      localStorage.setItem(
        "path.practice.history.v1",
        JSON.stringify([
          { id: "ai-1", mode: "case", date: "2026-12-28T10:00:00Z", scores: { claridad: 5 } },
        ]),
      );
    });
    await page.reload();

    // Auto-synced sprint tasks are checked automatically (proceso, simulador, gimnasio, preguntas, practica-ia) plus manual cv = 6/6.
    await expect(page.getByText("6 de 6 pasos completados")).toBeVisible();
    await expect(page.locator("#plan-task-consultoria\\:proceso")).toBeChecked();
    await expect(page.locator("#plan-task-consultoria\\:simulador")).toBeChecked();
    await expect(page.locator("#plan-task-consultoria\\:gimnasio")).toBeChecked();
    await expect(page.locator("#plan-task-consultoria\\:cv")).toBeChecked();

    // Gym cards deep-link directly to their section anchors.
    await expect(page.getByRole("link", { name: /Abrir cálculo mental/ })).toHaveAttribute(
      "href",
      "/preparacion/ejercicios#gimnasio-h",
    );
    await expect(page.getByRole("link", { name: /Abrir Exhibit Drill/ })).toHaveAttribute(
      "href",
      "/preparacion/ejercicios#exhibit-drill-h",
    );
    await expect(page.getByRole("link", { name: /Repasar tarjetas/ })).toHaveAttribute(
      "href",
      "/preparacion/ejercicios#flashcards-h",
    );

    // Download JSON backup.
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Descargar copia local (JSON)" }).click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();

    // Reset local data.
    await page.getByRole("button", { name: "Reiniciar estudio local" }).click();
    await page.getByRole("button", { name: "Sí, borrar estudio local" }).click();
    await expect(page.getByText("0 de 9 pasos completados")).toBeVisible();
    await expect(page.getByText("Apunte restaurable de consultoría")).toBeHidden();

    // Upload invalid JSON with prototype-pollution key -> rejected with Spanish error, data stays empty.
    const fileInput = page.locator('input[type="file"][accept=".json,application/json"]');
    await fileInput.setInputFiles({
      name: "malicious.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        '{"version":1,"exportedAt":"2026-12-28T10:00:00.000Z","__proto__":{"polluted":true},"keys":{}}',
      ),
    });
    await expect(
      page.getByRole("status").filter({ hasText: /claves no permitidas/i }),
    ).toBeVisible();

    // Upload the downloaded valid backup -> preview appears -> confirm restores immediately without reload.
    await fileInput.setInputFiles(downloadPath!);
    const restoreRegion = page.getByRole("region", { name: "Confirmar restauración local" });
    await expect(restoreRegion).toBeVisible();
    await expect(restoreRegion.getByText("Capítulos leídos", { exact: true })).toBeVisible();
    await restoreRegion.getByRole("button", { name: "Sí, restaurar copia" }).click();

    await expect(
      page.getByRole("status").filter({ hasText: /Copia local restaurada/i }),
    ).toBeVisible();
    await expect(page.getByText("6 de 6 pasos completados")).toBeVisible();
    await expect(page.getByText("Apunte restaurable de consultoría")).toBeVisible();
  });

  test("/estudio has zero horizontal overflow and zero WCAG 2.2 AA violations at 1280 px & 375 px", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1280, height: 800, label: "desktop-1280" },
      { width: 375, height: 812, label: "mobile-375" },
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/estudio");
      await expect(page.getByRole("heading", { level: 1, name: "Mi estudio" })).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `${viewport.label} overflow on /estudio`).toBe(false);

      const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      const summary = axe.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
      }));
      expect(summary, `${viewport.label} axe on /estudio`).toEqual([]);
    }
  });
});
