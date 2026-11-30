// Takes the home "Herramientas" screenshots from the running app with fictional data, light and
// dark: public/photos/tools/<id>-<theme>.jpg, 1200 x 750, each under 150 kB.
//
// Usage (built app; postings come from the e2e PostgREST stand-in, which serves fictional rows):
//   MOCK_POSTGREST_PORT=4859 node e2e/mock-postgrest.mjs
//   E2E_POSTGREST_URL=http://127.0.0.1:4859 npx next start -p 4820
//   node src/components/home/tools/capture-screens.mjs http://localhost:4820 [ids]
// Not part of the build or the tests. `sharp` is the copy Next.js already installs.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:4820";
const only = process.argv[3]?.split(",");
const out = path.join(process.cwd(), "public", "photos", "tools");
const CV = path.join(process.cwd(), "e2e", "fixtures", "cv_lucia_ficticia.txt");

/** Local YYYY-MM-DD `days` from today. */
function iso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Fictional applications: invented firm names only. */
function applications() {
  const now = new Date().toISOString();
  const row = (o) => ({
    industry: null,
    role: null,
    applied_on: null,
    next_step: null,
    next_step_on: null,
    url: null,
    notes: null,
    created_at: now,
    updated_at: now,
    ...o,
  });
  return [
    row({
      id: "f1",
      firm: "Consultora Ficticia",
      industry: "consulting",
      role: "Prácticas de verano",
      stage: "entrevista",
      next_step: "Caso con un socio",
      next_step_on: iso(3),
    }),
    row({
      id: "f2",
      firm: "Banco Inventado",
      industry: "investment-banking",
      role: "Analista en prácticas",
      stage: "pruebas",
      next_step: "Test numérico",
      next_step_on: iso(5),
    }),
    row({
      id: "f3",
      firm: "Bufete Imaginario",
      industry: "big-law",
      role: "Prácticas de grado",
      stage: "enviada",
      applied_on: iso(-6),
    }),
    row({
      id: "f4",
      firm: "Datos de Ejemplo",
      industry: "data-science",
      role: "Data analyst junior",
      stage: "enviada",
      applied_on: iso(-2),
    }),
    row({
      id: "f5",
      firm: "Fondo Supuesto",
      industry: "private-equity",
      role: "Off-cycle",
      stage: "interes",
      next_step: "Fecha límite",
      next_step_on: iso(9),
    }),
    row({
      id: "f6",
      firm: "Laboratorio de IA Ficticio",
      industry: "ai",
      role: "AI engineer en prácticas",
      stage: "interes",
    }),
    row({
      id: "f7",
      firm: "Asesores de Prueba",
      industry: "consulting",
      role: "Business analyst",
      stage: "oferta",
    }),
  ];
}

const TOOLS = {
  encaje: {
    path: "/encaje",
    async prepare(page) {
      await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles(CV);
      await page.getByText("Hemos leído tu CV en este navegador").waitFor();
      const ranked = page.getByRole("heading", { name: "4. Ofertas, ordenadas para ti" });
      await ranked.waitFor();
      return ranked;
    },
  },
  cv: {
    path: "/cv",
    async prepare(page) {
      await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles(CV);
      const read = page.getByText(/^Formación: \d+ líneas?$/);
      await read.waitFor();
      return read;
    },
  },
  candidaturas: { path: "/candidaturas", seed: true },
  calendario: {
    path: "/calendario",
    prepare: async (page) => page.getByRole("heading", { name: "Programas que seguimos" }),
  },
  ofertas: {
    path: "/ofertas",
    prepare: async (page) => page.locator("main article").first(),
  },
  practica: { path: "/practica" },
};

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const theme of ["light", "dark"]) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    colorScheme: theme,
    reducedMotion: "reduce",
  });
  await context.addInitScript(
    ([t, apps]) => {
      try {
        if (t === "dark") localStorage.setItem("theme", "dark");
        // The "Nuevo" bar is dismissible; a dismissed bar keeps the shot on the tool.
        localStorage.setItem("path.announcement.v1", JSON.stringify({ dismissed: ["tracker"] }));
        if (!localStorage.getItem("path.applications.v1"))
          localStorage.setItem("path.applications.v1", JSON.stringify({ version: 1, items: apps }));
      } catch {}
    },
    [theme, applications()],
  );
  const page = await context.newPage();
  for (const [id, tool] of Object.entries(TOOLS)) {
    if (only && !only.includes(id)) continue;
    await page.goto(base + tool.path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // A tool that shows its result below the fold is framed on that result, not on the form.
    const focus = tool.prepare ? await tool.prepare(page) : null;
    if (focus)
      await focus.evaluate((el) =>
        window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 160),
      );
    else await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    const png = await page.screenshot({ type: "png" });
    let q = 78;
    let jpg;
    do {
      jpg = await sharp(png).resize(1200, 750).jpeg({ quality: q, mozjpeg: true }).toBuffer();
      q -= 4;
    } while (jpg.length >= 150_000 && q > 40);
    const file = path.join(out, `${id}-${theme}.jpg`);
    writeFileSync(file, jpg);
    console.log(file, jpg.length);
  }
  await context.close();
}
await browser.close();
