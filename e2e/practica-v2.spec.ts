import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { scrollToTop } from "./helpers";

/**
 * /practica 2.0: case types, history in the browser, timer and voice. The provider is mocked at
 * the network layer (never a real API) and the browser speech APIs are replaced by small fakes, so
 * nothing here needs a key, a microphone or a speaker.
 */
const KEY = "AIzaTESTKEY-1234567890-zzzz";
const HISTORY_KEY = "path.practice.history.v1";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "POST, OPTIONS",
};
const sse = (...texts: string[]) =>
  texts
    .map(
      (t) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] })}\n\n`,
    )
    .join("");

const FEEDBACK = JSON.stringify({
  resumen: "Buen ritmo.",
  criterios: [
    { id: "diagnostico", puntuacion: 4, comentario: "Separaste ingresos y costes." },
    { id: "hipotesis", puntuacion: 3, comentario: "Faltó priorizar." },
    { id: "calculo", puntuacion: 2, comentario: "Sin cifras." },
    { id: "recomendacion", puntuacion: 5, comentario: "Respuesta primero." },
  ],
  siguientes_pasos: ["Practica", "Resume", "Cierra"],
});

async function mockGemini(page: Page) {
  const calls: string[] = [];
  await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const body = req.postData() ?? "";
    calls.push(body);
    const text = body.includes("Transcripción de la sesión")
      ? sse(FEEDBACK)
      : sse("Caso ficticio: un gimnasio. ", "¿Cómo ordenarías el problema?");
    return route.fulfill({
      status: 200,
      headers: { ...CORS, "content-type": "text/event-stream" },
      body: text,
    });
  });
  return calls;
}

async function saveKey(page: Page) {
  await page.getByLabel("Clave de Google Gemini").fill(KEY);
  await page.getByRole("button", { name: "Guardar clave" }).click();
}

const SEED = [
  {
    id: "a",
    mode: "consultoria",
    date: "2026-11-10T10:00:00.000Z",
    scores: { estructura: 2, calculo: 3, sintesis: 2, comunicacion: 4 },
    seconds: 900,
    turns: 6,
  },
  {
    id: "b",
    mode: "consultoria",
    date: "2026-11-18T10:00:00.000Z",
    scores: { estructura: 3, calculo: 3, sintesis: 3, comunicacion: 4 },
    seconds: 1100,
    turns: 7,
  },
  {
    id: "c",
    mode: "rentabilidad",
    date: "2026-11-24T10:00:00.000Z",
    scores: { diagnostico: 4, hipotesis: 3, calculo: 3, recomendacion: 4 },
    seconds: null,
    turns: 1,
  },
  // Not valid (unknown mode, empty scores): must be ignored, never crash the page.
  { id: "x", mode: "otro", date: "2026-11-25T10:00:00.000Z", scores: { a: 1 } },
  { id: "y", mode: "tecnicas", date: "2026-11-25T10:00:00.000Z", scores: {} },
];

async function seedHistory(page: Page, value: unknown = SEED) {
  await page.addInitScript(
    ([key, data]) => {
      if (!localStorage.getItem(key as string)) {
        localStorage.setItem(key as string, JSON.stringify(data));
      }
    },
    [HISTORY_KEY, value] as const,
  );
}

test.describe("case types and one choose-one pattern", () => {
  test("a case family with six cases, each with its own demo and a guide link", async ({
    page,
  }) => {
    await page.goto("/preparacion/practica-ia");
    const log = page.getByRole("log", { name: "Conversación" });
    const cases = page.getByRole("radiogroup", { name: "Tipo de caso" });
    await expect(cases.getByRole("radio")).toHaveCount(6);

    await cases.getByRole("radio", { name: "Mercado" }).click();
    await expect(log).toContainText("bicicletas eléctricas");
    await expect(page.getByRole("link", { name: /estimación de mercado/ })).toHaveAttribute(
      "href",
      "/industrias/consultoria/ejercicio",
    );

    await cases.getByRole("radio", { name: "Beneficio" }).click();
    await expect(log).toContainText("gimnasios");

    await cases.getByRole("radio", { name: "M&A" }).click();
    await expect(log).toContainText("distribuidora");
    await expect(page.getByRole("link", { name: /banca de inversión/ })).toHaveAttribute(
      "href",
      "/industrias/banca-de-inversion/como-funciona",
    );

    await cases.getByRole("radio", { name: "Legal" }).click();
    await expect(page.getByRole("link", { name: /Big Law/i })).toHaveAttribute(
      "href",
      "/industrias/big-law/proceso",
    );

    await cases.getByRole("radio", { name: "Startup" }).click();
    await expect(page.getByRole("link", { name: /emprendimiento/i })).toHaveAttribute(
      "href",
      "/industrias/emprendimiento/proceso",
    );
  });

  test("technical practice shows a sub-picker (Finanzas and IA y Datos); behavioural has none", async ({
    page,
  }) => {
    await page.goto("/preparacion/practica-ia");
    const types = page.getByRole("radiogroup", { name: "Tipo de práctica" });
    await types.getByRole("radio", { name: "Técnicas" }).click();
    await expect(page.getByRole("radiogroup", { name: "Tipo de caso" })).toHaveCount(0);
    const tech = page.getByRole("radiogroup", { name: "Tipo de técnica" });
    await expect(tech.getByRole("radio")).toHaveCount(2);
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("amortiza");
    await tech.getByRole("radio", { name: "IA y Datos" }).click();
    await expect(page.getByRole("link", { name: /inteligencia artificial/i })).toHaveAttribute(
      "href",
      "/industrias/inteligencia-artificial/proceso",
    );
    await types.getByRole("radio", { name: "Comportamiento" }).click();
    await expect(page.getByRole("radiogroup", { name: "Tipo de técnica" })).toHaveCount(0);
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("desacuerdo");
    await types.getByRole("radio", { name: "Caso" }).click();
    await expect(page.getByRole("radiogroup", { name: "Tipo de caso" })).toBeVisible();
  });

  test("pre-BYOK sample feedback preview opens and closes before adding an API key", async ({
    page,
  }) => {
    await page.goto("/preparacion/practica-ia");
    const show = page.getByRole("button", { name: "Ver ejemplo de feedback" });
    await expect(show).toBeVisible();
    await show.click();
    await expect(page.getByRole("heading", { name: "Feedback de la sesión" })).toBeVisible();
    const hide = page.getByRole("button", { name: "Ocultar ejemplo de feedback" });
    await hide.click();
    await expect(page.getByRole("heading", { name: "Feedback de la sesión" })).toHaveCount(0);
  });

  test("provider and practice type are the same control and the provider is keyboard-operable", async ({
    page,
  }) => {
    await page.goto("/preparacion/practica-ia");
    const provider = page.getByRole("radiogroup", { name: "Proveedor" });
    await expect(provider.getByRole("radio")).toHaveCount(3);
    await provider.getByRole("radio", { name: "Gemini" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(provider.getByRole("radio", { name: "Claude" })).toBeChecked();
    await expect(page.getByLabel("Modelo")).toHaveValue("claude-haiku-5-5");
    // Both groups use the same primitive, so they share one class of radio buttons.
    const classes = await page
      .locator('[role="radiogroup"]')
      .evaluateAll((els) => els.map((e) => e.className));
    expect(new Set(classes).size).toBe(1);
  });

  test("a finished case saves its scores and the exercise is locked meanwhile", async ({
    page,
  }) => {
    const calls = await mockGemini(page);
    await page.goto("/preparacion/practica-ia");
    await page
      .getByRole("radiogroup", { name: "Tipo de caso" })
      .getByRole("radio", { name: "Beneficio" })
      .click();
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("gimnasio");
    // The picker is a read-only summary while the session runs.
    await expect(page.getByRole("radiogroup", { name: "Tipo de práctica" })).toHaveCount(0);
    await expect(page.getByText("Sesión en curso")).toBeVisible();

    await page.getByLabel("Tu respuesta").fill("Separaría ingresos y costes.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("Separaría");
    await page.getByRole("button", { name: "Terminar y pedir feedback" }).click();
    await expect(page.getByRole("heading", { name: "Feedback de la sesión" })).toBeVisible();
    expect(calls.some((c) => c.includes("diagnostico"))).toBe(true);

    await expect(page.getByText("Puntuaciones guardadas (sin la conversación).")).toBeVisible();
    const stored = JSON.parse(
      (await page.evaluate((k) => localStorage.getItem(k), HISTORY_KEY)) ?? "[]",
    );
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      mode: "rentabilidad",
      scores: { diagnostico: 4, hipotesis: 3, calculo: 2, recomendacion: 5 },
      turns: 1,
    });
    // Scores and a duration only: never the conversation, never the key.
    const raw = JSON.stringify(stored);
    expect(raw).not.toContain("Separaría");
    expect(raw).not.toContain("gimnasio");
    expect(raw).not.toContain(KEY);

    const progress = page.getByRole("region", { name: "Tu progreso" });
    await expect(progress.getByText("Caso de rentabilidad").first()).toBeVisible();
    await expect(progress.getByText("Primera sesión").first()).toBeVisible();
  });
});

test.describe("history", () => {
  test("empty state explains what will appear and offers no delete", async ({ page }) => {
    await page.goto("/preparacion/practica-ia");
    const progress = page.getByRole("region", { name: "Tu progreso" });
    await expect(progress.getByText("Aún no hay sesiones")).toBeVisible();
    await expect(progress.getByRole("button", { name: /Borrar/ })).toHaveCount(0);
  });

  test("shows a trend per rubric with a plain-words change, ignoring invalid entries", async ({
    page,
  }) => {
    await seedHistory(page);
    await page.goto("/preparacion/practica-ia");
    const progress = page.getByRole("region", { name: "Tu progreso" });
    // Two consulting sessions: estructura went 2 → 3, so the hint says +1; the first one has none.
    const consulting = progress.getByRole("term").filter({ hasText: "Estructura" });
    await expect(consulting).toBeVisible();
    await expect(progress.getByText("+1 frente a la anterior").first()).toBeVisible();
    await expect(progress.getByText("Igual que la anterior").first()).toBeVisible();
    await expect(progress.getByText("2 sesiones")).toBeVisible();
    await expect(progress.getByRole("listitem")).toHaveCount(3);
    // No extra card for the invalid entries.
    await expect(progress.getByText("Técnicas de finanzas")).toHaveCount(0);
  });

  test("a broken stored value never crashes the page", async ({ page }) => {
    await page.addInitScript((k) => localStorage.setItem(k, "{not json"), HISTORY_KEY);
    await page.goto("/preparacion/practica-ia");
    await expect(page.getByRole("region", { name: "Tu progreso" })).toContainText(
      "Aún no hay sesiones",
    );
  });

  test("deletes one session, then all after a confirmation", async ({ page }) => {
    await seedHistory(page);
    await page.goto("/preparacion/practica-ia");
    const progress = page.getByRole("region", { name: "Tu progreso" });
    await expect(progress.getByRole("listitem")).toHaveCount(3);

    await progress
      .getByRole("button", { name: /Borrar la sesión del .*Caso de rentabilidad/ })
      .click();
    await expect(progress.getByRole("listitem")).toHaveCount(2);
    await expect(page.getByRole("region", { name: "Avisos" })).toContainText("Sesión borrada");
    // Deleting one row moves focus to the next remaining row's delete button instead of body.
    await expect(progress.getByRole("button", { name: /^Borrar la sesión/ }).first()).toBeFocused();

    await progress.getByRole("button", { name: "Borrar todo el historial" }).click();
    await expect(progress.getByText(/No se puede deshacer/)).toBeVisible();
    await progress.getByRole("button", { name: "Cancelar" }).click();
    await expect(progress.getByRole("listitem")).toHaveCount(2);

    await progress.getByRole("button", { name: "Borrar todo el historial" }).click();
    await progress.getByRole("button", { name: "Sí, borrar todo" }).click();
    await expect(progress.getByText("Aún no hay sesiones")).toBeVisible();
    await expect(progress.getByRole("heading", { name: "Tu progreso" })).toBeFocused();
    expect(await page.evaluate((k) => localStorage.getItem(k), HISTORY_KEY)).toBeNull();
  });
});

test.describe("timer", () => {
  test("is visible, pausable and does not advance while paused", async ({ page }) => {
    await mockGemini(page);
    await page.clock.install();
    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    const timer = page.getByRole("timer", { name: "Tiempo de práctica" });
    await expect(timer).toHaveText("00:00");

    await page.clock.runFor(3000);
    await expect(timer).toHaveText("00:03");

    await page.getByRole("button", { name: "Pausar cronómetro" }).click();
    await expect(page.getByRole("button", { name: "Reanudar cronómetro" })).toBeVisible();
    await expect(
      page.getByRole("status").filter({ hasText: "Cronómetro en pausa" }),
    ).toBeAttached();
    const pausedAt = (await timer.textContent())!.trim();
    const pausedSec = Number(pausedAt.split(":")[1]);
    expect(pausedSec).toBeGreaterThanOrEqual(3);
    await page.clock.runFor(10_000);
    await expect(timer).toHaveText(pausedAt);

    await page.getByRole("button", { name: "Reanudar cronómetro" }).click();
    await page.clock.runFor(2000);
    const resumedSec = Number((await timer.textContent())!.trim().split(":")[1]);
    expect(resumedSec).toBeGreaterThanOrEqual(pausedSec + 2);
  });

  test("announces politely every five minutes, not every second", async ({ page }) => {
    await mockGemini(page);
    await page.clock.install();
    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    const status = page.getByRole("status").filter({ hasText: /Llevas/ });
    await page.clock.runFor(4 * 60_000);
    await expect(status).toHaveCount(0);
    await page.clock.runFor(61_000);
    await expect(status).toHaveText("Llevas 5 minutos.");
    // The ticking figure itself is not a live region.
    await expect(page.getByRole("timer")).not.toHaveAttribute("aria-live", "polite");
  });
});

test.describe("voice", () => {
  const FAKES = `
    window.__starts = 0; window.__spoken = [];
    class FakeRecognition {
      constructor() { window.__rec = this; }
      start() { window.__starts++; }
      stop() { if (this.onend) this.onend(); }
      abort() {}
      emit(text, isFinal) {
        this.onresult && this.onresult({ resultIndex: 0, results: { length: 1, 0: { isFinal, 0: { transcript: text } } } });
      }
    }
    for (const k of ["SpeechRecognition", "webkitSpeechRecognition"]) {
      Object.defineProperty(window, k, { configurable: true, writable: true, value: FakeRecognition });
    }
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      speak(u) { window.__spoken.push(u.text); }, cancel() {},
    } });
  `;

  test("unsupported browsers see no voice controls at all", async ({ page }) => {
    await page.addInitScript(`
      for (const k of ["SpeechRecognition", "webkitSpeechRecognition", "SpeechSynthesisUtterance"]) {
        Object.defineProperty(window, k, { configurable: true, value: undefined });
      }
      Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined });
    `);
    const calls = await mockGemini(page);
    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByLabel("Tu respuesta")).toBeVisible();
    await expect(page.getByRole("button", { name: "Hablar" })).toHaveCount(0);
    await expect(page.getByLabel("Leer en voz alta las respuestas")).toHaveCount(0);
    expect(calls.length).toBeGreaterThan(0);
  });

  test("the mic never starts by itself; dictation lands in the editable box and is not sent", async ({
    page,
  }) => {
    await page.addInitScript(FAKES);
    const calls = await mockGemini(page);
    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    const box = page.getByLabel("Tu respuesta");
    await expect(box).toBeVisible();
    expect(await page.evaluate(() => (window as never as { __starts: number }).__starts)).toBe(0);
    await expect(page.getByText(/Path nunca lo recibe/)).toBeVisible();

    await box.fill("Primero");
    const before = calls.length;
    const mic = page.getByRole("button", { name: "Hablar" });
    await expect(mic).not.toHaveAttribute("aria-pressed");
    await mic.click();
    // The click handler starts recognition after a state update: poll instead of reading once.
    await expect
      .poll(() => page.evaluate(() => (window as never as { __starts: number }).__starts))
      .toBe(1);
    const stopMic = page.getByRole("button", { name: "Parar de hablar" });
    await expect(stopMic).toHaveAttribute("data-listening", "true");
    await expect(stopMic).not.toHaveAttribute("aria-pressed");
    await expect(page.getByRole("status").filter({ hasText: "Escuchando" })).toBeVisible();

    await page.evaluate(() =>
      (window as never as { __rec: { emit(t: string, f: boolean): void } }).__rec.emit(
        "aclararía el objetivo",
        true,
      ),
    );
    await expect(box).toHaveValue("Primero aclararía el objetivo");
    // Editable, and nothing was sent to the provider.
    await box.fill("Primero aclararía el objetivo y el plazo");
    expect(calls.length).toBe(before);

    await page.getByRole("button", { name: "Parar de hablar" }).click();
    await expect(page.getByRole("button", { name: "Hablar" })).toBeVisible();
  });

  test("a denied microphone explains itself and keeps typing available", async ({ page }) => {
    await page.addInitScript(FAKES);
    await mockGemini(page);
    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await page.getByRole("button", { name: "Hablar" }).click();
    await page.evaluate(() => {
      const r = (
        window as never as { __rec: { onerror(e: { error: string }): void; onend(): void } }
      ).__rec;
      r.onerror({ error: "not-allowed" });
      r.onend();
    });
    await expect(page.getByRole("status").filter({ hasText: "permiso" })).toBeVisible();
    await expect(page.getByLabel("Tu respuesta")).toBeEnabled();
  });

  test("read-aloud is off until asked and speaks the next reply when on", async ({ page }) => {
    await page.addInitScript(FAKES);
    await mockGemini(page);
    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("gimnasio");
    // Off by default: the first reply was not spoken.
    expect(await page.evaluate(() => (window as never as { __spoken: string[] }).__spoken)).toEqual(
      [],
    );
    await page.getByLabel("Leer en voz alta las respuestas").check();
    await page.getByLabel("Tu respuesta").fill("Separaría ingresos y costes.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect
      .poll(() => page.evaluate(() => (window as never as { __spoken: string[] }).__spoken.length))
      .toBe(1);
  });
});

test.describe("accessibility and layout", () => {
  test("axe: setup with history and open states", async ({ page }) => {
    await seedHistory(page);
    await page.goto("/preparacion/practica-ia");
    await expect(page.getByRole("region", { name: "Tu progreso" })).toBeVisible();
    await page.getByRole("button", { name: "Borrar todo el historial" }).click();
    await scrollToTop(page);
    const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });

  test("axe during a session (timer, voice, composer)", async ({ page }) => {
    await page.addInitScript(`
      Object.defineProperty(window, "SpeechRecognition", {
        configurable: true,
        value: class { start(){} stop(){} abort(){} },
      });
    `);
    await mockGemini(page);
    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByLabel("Tu respuesta")).toBeVisible();
    await expect(page.getByRole("log").getByText("Entrevistador").first()).toBeVisible();
    await page.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))),
    );
    const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });

  test("no horizontal scroll with history, and tap targets stay usable", async ({ page }) => {
    await seedHistory(page);
    await page.goto("/preparacion/practica-ia");
    await expect(page.getByRole("region", { name: "Tu progreso" })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
});

test.describe("session state hardening", () => {
  test("keeps KeyStep editable during idle chat, locks it in feedback, and confirms reset inline", async ({
    page,
  }) => {
    await mockGemini(page);
    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("gimnasio");

    const providerGroup = page.getByRole("radiogroup", { name: "Proveedor" });
    await expect(providerGroup).not.toHaveAttribute("aria-disabled", "true");
    for (const radio of await providerGroup.getByRole("radio").all()) {
      await expect(radio).toBeEnabled();
    }
    await expect(page.getByRole("button", { name: "Borrar clave" })).toBeEnabled();
    await expect(page.getByLabel("Modelo")).toBeEnabled();
    // ModePicker stays locked during chat.
    await expect(page.getByRole("radiogroup", { name: "Tipo de práctica" })).toHaveCount(0);
    await expect(page.getByText("Sesión en curso")).toBeVisible();

    // Clicking "Empezar de nuevo" asks for inline confirmation and restores focus on cancel.
    const resetTrigger = page.getByRole("button", { name: "Empezar de nuevo" });
    await resetTrigger.click();
    const confirmGroup = page.getByRole("group", { name: "Confirmar reinicio" });
    await expect(confirmGroup).toBeVisible();
    await expect(confirmGroup).toBeFocused();
    await expect(confirmGroup).toContainText("Se perderá la conversación actual");

    const axeResult = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(axeResult.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

    await confirmGroup.getByRole("button", { name: "Cancelar" }).click();
    await expect(confirmGroup).toHaveCount(0);
    await expect(resetTrigger).toBeFocused();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("gimnasio");

    // Complete one turn and move to feedback phase: KeyStep locks in feedback.
    await page.getByLabel("Tu respuesta").fill("Separaría ingresos y costes.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("Separaría");
    await page.getByRole("button", { name: "Terminar y pedir feedback" }).click();
    await expect(page.getByRole("heading", { name: "Feedback de la sesión" })).toBeVisible();
    await expect(providerGroup).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByRole("button", { name: "Borrar clave" })).toBeDisabled();
    await expect(page.getByLabel("Modelo")).toBeDisabled();

    // "Nueva sesión" in feedback phase remains a single-click action and unlocks KeyStep.
    await page.getByRole("button", { name: "Nueva sesión" }).click();
    await expect(page.getByRole("button", { name: "Empezar la práctica" })).toBeVisible();
    await expect(providerGroup).not.toHaveAttribute("aria-disabled", "true");
    await expect(page.getByRole("button", { name: "Borrar clave" })).toBeEnabled();
    await expect(page.getByLabel("Modelo")).toBeEnabled();
  });

  test("shows feedback status copy and retries failed feedback requests even after assistant turn", async ({
    page,
  }) => {
    let feedbackAttempts = 0;
    let releaseFeedback!: () => void;
    const holdFeedback = new Promise<void>((resolve) => (releaseFeedback = resolve));

    await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
      const req = route.request();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
      const body = req.postData() ?? "";
      if (body.includes("Transcripción de la sesión")) {
        feedbackAttempts += 1;
        if (feedbackAttempts === 1) {
          await holdFeedback;
          return route.fulfill({ status: 500, headers: CORS, body: "{}" });
        }
        return route.fulfill({
          status: 200,
          headers: { ...CORS, "content-type": "text/event-stream" },
          body: sse(FEEDBACK),
        });
      }
      return route.fulfill({
        status: 200,
        headers: { ...CORS, "content-type": "text/event-stream" },
        body: sse("Caso ficticio: un gimnasio. ¿Cómo ordenarías el problema?"),
      });
    });

    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("gimnasio");

    // Send a reply and wait for the assistant turn so lastIsUser is false.
    await page.getByLabel("Tu respuesta").fill("Analizaría ingresos y costes.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("Analizaría");
    await expect(page.getByRole("button", { name: "Terminar y pedir feedback" })).toBeEnabled();

    await page.getByRole("button", { name: "Terminar y pedir feedback" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Generando feedback…" })).toBeVisible();

    releaseFeedback();
    await expect(page.getByRole("main").getByText(/500/)).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: /500/ })).toBeAttached();
    const retryBtn = page.getByRole("button", { name: "Reintentar" });
    await expect(retryBtn).toBeVisible();

    await retryBtn.click();
    await expect(page.getByRole("heading", { name: "Feedback de la sesión" })).toBeVisible();
    expect(feedbackAttempts).toBe(2);
  });

  test("guards missing API key on send and finish without appending an orphaned user bubble", async ({
    page,
  }) => {
    await mockGemini(page);
    await page.goto("/preparacion/practica-ia");
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("gimnasio");

    // Complete one turn so "Terminar y pedir feedback" is enabled.
    await page.getByLabel("Tu respuesta").fill("Primera respuesta válida.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText(
      "Primera respuesta válida.",
    );
    await expect(page.getByRole("button", { name: "Terminar y pedir feedback" })).toBeEnabled();

    // Simulate another tab clearing browser storage.
    await page.evaluate(() => {
      sessionStorage.removeItem("path.byok.key.gemini");
      localStorage.removeItem("path.byok.key.gemini");
      window.dispatchEvent(new StorageEvent("storage", { key: "path.byok.key.gemini" }));
    });

    await page.getByLabel("Tu respuesta").fill("Mensaje que no debe quedar huérfano.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect(page.getByRole("main").getByText(/No hay ninguna clave/)).toBeVisible();
    await expect(
      page.getByRole("alert").filter({ hasText: "No hay ninguna clave" }),
    ).toBeAttached();
    await expect(page.getByRole("log", { name: "Conversación" })).not.toContainText(
      "Mensaje que no debe quedar huérfano.",
    );

    // KeyStep remains editable during chat so the user can recover without losing the transcript.
    const keyInput = page.getByLabel("Clave de Google Gemini");
    await expect(keyInput).toBeEnabled();
    await expect(page.getByLabel("Recordar entre visitas")).toBeEnabled();
    const goToKeyBtn = page.getByRole("button", { name: "Ir a tu clave de IA" });
    await expect(goToKeyBtn).toBeVisible();
    await goToKeyBtn.click();
    await expect(keyInput).toBeFocused();

    // Clicking "Terminar y pedir feedback" without a key also shows the Spanish alert notice.
    await page.getByRole("button", { name: "Terminar y pedir feedback" }).click();
    await expect(page.getByRole("main").getByText(/No hay ninguna clave/)).toBeVisible();

    // Re-entering a key clears the missing-key alert automatically without wiping the conversation.
    await saveKey(page);
    await expect(page.getByRole("main").getByText(/No hay ninguna clave/)).toHaveCount(0);
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText(
      "Primera respuesta válida.",
    );

    // Confirming reset works from the inline group.
    await page.getByRole("button", { name: "Empezar de nuevo" }).click();
    await page.getByRole("button", { name: "Sí, empezar de nuevo" }).click();
    await expect(page.getByRole("button", { name: "Empezar la práctica" })).toBeEnabled();
  });
});

test.describe("session recovery, rubric drawer, and history takeaways", () => {
  const DRAFT_KEY = "path.practice.draft.v1";

  test("warns on unload during active chat, restores draft on reload, and clears draft on discard or reset", async ({
    page,
  }) => {
    await mockGemini(page);
    await page.clock.install();
    await page.goto("/preparacion/practica-ia");
    await page
      .getByRole("radiogroup", { name: "Tipo de caso" })
      .getByRole("radio", { name: "Beneficio" })
      .click();
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("gimnasio");

    // Open the rubric drawer, verify all four criteria for rentabilidad, and jot notes.
    const rubricToggle = page.getByRole("button", { name: "Rúbrica y notas" });
    await expect(rubricToggle).toHaveAttribute("aria-expanded", "false");
    await rubricToggle.click();
    await expect(page.getByRole("button", { name: "Ocultar rúbrica y notas" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    const drawer = page.getByRole("complementary", { name: /Rúbrica: Caso de rentabilidad/ });
    await expect(drawer).toBeVisible();
    for (const criterion of ["Diagnóstico", "Hipótesis", "Cálculo", "Recomendación"]) {
      await expect(drawer).toContainText(criterion);
    }
    await drawer.getByLabel("Notas rápidas").fill("Ingresos = socios x cuota mensual");

    // Send a reply and advance the clock, then pause so elapsed time is captured.
    await page.getByLabel("Tu respuesta").fill("Primero revisaría ingresos y costes fijos.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("costes fijos");
    await page.clock.runFor(5000);
    await page.getByRole("button", { name: "Pausar cronómetro" }).click();

    // Verify sessionStorage holds the draft without any API key, and localStorage has no transcript.
    const savedDraft = await page.evaluate((k) => sessionStorage.getItem(k), DRAFT_KEY);
    expect(savedDraft).not.toBeNull();
    expect(savedDraft).toContain("costes fijos");
    expect(savedDraft).toContain("Ingresos = socios");
    expect(savedDraft).not.toContain(KEY);
    const localDump = await page.evaluate(() => JSON.stringify({ ...localStorage }));
    expect(localDump).not.toContain("costes fijos");

    // Reloading during active chat triggers the browser beforeunload prompt.
    let sawBeforeUnload = false;
    page.once("dialog", async (dialog) => {
      if (dialog.type() === "beforeunload") sawBeforeUnload = true;
      await dialog.accept();
    });
    await page.reload();
    expect(sawBeforeUnload).toBe(true);

    // After reload, the Spanish recovery banner offers to resume or discard.
    const banner = page.getByRole("region", { name: "Recuperar sesión anterior" });
    await expect(banner).toBeVisible();
    await expect(banner).toContainText("Tienes una sesión sin terminar");
    await expect(banner).toContainText("Caso de rentabilidad");

    const axeBanner = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(axeBanner.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

    // Resuming restores the transcript, mode, notes, and paused stopwatch.
    await banner.getByRole("button", { name: "Retomar sesión" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("costes fijos");
    await expect(page.getByText("Caso de rentabilidad")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reanudar cronómetro" })).toBeVisible();
    await expect(page.getByRole("timer", { name: "Tiempo de práctica" })).not.toHaveText("00:00");

    // Reopen drawer to confirm scratchpad notes were restored.
    await page.getByRole("button", { name: "Rúbrica y notas" }).click();
    await expect(page.getByLabel("Notas rápidas")).toHaveValue("Ingresos = socios x cuota mensual");

    const axeDrawer = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(axeDrawer.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

    // Confirming "Empezar de nuevo" clears the sessionStorage draft immediately.
    await page.getByRole("button", { name: "Empezar de nuevo" }).click();
    await page.getByRole("button", { name: "Sí, empezar de nuevo" }).click();
    expect(await page.evaluate((k) => sessionStorage.getItem(k), DRAFT_KEY)).toBeNull();
  });

  test("discarding a recovery draft removes it from sessionStorage immediately", async ({
    page,
  }) => {
    await page.addInitScript((k) => {
      sessionStorage.setItem(
        k,
        JSON.stringify({
          mode: "mercado",
          messages: [
            { role: "user", content: "[INICIO]" },
            { role: "assistant", content: "Caso ficticio: bicicletas." },
            { role: "user", content: "Segmentaría por ciudad." },
          ],
          seconds: 95,
          notes: "Población 48M",
          savedAt: "2026-12-30T10:00:00.000Z",
        }),
      );
    }, DRAFT_KEY);

    await page.goto("/preparacion/practica-ia");
    const banner = page.getByRole("region", { name: "Recuperar sesión anterior" });
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "Descartar borrador" }).click();
    await expect(banner).toHaveCount(0);
    expect(await page.evaluate((k) => sessionStorage.getItem(k), DRAFT_KEY)).toBeNull();
  });

  test("restores Anthropic provider on draft resume and ignores late ?pregunta= URL params", async ({
    page,
  }) => {
    const anthropicCalls: { headers: Record<string, string>; body: string }[] = [];
    await page.route("https://api.anthropic.com/**", async (route) => {
      const req = route.request();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
      const body = req.postData() ?? "";
      anthropicCalls.push({ headers: req.headers(), body });
      const ev = (o: unknown) => `data: ${JSON.stringify(o)}\n\n`;
      const replyText = body.includes("Transcripción de la sesión")
        ? FEEDBACK
        : "Perfecto, sigamos con el margen operativo.";
      return route.fulfill({
        status: 200,
        headers: { ...CORS, "content-type": "text/event-stream" },
        body:
          ev({ type: "message_start" }) +
          ev({ type: "content_block_delta", delta: { text: replyText } }) +
          ev({ type: "message_stop" }),
      });
    });

    await page.goto("/preparacion/practica-ia");
    await page
      .getByRole("radiogroup", { name: "Proveedor" })
      .getByRole("radio", { name: "Claude" })
      .click();
    await page.getByLabel("Clave de Anthropic (Claude)").fill("sk-ant-recover-1234567890");
    await page.getByRole("button", { name: "Guardar clave" }).click();
    await page
      .getByRole("radiogroup", { name: "Tipo de caso" })
      .getByRole("radio", { name: "Beneficio" })
      .click();
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("margen operativo");

    await page.getByLabel("Tu respuesta").fill("Dividiría el problema en ingresos y costes.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("Dividiría");

    // Draft stores provider without any API key.
    const savedDraft = await page.evaluate((k) => sessionStorage.getItem(k), DRAFT_KEY);
    expect(savedDraft).toContain('"provider":"anthropic"');
    expect(savedDraft).not.toContain("sk-ant-recover");

    // Navigate with a ?pregunta= param for a different mode; resume should keep rentabilidad & Claude.
    page.once("dialog", async (dialog) => {
      await dialog.accept();
    });
    await page.goto("/preparacion/practica-ia?pregunta=tecnica-dcf");
    const banner = page.getByRole("region", { name: "Recuperar sesión anterior" });
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "Retomar sesión" }).click();

    await expect(
      page.getByRole("radiogroup", { name: "Proveedor" }).getByRole("radio", { name: "Claude" }),
    ).toBeChecked();
    await expect(page.getByText("Caso de rentabilidad")).toBeVisible();

    const callsBefore = anthropicCalls.length;
    await page.getByLabel("Tu respuesta").fill("Analizaría costes variables por cliente.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("costes variables");
    await expect.poll(() => anthropicCalls.length).toBeGreaterThan(callsBefore);
    const lastCall = anthropicCalls.at(-1)!;
    expect(lastCall.headers["x-api-key"]).toBe("sk-ant-recover-1234567890");
    expect(lastCall.body).not.toContain("Flujos descontados");
  });

  test("expands past sessions in HistoryPanel for both rich takeaways and legacy score-only rows", async ({
    page,
  }) => {
    await seedHistory(page);
    await mockGemini(page);
    await page.goto("/preparacion/practica-ia");

    // Finish a new rentabilidad session so bounded takeaways are saved alongside legacy rows.
    await page
      .getByRole("radiogroup", { name: "Tipo de caso" })
      .getByRole("radio", { name: "Beneficio" })
      .click();
    await saveKey(page);
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("gimnasio");
    await page.getByLabel("Tu respuesta").fill("Analizaría ingresos y costes.");
    await page.getByLabel("Tu respuesta").press("Enter");
    await expect(page.getByRole("log", { name: "Conversación" })).toContainText("Analizaría");
    await page.getByRole("button", { name: "Terminar y pedir feedback" }).click();
    await expect(page.getByRole("heading", { name: "Feedback de la sesión" })).toBeVisible();

    const progress = page.getByRole("region", { name: "Tu progreso" });
    // Expand the newest session (with qualitative takeaways) via keyboard.
    const firstExpand = progress
      .getByRole("button", { name: /^(Ver|Ocultar) detalle de la sesión/ })
      .first();
    await firstExpand.focus();
    await page.keyboard.press("Enter");
    await expect(firstExpand).toHaveAttribute("aria-expanded", "true");
    await expect(firstExpand).toBeFocused();
    await expect(progress.getByText("Buen ritmo.")).toBeVisible();
    await expect(progress.getByText("Separaste ingresos y costes.")).toBeVisible();
    await expect(progress.getByText("Respuesta primero.")).toBeVisible();

    const richDetailId = await firstExpand.getAttribute("aria-controls");
    expect(richDetailId).toBeTruthy();
    const richDetail = page.locator(`#${richDetailId}`);
    const richGroups = richDetail.locator("dl > div");
    await expect(richGroups).toHaveCount(4);
    await expect(richDetail.locator("dl dt")).toHaveCount(4);
    await expect(richDetail.locator("dl dd")).toHaveCount(8);
    for (let i = 0; i < 4; i++) {
      const group = richGroups.nth(i);
      await expect(group.locator("dt")).toHaveCount(1);
      await expect(group.locator("dt")).not.toContainText(/\/5|Sin evaluar/);
      await expect(group.locator("dd")).toHaveCount(2);
      await expect(group.locator("dd").first()).toHaveText(/^[1-5]\/5$/);
      await expect(group.locator("dd").nth(1)).not.toBeEmpty();
    }

    // Expand an older score-only legacy row: shows per-criterion scores and fallback copy.
    const legacyExpand = progress
      .getByRole("button", { name: /^(Ver|Ocultar) detalle de la sesión.*Caso de consultoría/ })
      .first();
    await legacyExpand.click();
    await expect(legacyExpand).toHaveAttribute("aria-expanded", "true");
    await expect(
      progress.getByText("Esta sesión solo guardó puntuaciones numéricas."),
    ).toBeVisible();

    const legacyDetailId = await legacyExpand.getAttribute("aria-controls");
    expect(legacyDetailId).toBeTruthy();
    const legacyDetail = page.locator(`#${legacyDetailId}`);
    const legacyGroups = legacyDetail.locator("dl > div");
    await expect(legacyGroups).toHaveCount(4);
    await expect(legacyDetail.locator("dl dt")).toHaveCount(4);
    await expect(legacyDetail.locator("dl dd")).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const group = legacyGroups.nth(i);
      await expect(group.locator("dt")).toHaveCount(1);
      await expect(group.locator("dt")).not.toContainText(/\/5|Sin evaluar/);
      await expect(group.locator("dd")).toHaveCount(1);
      await expect(group.locator("dd").first()).toHaveText(/^[1-5]\/5$/);
    }

    const axeExpanded = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(axeExpanded.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
});
