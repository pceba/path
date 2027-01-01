import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PATH = "/preparacion/ejercicios";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const INDUSTRY_EXERCISE_HREFS = [
  "/industrias/consultoria/ejercicio",
  "/industrias/inteligencia-artificial/ejercicio",
  "/industrias/data-science/ejercicio",
  "/industrias/private-equity/ejercicio",
  "/industrias/banca-de-inversion/ejercicio",
  "/industrias/big-law/ejercicio",
  "/industrias/emprendimiento/ejercicio",
] as const;

test("renders H1, interactive drill, industry exercise links and cross-links", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PATH);

  await expect(
    page.getByRole("heading", { level: 1, name: "Ejercicios prácticos sin IA" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Gimnasio de cálculo mental" }),
  ).toBeVisible();
  await expect(page.getByTestId("drill-prompt")).toBeVisible();
  await expect(page.getByTestId("drill-streak")).toHaveText("0");
  await expect(page.getByTestId("drill-score")).toHaveText("0 / 0");

  // Industry exercises grid lists all 7 industries, highlighting Consultoría first, all interactive.
  const consultingLink = page.locator('a[href="/industrias/consultoria/ejercicio"]').first();
  await expect(consultingLink).toBeVisible();
  await expect(consultingLink).toContainText("Consultoría");
  await expect(consultingLink).toContainText("Abrir caso interactivo");
  await expect(consultingLink).not.toContainText("Interactivo");

  for (const href of INDUSTRY_EXERCISE_HREFS) {
    const link = page.locator(`a[href="${href}"]`).first();
    await expect(link).toBeVisible();
    await expect(link).toContainText(/interactivo/);
    await expect(link).not.toContainText("Interactivo");
  }

  // Cross-links to question bank and BYOK AI practice.
  await expect(page.getByRole("link", { name: /Banco de preguntas/ }).first()).toHaveAttribute(
    "href",
    "/preparacion/preguntas",
  );
  await expect(page.getByRole("link", { name: /Práctica con IA/ }).first()).toHaveAttribute(
    "href",
    "/preparacion/practica-ia",
  );
});

test("submitting an answer shows feedback, mental-math shortcut and advances with Enter", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PATH);

  const prompt = page.getByTestId("drill-prompt");
  const firstPromptText = (await prompt.textContent()) ?? "";
  expect(firstPromptText.length).toBeGreaterThan(20);

  const input = page.getByLabel(/^Tu respuesta/);
  await input.fill("12,5");
  await input.press("Enter");

  const feedback = page.getByTestId("drill-feedback");
  await expect(feedback).toBeVisible();
  await expect(feedback.getByText("Truco de cálculo mental")).toBeVisible();
  await expect(page.getByTestId("drill-exact")).toBeVisible();
  await expect(page.getByTestId("drill-score")).toHaveText(/\/ 1$/);

  const nextBtn = page.getByRole("button", { name: "Siguiente ejercicio" });
  await expect(nextBtn).toBeVisible();
  await expect(nextBtn).toBeFocused();

  // Pressing Enter while next button is focused loads the next exercise cleanly.
  await page.keyboard.press("Enter");
  await expect(feedback).toBeHidden();
  await expect(input).toBeFocused();
  const secondPromptText = (await prompt.textContent()) ?? "";
  expect(secondPromptText).not.toBe(firstPromptText);
});

