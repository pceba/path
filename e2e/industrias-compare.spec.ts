import { expect, test } from "@playwright/test";
import { INDUSTRIES } from "../content/catalog";

test("compare two live guides side by side, with sources", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/industrias");
  const section = page.getByRole("region", { name: "Compara dos o tres industrias" });
  const table = section.getByTestId("compare-table");
  await expect(table).toBeVisible();
  await expect(table.getByRole("columnheader")).toHaveCount(2);
  await expect(table.getByRole("rowheader", { name: "Sueldo de entrada" })).toBeVisible();
  await expect(table.getByRole("link", { name: "Fuente: Sueldos" }).first()).toBeVisible();
  // Add Private equity (now live with cited data and honest gaps where no survey exists).
  await section.getByRole("button", { name: "Private equity" }).click();
  await expect(table.getByRole("columnheader")).toHaveCount(3);
  await expect(table.getByText(/35-55K €/).first()).toBeVisible();
  await expect(table.getByText(/Sin encuesta pública de horas en España/).first()).toBeVisible();
  // Three is the maximum: the remaining chips are disabled.
  await expect(section.getByRole("button", { name: "Big law" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "Haz el test" })).toHaveCount(0);
  await expect(
    page.getByTestId("next-step").getByRole("link", { name: /Hacer el diagnóstico/ }),
  ).toHaveAttribute("href", "/diagnostico");
});

test("a card's Comparar button opens the comparison in a dialog", async ({ page }) => {
  await page.goto("/industrias");
  await page.getByRole("button", { name: "Comparar Big law" }).click();
  const dialog = page.getByRole("dialog", { name: "Comparar Big law" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Big law", pressed: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("at 375 px the comparison is swipeable cards with no page scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/industrias");
  const cards = page.getByTestId("compare-cards");
  await cards.scrollIntoViewIfNeeded();
  await expect(cards).toBeVisible();
  await expect(page.getByTestId("compare-table")).toBeHidden();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test("the map and the comparison list every industry in the catalogue, with no count in the copy", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/industrias");
  const map = page.getByRole("region", { name: "Industrias", exact: true });
  for (const i of INDUSTRIES) {
    await expect(map.locator(`a[href="/industrias/${i.slug}"]`)).toHaveCount(1);
    await expect(page.getByRole("button", { name: `Comparar ${i.title}` })).toBeVisible();
  }
  await expect(page.getByRole("heading", { level: 1 })).not.toContainText(/seis|6/i);
  // Emprendimiento now compares with cited data and honest gaps where no survey exists.
  const section = page.getByRole("region", { name: "Compara dos o tres industrias" });
  await section.getByRole("button", { name: "Emprendimiento" }).click();
  await expect(
    section
      .getByTestId("compare-table")
      .getByText(/50\.000 €/)
      .first(),
  ).toBeVisible();
  await expect(
    section
      .getByTestId("compare-table")
      .getByText(/Varía según fase del proyecto; sin encuesta única en España/)
      .first(),
  ).toBeVisible();
});

test("desktop: CompareView sticky header publishes --top-sticky-h so reverse-tabbing never obscures focused links", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "desktop table only");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/industrias");

  const section = page.getByRole("region", { name: "Compara dos o tres industrias" });
  const table = section.getByTestId("compare-table");
  await expect(table).toBeVisible();

  await expect
    .poll(() =>
      page.evaluate(() =>
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top-sticky-h")),
      ),
    )
    .toBeGreaterThan(0);

  const checkReverseTab = async () => {
    const metrics = await page.evaluate(() => {
      const root = document.documentElement;
      const cs = getComputedStyle(root);
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      const thead = document.querySelector('[data-testid="compare-table"] thead') as HTMLElement;
      return {
        topStickyH: cs.getPropertyValue("--top-sticky-h").trim(),
        theadHeight: thead.offsetHeight,
        scrollPadStart: parseFloat(cs.scrollPaddingBlockStart),
        headerHeight: header,
      };
    });
    expect(metrics.topStickyH).toBe(`${metrics.theadHeight}px`);
    expect(metrics.scrollPadStart).toBeGreaterThanOrEqual(
      metrics.headerHeight + metrics.theadHeight + 15,
    );

    // Focus the link right below the comparison table and Shift+Tab back up through tbody links.
    const nextStepLink = page
      .getByTestId("next-step")
      .getByRole("link", { name: /Hacer el diagnóstico/ });
    await nextStepLink.focus();

    let sawElTrabajo = false;
    const obscured: string[] = [];

    for (let step = 0; step < 50; step++) {
      await page.keyboard.press("Shift+Tab");
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return null;
        const inThead = el.closest('[data-testid="compare-table"] thead') !== null;
        const inTbody = el.closest('[data-testid="compare-table"] tbody') !== null;
        const thead = document.querySelector('[data-testid="compare-table"] thead') as HTMLElement;
        const header = document.querySelector("header") as HTMLElement;
        const stickyBottom = Math.max(
          header.getBoundingClientRect().bottom,
          thead.getBoundingClientRect().bottom,
        );
        const rect = el.getBoundingClientRect();
        return {
          text: (el.textContent ?? "").trim(),
          inThead,
          inTbody,
          top: rect.top,
          stickyBottom,
        };
      });
      if (!info) break;
      if (info.inThead) break;
      if (info.inTbody) {
        if (info.text === "Fuente: El trabajo") sawElTrabajo = true;
        if (info.top < info.stickyBottom - 1) {
          obscured.push(
            `${info.text}: top=${Math.round(info.top)} < stickyBottom=${Math.round(info.stickyBottom)}`,
          );
        }
      }
    }

    expect(sawElTrabajo).toBe(true);
    expect(obscured).toEqual([]);
  };

  // Verify with 2 industries selected (default).
  await expect(table.getByRole("columnheader")).toHaveCount(2);
  await checkReverseTab();

  // Select a 3rd industry and verify again.
  await section.getByRole("button", { name: "Private equity" }).click();
  await expect(table.getByRole("columnheader")).toHaveCount(3);
  await checkReverseTab();

  // Resizing below 56rem hides .tableWrap and resets root scroll-padding-block-start.
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(table).toBeHidden();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.style.getPropertyValue("--top-sticky-h").trim()),
    )
    .toBe("");
  const mobilePad = await page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart),
  );
  expect(mobilePad).toBeCloseTo(76, 0);

  // Resizing back to desktop restores --top-sticky-h, and navigating away removes it.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.style.getPropertyValue("--top-sticky-h").trim()),
    )
    .toMatch(/^\d+px$/);
  await page.goto("/");
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.style.getPropertyValue("--top-sticky-h").trim()),
    )
    .toBe("");
  const homePad = await page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart),
  );
  expect(homePad).toBeCloseTo(76, 0);
});
