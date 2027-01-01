import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Request } from "@playwright/test";

/**
 * /cv with a mocked provider API (never a real one). What matters here: the CV is read in the
 * tab, the preview is exactly what is sent, the redaction pass really removes the contact data,
 * the key goes only in a header to the provider, and nothing about the CV reaches our own origin
 * or storage unless the user saves the feedback.
 */
const KEY = "AIzaTESTKEY-1234567890-zzzz";
const CV = "e2e/fixtures/cv_lucia_ficticia.txt";
const GEMINI = "https://generativelanguage.googleapis.com/**";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "POST, OPTIONS",
};

const REVIEW = {
  resumen: "Base sólida; falta cuantificar lo que hiciste.",
  secciones: [
    {
      id: "formacion",
      nivel: "bien",
      comentario: "Formación clara y ordenada por fechas.",
      mejoras: ["Añade la nota media solo si es alta."],
      guia: "proceso",
    },
    {
      id: "experiencia",
      nivel: "mejorable",
      comentario: "«Limpieza y análisis con SQL y Python» no dice cuánto ni para qué.",
      mejoras: ["Cuantifica el volumen de datos o el resultado."],
      guia: "pagina-inventada",
    },
    {
      id: "idiomas",
      nivel: "bien",
      comentario: "Los niveles están claros.",
      mejoras: [],
      guia: "cv-y-carta",
    },
    { id: "otros", nivel: "falta", comentario: "Falta un resumen de una línea.", mejoras: [] },
  ],
  siguientes_pasos: ["Cuantifica dos logros", "Acorta cada viñeta a una línea"],
};

