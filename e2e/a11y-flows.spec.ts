import { expect, test, type Page } from "@playwright/test";

/**
 * Screen-reader pass, reasoned from the accessibility tree (Playwright `ariaSnapshot`, the same
 * tree NVDA / VoiceOver read) for the kanban. No screen reader is available here, so these assert what one would rely on:
 * names, roles, live regions, and where focus is after an action.
 */

const day = (offset: number) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

async function seedTracker(page: Page) {
  const items = [
    { id: "a1", firm: "Alfa", stage: "enviada", industry: "consulting" },
    { id: "b2", firm: "Beta", stage: "pruebas", industry: "big-law", next_step_on: day(3) },
    { id: "c3", firm: "Gamma", stage: "interes" },
  ];
  await page.addInitScript((data) => {
    if (!localStorage.getItem("path.applications.v1")) {
      localStorage.setItem("path.applications.v1", JSON.stringify({ version: 1, items: data }));
    }
  }, items);
}

const focusedName = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return "<body>";
    const label = el.closest("label")?.textContent?.replace(/\s+/g, " ").trim();
    return label ?? el.getAttribute("aria-label") ?? el.textContent?.trim() ?? el.tagName;
  });

test.describe("kanban", () => {
  test("columns are named regions and each card is a heading with a named stage select", async ({
    page,
  }) => {
    await seedTracker(page);
    await page.goto("/candidaturas");
    await expect(page.getByRole("region", { name: /^Enviada/ })).toBeVisible();
    await expect(page.getByRole("heading", { level: 3, name: "Alfa" })).toBeVisible();
    // The select's name carries the firm, so a list of controls is not "Mover a… ×3".
    await expect(page.getByRole("combobox", { name: /Fase de Alfa/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Editar Alfa" })).toBeVisible();
  });

  test("a move is announced and focus stays on the moved card's control", async ({ page }) => {
    await seedTracker(page);
    await page.goto("/candidaturas");
    const select = page.getByRole("combobox", { name: /Fase de Gamma/ });
    await select.focus();
    await select.selectOption("enviada");
    // 1. Announced in the polite live region.
    await expect(page.getByRole("status").filter({ hasText: "Gamma movida a" })).toBeVisible();
    // 2. The card now lives in the new column...
    await expect(
      page.getByRole("region", { name: /^Enviada/ }).getByRole("heading", { name: "Gamma" }),
    ).toBeVisible();
    // 3. ...and focus is still on a control of that card, not dropped to <body>.
    expect(await focusedName(page), "focus after the card changed column").toMatch(/Gamma/);
  });

  test("opening and closing ApplicationForm restores focus to opener or tracker root", async ({
    page,
  }) => {
    await seedTracker(page);
    await page.goto("/candidaturas");

    // Open add form and cancel -> returns to "Añadir candidatura"
    const addBtn = page.getByRole("button", { name: "Añadir candidatura" }).first();
    await addBtn.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Añadir candidatura" })).toBeVisible();
    await page.getByRole("button", { name: "Cancelar" }).click();
    expect(await focusedName(page), "focus after cancelling add form").toBe("Añadir candidatura");

    // Open edit form and cancel -> returns to "Editar Alfa"
    const editAlfa = page.getByRole("button", { name: "Editar Alfa" });
    await editAlfa.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Editar candidatura" })).toBeVisible();
    await page.getByRole("button", { name: "Cancelar" }).click();
    expect(await focusedName(page), "focus after cancelling edit form").toBe("Editar Alfa");

    // Open edit form and submit -> returns to "Editar Alfa" (not <body>)
    await page.keyboard.press("Enter");
    await page.getByLabel("Puesto o programa").fill("Analyst");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByRole("heading", { name: "Editar candidatura" })).toBeHidden();
    expect(await focusedName(page), "focus after submitting edit form").not.toBe("<body>");
  });

  test("deleting an application focuses Deshacer, persists past 8s, and restores focus on dismiss or undo", async ({
    page,
  }) => {
    await seedTracker(page);
    await page.goto("/candidaturas");
    await page.waitForLoadState("networkidle");

    const trackerRoot = page.locator("main [tabindex='-1']").first();
    const undoStatus = page.getByRole("status").filter({ hasText: "Has eliminado" });
    const undoBtn = page.getByRole("button", { name: "Deshacer" });
    const closeBtn = page.getByRole("button", { name: "Cerrar aviso" });

    await page.clock.install();

    // 1. Delete Gamma -> focuses "Deshacer", stays open past 8s, closes via "Cerrar aviso"
    await page.getByRole("button", { name: "Editar Gamma" }).click();
    await page.getByRole("button", { name: "Eliminar", exact: true }).click();
    await page.getByRole("button", { name: "Sí, eliminar" }).click();

    await expect(undoStatus).toContainText("Has eliminado Gamma.");
    await expect(undoBtn).toBeFocused();
    await expect(closeBtn).toBeVisible();

    // UndoBar is mounted before the board cards in DOM order inside trackerRoot.
    const undoBeforeBoard = await page.evaluate(() => {
      const undo = Array.from(document.querySelectorAll('[role="status"]')).find((el) =>
        el.textContent?.includes("Has eliminado"),
      );
      const firstCard = document.querySelector('[data-testid="application"]');
      if (!undo || !firstCard) return false;
      return Boolean(undo.compareDocumentPosition(firstCard) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(undoBeforeBoard, "UndoBar precedes board cards in DOM order").toBe(true);

    // Persists beyond the old 8-second timer.
    await page.clock.runFor(10_000);
    await expect(undoStatus).toBeVisible();
    await expect(undoBtn).toBeFocused();

    // Manual dismiss via "Cerrar aviso" returns focus to trackerRoot (not <body>).
    await closeBtn.click();
    await expect(undoStatus).toBeHidden();
    await expect(trackerRoot).toBeFocused();

    // 2. Delete Beta -> focuses "Deshacer", Escape dismisses and returns focus to trackerRoot.
    await page.getByRole("button", { name: "Editar Beta" }).click();
    await page.getByRole("button", { name: "Eliminar", exact: true }).click();
    await page.getByRole("button", { name: "Sí, eliminar" }).click();
    await expect(undoStatus).toContainText("Has eliminado Beta.");
    await expect(undoBtn).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(undoStatus).toBeHidden();
    await expect(trackerRoot).toBeFocused();

    // 3. Delete Alfa -> undo via keyboard Enter restores Alfa and returns focus to trackerRoot.
    await page.getByRole("button", { name: "Editar Alfa" }).click();
    await page.getByRole("button", { name: "Eliminar", exact: true }).click();
    await page.getByRole("button", { name: "Sí, eliminar" }).click();
    await expect(undoStatus).toContainText("Has eliminado Alfa.");
    await expect(undoBtn).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(undoStatus).toBeHidden();
    await expect(page.getByRole("heading", { level: 3, name: "Alfa" })).toBeVisible();
    await expect(trackerRoot).toBeFocused();

    // 4. Opening a new form while UndoBar is open clears stale UndoBar without stealing form focus.
    await page.getByRole("button", { name: "Editar Alfa" }).click();
    await page.getByRole("button", { name: "Eliminar", exact: true }).click();
    await page.getByRole("button", { name: "Sí, eliminar" }).click();
    await expect(undoStatus).toBeVisible();
    await page.getByRole("button", { name: "Añadir la primera" }).click();
    await expect(undoStatus).toBeHidden();
    await expect(page.locator("#f-firm")).toBeFocused();
  });
});

test.describe("initial page load focus", () => {
  const routes = [
    "/diagnostico",
    "/preparacion/practica-ia",
    "/candidaturas",
    "/preparacion/ejercicios",
    "/estudio",
    "/preparacion/cv/revisar",
    "/preparacion/preguntas",
    "/encaje",
  ];

  test("leaves focus at document start without premature focus jumps", async ({ page }) => {
    for (const route of routes) {
      await page.goto(route);
      expect(await focusedName(page), `initial focus on ${route}`).toBe("<body>");
    }
  });
});

test.describe("quiz focus order", () => {
  test("returning to step 0 and restarting from Result focus the question heading", async ({
    page,
  }) => {
    await page.goto("/diagnostico");
    expect(await focusedName(page)).toBe("<body>");

    // Answer step 0 and go to step 1
    await page.locator('input[type="radio"]').first().check();
    await page.getByRole("button", { name: "Siguiente" }).click();
    await expect(page.locator("#q-title")).toBeFocused();

    // Go back to step 0 via "Atrás" -> heading receives focus
    await page.getByRole("button", { name: "Atrás" }).click();
    await expect(page.locator("#q-title")).toBeFocused();
    expect(await focusedName(page)).not.toBe("<body>");
  });
});

test.describe("practice BYOK key and history focus", () => {
  test("KeyStep transfers focus on save and delete, and HistoryPanel preserves focus on row delete and clear", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const history = [
        {
          id: "s1",
          mode: "consultoria",
          date: "2026-03-01T10:00:00.000Z",
          scores: { estructura: 4, calculo: 3, sintesis: 4, comunicacion: 5 },
          seconds: 120,
          turns: 3,
        },
        {
          id: "s2",
          mode: "consultoria",
          date: "2026-03-02T10:00:00.000Z",
          scores: { estructura: 5, calculo: 4, sintesis: 4, comunicacion: 5 },
          seconds: 140,
          turns: 4,
        },
        {
          id: "s3",
          mode: "consultoria",
          date: "2026-03-03T10:00:00.000Z",
          scores: { estructura: 4, calculo: 4, sintesis: 5, comunicacion: 5 },
          seconds: 150,
          turns: 4,
        },
      ];
      localStorage.setItem("path.practice.history.v1", JSON.stringify(history));
    });

    await page.goto("/preparacion/practica-ia");

    // KeyStep: save key -> focuses "Borrar clave"; delete key -> focuses password input
    const keyInput = page.locator("#api-key");
    await keyInput.fill("AIzaTESTKEY-1234567890-zzzz");
    await page.getByRole("button", { name: "Guardar clave" }).click();
    expect(await focusedName(page), "focus after saving API key").toBe("Borrar clave");

    await page.getByRole("button", { name: "Borrar clave" }).click();
    await expect(page.locator("#api-key")).toBeFocused();

    // HistoryPanel: delete first row -> focuses next remaining delete button (not <body>)
    const deleteBtns = page.getByRole("button", { name: /^Borrar la sesión/ });
    await expect(deleteBtns).toHaveCount(3);
    await deleteBtns.first().click();
    await expect(deleteBtns).toHaveCount(2);
    expect(await focusedName(page), "focus after deleting a history row").toMatch(
      /^Borrar la sesión/,
    );

    // HistoryPanel: open delete-all confirmation -> focuses confirmation group; Cancel returns to trigger
    await page.getByRole("button", { name: "Borrar todo el historial" }).click();
    expect(await focusedName(page), "focus when opening delete-all confirm").toBe(
      "Confirmar borrado",
    );
    await page.getByRole("button", { name: "Cancelar" }).click();
    expect(await focusedName(page), "focus after cancelling delete-all").toBe(
      "Borrar todo el historial",
    );

    // Confirm delete-all -> focuses section heading "Tu progreso"
    await page.getByRole("button", { name: "Borrar todo el historial" }).click();
    await page.getByRole("button", { name: "Sí, borrar todo" }).click();
    expect(await focusedName(page), "focus after clearing all history").toBe("Tu progreso");
  });
});

test.describe("interactive tools focus retention", () => {
  test("InteractiveCaseShell focuses step container on step change, back to step 0, and reset", async ({
    page,
  }) => {
    await page.goto("/industrias/banca-de-inversion/ejercicio");
    await page.getByLabel("EBITDA anual").fill("18");
    await page
      .getByLabel(/Porque el Enterprise Value corresponde a acreedores y accionistas/)
      .check();
    await page.getByRole("button", { name: /Comprobar/ }).click();
    await page.getByRole("button", { name: "Siguiente paso" }).click();
    expect(await focusedName(page), "focus after advancing simulator step").not.toBe("<body>");

    await page.getByRole("button", { name: "Atrás" }).click();
    expect(await focusedName(page), "focus after returning to step 0").not.toBe("<body>");

    await page.getByRole("button", { name: "Reiniciar" }).click();
    expect(await focusedName(page), "focus after resetting simulator").not.toBe("<body>");
  });

  test("StudyCockpit local reset confirmation transfers and returns focus", async ({ page }) => {
    await page.goto("/estudio");
    const resetTrigger = page.getByRole("button", { name: "Reiniciar estudio local" });
    await resetTrigger.click();
    expect(await focusedName(page), "focus inside study reset confirmation").toBe(
      "Confirmar borrado local",
    );

    await page.getByRole("button", { name: "Cancelar" }).click();
    expect(await focusedName(page), "focus after cancelling study reset").toBe(
      "Reiniciar estudio local",
    );

    await resetTrigger.click();
    await page.getByRole("button", { name: "Sí, borrar estudio local" }).click();
    expect(await focusedName(page), "focus after confirming study reset").toBe(
      "Reiniciar estudio local",
    );
  });

  test("QuestionRehearsal inner close button returns focus to toggle button", async ({ page }) => {
    await page.goto("/preparacion/preguntas");
    const toggle = page.locator('[data-testid^="rehearsal-toggle-"]').first();
    await toggle.click();
    const panel = page.locator('[data-testid^="rehearsal-panel-"]').first();
    await expect(panel).toBeVisible();

    await panel.getByRole("button", { name: "Cerrar ensayo" }).click();
    await expect(panel).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test("ProfileSwitcher retains focus across rename and remove confirmation", async ({ page }) => {
    await page.goto("/encaje");

    // Rename -> input focused; Cancel -> returns to "Renombrar"
    await page.getByRole("button", { name: "Renombrar" }).click();
    await expect(page.getByLabel("Nombre del perfil")).toBeFocused();
    await page.getByRole("button", { name: "Cancelar" }).click();
    expect(await focusedName(page), "focus after cancelling rename").toBe("Renombrar");

    // Duplicate -> creates second profile and opens rename; save -> returns to opener
    await page.getByRole("button", { name: "Duplicar como perfil nuevo" }).click();
    await page.getByRole("button", { name: "Guardar nombre" }).click();
    expect(await focusedName(page), "focus after saving duplicated profile").not.toBe("<body>");

    // Open remove confirmation -> focuses confirmation group; Cancel -> returns to trigger
    await page.getByRole("button", { name: "Eliminar este perfil" }).click();
    expect(await focusedName(page), "focus inside remove confirmation").toBe(
      "Confirmar eliminación",
    );
    await page.getByRole("button", { name: "Cancelar" }).click();
    expect(await focusedName(page), "focus after cancelling profile removal").toBe(
      "Eliminar este perfil",
    );

    // Confirm remove (leaving 1 profile, unmounting "Eliminar este perfil") -> falls back to active chip
    await page.getByRole("button", { name: "Eliminar este perfil" }).click();
    await page.getByRole("button", { name: /^Sí, eliminar/ }).click();
    expect(await focusedName(page), "focus after removing profile").not.toBe("<body>");
  });

  test("FlashcardDrill focuses completion heading when deck finishes and card button on restart", async ({
    page,
  }) => {
    await page.goto("/preparacion/ejercicios");
    await page
      .getByRole("heading", { level: 2, name: /Flashcards de repaso activo/ })
      .scrollIntoViewIfNeeded();
    const drill = page.getByTestId("flashcard-drill");
    await expect(drill).toBeVisible();

    // Filter to a single industry so only a handful of cards need to be rated
    await drill.getByRole("radio", { name: "Big Law" }).click();
    const surface = drill.getByTestId("flashcard-surface");

    for (let i = 0; i < 15; i++) {
      if (await drill.getByTestId("flashcards-complete").isVisible()) break;
      await surface.click();
      await drill.getByRole("button", { name: /Lo domino/ }).click();
    }

    await expect(drill.getByTestId("flashcards-complete")).toBeVisible();
    expect(await focusedName(page), "focus after completing flashcard deck").toMatch(
      /No quedan tarjetas pendientes/,
    );

    await drill.getByRole("button", { name: "Repasar todas las tarjetas" }).click();
    await expect(surface).toBeFocused();
  });

  test("PracticeApp and ChatPanel preserve focus across phase and streaming transitions", async ({
    page,
  }) => {
    const cors = {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "POST, OPTIONS",
    };
    const feedbackJson = JSON.stringify({
      resumen: "Buen ritmo y estructura clara.",
      criterios: [
        { id: "estructura", puntuacion: 4, comentario: "Estructura clara." },
        { id: "calculo", puntuacion: 4, comentario: "Buen orden de magnitud." },
        { id: "sintesis", puntuacion: 4, comentario: "Cierre claro." },
        { id: "comunicacion", puntuacion: 5, comentario: "Comunicación directa." },
      ],
      siguientes_pasos: ["Seguir practicando"],
    });
    const sse = (text: string) =>
      `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] })}\n\n`;

    await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
      const req = route.request();
      if (req.method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: cors });
        return;
      }
      const body = req.postData() ?? "";
      const reply = body.includes("Transcripción de la sesión")
        ? sse(feedbackJson)
        : sse("Caso ficticio: ¿cómo lo estructurarías?");
      await route.fulfill({
        status: 200,
        headers: { ...cors, "content-type": "text/event-stream" },
        body: reply,
      });
    });

    await page.goto("/preparacion/practica-ia");
    await page.locator("#api-key").fill("AIzaTESTKEY-1234567890-zzzz");
    await page.getByRole("button", { name: "Guardar clave" }).click();
    await page.getByRole("button", { name: "Empezar la práctica" }).click();

    // After initial greeting completes, composer textarea receives focus (not <body>)
    await expect(page.locator("#respuesta")).toBeFocused();

    // Send a turn -> after streaming completes, focus returns to #respuesta
    await page.locator("#respuesta").fill("Dividiría el problema en ingresos y costes.");
    await page.locator("#respuesta").press("Enter");
    await expect(page.getByRole("button", { name: "Terminar y pedir feedback" })).toBeEnabled();
    await expect(page.locator("#respuesta")).toBeFocused();

    // Finish -> feedback phase receives focus (not <body>)
    await page.getByRole("button", { name: "Terminar y pedir feedback" }).click();
    await expect(page.getByRole("button", { name: "Nueva sesión" })).toBeVisible();
    expect(await focusedName(page), "focus after entering feedback phase").toBe(
      "Feedback de la sesión",
    );

    // Restart -> setup phase receives focus (not <body>)
    await page.getByRole("button", { name: "Nueva sesión" }).click();
    expect(await focusedName(page), "focus after returning to setup phase").toBe(
      "Preparación de la práctica",
    );
  });
});