test("revealing shortcut, switching categories and toggling 60 s sprint work smoothly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PATH);

  // Reveal shortcut without answering.
  await page.getByRole("button", { name: "Ver truco sin responder" }).click();
  await expect(page.getByTestId("drill-feedback")).toContainText("Truco mostrado");
  await expect(page.getByTestId("drill-feedback")).toContainText("Truco de cálculo mental");

  // Switch category via radiogroup.
  const categories = page.getByRole("radiogroup", { name: "Categoría de ejercicio" });
  const breakeven = categories.getByRole("radio", { name: "Punto de equilibrio" });
  await breakeven.click();
  await expect(breakeven).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("drill-feedback")).toBeHidden();
  await expect(page.getByTestId("math-drill")).toContainText("Punto de equilibrio");

  const estimacion = categories.getByRole("radio", { name: "Estimación" });
  await estimacion.click();
  await expect(estimacion).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("math-drill")).toContainText("Margen admitido");

  // Toggle 60 s contrarreloj mode on and off.
  const sprintBtn = page.getByRole("button", { name: /Contrarreloj 60 s/ });
  await expect(sprintBtn).toHaveAttribute("aria-pressed", "false");
  await sprintBtn.click();
  await expect(sprintBtn).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("drill-timer")).toBeVisible();
  await sprintBtn.click();
  await expect(sprintBtn).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("drill-timer")).toHaveCount(0);
});

test("zero horizontal overflow and WCAG 2.2 AA clean on desktop (1280px) and mobile (375px)", async ({
  page,
}) => {
  for (const viewport of [
    { width: 1280, height: 900, label: "desktop-1280" },
    { width: 375, height: 812, label: "mobile-375" },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto(PATH);
    await expect(
      page.getByRole("heading", { level: 1, name: "Ejercicios prácticos sin IA" }),
    ).toBeVisible();

    const overflowInitial = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(overflowInitial, `${viewport.label} initial overflow`).toBe(true);

    const axeInitial = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(axeInitial.violations, `${viewport.label} initial axe`).toEqual([]);

    // Submit an answer and verify feedback state has zero overflow and zero axe violations.
    await page.getByLabel(/^Tu respuesta/).fill("42");
    await page.getByRole("button", { name: "Comprobar" }).click();
    await expect(page.getByTestId("drill-feedback")).toBeVisible();

    const overflowFeedback = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(overflowFeedback, `${viewport.label} feedback overflow`).toBe(true);

    const axeFeedback = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(axeFeedback.violations, `${viewport.label} feedback axe`).toEqual([]);
  }
});

test("Exhibit Drill renders chart, grades answer, filters sectors, toggles 90 s sprint and persists progress locally", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PATH);

  const heading = page.getByRole("heading", {
    level: 2,
    name: /Lectura rápida de gráficos y tablas/,
  });
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toBeVisible();

  const drill = page.getByTestId("exhibit-drill");
  await expect(drill).toBeVisible();
  await expect(drill.getByTestId("exhibit-chart")).toBeVisible();
  await expect(drill.getByTestId("exhibit-progress")).toHaveText("Gráfico 1 de 10");

  // Toggle 90 s contrarreloj timer on and off.
  const sprintBtn = drill.getByRole("button", { name: /Contrarreloj 90 s/ });
  await expect(sprintBtn).toHaveAttribute("aria-pressed", "false");
  await sprintBtn.click();
  await expect(sprintBtn).toHaveAttribute("aria-pressed", "true");
  await expect(drill.getByTestId("exhibit-timer")).toBeVisible();

  // Select an option, check instant executive feedback, and advance to next exhibit (table).
  await drill.getByTestId("exhibit-options").locator("button").first().click();
  const feedback = drill.getByTestId("exhibit-feedback");
  await expect(feedback).toBeVisible();
  await expect(feedback.getByText("Conclusión ejecutiva")).toBeVisible();
  await expect(feedback.getByText("Siguiente pregunta clave")).toBeVisible();
  await expect(drill.getByTestId("exhibit-score")).toHaveText(/Aciertos: \d+\/1/);

  await drill.getByRole("button", { name: "Siguiente gráfico" }).click();
  await expect(drill.getByTestId("exhibit-progress")).toHaveText("Gráfico 2 de 10");

  // Filter sector via radiogroup.
  const sectors = drill.getByRole("radiogroup", { name: "Sector de los gráficos" });
  const finance = sectors.getByRole("radio", { name: "Finanzas" });
  await finance.click();
  await expect(finance).toHaveAttribute("aria-checked", "true");
  await expect(drill.getByTestId("exhibit-progress")).toHaveText("Gráfico 1 de 3");
});

