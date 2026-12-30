import { expect, test } from "@playwright/test";

// The triage: each answer is a plain link to a page of the tree. Nothing is stored.
const EXITS = [
  { answer: "No sé qué industria encaja conmigo", href: "/diagnostico" },
  { answer: "Ya tengo CV y busco ofertas", href: "/encaje" },
  { answer: "Quiero repasar pruebas y ejercicios", href: "/preparacion" },
  { answer: "Quiero conocer gente o clubes", href: "/comunidad" },
  { answer: "Quiero un plan de estudio por fechas", href: "/estudio" },
] as const;

test("empezar: one question, five exits, each answer links to the right page", async ({ page }) => {
  await page.goto("/empezar");
  await expect(page.getByRole("heading", { level: 1, name: "¿En qué punto estás?" })).toBeVisible();
  const question = page.getByRole("region", { name: "Hoy me pasa esto" });
  await expect(question.getByRole("link")).toHaveCount(EXITS.length);
  for (const { answer, href } of EXITS) {
    await expect(question.getByRole("link", { name: answer })).toHaveAttribute("href", href);
  }
  // No "Mi semana", step tracker or coming-soon labels left from the old page.
  await expect(
    page.locator("main").getByText(/Mi semana|pasos hechos|Pronto|En preparación/),
  ).toHaveCount(0);
  // The triage is the destination: no "Siguiente paso" band on it.
  await expect(page.getByTestId("next-step")).toHaveCount(0);
});

test("empezar: choosing an answer navigates and stores nothing", async ({ page }) => {
  await page.goto("/empezar");
  await page.getByRole("link", { name: "No sé qué industria encaja conmigo" }).click();
  await expect(page).toHaveURL(/\/diagnostico$/);
  const stored = await page.evaluate(() => ({
    local: Object.keys(localStorage).filter((k) => /onboarding|empezar/i.test(k)),
    session: Object.keys(sessionStorage).filter((k) => /onboarding|empezar/i.test(k)),
  }));
  expect(stored).toEqual({ local: [], session: [] });
});

test("empezar: reachable by keyboard in reading order", async ({ page }) => {
  await page.goto("/empezar");
  const first = page.getByRole("link", { name: EXITS[0].answer });
  await first.focus();
  await expect(first).toBeFocused();
  for (const { answer } of EXITS.slice(1)) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: answer })).toBeFocused();
  }
});

test("empezar: no horizontal scroll at 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/empezar");
  await expect(page.getByRole("link", { name: EXITS[0].answer })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
});
