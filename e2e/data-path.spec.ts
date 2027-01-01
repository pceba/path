import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { closeFilters, openFilters } from "./helpers";

// The real data path with rows: Supabase -> server fetch -> page -> (on /encaje) the WASM engine.
// Rows are fictional (e2e/fixtures/postings.json), served by e2e/mock-postgrest.mjs, which projects
// `select` like PostgREST, so a column the site forgets to select is missing here as in production.
// Wave 5b I0: /encaje failed in production only, because `external_id` was not selected.
test.skip(!!process.env.BASE_URL, "needs the fixture server from playwright.config.ts");
test.use({ baseURL: "http://localhost:3250" });

function watch(page: Page) {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  return problems;
}

test("/encaje ranks real-shaped rows and explains each one", async ({ page }) => {
  const problems = watch(page);
  const writes: string[] = [];
  page.on("request", (r) => {
    if (["POST", "PUT", "PATCH"].includes(r.method())) writes.push(r.url());
  });

  await page.goto("/encaje");
  const cv = path.join(__dirname, "fixtures", "cv_lucia_ficticia.txt");
  await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles(cv);
  await expect(
    page.getByRole("main").getByText("Hemos leído tu CV. Revisa lo detectado y corrígelo."),
  ).toBeVisible();
  await page.getByLabel("Puestos que buscas").fill("analyst");

  const reasons = page.getByRole("list", { name: "Por qué aparece aquí" }).first();
  await expect(reasons).toBeVisible();
  // Reasons say what matched and from which field; "no clear match" is one line, not per card.
  await expect(reasons).toContainText("«");
  await expect(page.getByText("Sin coincidencias claras")).toHaveCount(0);
  await expect(
    page.getByText(/coinciden claramente con tu perfil|Ninguna oferta coincide/),
  ).toBeVisible();
  await expect(page.getByText("No hemos podido cargar el motor de ordenación")).toHaveCount(0);
  // Four active fixture rows; the inactive one never reaches the page.
  await expect(page.getByRole("button", { name: /^Añadir a candidaturas/ })).toHaveCount(4);
  await expect(page.getByText("Banco de Mentira")).toHaveCount(0);
  expect(writes).toEqual([]);
  expect(problems).toEqual([]);
});

test("/ofertas renders the rows, hydrates cleanly and filters on the server", async ({ page }) => {
  const problems = watch(page);
  await page.goto("/ofertas");
  await expect(page.getByText("Datos Inventados").first()).toBeVisible();
  await expect(page.getByText("Consultora Ficticia").first()).toBeVisible();
  await expect(page.getByText("Banco de Mentira")).toHaveCount(0);

  await openFilters(page);
  await page
    .getByRole("group", { name: "Industria" })
    .getByRole("link", { name: "Data science" })
    .click();
  await closeFilters(page);
  await expect(page).toHaveURL(/industria=data-science/);
  await expect(page.getByText("Datos Inventados").first()).toBeVisible();
  await expect(page.getByText("Consultora Ficticia")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("/encaje saves postings to browser storage and hands off pending profile edits to /ofertas?orden=encaje", async ({
  page,
}) => {
  const problems = watch(page);
  await page.goto("/encaje");

  const saveBtn = page
    .getByRole("button", {
      name: /^Guardar oferta \(Business Analyst Intern, Consultora Ficticia\)$/,
    })
    .first();
  await expect(saveBtn).toBeVisible();
  await saveBtn.click();

  const savedBtn = page
    .getByRole("button", {
      name: /^Guardada\s*\. Quitar de guardadas \(Business Analyst Intern, Consultora Ficticia\)$/,
    })
    .first();
  await expect(savedBtn).toBeVisible();

  // Reloading /encaje preserves the saved state.
  await page.reload();
  await expect(savedBtn).toBeVisible();

  // Type a pending edit and immediately click "Ver todas en Ofertas" before the 200 ms debounce fires.
  const skills = page.getByLabel("Habilidades");
  await skills.click();
  await page.keyboard.type("SQL, Python", { delay: 5 });
  await page.getByRole("link", { name: /Ver todas en Ofertas/ }).click();

  await expect(page).toHaveURL(/\/ofertas\?orden=encaje/);
  // The flushed profile is present in localStorage so PostingsBrowser enables fit sorting immediately.
  const savedProfile = await page.evaluate(() =>
    window.localStorage.getItem("carrera-web.profile.v1"),
  );
  expect(savedProfile).toContain('"SQL"');
  expect(savedProfile).toContain('"Python"');

  // The posting bookmarked on /encaje is also marked Guardada on /ofertas.
  await expect(
    page
      .getByRole("button", {
        name: /^Guardada\s*\. Quitar de guardadas \(Business Analyst Intern, Consultora Ficticia\)$/,
      })
      .first(),
  ).toBeVisible();
  expect(problems).toEqual([]);
});