test("FlashcardDrill renders 42 cards, flips on click, scopes 1/2/3 shortcuts to focus, and separates answer from flip button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PATH);

  const heading = page.getByRole("heading", { level: 2, name: /Flashcards de repaso activo/ });
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toBeVisible();

  const drill = page.getByTestId("flashcard-drill");
  await expect(page.getByTestId("flashcards-mastered")).toHaveText("0 / 42 dominadas");

  const surface = drill.getByTestId("flashcard-surface");
  const answer = drill.getByTestId("flashcard-answer");
  await expect(surface).toBeVisible();
  await expect(surface).toHaveAttribute("aria-expanded", "false");
  await expect(answer).toBeHidden();

  // Answer region must be outside the flip <button> and linked via aria-controls.
  await expect(surface.locator('[data-testid="flashcard-answer"]')).toHaveCount(0);
  const answerId = await answer.getAttribute("id");
  expect(answerId).toBeTruthy();
  await expect(surface).toHaveAttribute("aria-controls", answerId!);

  // Clicking "Ver respuesta" reveals the answer and moves focus to the flip toggle inside the drill.
  await drill.getByRole("button", { name: "Ver respuesta" }).click();
  await expect(surface).toHaveAttribute("aria-expanded", "true");
  await expect(answer).toBeVisible();
  await expect(surface).toBeFocused();

  // Keys 1/2/3 must be ignored when focus is outside FlashcardDrill (WCAG 2.2 SC 2.1.4).
  const outsideControl = page.getByRole("link", { name: /Banco de preguntas/ }).first();
  await outsideControl.focus();
  await expect(outsideControl).toBeFocused();
  await page.keyboard.press("3");
  await page.keyboard.press("2");
  await page.keyboard.press("1");
  await expect(page.getByTestId("flashcards-mastered")).toHaveText("0 / 42 dominadas");
  await expect(answer).toBeVisible();

  // Focusing inside FlashcardDrill enables scoped 1/2/3 shortcuts to rate the card.
  await surface.focus();
  await page.keyboard.press("3");
  await expect(page.getByTestId("flashcards-mastered")).toHaveText("1 / 42 dominadas");
  await expect(answer).toBeHidden();
  await expect(surface).toBeFocused();

  // Flipping via the card toggle button and clicking a rating button still works cleanly.
  await surface.click();
  await expect(answer).toBeVisible();
  await drill.getByRole("button", { name: /Lo domino/ }).click();
  await expect(page.getByTestId("flashcards-mastered")).toHaveText("2 / 42 dominadas");

  // Resetting progress requires inline two-step confirmation; Escape and Cancel preserve progress.
  const resetTrigger = drill.getByRole("button", { name: "Reiniciar progreso" });
  await expect(resetTrigger).toBeVisible();
  await resetTrigger.click();

  const confirmGroup = drill.getByRole("group", { name: "Confirmar reinicio de progreso" });
  await expect(confirmGroup).toBeVisible();
  await expect(confirmGroup).toBeFocused();
  await expect(page.getByTestId("flashcards-mastered")).toHaveText("2 / 42 dominadas");

  await page.keyboard.press("Escape");
  await expect(confirmGroup).toHaveCount(0);
  await expect(resetTrigger).toBeFocused();
  await expect(page.getByTestId("flashcards-mastered")).toHaveText("2 / 42 dominadas");

  await resetTrigger.click();
  await expect(confirmGroup).toBeVisible();
  await confirmGroup.getByRole("button", { name: "Cancelar" }).click();
  await expect(confirmGroup).toHaveCount(0);
  await expect(resetTrigger).toBeFocused();
  await expect(page.getByTestId("flashcards-mastered")).toHaveText("2 / 42 dominadas");

  await resetTrigger.click();
  await confirmGroup.getByRole("button", { name: "Sí, reiniciar progreso" }).click();
  await expect(page.getByTestId("flashcards-mastered")).toHaveText("0 / 42 dominadas");
  await expect(resetTrigger).toHaveCount(0);
  await expect(surface).toBeFocused();
});
