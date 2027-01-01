import path from "node:path";
import { expect, test } from "@playwright/test";

// `/dev/encaje` is not served in production, so this runs against `next dev` (playwright.config.ts).
const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";
test.skip(!!process.env.BASE_URL && !process.env.DEV_URL, "dev-only route");
test.use({ baseURL: DEV_URL });

const CV = path.join(__dirname, "fixtures", "cv_lucia_ficticia.txt");

test("CV is read in the browser, profile is editable and reasons are shown", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(`${r.method()} ${r.url()}`));

  await page.goto("/dev/encaje");
  await expect(page.getByRole("heading", { level: 1, name: "Tu encaje" })).toBeVisible();
  await expect(page.getByText("Tu CV no sale de tu navegador.")).toBeVisible();

  await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles(CV);
  await expect(
    page.getByRole("main").getByText("Hemos leído tu CV. Revisa lo detectado y corrígelo."),
  ).toBeVisible();

  // Detected from the fictional CV.
  const skills = page.getByLabel("Habilidades");
  await expect(skills).toHaveValue(/SQL/);
  await expect(skills).toHaveValue(/Python/);
  await expect(page.getByLabel("Ciudades")).toHaveValue(/Madrid/);

  // Edit: ask for a data role and add a skill the CV does not mention.
  await page.getByLabel("Puestos que buscas").fill("data analyst");
  await skills.fill("SQL, Python, Cobol");
  await page.getByLabel("Data science").check();

  const first = page.getByRole("listitem").filter({ hasText: "Junior Data Analyst" }).first();
  await expect(first).toBeVisible();
  await expect(first).toContainText("Habilidades que nombra: SQL, Python");
  // Each reason also says what matched and from which field of the profile.
  await expect(first).toContainText(
    "El título de la oferta nombra estas habilidades de tu campo «Habilidades».",
  );
  await expect(first).toContainText("Sector: ciencia de datos");

  // The CV never travels: no request carries it and no POST/PUT left the page.
  expect(requests.filter((r) => /^(POST|PUT|PATCH) /.test(r))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  );

  // The profile survives a reload (localStorage), the CV text is not stored.
  await page.reload();
  await expect(page.getByLabel("Habilidades")).toHaveValue(/Cobol/);
  const stored = await page.evaluate(() => JSON.stringify({ ...window.localStorage }));
  expect(stored).not.toContain("lucia.ficticia");
});

test("a founder CV is read as entrepreneurship and ranks the venture-building posting", async ({
  page,
}) => {
  await page.goto("/dev/encaje");
  await page
    .getByLabel("Archivo PDF, DOCX o TXT")
    .setInputFiles(path.join(__dirname, "fixtures", "cv_fundador_ficticio.txt"));
  await expect(
    page.getByRole("main").getByText("Hemos leído tu CV. Revisa lo detectado y corrígelo."),
  ).toBeVisible();

  const skills = page.getByLabel("Habilidades");
  await expect(skills).toHaveValue(/Validación de clientes/);
  await expect(skills).toHaveValue(/MVP/);
  await page.getByLabel("Emprendimiento", { exact: true }).check();

  const first = page.getByRole("listitem").filter({ hasText: "Junior Venture Builder" }).first();
  await expect(first).toBeVisible();
  await expect(first).toContainText("Sector: emprendimiento");
});

test("everything is reachable by keyboard", async ({ page }) => {
  await page.goto("/dev/encaje");
  await page.getByLabel("Archivo PDF, DOCX o TXT").focus();
  // After the file input come the profile controls, then the first industry checkbox.
  const stops: string[] = [];
  for (let i = 0; i < 8 && stops.at(-1) !== "Consultoría"; i++) {
    await page.keyboard.press("Tab");
    stops.push(
      await page.evaluate(() => {
        const el = document.activeElement as HTMLInputElement | null;
        return el?.labels?.[0]?.textContent?.trim() || el?.textContent?.trim() || "";
      }),
    );
  }
  expect(stops.slice(0, 3)).toEqual(["Perfil 1", "Renombrar", "Duplicar como perfil nuevo"]);
  await expect(page.getByLabel("Consultoría")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Consultoría")).toBeChecked();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Sector: consultoría" }).first(),
  ).toBeVisible();
});

test("a file we cannot read is announced", async ({ page }) => {
  await page.goto("/dev/encaje");
  await page.getByLabel("Archivo PDF, DOCX o TXT").setInputFiles({
    name: "cv.png",
    mimeType: "image/png",
    buffer: Buffer.from("x"),
  });
  await expect(page.getByRole("main")).toContainText("Solo leemos archivos PDF, DOCX o TXT.");
  await expect(page.locator('[data-live-region="assertive"]')).toHaveText(
    "Solo leemos archivos PDF, DOCX o TXT.",
  );
});

