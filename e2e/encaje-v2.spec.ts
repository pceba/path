import { readFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { scrollToTop } from "./helpers";

// Encaje 2.0 (wave 6 F2) on the production build: styled file picker, skill gaps, profile
// versions. None of it needs postings, so it runs against the plain `next start` server.
const CV_PATH = path.join(__dirname, "fixtures", "cv_lucia_ficticia.txt");
const PICKER = "Archivo PDF, DOCX o TXT";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectClean(page: Page, label: string) {
  await scrollToTop(page);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
    })),
    label,
  ).toEqual([]);
}

async function stored(page: Page, key: string) {
  return page.evaluate((k) => window.localStorage.getItem(k), key);
}

test.describe("CV picker", () => {
  test("is a labelled, keyboard-operable file input with a Spanish button", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "opening the chooser by key is a desktop flow");
    await page.goto("/encaje");
    const input = page.getByLabel(PICKER);
    await expect(input).toBeAttached();
    await expect(page.getByText("Elegir archivo")).toBeVisible();
    await expect(page.getByText("O suéltalo aquí. Máximo 5 MB.")).toBeVisible();

    // Focus the input (as Tab would) and open the chooser with the keyboard.
    // Retried as a block: under a loaded machine the first key press can land before the page settles.
    await expect(async () => {
      await input.focus();
      await expect(input).toBeFocused();
      const chooser = page.waitForEvent("filechooser", { timeout: 4000 });
      await page.keyboard.press("Space");
      await (await chooser).setFiles(CV_PATH);
    }).toPass({ timeout: 20_000 });
    await expect(
      page.getByRole("main").getByText("Hemos leído tu CV. Revisa lo detectado y corrígelo."),
    ).toBeVisible();
    await expect(page.getByText("cv_lucia_ficticia.txt")).toBeVisible();
  });

  test("accepts a dropped file and shows the drop state while dragging", async ({ page }) => {
    await page.goto("/encaje");
    const zone = page.getByLabel(PICKER).locator("..");
    await zone.dispatchEvent("dragenter");
    await expect(page.getByText("Suelta el archivo aquí.")).toBeVisible();

    const text = readFileSync(CV_PATH, "utf8");
    const dataTransfer = await page.evaluateHandle((content) => {
      const dt = new DataTransfer();
      dt.items.add(new File([content], "cv-arrastrado.txt", { type: "text/plain" }));
      return dt;
    }, text);
    await zone.dispatchEvent("drop", { dataTransfer });
    await expect(
      page.getByRole("main").getByText("Hemos leído tu CV. Revisa lo detectado y corrígelo."),
    ).toBeVisible();
    await expect(page.getByText("cv-arrastrado.txt")).toBeVisible();
    await expect(page.getByLabel("Habilidades")).toHaveValue(/SQL/);
  });

  test("a dropped file we cannot read is announced", async ({ page }) => {
    await page.goto("/encaje");
    const zone = page.getByLabel(PICKER).locator("..");
    const dataTransfer = await page.evaluateHandle(() => {
      const dt = new DataTransfer();
      dt.items.add(new File(["x"], "foto.png", { type: "image/png" }));
      return dt;
    });
    await zone.dispatchEvent("drop", { dataTransfer });
    await expect(page.getByRole("main")).toContainText("Solo leemos archivos PDF, DOCX o TXT.");
    await expect(page.locator('[data-live-region="assertive"]')).toHaveText(
      "Solo leemos archivos PDF, DOCX o TXT.",
    );
  });
});

