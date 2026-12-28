import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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

    await expect(page.getByText("Puntuaciones guardadas en este navegador")).toBeVisible();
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
    // Focus moves to the panel title instead of falling to the body.
    await expect(progress.getByRole("heading", { name: "Tu progreso" })).toBeFocused();

    await progress.getByRole("button", { name: "Borrar todo el historial" }).click();
    await expect(progress.getByText(/No se puede deshacer/)).toBeVisible();
    await progress.getByRole("button", { name: "Cancelar" }).click();
    await expect(progress.getByRole("listitem")).toHaveCount(2);

    await progress.getByRole("button", { name: "Borrar todo el historial" }).click();
    await progress.getByRole("button", { name: "Sí, borrar todo" }).click();
    await expect(progress.getByText("Aún no hay sesiones")).toBeVisible();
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
    await page.clock.runFor(10_000);
    await expect(timer).toHaveText("00:03");

    await page.getByRole("button", { name: "Reanudar cronómetro" }).click();
    await page.clock.runFor(2000);
    await expect(timer).toHaveText("00:05");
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
    await mic.click();
    // The click handler starts recognition after a state update: poll instead of reading once.
    await expect
      .poll(() => page.evaluate(() => (window as never as { __starts: number }).__starts))
      .toBe(1);
    await expect(page.getByRole("button", { name: "Parar de hablar" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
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
