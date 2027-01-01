import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("CSV import from empty state: auto-mapping, column override, preview, persist and axe a11y", async ({
  page,
}) => {
  await page.goto("/candidaturas");

  const emptyImportBtn = page.getByRole("button", { name: "Importar desde CSV" });
  await expect(emptyImportBtn).toBeVisible();
  await emptyImportBtn.click();

  const dialog = page.getByRole("dialog", { name: "Importar candidaturas desde CSV" });
  await expect(dialog).toBeVisible();

  // Semicolon-delimited Spanish Excel CSV with a custom column name ("Compañía custom") and an invalid row.
  const csvContent = [
    "\uFEFFCompañía custom;Puesto;Estado;Fecha de envío;Sector;Enlace;Notas",
    "McKinsey & Company;Business Analyst;Interviewing;15/03/2026;Consultoría;https://mckinsey.test/ba;Caso práctico",
    "Uría Menéndez;Abogado Júnior;Applied;2026-03-20;Big Law;https://uria.test/jr;'=SUMA(1)",
    ";Analista;Applied;31/02/2026;;http://invalido.test;Fila inválida",
  ].join("\r\n");

  await dialog.getByLabel("Seleccionar archivo CSV").setInputFiles({
    name: "hoja-excel.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csvContent, "utf8"),
  });

  // Custom header was not auto-mapped to Empresa, so user overrides it.
  await expect(dialog.getByText(/Asigna una columna al campo Empresa/)).toBeVisible();
  await dialog.getByLabel("Campo para la columna Compañía custom").selectOption("firm");

  await expect(dialog.getByText("2 listas para importar")).toBeVisible();
  await expect(dialog.getByText("1 con errores")).toBeVisible();
  await expect(
    dialog.getByRole("table", { name: "Vista previa de candidaturas a importar" }),
  ).toBeVisible();

  // Run axe WCAG AA check on the open import dialog.
  const axe = await new AxeBuilder({ page })
    .include("dialog[open]")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(axe.violations).toEqual([]);

  await dialog.getByRole("button", { name: "Importar 2 candidaturas" }).click();
  await expect(dialog).toBeHidden();

  // Summary notice + live announcement + board populated.
  await expect(
    page.getByRole("main").getByText("Has importado 2 candidaturas (1 fila con errores)."),
  ).toBeVisible();
  await expect(page.getByTestId("application")).toHaveCount(2);
  await expect(
    page.getByTestId("application").filter({ hasText: "McKinsey & Company" }),
  ).toBeVisible();
  await expect(page.getByTestId("application").filter({ hasText: "Uría Menéndez" })).toBeVisible();

  // Persists across reload and strips the formula-guard apostrophe on import.
  await page.reload();
  await expect(page.getByTestId("application")).toHaveCount(2);
  const uriaCard = page.getByTestId("application").filter({ hasText: "Uría Menéndez" });
  await expect(uriaCard.getByTestId("card-notes")).toContainText("=SUMA(1)");
  await expect(uriaCard.getByTestId("card-notes")).not.toContainText("'=SUMA(1)");

  // Export CSV and re-import via toolbar: duplicates are skipped by default.
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Exportar CSV" }).click(),
  ]);
  const exportedText = await readFile((await download.path())!, "utf8");
  const mergedCsv = `${exportedText}Bain & Company,Consultoría,Associate Consultant,Me interesa,,,,https://bain.test/ac,Nueva\r\n`;

  const toolbarImportBtn = page.getByRole("button", { name: "Importar CSV" });
  await toolbarImportBtn.click();
  const dialog2 = page.getByRole("dialog", { name: "Importar candidaturas desde CSV" });
  await expect(dialog2).toBeVisible();

  await dialog2.getByLabel("Seleccionar archivo CSV").setInputFiles({
    name: "candidaturas.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(mergedCsv, "utf8"),
  });

  await expect(dialog2.getByText("1 lista para importar")).toBeVisible();
  await expect(dialog2.getByText("2 duplicadas")).toBeVisible();
  await dialog2.getByRole("button", { name: "Importar 1 candidatura" }).click();
  await expect(dialog2).toBeHidden();

  await expect(
    page.getByRole("main").getByText("Has importado 1 candidatura (2 duplicadas omitidas)."),
  ).toBeVisible();
  await expect(page.getByTestId("application")).toHaveCount(3);
  await expect(toolbarImportBtn).toBeFocused();
});

test("CSV import rejects empty files with a clear Spanish error", async ({ page }) => {
  await page.goto("/candidaturas");
  await page.getByRole("button", { name: "Importar desde CSV" }).click();
  const dialog = page.getByRole("dialog", { name: "Importar candidaturas desde CSV" });

  await dialog.getByLabel("Seleccionar archivo CSV").setInputFiles({
    name: "vacio.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("", "utf8"),
  });

  await expect(dialog.getByText(/El archivo está vacío/)).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Importar candidaturas" })).toBeDisabled();
});