test("fresh visit renders default postings without downloading WASM or writing localStorage", async ({
  page,
}) => {
  const wasmRequests: string[] = [];
  page.on("request", (r) => {
    if (/\.wasm(\?|$)/.test(r.url())) wasmRequests.push(r.url());
  });

  await page.goto("/dev/encaje");
  await expect(
    page.getByText("Ninguna oferta coincide claramente con tu perfil todavía."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Añadir a candidaturas/ })).toHaveCount(6);
  // Default order matches SAMPLE_POSTINGS (all share posted_at, so input order is preserved).
  const firstHeading = page.locator("ol ol h3").first();
  await expect(firstHeading).toContainText("Junior Data Analyst (SQL, Python)");

  // Wait past debounce intervals to confirm no background WASM fetch or storage write occurs.
  await page.waitForTimeout(350);
  expect(wasmRequests).toEqual([]);
  const keys = await page.evaluate(() => Object.keys(window.localStorage));
  expect(keys).not.toContain("carrera-web.profile.v1");
  expect(keys).not.toContain("path.encaje.profiles.v1");

  // Activating a criterion loads WASM on demand and produces Spanish reasons.
  await page.getByLabel("Consultoría").check();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Sector: consultoría" }).first(),
  ).toBeVisible();
  expect(wasmRequests.length).toBeGreaterThanOrEqual(1);
});

test("typing in ListField is debounced, ignores trailing commas, and survives immediate reload", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const writes: { key: string; value: string }[] = [];
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (this === window.localStorage) writes.push({ key, value });
      return orig.call(this, key, value);
    };
    (window as unknown as { __storageWrites: typeof writes }).__storageWrites = writes;
  });

  await page.goto("/dev/encaje");
  await expect(
    page.getByText("Ninguna oferta coincide claramente con tu perfil todavía."),
  ).toBeVisible();

  const skills = page.getByLabel("Habilidades");
  await skills.click();
  // Rapidly type a multi-character value; debounce should batch it into one profile write.
  await page.keyboard.type("SQL, Python", { delay: 15 });
  await expect(
    page.getByRole("listitem").filter({ hasText: "Habilidades que nombra: SQL, Python" }).first(),
  ).toBeVisible();
  // Wait for storage debounce to settle.
  await page.waitForTimeout(350);

  const profileWritesAfterType = await page.evaluate(
    () =>
      (
        window as unknown as { __storageWrites: { key: string; value: string }[] }
      ).__storageWrites.filter((w) => w.key === "carrera-web.profile.v1").length,
  );
  expect(profileWritesAfterType).toBe(1);

  // Trailing comma and spaces do not trigger another storage write.
  await page.keyboard.type(",  ", { delay: 15 });
  await page.waitForTimeout(350);
  const profileWritesAfterTrailing = await page.evaluate(
    () =>
      (
        window as unknown as { __storageWrites: { key: string; value: string }[] }
      ).__storageWrites.filter((w) => w.key === "carrera-web.profile.v1").length,
  );
  expect(profileWritesAfterTrailing).toBe(1);

  // Immediate reload before the debounce timer fires still flushes via pagehide.
  await page.keyboard.type("Excel", { delay: 5 });
  await page.reload();
  await expect(page.getByLabel("Habilidades")).toHaveValue("SQL, Python, Excel");
});

test("?industria= pre-selects sector on clean visit without writing localStorage, and prompts when a saved profile exists", async ({
  page,
}) => {
  await page.goto("/dev/encaje?industria=consultoria");
  await expect(page.getByLabel("Consultoría")).toBeChecked();
  await expect(page.getByText("Marca un sector para ver qué suele pedirse")).toHaveCount(0);
  await expect(page.locator("details[open]").filter({ hasText: "Consultoría" })).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Sector: consultoría" }).first(),
  ).toBeVisible();

  await page.waitForTimeout(350);
  const keys = await page.evaluate(() => Object.keys(window.localStorage));
  expect(keys).not.toContain("carrera-web.profile.v1");

  // Save a profile for another sector (Data science), then visit with ?industria=consultoria.
  await page.getByLabel("Consultoría").uncheck();
  await page.getByLabel("Data science").check();
  await page.waitForTimeout(350);

  await page.goto("/dev/encaje?industria=consultoria");
  await expect(page.getByLabel("Data science")).toBeChecked();
  await expect(page.getByLabel("Consultoría")).not.toBeChecked();

  const prompt = page.getByRole("region", { name: "Sector del enlace" });
  await expect(prompt).toBeVisible();
  await expect(prompt).toContainText("Consultoría");

  // Clicking "Añadir Consultoría" adds it without dropping Data science.
  await prompt.getByRole("button", { name: "Añadir Consultoría" }).click();
  await expect(page.getByLabel("Data science")).toBeChecked();
  await expect(page.getByLabel("Consultoría")).toBeChecked();
  await expect(prompt).toHaveCount(0);

  // Unknown ?industria= value loads without errors or prompts.
  await page.goto("/dev/encaje?industria=invalid-slug");
  await expect(page.getByRole("heading", { level: 1, name: "Tu encaje" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Sector del enlace" })).toHaveCount(0);
});