test.describe("skill gaps", () => {
  test("empty state until a sector is marked, then sourced gaps with a place to start", async ({
    page,
  }) => {
    await page.goto("/encaje");
    await expect(
      page.getByRole("heading", { name: "Marca un sector para ver qué suele pedirse" }),
    ).toBeVisible();

    await page.getByLabel("Consultoría").check();
    const list = page
      .locator("details")
      .filter({ hasText: "Ya tienes 0 de 3" })
      .getByRole("list")
      .first();
    await expect(list.getByRole("listitem")).toHaveCount(3);
    await expect(page.getByText("Ya tienes 0 de 3")).toBeVisible();

    const caso = list.getByRole("listitem").filter({ hasText: "Casos de consultoría" });
    await expect(
      caso.getByRole("link", { name: /Empezar: Guía: Entrevistas de caso/ }),
    ).toHaveAttribute("href", "/preparacion/guias/entrevistas-de-caso");
    await expect(
      caso.getByRole("link", { name: "Consultoría: proceso de selección" }),
    ).toHaveAttribute("href", "/industrias/consultoria/proceso");
    // Honest wording: "suele pedirse", never a verdict about getting in.
    await expect(page.getByText("suele pedirse").first()).toBeVisible();
    await expect(page.getByText(/te falta|imprescindible/i)).toHaveCount(0);
  });

  test("the CV moves skills from 'suele pedirse' to 'ya lo tienes'; live guides link straight to their chapters", async ({
    page,
  }) => {
    await page.goto("/encaje");
    await page.getByLabel(PICKER).setInputFiles(CV_PATH);
    await expect(
      page.getByRole("main").getByText("Hemos leído tu CV. Revisa lo detectado y corrígelo."),
    ).toBeVisible();
    await page.getByLabel("Banca de inversión").check();
    await page.getByLabel("Private equity").check();

    const banking = page.locator("details").filter({ hasText: "Banca de inversión" }).first();
    await expect(banking.getByText(/Ya tienes \d de 5/)).toBeVisible();
    // Only the first sector is open by default; open this one as a person would.
    if ((await banking.getAttribute("open")) === null) await banking.locator("summary").click();
    const have = banking.getByRole("list").last();
    await expect(have).toContainText("Valoración de empresas");
    await expect(have).toContainText("Inglés");

    const pe = page.locator("details").filter({ hasText: "Private equity" }).first();
    await expect(pe.getByText("Lista provisional")).toHaveCount(0);
    if ((await pe.getAttribute("open")) === null) await pe.locator("summary").click();
    await expect(
      pe.getByRole("link", { name: /Private equity: proceso de selección/ }).first(),
    ).toHaveAttribute("href", "/industrias/private-equity/proceso");
  });

  test("no horizontal scroll and axe-clean with a sector open", async ({ page }) => {
    await page.goto("/encaje");
    await page.getByLabel("Consultoría").check();
    await page.getByLabel("Big Law").check();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      await page.evaluate(() => window.innerWidth),
    );
    await expectClean(page, "/encaje with gaps");
  });
});