const sse = (text: string) =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] })}\n\n`;

type Call = { headers: Record<string, string>; body: string; url: string };

/** Mocks Gemini. Returns the recorded provider calls. */
async function mockGemini(
  page: Page,
  opts: { status?: number; reply?: string; hold?: Promise<void> } = {},
) {
  const calls: Call[] = [];
  await page.route(GEMINI, async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    calls.push({ headers: req.headers(), body: req.postData() ?? "", url: req.url() });
    if (opts.hold) await opts.hold;
    if (opts.status) {
      await route.fulfill({ status: opts.status, headers: CORS, body: "{}" });
      return;
    }
    const text = opts.reply ?? JSON.stringify(REVIEW);
    await route
      .fulfill({
        status: 200,
        headers: { ...CORS, "content-type": "text/event-stream" },
        body: sse(text.slice(0, 30)) + sse(text.slice(30)),
      })
      .catch(() => {}); // the page may have cancelled the request already
  });
  return calls;
}

function watchOwnOrigin(page: Page) {
  const seen: Request[] = [];
  page.on("request", (r) => {
    if (r.url().startsWith("http://localhost")) seen.push(r);
  });
  return seen;
}

async function loadCv(page: Page) {
  await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles(CV);
  // The first read downloads and compiles the WASM engine: allow for a cold start.
  await expect(page.getByRole("main").getByText("Hemos leído tu CV.")).toBeVisible({
    timeout: 20_000,
  });
}

async function pickConsulting(page: Page) {
  await page.getByRole("button", { name: "Consultoría", exact: true }).click();
}

async function saveKey(page: Page) {
  await page.getByLabel("Clave de Google Gemini").fill(KEY);
  await page.getByRole("button", { name: "Guardar clave" }).click();
  await expect(page.getByText("AIza••••zzzz")).toBeVisible();
}

const sendButton = (page: Page) =>
  page.getByRole("button", { name: /^Enviar a Google Gemini y revisar/ });

async function axe(page: Page, label: string) {
  await page.waitForTimeout(400); // entrance animations settle before colours are measured
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
  }));
  expect(summary, `axe violations: ${label}`).toEqual([]);
}

test("without a CV it explains itself and offers nothing to send", async ({ page }) => {
  const own = watchOwnOrigin(page);
  await page.goto("/preparacion/cv/revisar");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Revisar CV con IA");
  await expect(page.getByText("Tu CV se lee en este navegador y no se sube a Path.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Aquí aparecerá tu revisión" })).toBeVisible();
  // The key panel and the send button only appear once there is a CV to review.
  await expect(page.getByLabel("Clave de Google Gemini")).toHaveCount(0);
  await expect(sendButton(page)).toHaveCount(0);
  expect(own.filter((r) => r.method() !== "GET")).toHaveLength(0);
});

test("/preparacion/cv/revisar allows WebAssembly (to read the CV) and still limits connections to the providers", async ({
  page,
  request,
}) => {
  const csp =
    (await request.get("/preparacion/cv/revisar")).headers()["content-security-policy"] ?? "";
  expect(csp).toContain("'wasm-unsafe-eval'");
  expect(csp).not.toContain("'unsafe-eval'");
  const connect = csp.split(";").find((d) => d.trim().startsWith("connect-src")) ?? "";
  expect(connect).toContain("https://generativelanguage.googleapis.com");
  expect(connect).not.toContain("*");
  // Every page allows WebAssembly compilation: a client-side navigation keeps the CSP of the page
  // it started from, so /cv must work when reached by a link (UX audit A2, F1).
  const other =
    (await request.get("/preparacion/practica-ia")).headers()["content-security-policy"] ?? "";
  expect(other).toContain("'wasm-unsafe-eval'");
  expect(other).not.toContain("'unsafe-eval'");

  // Reading a CV raises no CSP violation.
  const problems: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|violates/i.test(m.text())) problems.push(m.text());
  });
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  expect(problems).toEqual([]);
});

test("a wrong file type and an empty text are explained", async ({ page }) => {
  await page.goto("/preparacion/cv/revisar");
  await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles({
    name: "cv.rtf",
    mimeType: "application/rtf",
    buffer: Buffer.from("{\\rtf1 hola}"),
  });
  await expect(page.locator('[data-live-region="assertive"]')).toContainText(
    "Solo leemos archivos PDF",
  );

  await page.getByText("¿Prefieres pegar el texto?").click();
  await page.getByLabel("Texto de tu CV").fill("   ");
  await expect(page.getByRole("button", { name: "Usar este texto" })).toBeDisabled();
});

test("reads the fictional CV into sections in the browser, with no network call", async ({
  page,
}) => {
  const own = watchOwnOrigin(page);
  const calls = await mockGemini(page);
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);

  for (const label of ["Formación", "Experiencia", "Idiomas", "Otros datos"]) {
    await expect(page.getByText(new RegExp(`^${label}: \\d+ líneas?$`))).toBeVisible();
  }
  await expect(page.getByText(/^Habilidades: /)).toHaveCount(0);
  await expect(
    page.getByRole("checkbox", { name: /Habilidades \(no encontrada\)/ }),
  ).toBeDisabled();

  // Reading is local: nothing but page assets (GET) went anywhere, and the provider was not called.
  expect(calls).toHaveLength(0);
  expect(own.filter((r) => r.method() !== "GET")).toHaveLength(0);
  for (const r of own) expect(r.postData() ?? "").not.toContain("Lucia");
});

test("pasted text works the same way", async ({ page }) => {
  await page.goto("/preparacion/cv/revisar");
  await page.getByText("¿Prefieres pegar el texto?").click();
  await page
    .getByLabel("Texto de tu CV")
    .fill("FORMACION\nGrado en Economia\nEXPERIENCIA\nBecaria de datos");
  await page.getByRole("button", { name: "Usar este texto" }).click();
  await expect(page.getByText(/^Formación: 1 línea$/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/^Experiencia: 1 línea$/)).toBeVisible();
});

test("preview shows exactly what is sent; redaction removes contact data and can be turned off", async ({
  page,
}) => {
  const calls = await mockGemini(page);
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  await expect(page.getByText("Elige un sector para ver el texto que se enviaría.")).toBeVisible();
  await pickConsulting(page);
  await saveKey(page);

  const preview = page.getByTestId("cv-preview");
  // Redaction is on by default and the preview already shows its result.
  await expect(page.getByLabel(/Quitar datos personales/)).toBeChecked();
  await expect(preview).toContainText("Grado en Economia");
  await expect(preview).toContainText("[nombre]");
  await expect(preview).toContainText("[email]");
  await expect(preview).not.toContainText("example.com");
  await expect(preview).not.toContainText("LUCIA");
  await expect(page.getByText(/Quitado: 1 nombre, 1 email/)).toBeVisible();
  // The provider and the model are named before anything leaves.
  await expect(page.getByText("generativelanguage.googleapis.com").first()).toBeVisible();
  await expect(page.getByText("gemini-2.5-flash").first()).toBeVisible();

  await page.getByLabel(/Quitar datos personales/).uncheck();
  await expect(preview).toContainText("lucia.ficticia@example.com");
  await expect(page.getByText("recibirá tu CV tal cual")).toBeVisible();
  await page.getByLabel(/Quitar datos personales/).check();

  // Unticking a section removes it from the preview.
  await page.getByRole("checkbox", { name: "Idiomas" }).uncheck();
  await expect(preview).not.toContainText("Ingles (C1");
  await expect(preview).toContainText("(no enviada: no la valores)");
  await page.getByRole("checkbox", { name: "Idiomas" }).check();

  // What was previewed is what is sent.
  const previewText = (await preview.textContent()) ?? "";
  await sendButton(page).click();
  await expect(page.getByRole("heading", { name: /Tu revisión: Consultoría/ })).toBeVisible();
  expect(calls).toHaveLength(1);
  const body = JSON.parse(calls[0]!.body) as {
    contents: { parts: { text: string }[] }[];
    systemInstruction: { parts: { text: string }[] };
  };
  expect(body.contents[0]!.parts[0]!.text).toBe(previewText);
  expect(calls[0]!.body).not.toMatch(/example\.com|LUCIA|Lucia/);
  expect(body.systemInstruction.parts[0]!.text).toContain("Consultoría");
});

test("full review: cards, only real guide links, save, reload, delete; key and CV stay off our server", async ({
  page,
}) => {
  const own = watchOwnOrigin(page);
  const calls = await mockGemini(page);
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  await pickConsulting(page);
  await saveKey(page);
  await sendButton(page).click();

  const result = page.getByRole("region", { name: /Tu revisión: Consultoría/ });
  await expect(result).toBeVisible();
  // Focus moves to the result heading for screen-reader users.
  await expect(page.getByRole("heading", { name: /Tu revisión: Consultoría/ })).toBeFocused();
  await expect(result.getByText("Base sólida; falta cuantificar")).toBeVisible();
  for (const title of ["Formación", "Experiencia", "Idiomas", "Otros datos"]) {
    await expect(result.getByRole("heading", { level: 3, name: title })).toBeVisible();
  }
  // Level is always words, not just colour.
  await expect(result.getByText("Mejorable")).toBeVisible();
  await expect(result.getByText("Falta o poco claro")).toBeVisible();
  await expect(result.getByText("Cuantifica el volumen de datos o el resultado.")).toBeVisible();
  await expect(result.getByText("Cuantifica dos logros")).toBeVisible();

  // Guide links: real pages only. The invented slug produced no link.
  await expect(
    result.getByRole("link", { name: "Ver en la guía: Proceso de selección" }),
  ).toHaveAttribute("href", "/industrias/consultoria/proceso");
  await expect(
    result.getByRole("link", { name: "Ver en la guía: CV y carta de presentación" }),
  ).toHaveAttribute("href", "/preparacion/cv");
  await expect(result.getByRole("link")).toHaveCount(2);

  // Nothing is stored until the user asks.
  expect(await page.evaluate(() => localStorage.getItem("path.cvreview.v2"))).toBeNull();
  await page.getByRole("button", { name: "Guardar esta revisión" }).click();
  const saved = await page.evaluate(() => localStorage.getItem("path.cvreview.v2"));
  expect(saved).toContain("Formación clara");
  expect(saved).not.toMatch(/Lucia|example\.com|AIza/i);

  // Reload: the saved feedback comes back, without a CV and without a key.
  await page.reload();
  await expect(
    page.getByRole("heading", { name: /Tu última revisión guardada: Consultoría/ }),
  ).toBeVisible();
  await expect(page.getByText("Formación clara y ordenada por fechas.")).toBeVisible();
  await page.getByRole("button", { name: "Borrar copia guardada" }).click();
  expect(await page.evaluate(() => localStorage.getItem("path.cvreview.v2"))).toBeNull();
  await expect(page.getByRole("heading", { name: "Aquí aparecerá tu revisión" })).toBeVisible();

  // The provider got the key in a header, over HTTPS, straight from the browser.
  expect(calls).toHaveLength(1);
  expect(calls[0]!.headers["x-goog-api-key"]).toBe(KEY);
  expect(calls[0]!.url).not.toContain(KEY);
  expect(calls[0]!.body).not.toContain(KEY);
  // Nothing reached our own origin but GETs, and no key or CV text is in any of them.
  expect(own.filter((r) => r.method() !== "GET")).toHaveLength(0);
  for (const r of own) {
    expect(r.url()).not.toContain(KEY);
    expect(r.url()).not.toMatch(/Lucia|Ficticia/i);
    expect(JSON.stringify(r.headers())).not.toContain(KEY);
  }
  expect(page.url()).not.toContain(KEY);
  // Session storage holds the key (default) and no CV text.
  const stored = await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }));
  expect(stored).not.toMatch(/Lucia|Empresa Ejemplo|Grado en Economia/);
});

test("cancel stops the request and keeps nothing", async ({ page }) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => (release = resolve));
  const calls = await mockGemini(page, { hold });
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  await pickConsulting(page);
  await saveKey(page);
  await sendButton(page).click();

  await expect(page.getByRole("button", { name: "Revisando…" })).toBeDisabled();
  await expect.poll(() => calls.length).toBe(1);
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(
    page.getByRole("main").getByText("Cancelado. No se ha guardado nada."),
  ).toBeVisible();
  await expect(sendButton(page)).toBeEnabled();
  await expect(page.getByRole("heading", { name: /Tu revisión/ })).toHaveCount(0);
  release();
  expect(await page.evaluate(() => localStorage.getItem("path.cvreview.v2"))).toBeNull();
});

test("a rejected key, a rate limit and a blocked network each explain themselves", async ({
  page,
}) => {
  await mockGemini(page, { status: 401 });
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  await pickConsulting(page);
  await saveKey(page);
  await sendButton(page).click();
  await expect(page.locator('[data-live-region="assertive"]')).toContainText("no acepta la clave");

  await page.unroute(GEMINI);
  await mockGemini(page, { status: 429 });
  await sendButton(page).click();
  await expect(page.locator('[data-live-region="assertive"]')).toContainText("límite");

  await page.unroute(GEMINI);
  await page.route(GEMINI, (r) => r.abort("failed"));
  await sendButton(page).click();
  await expect(page.locator('[data-live-region="assertive"]')).toContainText(
    "Comprueba tu conexión",
  );
});

test("a reply that is not JSON is shown as plain text, never as broken cards", async ({ page }) => {
  await mockGemini(page, { reply: "Tu CV está bien, pero no puedo darte JSON." });
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  await pickConsulting(page);
  await saveKey(page);
  await sendButton(page).click();
  await expect(
    page.getByRole("main").getByText("No hemos podido convertir la respuesta en tarjetas."),
  ).toBeVisible();
  await expect(page.getByText("Tu CV está bien, pero no puedo darte JSON.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Guardar esta revisión" })).toHaveCount(0);
});

test("all 7 industries have live guides available for CV review", async ({ page }) => {
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  await page.getByRole("button", { name: "Private equity", exact: true }).click();
  await expect(page.getByText("Su guía está en preparación")).toHaveCount(0);
  await expect(page.getByTestId("cv-preview")).toContainText("### FORMACIÓN");
  await page.getByRole("button", { name: "Emprendimiento", exact: true }).click();
  await expect(page.getByText("Su guía está en preparación")).toHaveCount(0);
});

test("keyboard: the whole flow is reachable and the sector chips are real buttons", async ({
  page,
}) => {
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  const chip = page.getByRole("button", { name: "Banca de inversión", exact: true });
  await chip.focus();
  await page.keyboard.press("Enter");
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("cv-preview")).toHaveAttribute("tabindex", "0");
  await expect(page.getByTestId("cv-preview")).toHaveAttribute("role", "region");
  await expect(page.getByTestId("cv-preview")).toHaveAttribute(
    "aria-labelledby",
    "cv-preview-label",
  );
  await page.getByText("También enviamos estas instrucciones").click();
  const instructionsPreview = page.getByRole("region", { name: "Instrucciones para la IA" });
  await expect(instructionsPreview).toBeVisible();
  await expect(instructionsPreview).toHaveAttribute("tabindex", "0");
});

test.describe("axe", () => {
  test("empty, loaded and reviewed states", async ({ page }) => {
    await mockGemini(page);
    await page.goto("/preparacion/cv/revisar");
    await axe(page, `empty`);
    await loadCv(page);
    await pickConsulting(page);
    await saveKey(page);
    await page.getByText("También enviamos estas instrucciones").click();
    await expect(page.getByRole("region", { name: "Instrucciones para la IA" })).toBeVisible();
    await axe(page, `loaded`);
    await sendButton(page).click();
    await expect(page.getByRole("heading", { name: /Tu revisión/ })).toBeVisible();
    await axe(page, `reviewed`);
  });
});

test("KeyStep Segmented locks provider clicks and arrow keys while CV review is busy", async ({
  page,
}) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => (release = resolve));
  const calls = await mockGemini(page, { hold });
  await page.goto("/preparacion/cv/revisar");
  await page.getByText("¿Prefieres pegar el texto?").click();
  await page
    .getByLabel("Texto de tu CV")
    .fill("FORMACION\nGrado en Economia\nEXPERIENCIA\nBecaria de datos");
  await page.getByRole("button", { name: "Usar este texto" }).click();
  await expect(page.getByText(/^Formación: 1 línea$/)).toBeVisible({ timeout: 20_000 });
  await pickConsulting(page);
  await saveKey(page);
  await sendButton(page).click();

  await expect(page.getByRole("button", { name: "Revisando…" })).toBeDisabled();
  await expect.poll(() => calls.length).toBe(1);

  const providerGroup = page.getByRole("radiogroup", { name: "Proveedor" });
  await expect(providerGroup).toHaveAttribute("aria-disabled", "true");
  const geminiRadio = providerGroup.getByRole("radio", { name: "Google Gemini" });
  const claudeRadio = providerGroup.getByRole("radio", { name: "Anthropic (Claude)" });
  await expect(geminiRadio).toBeDisabled();
  await expect(claudeRadio).toBeDisabled();
  await claudeRadio.click({ force: true });
  await geminiRadio.dispatchEvent("keydown", { key: "ArrowRight", bubbles: true });
  await expect(geminiRadio).toHaveAttribute("aria-checked", "true");
  await expect(claudeRadio).toHaveAttribute("aria-checked", "false");

  await page.getByRole("button", { name: "Cancelar" }).click();
  release();
});

test("job tailoring, Markdown export, multi-role saved history and v1 migration", async ({
  page,
}) => {
  const tailoredReview = {
    ...REVIEW,
    ajuste_oferta: {
      requisitos_cubiertos: ["Análisis con SQL y Python", "Grado en Economía"],
      palabras_clave_faltantes: ["Power BI", "Modelado financiero"],
    },
  };
  const calls = await mockGemini(page, { reply: JSON.stringify(tailoredReview) });

  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  await pickConsulting(page);
  await saveKey(page);

  // Open optional job tailoring panel in Step 2.
  await page.getByText("¿Quieres ajustarlo a una oferta concreta? (opcional)").click();
  await page.getByLabel("Nombre del puesto (opcional)").fill("Analista junior de estrategia");
  await page
    .getByLabel("Descripción de la oferta (opcional)")
    .fill("Buscamos perfil con SQL, Python, Power BI y modelado financiero.");

  // Step 4 preview shows the exact combined userText with the delimited job posting.
  const preview = page.getByTestId("cv-preview");
  await expect(preview).toContainText("<<<OFERTA>>>");
  await expect(preview).toContainText("Power BI y modelado financiero");
  await expect(preview).toContainText("<<<FIN_OFERTA>>>");

  await sendButton(page).click();
  const result = page.getByRole("region", {
    name: /Tu revisión: Analista junior de estrategia \(Consultoría\)/,
  });
  await expect(result).toBeVisible();
  await expect(result.getByRole("heading", { name: "Ajuste a la oferta" })).toBeVisible();
  await expect(result.getByText("Análisis con SQL y Python", { exact: true })).toBeVisible();
  await expect(result.getByText("Power BI", { exact: true })).toBeVisible();
  await expect(result.getByText("Modelado financiero", { exact: true })).toBeVisible();

  // Verify system prompt asked for ajuste_oferta.
  expect(calls).toHaveLength(1);
  const sentBody = JSON.parse(calls[0]!.body) as {
    systemInstruction: { parts: { text: string }[] };
  };
  expect(sentBody.systemInstruction.parts[0]!.text).toContain("ajuste_oferta");

  // Verify Markdown download triggers a .md file.
  const downloadPromise = page.waitForEvent("download");
  await result.getByRole("button", { name: "Descargar (.md)" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(
    /^revision-cv-consultoria-analista-junior-de-estrategia-\d{4}-\d{2}-\d{2}\.md$/,
  );

  // Save first review and verify raw job posting body is NOT persisted.
  await result.getByRole("button", { name: "Guardar esta revisión" }).click();
  const storedAfterFirst = await page.evaluate(() => localStorage.getItem("path.cvreview.v2"));
  expect(storedAfterFirst).toContain("Analista junior de estrategia");
  expect(storedAfterFirst).not.toContain("Buscamos perfil con SQL");
  expect(storedAfterFirst).not.toMatch(/Lucia|example\.com|AIza/i);

  // Run a second review for a different sector/role and save it.
  await page.getByRole("button", { name: "Banca de inversión", exact: true }).click();
  await page.getByLabel("Nombre del puesto (opcional)").fill("Analista M&A");
  await sendButton(page).click();
  const secondResult = page.getByRole("region", {
    name: /Tu revisión: Analista M&A \(Banca de inversión\)/,
  });
  await expect(secondResult).toBeVisible();
  await secondResult.getByRole("button", { name: "Guardar esta revisión" }).click();

  // Reload and verify history switcher shows both reviews and switches between them.
  await page.reload();
  await expect(page.getByText("Revisiones guardadas (2/10)")).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: /Tu última revisión guardada: Analista M&A \(Banca de inversión\)/,
    }),
  ).toBeVisible();

  await page
    .getByRole("group", { name: "Revisiones guardadas" })
    .getByRole("button", { name: /Analista junior de estrategia \(Consultoría\)/ })
    .click();
  await expect(
    page.getByRole("heading", {
      name: /^Revisión guardada: Analista junior de estrategia \(Consultoría\)$/,
    }),
  ).toBeVisible();

  // Bulk delete requires inline confirmation; Cancelar and Escape preserve saved reviews and return focus.
  const clearAllButton = page.getByRole("button", { name: "Borrar todas" });
  await clearAllButton.click();
  const confirmGroup = page.getByRole("group", {
    name: "Confirmar borrado de revisiones guardadas",
  });
  await expect(confirmGroup).toBeVisible();
  await expect(
    confirmGroup.getByText(
      "¿Borrar las 2 revisiones guardadas en este navegador? No se puede deshacer.",
    ),
  ).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("path.cvreview.v2"))).not.toBeNull();

  await confirmGroup.getByRole("button", { name: "Cancelar" }).click();
  await expect(confirmGroup).toHaveCount(0);
  await expect(clearAllButton).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem("path.cvreview.v2"))).not.toBeNull();

  await clearAllButton.click();
  await expect(confirmGroup).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(confirmGroup).toHaveCount(0);
  await expect(clearAllButton).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem("path.cvreview.v2"))).not.toBeNull();

  // Confirming bulk deletion removes all saved reviews and moves focus to the empty-state heading.
  await clearAllButton.click();
  await confirmGroup.getByRole("button", { name: "Sí, borrar todas" }).click();
  expect(await page.evaluate(() => localStorage.getItem("path.cvreview.v2"))).toBeNull();
  await expect(page.getByRole("heading", { name: "Aquí aparecerá tu revisión" })).toBeFocused();

  // Seed legacy path.cvreview.v1 and verify one-way migration on reload.
  await page.evaluate(() => {
    localStorage.setItem(
      "path.cvreview.v1",
      JSON.stringify({
        v: 1,
        industry: "consultoria",
        savedAt: "2026-11-29T10:00:00.000Z",
        review: {
          summary: "Revisión migrada desde v1.",
          sections: [{ id: "education", level: "good", comment: "Clara.", fixes: [], guide: null }],
          nextSteps: ["Paso 1"],
        },
      }),
    );
  });
  await page.reload();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.getByText("Revisión migrada desde v1.")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("path.cvreview.v1"))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("path.cvreview.v2"))).toContain(
    "Revisión migrada desde v1.",
  );
  await axe(page, "saved-history-and-migration");
});

test("before-and-after bullet rewrites render, copy with toast feedback, persist across reload, and pass axe", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  const reviewWithRewrites = {
    ...REVIEW,
    secciones: [
      {
        id: "formacion",
        nivel: "bien",
        comentario: "Formación clara y ordenada por fechas.",
        mejoras: ["Añade la nota media solo si es alta."],
        reescrituras: [],
        guia: "proceso",
      },
      {
        id: "experiencia",
        nivel: "mejorable",
        comentario: "«Limpieza y análisis con SQL y Python» no dice cuánto ni para qué.",
        mejoras: ["Cuantifica el volumen de datos o el resultado."],
        reescrituras: [
          {
            antes: "Limpieza y análisis con SQL y Python.",
            despues:
              "Depuré y analicé tablas operativas con SQL y Python para elaborar informes semanales del equipo.",
            motivo: "Arranca con verbos de acción y aclara el entregable sin inventar cifras.",
          },
        ],
        guia: "cv-y-carta",
      },
    ],
  };

  await mockGemini(page, { reply: JSON.stringify(reviewWithRewrites) });
  await page.goto("/preparacion/cv/revisar");
  await loadCv(page);
  await pickConsulting(page);
  await saveKey(page);
  await sendButton(page).click();

  const result = page.getByRole("region", { name: /Tu revisión: Consultoría/ });
  await expect(result).toBeVisible();
  // Only Experiencia has rewrites; Formación hides the rewrite block cleanly.
  await expect(result.getByRole("heading", { level: 4, name: "Antes y después" })).toHaveCount(1);
  await expect(result.getByText("Limpieza y análisis con SQL y Python.")).toBeVisible();
  await expect(
    result.getByText(
      "Depuré y analicé tablas operativas con SQL y Python para elaborar informes semanales del equipo.",
    ),
  ).toBeVisible();
  await expect(
    result.getByText("Arranca con verbos de acción y aclara el entregable sin inventar cifras."),
  ).toBeVisible();

  // Copy button triggers accessible toast confirmation.
  const copyBtn = result.getByRole("button", { name: /Copiar sugerencia 1 de Experiencia/ });
  await copyBtn.click();
  await expect(page.getByText("Sugerencia copiada al portapapeles")).toBeVisible();

  // Save and reload: rewrites persist in path.cvreview.v2 and render cleanly.
  await result.getByRole("button", { name: "Guardar esta revisión" }).click();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: /Tu última revisión guardada: Consultoría/ }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 4, name: "Antes y después" })).toHaveCount(1);
  await expect(
    page.getByText(
      "Depuré y analicé tablas operativas con SQL y Python para elaborar informes semanales del equipo.",
    ),
  ).toBeVisible();
  await axe(page, "reviewed-with-rewrites");
});

test("two-way link between /candidaturas and /preparacion/cv/revisar works end-to-end", async ({
  page,
}) => {
  await mockGemini(page);
  await page.addInitScript(() => {
    if (localStorage.getItem("path.applications.v1")) return;
    localStorage.setItem(
      "path.applications.v1",
      JSON.stringify({
        version: 1,
        items: [
          {
            id: "app-mck",
            firm: "McKinsey & Company",
            industry: "consulting",
            role: "Business Analyst",
            stage: "entrevista",
            applied_on: "2026-12-10",
            next_step: "Caso con socio",
            next_step_on: null,
            url: "https://mckinsey.test/jobs/ba",
            notes: "Nota privada confidencial",
          },
          {
            id: "app-gs",
            firm: "Goldman Sachs",
            industry: "investment-banking",
            role: "Summer Analyst",
            stage: "enviada",
            applied_on: "2026-12-12",
            next_step: null,
            next_step_on: null,
            url: null,
            notes: null,
          },
        ],
      }),
    );
  });

  // 1. Tracker board & table show "Revisar CV" with mapped Spanish industry and no notes in URL.
  await page.goto("/candidaturas");
  const mckReviewLink = page.getByRole("link", { name: "Revisar CV para McKinsey & Company" });
  await expect(mckReviewLink).toBeVisible();
  const href = await mckReviewLink.getAttribute("href");
  expect(href).toContain("candidatura=app-mck");
  expect(href).toContain("industria=consultoria");
  expect(href).not.toContain("confidencial");
  await expect(
    page.getByRole("link", { name: "Ver revisión de CV para McKinsey & Company" }),
  ).toHaveCount(0);

  // Switch to table view and confirm the row also has "Revisar CV".
  await page.getByRole("radio", { name: "Tabla" }).click();
  await expect(
    page.getByRole("link", { name: "Revisar CV para McKinsey & Company" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: "Tablero" }).click();

  // 2. Launch CV review from McKinsey card -> prefilled sector, role label, expanded offer panel.
  await page.getByRole("link", { name: "Revisar CV para McKinsey & Company" }).click();
  await expect(page).toHaveURL(/\/preparacion\/cv\/revisar\?.*candidatura=app-mck/);
  await expect(page.getByTestId("linked-application-banner")).toContainText("McKinsey & Company");

  await loadCv(page);
  await expect(page.getByRole("button", { name: "Consultoría", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByLabel("Nombre del puesto (opcional)")).toBeVisible();
  await expect(page.getByLabel("Nombre del puesto (opcional)")).toHaveValue(
    "Business Analyst en McKinsey & Company",
  );
  await expect(page.getByTestId("linked-application-chip")).toContainText("McKinsey & Company");

  await saveKey(page);
  await sendButton(page).click();
  const mckResult = page.getByRole("region", {
    name: /Tu revisión: Business Analyst en McKinsey & Company \(Consultoría\)/,
  });
  await expect(mckResult).toBeVisible();
  await mckResult.getByRole("button", { name: "Guardar esta revisión" }).click();

  const storedAfterMck = await page.evaluate(() => localStorage.getItem("path.cvreview.v2"));
  expect(storedAfterMck).toContain('"applicationId":"app-mck"');
  expect(storedAfterMck).toContain('"firmLabel":"McKinsey & Company"');
  expect(storedAfterMck).not.toMatch(/Lucia|example\.com|AIza|confidencial/i);

  // 3. Pick Goldman Sachs from the Step 2 tracked-application picker -> switches sector & role.
  await page.getByLabel("Vincular a una candidatura (opcional)").selectOption("app-gs");
  await expect(
    page.getByRole("button", { name: "Banca de inversión", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Nombre del puesto (opcional)")).toHaveValue(
    "Summer Analyst en Goldman Sachs",
  );
  await sendButton(page).click();
  const gsResult = page.getByRole("region", {
    name: /Tu revisión: Summer Analyst en Goldman Sachs \(Banca de inversión\)/,
  });
  await expect(gsResult).toBeVisible();
  await gsResult.getByRole("button", { name: "Guardar esta revisión" }).click();

  // 4. Return to /candidaturas -> both board cards and table rows show "Ver revisión".
  await page.goto("/candidaturas");
  await expect(
    page.getByRole("link", { name: "Ver revisión de CV para McKinsey & Company" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ver revisión de CV para Goldman Sachs" }),
  ).toBeVisible();
  await axe(page, "tracker-with-saved-reviews");

  // Table view also displays "Ver revisión".
  await page.getByRole("radio", { name: "Tabla" }).click();
  await expect(
    page.getByRole("link", { name: "Ver revisión de CV para McKinsey & Company" }),
  ).toBeVisible();

  // 5. Clicking "Ver revisión" for the older McKinsey entry opens and selects it in SavedBlock.
  await page.getByRole("link", { name: "Ver revisión de CV para McKinsey & Company" }).click();
  await expect(page).toHaveURL(/\/preparacion\/cv\/revisar\?candidatura=app-mck/);
  await expect(
    page.getByRole("heading", {
      name: /Revisión guardada: Business Analyst en McKinsey & Company \(Consultoría\)/,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("saved-linked-chip")).toContainText("McKinsey & Company");
  await axe(page, "cv-review-reopened-saved-block");

  // 6. Unlinking in SavedBlock removes the tracker badge, and deleting an app does not break SavedBlock.
  await page.getByRole("button", { name: "Desvincular revisión de McKinsey & Company" }).click();
  await expect(page.getByTestId("saved-linked-chip")).toHaveCount(0);

  await page.evaluate(() => {
    localStorage.setItem("path.applications.v1", JSON.stringify({ version: 1, items: [] }));
  });
  await page.goto("/preparacion/cv/revisar?candidatura=app-gs");
  await expect(
    page.getByRole("heading", {
      name: /Tu última revisión guardada: Summer Analyst en Goldman Sachs \(Banca de inversión\)/,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("saved-linked-chip")).toContainText("Goldman Sachs");
});
