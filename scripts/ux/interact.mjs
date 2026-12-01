// Throwaway A1: exits that only appear after the tool is used (quiz result, Encaje with a fictional CV,
// tracker with one fictional application, week with that data). Fictional data only.
import { chromium } from "@playwright/test";
const BASE = process.env.BASE_URL ?? "http://localhost:5110";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
const links = () =>
  p.evaluate(() =>
    [...document.querySelectorAll("main a[href]")]
      .filter((a) => !a.closest("nav[aria-label='Migas de pan']"))
      .map(
        (a) =>
          (a.getAttribute("href").startsWith("http") ? "EXT " : "") +
          a.getAttribute("href") +
          " «" +
          a.textContent.replace(/\s+/g, " ").trim().slice(0, 40) +
          "»",
      ),
  );

// Quiz
await p.goto(BASE + "/diagnostico", { waitUntil: "networkidle" });
for (let i = 0; i < 12; i++) {
  const radio = p.locator("main input[type=radio]").first();
  if (!(await radio.count())) break;
  await radio.check({ force: true }).catch(() => {});
  const next = p
    .getByRole("button", { name: /Siguiente|Ver mi resultado|Ver resultado|Terminar/i })
    .first();
  if (!(await next.count())) break;
  await next.click();
  await p.waitForTimeout(150);
}
console.log("QUIZ result links:", JSON.stringify(await links()));

// Encaje with a fictional CV
await p.goto(BASE + "/encaje", { waitUntil: "networkidle" });
await p.setInputFiles("input[type=file]", {
  name: "cv.txt",
  mimeType: "text/plain",
  buffer: Buffer.from(
    "Ana Prueba\nGrado en Economía, Universidad Ficticia, 2025\nPrácticas en Empresa Ficticia SL, Madrid: análisis de datos con Excel y Python. Inglés C1.\n",
  ),
});
await p.waitForTimeout(3500);
console.log("ENCAJE after CV links:", JSON.stringify(await links()));
const steps = await p.evaluate(() =>
  [...document.querySelectorAll("main h2, main h3")].map((h) => h.textContent.trim().slice(0, 50)),
);
console.log("ENCAJE headings:", JSON.stringify(steps));
console.log("LS keys:", JSON.stringify(await p.evaluate(() => Object.keys(localStorage))));

// Tracker: add one application
await p.goto(BASE + "/candidaturas", { waitUntil: "networkidle" });
await p
  .getByRole("button", { name: /Añadir la primera|Añadir candidatura/i })
  .first()
  .click();
await p.waitForTimeout(400);
const fields = await p.evaluate(() =>
  [...document.querySelectorAll("dialog input, dialog select, dialog textarea, main input")].map(
    (i) => i.name || i.id,
  ),
);
console.log("TRACKER form fields:", JSON.stringify(fields));
await p.screenshot({ path: "scripts/ux/out/tracker-form.png" });
await b.close();
