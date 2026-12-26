import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The home hero (v9, interactive product showcase): headline with the letter-cascade word,
// verifiable lead, dual CTA, trust micro-bar, and interactive cited-data industry showcase.
const PATH = "/";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const rotator = (page: Page) => page.getByTestId("hero-rotator");
const activeWord = (page: Page) => rotator(page).locator("[data-active]").textContent();
const showcase = (page: Page) =>
  page.getByRole("region", { name: "Vista rápida de guías en España" });

test.describe("hero headline and conversion", () => {
  test("accessible name, verifiable lead, dual CTAs and trust micro-bar render above the fold", async ({
    page,
  }) => {
    await page.goto(PATH);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Path te ayuda a construir tu carrera en consultoría",
      }),
    ).toBeVisible();
    await expect(rotator(page)).toHaveAttribute("aria-hidden", "true");
    await expect(
      page.getByText(/^Guías con fuentes verificadas en España, rangos salariales citados/),
    ).toBeVisible();

    const hero = page.getByRole("region", { name: /Path te ayuda a construir/ });
    await expect(
      hero.getByRole("link", { name: /Analizar mi CV en el navegador/ }),
    ).toHaveAttribute("href", "/encaje");
    await expect(hero.getByRole("link", { name: "Explorar guías" })).toHaveAttribute(
      "href",
      "/industrias",
    );

    const trust = hero.getByRole("list", { name: "Garantías de Path" });
    await expect(trust.getByRole("listitem")).toHaveCount(4);
    await expect(trust).toContainText("Tu CV nunca sale del navegador");
    await expect(trust).toContainText("Fuentes citadas con fecha");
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

    await expect(rotator(page)).toHaveAttribute("data-moved", /.*/, { timeout: 10_000 });
    const cascade = await letterAnim();
    expect(cascade.every((a) => a.name !== "none")).toBe(true);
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
    const first = await activeWord(page);
    await expect.poll(() => activeWord(page), { timeout: 5000 }).not.toBe(first);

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

test.describe("interactive product showcase", () => {
  test("tabs switch cited Spanish dossiers via click and keyboard", async ({ page }) => {
    await page.goto(PATH);
    const card = showcase(page);
    await expect(card).toBeVisible();

    const tabs = card.getByRole("tablist", { name: "Elige una industria" }).getByRole("tab");
    await expect(tabs).toHaveCount(4);
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");

    const panel = card.getByRole("tabpanel");
    await expect(panel).toContainText("18.210–31.021 €");
    await expect(panel.getByRole("link", { name: /BOE-A-2026-9024/ })).toHaveAttribute(
      "href",
      "/industrias/consultoria/sueldos",
    );
    await expect(panel.getByRole("link", { name: /Leer guía de Consultoría/ })).toHaveAttribute(
      "href",
      "/industrias/consultoria",
    );

    // Keyboard navigation across tabs.
    await tabs.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(panel).toContainText("45–65K € + 10–40 %");
    await expect(panel.getByRole("link", { name: /Michael Page 2026/ })).toHaveAttribute(
      "href",
      "/industrias/banca-de-inversion/sueldos",
    );

    // Click third tab.
    await tabs.nth(2).click();
    await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
    await expect(panel).toContainText("46.026 € júnior");
    await expect(panel.getByRole("link", { name: /Leer guía de Big Law/ })).toHaveAttribute(
      "href",
      "/industrias/big-law",
    );

    // Click fourth tab (E31 IA & Data Science).
    await tabs.nth(3).click();
    await expect(tabs.nth(3)).toHaveAttribute("aria-selected", "true");
    await expect(panel).toContainText("17.819–30.904 €");
    await expect(panel.getByRole("link", { name: /Leer guía de IA/ })).toHaveAttribute(
      "href",
      "/industrias/inteligencia-artificial",
    );

    // Diagnostic shortcut at the bottom of the card.
    await expect(card.getByRole("link", { name: /Hacer diagnóstico/ })).toHaveAttribute(
      "href",
      "/diagnostico",
    );
  });

  test("complete hero including trust bar and showcase footer fits above the fold at 1280x720", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(PATH);
    const hero = page.getByRole("region", { name: /Path te ayuda a construir/ });
    const lastTrustItem = hero
      .getByRole("list", { name: "Garantías de Path" })
      .getByRole("listitem")
      .last();
    const footLink = showcase(page).getByRole("link", { name: /Hacer diagnóstico/ });
    const [trustBox, footBox] = await Promise.all([
      lastTrustItem.boundingBox(),
      footLink.boundingBox(),
    ]);
    expect(trustBox).not.toBeNull();
    expect(footBox).not.toBeNull();
    expect(trustBox!.y + trustBox!.height).toBeLessThanOrEqual(720);
    expect(footBox!.y + footBox!.height).toBeLessThanOrEqual(720);
  });

  test("on desktop the showcase sits beside the lead; on mobile it sits below the trust bar", async ({
    page,
    isMobile,
  }) => {
    await page.goto(PATH);
    const trust = page.getByRole("list", { name: "Garantías de Path" });
    const [trustBox, cardBox] = await Promise.all([
      trust.boundingBox(),
      showcase(page).boundingBox(),
    ]);
    if (isMobile) {
      expect(cardBox!.y).toBeGreaterThanOrEqual(trustBox!.y + trustBox!.height - 1);
    } else {
      expect(cardBox!.x).toBeGreaterThan(trustBox!.x + trustBox!.width - 1);
    }
  });
});

// The headline must never collide with the showcase card, whichever industry the rotator shows.
for (const width of [1024, 1280]) {
  test.describe(`headline and showcase at ${width}px`, () => {
    test.use({ viewport: { width, height: 860 } });

    test("every rotating word ends clear of the showcase card", async ({ page, isMobile }) => {
      test.skip(isMobile, "stacked layout: showcase sits under the CTAs on mobile");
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
        const card = document
          .querySelector<HTMLElement>("[aria-label='Vista rápida de guías en España']")!
          .getBoundingClientRect().left;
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
        return { card, right };
      });
      expect(edges.right.map((e) => e.word)).toContain("emprendimiento");
      for (const { word, right } of edges.right) {
        expect(right, `"${word}" must end left of the showcase card`).toBeLessThanOrEqual(
          edges.card - 24,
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
    expect(box.top).toBe(0);
    expect(box.bottom).toBe(0);
    expect(box.repeat).toContain("repeat-y");
    expect(box.events).toBe("none");
    expect(Number(box.z)).toBeLessThan(0);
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
