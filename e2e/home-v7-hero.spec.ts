import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The home hero (v8, relief pass): headline with the letter-cascade word, the lead, and the
// layered relief with its title. It is the live home, so this runs against BASE_URL like the other
// home specs. The route section has its own spec (home-v7-sections.spec.ts).
const PATH = "/";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const rotator = (page: Page) => page.getByTestId("hero-rotator");
const activeWord = (page: Page) => rotator(page).locator("[data-active]").textContent();
const relief = (page: Page) => page.getByRole("img", { name: /Relieve en capas/ });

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

  test("rotates and pauses on hover, with no pause button", async ({ page }) => {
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

test.describe("relief", () => {
  test("the four entry rows are gone", async ({ page }) => {
    await page.goto(PATH);
    await expect(page.getByRole("navigation", { name: "Por dónde empezar" })).toHaveCount(0);
    const hero = page.getByRole("region", { name: /Path te ayuda a construir/ });
    await expect(hero.getByRole("link")).toHaveCount(0);
  });

  test("the title sits above a static, labelled SVG relief", async ({ page }) => {
    await page.goto(PATH);
    const figure = page.getByRole("figure").filter({ has: relief(page) });
    await expect(figure.getByText("Recorre tu camino con Path")).toBeVisible();
    const art = relief(page);
    await expect(art).toBeVisible();
    await expect(art).toHaveAccessibleDescription(/cima principal/);
    // The title is above the art.
    const [title, svg] = await Promise.all([
      figure.locator("figcaption").boundingBox(),
      art.boundingBox(),
    ]);
    expect(title!.y + title!.height).toBeLessThanOrEqual(svg!.y + 1);
    // A layered terrain: many terraces, each a top face and a darker wall, and two routes.
    const counts = await art.evaluate((el) => ({
      tops: el.querySelectorAll("use[class*='top']").length,
      walls: el.querySelectorAll("use[class*='wall']").length,
      routes: new Set(
        [...el.querySelectorAll("[data-route]")].map((n) => n.getAttribute("data-route")),
      ).size,
    }));
    expect(counts.tops).toBeGreaterThanOrEqual(16);
    expect(counts.walls).toBe(counts.tops);
    expect(counts.routes).toBe(2);
    // The weight stays reasonable.
    const bytes = await art.evaluate((el) => el.outerHTML.length);
    expect(bytes).toBeLessThan(60_000);
  });

  test("on a wide screen the relief is on the right; on a phone it is under the lead", async ({
    page,
    isMobile,
  }) => {
    await page.goto(PATH);
    const lead = await page.getByText(/^Descubre las industrias/).boundingBox();
    const svg = await relief(page).boundingBox();
    if (isMobile) {
      expect(svg!.y).toBeGreaterThan(lead!.y + lead!.height - 1);
    } else {
      expect(svg!.x).toBeGreaterThan(lead!.x + lead!.width - 1);
    }
  });

  test("terraces rise in only without reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    const names = await relief(page).evaluate((el) =>
      [...el.querySelectorAll("g[class*='layer']")].map((g) => getComputedStyle(g).animationName),
    );
    expect(names.length).toBeGreaterThan(10);
    expect(names.every((n) => n === "none")).toBe(true);
  });
});

// The headline must never run into the relief, whichever industry the rotator shows. Words are not
// all in the DOM at once, so each one is laid out in a hidden copy of the rotator (same classes,
// same width, so it wraps the same way) and its widest line is measured against the relief's
// visible left edge: the leftmost point of the terraces, not the SVG box.
for (const width of [1024, 1280]) {
  test.describe(`headline and relief at ${width}px`, () => {
    test.use({ viewport: { width, height: 860 } });

    test("every rotating word ends clear of the relief", async ({ page, isMobile }) => {
      test.skip(isMobile, "stacked layout: the relief is under the lead, not beside it");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(PATH);
      const edges = await page.evaluate(() => {
        const rot = document.querySelector<HTMLElement>("[data-testid=hero-rotator]")!;
        const live = rot.querySelector<HTMLElement>("[data-active]")!;
        const part = live.querySelector<HTMLElement>("span > span")!;
        const box = rot.getBoundingClientRect();
        const words = [...rot.querySelectorAll<HTMLElement>("[data-word]")].map(
          (s) => s.dataset.word!,
        );
        const art = document.querySelector("svg[role=img]")!;
        const relief = Math.min(
          ...[...art.querySelectorAll("use[class*='top'], use[class*='wall']")].map(
            (u) => u.getBoundingClientRect().left,
          ),
        );
        const copy = rot.cloneNode(false) as HTMLElement;
        copy.removeAttribute("data-testid");
        copy.style.cssText = `position:absolute;visibility:hidden;left:${box.left + scrollX}px;top:${
          box.top + scrollY
        }px;width:${box.width}px`;
        rot.after(copy);
        const right = words.map((w) => {
          const line = document.createElement("span");
          line.className = live.className;
          line.innerHTML = w
            .split(" ")
            .map((p) => `<span class="${part.className}">${p}</span>`)
            .join(" ");
          copy.replaceChildren(line);
          return {
            word: w,
            right: Math.max(
              ...[...line.querySelectorAll("span")].map((s) => s.getBoundingClientRect().right),
            ),
          };
        });
        copy.remove();
        return { relief, right };
      });
      expect(edges.right.map((e) => e.word)).toContain("emprendimiento");
      for (const { word, right } of edges.right) {
        // A clear strip, not a touch: 24 px at least.
        expect(right, `"${word}" must end left of the relief`).toBeLessThanOrEqual(
          edges.relief - 24,
        );
      }
    });
  });
}

test.describe("dashed backdrop", () => {
  test("one set of dashed lines runs the whole length of the home, behind the content", async ({
    page,
    isMobile,
  }) => {
    await page.goto(PATH);
    const lines = page.getByTestId("home-lines");
    await expect(lines).toHaveCount(1);
    const box = await lines.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const page = el.closest("[data-page-width]")!.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        top: Math.round(r.top - page.top),
        bottom: Math.round(page.bottom - r.bottom),
        repeat: s.maskRepeat,
        events: s.pointerEvents,
        z: s.zIndex,
      };
    });
    // From the top of the page to the closing band and the footer's edge.
    expect(box.top).toBe(0);
    expect(box.bottom).toBe(0);
    expect(box.repeat).toContain("repeat-y");
    expect(box.events).toBe("none");
    expect(Number(box.z)).toBeLessThan(0);
    // Wide screens get the 1440 px tile, phones the narrow one.
    const tile = await lines.evaluate((el) => getComputedStyle(el).maskSize);
    expect(tile).toBe(isMobile ? "480px 1400px" : "1440px 2000px");
  });

  test("the lines are quiet: a tint of the route ink, aria-hidden, no layout shift", async ({
    page,
  }) => {
    await page.goto(PATH);
    const lines = page.getByTestId("home-lines");
    await expect(lines).toHaveAttribute("aria-hidden", "true");
    const before = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(before);
    const alpha = await lines.evaluate((el) => {
      const m = getComputedStyle(el).backgroundColor.match(/\/\s*([\d.]+)\)/);
      return m ? Number(m[1]) : 1;
    });
    expect(alpha).toBeLessThan(0.4);
  });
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
