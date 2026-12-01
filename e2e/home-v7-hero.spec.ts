import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The home hero (v8): headline with the letter-cascade word, lead and the index list of four
// entry rows. It is the live home, so this runs against BASE_URL like the other home specs.
const PATH = "/";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const rotator = (page: Page) => page.getByTestId("hero-rotator");
const activeWord = (page: Page) => rotator(page).locator("[data-active]").textContent();
const entries = (page: Page) => page.getByRole("navigation", { name: "Por dónde empezar" });

test.describe("hero headline", () => {
  test("accessible name is the full sentence with the first industry", async ({ page }) => {
    await page.goto(PATH);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Path te ayuda a construir tu carrera en consultoría",
      }),
    ).toBeVisible();
    await expect(rotator(page)).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByText(/^Descubre las industrias más ambiciosas en España/)).toContainText(
      "Path te ofrece todo lo que necesitas para conseguir una oferta.",
    );
  });

  test("the word is upright, larger than the h1 line, in the accent colour", async ({ page }) => {
    await page.goto(PATH);
    const h1 = page.getByRole("heading", { level: 1 });
    const h1Size = await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const word = await rotator(page).evaluate((el) => {
      const s = getComputedStyle(el);
      return { size: parseFloat(s.fontSize), style: s.fontStyle, color: s.color };
    });
    expect(word.style).toBe("normal");
    expect(word.size).toBeGreaterThan(h1Size);
    const accent = await page.evaluate(() => {
      const probe = document.createElement("i");
      probe.style.color = "var(--color-accent)";
      document.body.append(probe);
      const c = getComputedStyle(probe).color;
      probe.remove();
      return c;
    });
    expect(word.color).toBe(accent);
  });

  test("first paint has no animation; later words cascade letter by letter", async ({ page }) => {
    await page.goto(PATH, { waitUntil: "domcontentloaded" });
    await page.mouse.move(1, 1);
    const letterAnim = () =>
      rotator(page)
        .locator("[data-active] > span span span")
        .evaluateAll((els) =>
          els.slice(0, 3).map((el) => {
            const s = getComputedStyle(el);
            return { name: s.animationName, delay: parseFloat(s.animationDelay) };
          }),
        );
    // Before the first change nothing is animated (the first word is the LCP).
    if (!(await rotator(page).getAttribute("data-moved"))) {
      expect((await letterAnim()).every((a) => a.name === "none")).toBe(true);
    }

    // The first change marks the rotator; give a slow page room.
    await expect(rotator(page)).toHaveAttribute("data-moved", /.*/, { timeout: 10_000 });
    const cascade = await letterAnim();
    expect(cascade.every((a) => a.name !== "none")).toBe(true);
    // 30 ms between letters.
    expect(cascade[1]!.delay - cascade[0]!.delay).toBeCloseTo(0.03, 3);
    expect(cascade[2]!.delay - cascade[1]!.delay).toBeCloseTo(0.03, 3);
  });

  test("keeps only the current word, and nothing below moves while it rotates", async ({
    page,
  }) => {
    await page.goto(PATH);
    await page.mouse.move(1, 1);
    const box = () =>
      page.getByRole("heading", { level: 1 }).evaluate((el) => {
        const lead = el.nextElementSibling!.getBoundingClientRect();
        return Math.round(lead.top + window.scrollY);
      });
    const leadTop = await box();
    for (let i = 0; i < 3; i++) {
      const before = await activeWord(page);
      await expect.poll(() => activeWord(page), { timeout: 4000 }).not.toBe(before);
      expect(await rotator(page).locator("[data-active]").count()).toBe(1);
      expect(await box()).toBe(leadTop);
    }
  });

  test("rotates and pauses on hover and on focus, with no pause button", async ({ page }) => {
    await page.goto(PATH);
    await page.mouse.move(1, 1);
    await expect(page.getByRole("button", { name: /el titular/ })).toHaveCount(0);
    // Do not assume the first word: a slow page may already have rotated. Read, then wait for a change.
    const first = await activeWord(page);
    await expect.poll(() => activeWord(page), { timeout: 5000 }).not.toBe(first);

    // Hover anywhere in the hero holds the current word.
    await page.getByRole("heading", { level: 1 }).hover();
    const held = await activeWord(page);
    await page.waitForTimeout(3000);
    expect(await activeWord(page)).toBe(held);

    // Focus anywhere in the hero holds it too, also once the pointer leaves.
    await page.mouse.move(1, 1);
    await entries(page).getByRole("link").first().focus();
    const focusedWord = await activeWord(page);
    await page.waitForTimeout(3000);
    expect(await activeWord(page)).toBe(focusedWord);
  });

  test("does not rotate under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    await page.mouse.move(1, 1);
    await page.waitForTimeout(3000);
    expect(await activeWord(page)).toBe("consultoría");
    await expect(page.getByRole("button", { name: /el titular/ })).toHaveCount(0);
  });
});