test.describe("profile versions", () => {
  test("save, name and switch up to three profiles; the active one stays in the old key", async ({
    page,
  }) => {
    await page.goto("/encaje");
    await page.getByLabel("Habilidades").fill("SQL, Python");
    await page.getByLabel("Consultoría").check();

    await page.getByRole("button", { name: "Duplicar como perfil nuevo" }).click();
    const name = page.getByLabel("Nombre del perfil");
    await expect(name).toBeFocused();
    await name.fill("Derecho");
    await page.getByRole("button", { name: "Guardar nombre" }).click();
    const group = page.getByRole("group", { name: "Perfil activo" });
    await expect(group.getByRole("button", { name: "Derecho" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // The copy starts equal; make the second profile different.
    await page.getByLabel("Habilidades").fill("Derecho mercantil");
    await page.getByLabel("Consultoría").uncheck();
    await page.getByLabel("Big Law").check();

    // Back to the first: its own fields come back, nothing leaked from the second.
    await group.getByRole("button", { name: "Perfil 1" }).click();
    await expect(page.getByLabel("Habilidades")).toHaveValue("SQL, Python");
    await expect(page.getByLabel("Consultoría")).toBeChecked();
    await expect(page.getByLabel("Big Law")).not.toBeChecked();

    // Storage: the working profile keeps its shape, the book holds both slots.
    const working = JSON.parse((await stored(page, "carrera-web.profile.v1")) ?? "{}");
    expect(Object.keys(working).sort()).toEqual([
      "education",
      "industries",
      "languages",
      "locations",
      "remote",
      "roles",
      "skills",
    ]);
    expect(working.skills).toEqual(["SQL", "Python"]);
    const book = JSON.parse((await stored(page, "path.encaje.profiles.v1")) ?? "{}");
    expect(book.profiles.map((p: { name: string }) => p.name)).toEqual(["Perfil 1", "Derecho"]);
    expect(book.activeId).toBe("p1");

    // Reload keeps both, and the active one.
    await page.reload();
    await expect(page.getByLabel("Habilidades")).toHaveValue("SQL, Python");
    await expect(
      page.getByRole("group", { name: "Perfil activo" }).getByRole("button", { name: "Derecho" }),
    ).toBeVisible();
  });

  test("three is the maximum, deleting asks first, and the last profile cannot be deleted", async ({
    page,
  }) => {
    await page.goto("/encaje");
    const add = page.getByRole("button", { name: "Duplicar como perfil nuevo" });
    await add.click();
    await page.getByRole("button", { name: "Guardar nombre" }).click();
    await add.click();
    await page.getByRole("button", { name: "Guardar nombre" }).click();
    await expect(
      page.getByRole("group", { name: "Perfil activo" }).getByRole("button"),
    ).toHaveCount(3);
    await expect(add).toBeDisabled();
    await expect(page.getByText("Ya tienes 3 perfiles, el máximo.")).toBeVisible();

    await page.getByRole("button", { name: "Eliminar este perfil" }).click();
    await expect(page.getByText(/¿Eliminar «Perfil 3»\?/)).toBeVisible();
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(
      page.getByRole("group", { name: "Perfil activo" }).getByRole("button"),
    ).toHaveCount(3);

    await page.getByRole("button", { name: "Eliminar este perfil" }).click();
    await page.getByRole("button", { name: /^Sí, eliminar/ }).click();
    await expect(
      page.getByRole("group", { name: "Perfil activo" }).getByRole("button"),
    ).toHaveCount(2);
    await expect(add).toBeEnabled();

    await page.getByRole("button", { name: "Eliminar este perfil" }).click();
    await page.getByRole("button", { name: /^Sí, eliminar/ }).click();
    await expect(page.getByRole("button", { name: "Eliminar este perfil" })).toHaveCount(0);
  });

  test("clearing the data requires confirmation, keeps profiles on cancel, and removes every profile on confirm", async ({
    page,
  }) => {
    await page.goto("/encaje");
    await page.getByLabel("Habilidades").fill("SQL");
    await page.getByRole("button", { name: "Duplicar como perfil nuevo" }).click();
    await page.getByRole("button", { name: "Guardar nombre" }).click();

    const forgetTrigger = page.getByRole("button", {
      name: "Borrar mis 2 perfiles",
    });
    await forgetTrigger.click();

    const confirmGroup = page.getByRole("group", { name: "Confirmar borrado de perfil" });
    await expect(confirmGroup).toBeVisible();
    await expect(confirmGroup.getByText(/¿Borrar tus 2 perfiles\?/)).toBeVisible();
    await expect(page.getByLabel("Habilidades")).toHaveValue("SQL");

    await confirmGroup.getByRole("button", { name: "Cancelar" }).click();
    await expect(confirmGroup).toHaveCount(0);
    await expect(forgetTrigger).toBeFocused();
    await expect(page.getByLabel("Habilidades")).toHaveValue("SQL");
    await expect(
      page.getByRole("group", { name: "Perfil activo" }).getByRole("button"),
    ).toHaveCount(2);

    await forgetTrigger.click();
    await expect(confirmGroup).toBeVisible();
    await confirmGroup.getByRole("button", { name: "Sí, borrar mis 2 perfiles" }).click();
    await expect(page.getByRole("main").getByText("Hemos borrado tus perfiles.")).toBeVisible();
    await expect(page.getByLabel("Habilidades")).toHaveValue("");

    await page.reload();
    await expect(page.getByLabel("Habilidades")).toHaveValue("");
    const book = JSON.parse((await stored(page, "path.encaje.profiles.v1")) ?? "{}");
    expect(book.profiles).toHaveLength(1);
    expect(book.profiles[0].profile.skills).toEqual([]);
  });

  test("a stale book without a working profile is ignored", async ({ page }) => {
    await page.addInitScript(() => {
      try {
        if (!sessionStorage.getItem("seeded")) {
          sessionStorage.setItem("seeded", "1");
          localStorage.removeItem("carrera-web.profile.v1");
          localStorage.setItem(
            "path.encaje.profiles.v1",
            JSON.stringify({
              version: 1,
              activeId: "p1",
              profiles: [{ id: "p1", name: "Viejo", profile: { skills: ["SQL"] } }],
            }),
          );
        }
      } catch {
        /* storage blocked */
      }
    });
    await page.goto("/encaje");
    await expect(page.getByLabel("Habilidades")).toHaveValue("");
    await expect(page.getByRole("button", { name: "Viejo" })).toHaveCount(0);
  });

  test("axe-clean with the rename form and the delete confirmation open", async ({ page }) => {
    await page.goto("/encaje");
    await page.getByRole("button", { name: "Duplicar como perfil nuevo" }).click();
    await expectClean(page, "/encaje rename open");
    await page.getByRole("button", { name: "Guardar nombre" }).click();
    await page.getByRole("button", { name: "Eliminar este perfil" }).click();
    await expectClean(page, "/encaje delete confirmation");
  });
});