test.describe("entry list", () => {
  test("four rows link to their pages, with no icons and no tiles", async ({ page }) => {
    await page.goto(PATH);
    const nav = entries(page);
    const rows: [RegExp, string][] = [
      [/^Industrias/, "/industrias"],
      [/^Mi encaje/, "/encaje"],
      [/^Procesos de selección/, "/preparacion"],
      [/^Eventos cerca de mí/, "/calendario"],
    ];
    await expect(nav.getByRole("link")).toHaveCount(4);
    for (const [name, href] of rows) {
      await expect(nav.getByRole("link", { name })).toHaveAttribute("href", href);
    }
    // Index list: a single column of full-width rows, no icons.
    await expect(nav.locator("svg")).toHaveCount(0);
    const tops = await nav
      .getByRole("link")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
    expect(new Set(tops).size).toBe(1);
    // Hairlines above, between and below the rows.
    const rules = await nav.locator("ul").evaluate((ul) => ({
      top: getComputedStyle(ul).borderTopWidth,
      rows: [...ul.children].map((li) => getComputedStyle(li).borderBottomWidth),
    }));
    expect(rules).toEqual({ top: "1px", rows: ["1px", "1px", "1px", "1px"] });
  });

  test("rows are at least 44 px tall and the first is reachable by keyboard with a ring", async ({
    page,
  }) => {
    await page.goto(PATH);
    const links = entries(page).getByRole("link");
    for (const box of await links.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().height),
    )) {
      expect(box).toBeGreaterThanOrEqual(44);
    }
    await links.first().focus();
    const outline = await links.first().evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe("none");
  });

  test("hover lifts the row without changing its colour", async ({ page, isMobile }) => {
    test.skip(isMobile, "no hover on a touch device");
    await page.goto(PATH);
    await page.mouse.move(1, 1);
    const link = entries(page).getByRole("link", { name: /^Mi encaje/ });
    const read = () =>
      link.evaluate((el) => {
        const title = el.querySelector("span:nth-child(1)")!;
        const arrow = el.querySelector("span:nth-child(3)")!;
        return {
          row: getComputedStyle(el).translate,
          title: getComputedStyle(title).translate,
          arrow: getComputedStyle(arrow).translate,
          color: getComputedStyle(el).color,
          bg: getComputedStyle(el).backgroundColor,
        };
      });
    const rest = await read();
    await link.hover();
    await page.waitForTimeout(700);
    const hovered = await read();
    expect(hovered.row).toBe("0px -3px");
    expect(hovered.title).toBe("6px");
    expect(hovered.arrow).toBe("8px");
    expect(hovered.color).toBe(rest.color);
    expect(hovered.bg).toBe(rest.bg);
  });

  test("keyboard focus moves the row the same way", async ({ page }) => {
    await page.goto(PATH);
    await page.mouse.move(1, 1);
    const link = entries(page).getByRole("link", { name: /^Industrias/ });
    // A key press first, so a programmatic focus counts as keyboard focus (:focus-visible).
    await page.keyboard.press("Tab");
    await link.focus();
    await page.waitForTimeout(700);
    expect(await link.evaluate((el) => getComputedStyle(el).translate)).toBe("0px -3px");
  });

  test("rows stay still under reduced motion", async ({ page, isMobile }) => {
    test.skip(isMobile, "no hover on a touch device");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    const link = entries(page).getByRole("link", { name: /^Mi encaje/ });
    await link.hover();
    await page.waitForTimeout(400);
    expect(await link.evaluate((el) => getComputedStyle(el).translate)).toBe("none");
  });
});

test("route has six stops, each with a link to the real page", async ({ page }) => {
  await page.goto(PATH);
  const route = page.getByRole("region", { name: "Desde el primer paso hasta la oferta" });
  await expect(route.getByRole("listitem")).toHaveCount(6);
  const links: [string, string][] = [
    ["Ver las industrias", "/industrias"],
    ["Abrir las guías", "/preparacion"],
    ["Ver el calendario", "/calendario"],
    ["Probar Encaje", "/encaje"],
    ["Abrir Candidaturas", "/candidaturas"],
    ["Practicar una entrevista", "/preparacion/practica-ia"],
  ];
  for (const [name, href] of links) {
    await expect(route.getByRole("link", { name })).toHaveAttribute("href", href);
  }
});

test("no horizontal scroll", async ({ page }) => {
  await page.goto(PATH);
  // Let the longest word cascade through, so every word is measured at least once.
  for (let i = 0; i < 6; i++) {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await page.waitForTimeout(2600);
  }
});

test("axe", async ({ page }) => {
  await page.goto(PATH);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
  }));
  expect(summary, `axe violations on ${PATH}`).toEqual([]);
});
