import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The home hero (docs/decisions.md 016): "Tu carrera en ... empieza aquí" with the letter-cascade
// word, one line, two actions and the Madrid towers. No figures.
const PATH = "/";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const rotator = (page: Page) => page.getByTestId("hero-rotator");
const activeWord = (page: Page) => rotator(page).locator("[data-active]").textContent();
const NAME = "Tu carrera en consultoría empieza aquí";
const hero = (page: Page) => page.getByRole("region", { name: NAME });

test.describe("hero headline and conversion", () => {
  test("accessible name, one line and two actions, with no figures", async ({ page }) => {
    await page.goto(PATH);
    await expect(page.getByRole("heading", { level: 1, name: NAME })).toBeVisible();
    await expect(rotator(page)).toHaveAttribute("aria-hidden", "true");
    await expect(
      hero(page).getByText(/^Entiende el sector, prepara las entrevistas/),
    ).toBeVisible();
    await expect(hero(page).getByRole("link")).toHaveCount(2);
    await expect(hero(page).getByRole("link", { name: "Elegir industria" })).toHaveAttribute(
      "href",
      "/industrias",
    );
    await expect(hero(page).getByRole("link", { name: "Revisar mi CV" })).toHaveAttribute(
      "href",
      "/preparacion/cv/revisar",
    );
    // Pablo, 2026-12-29: too much data in the old hero, and no salaries.
    expect(await hero(page).innerText()).not.toMatch(/[\d€%]/);
  });

  test("the word is upright, the size of the h1, in the accent colour", async ({ page }) => {
    await page.goto(PATH);
    const h1 = page.getByRole("heading", { level: 1 });
    const h1Size = await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const word = await rotator(page).evaluate((el) => {
      const s = getComputedStyle(el);
      return { size: parseFloat(s.fontSize), style: s.fontStyle, color: s.color };
    });
    expect(word.style).toBe("normal");
    expect(word.size).toBe(h1Size);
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

  test("rotates, pauses on hover, and toggles persistently with the pause button", async ({
    page,
  }) => {
    await page.goto(PATH);
    await page.mouse.move(1, 1);
    const pauseButton = hero(page).getByRole("button", { name: "Pausar el titular" });
    await expect(pauseButton).toBeVisible();
    await expect(pauseButton).toHaveAttribute("aria-pressed", "false");
    const toggleStyle = await pauseButton.evaluate((el) => {
      const s = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        bg: s.backgroundColor,
        borderTopWidth: parseFloat(s.borderTopWidth),
        height: rect.height,
        hasIcon: Boolean(el.querySelector("svg[aria-hidden='true']")),
      };
    });
    expect(toggleStyle.bg).toBe("rgba(0, 0, 0, 0)");
    expect(toggleStyle.borderTopWidth).toBe(0);
    expect(toggleStyle.height).toBeGreaterThanOrEqual(44);
    expect(toggleStyle.hasIcon).toBe(true);
    const first = await activeWord(page);
    await expect.poll(() => activeWord(page), { timeout: 5000 }).not.toBe(first);

    await page.getByRole("heading", { level: 1 }).hover();
    const hoveredWord = await activeWord(page);
    await page.waitForTimeout(3000);
    expect(await activeWord(page)).toBe(hoveredWord);

    await pauseButton.click();
    const resumeButton = hero(page).getByRole("button", { name: "Reanudar el titular" });
    await expect(resumeButton).toBeVisible();
    await expect(resumeButton).toHaveAttribute("aria-pressed", "true");
    const pausedWord = await activeWord(page);

    // Move pointer out and blur focus: rotation must stay paused.
    await resumeButton.evaluate((el) => (el as HTMLElement).blur());
    await page.mouse.move(1, 1);
    await page.waitForTimeout(3000);
    expect(await activeWord(page)).toBe(pausedWord);

    // Resume from the same paused word, then allow rotation to continue.
    await resumeButton.click();
    await expect(pauseButton).toBeVisible();
    await expect(pauseButton).toHaveAttribute("aria-pressed", "false");
    expect(await activeWord(page)).toBe(pausedWord);
    await pauseButton.evaluate((el) => (el as HTMLElement).blur());
    await page.mouse.move(1, 1);
    await expect.poll(() => activeWord(page), { timeout: 5000 }).not.toBe(pausedWord);
  });

  test("does not rotate and hides the pause button under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    await page.mouse.move(1, 1);
    await page.waitForTimeout(3000);
    expect(await activeWord(page)).toBe("consultoría");
    await expect(page.getByRole("button", { name: /el titular/ })).toBeHidden();
  });
});

test("text and actions fit above the fold at 1280x720, and the picture is decoration", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(PATH);
  const cta = (await hero(page).getByRole("link", { name: "Elegir industria" }).boundingBox())!;
  expect(cta.y + cta.height).toBeLessThanOrEqual(720);
  const scene = page.getByTestId("hero-scene");
  await expect(scene).toHaveAttribute("aria-hidden", "true");
  await expect(scene.locator("img")).toHaveJSProperty("complete", true);
});

// The headline must never collide with the towers, whichever industry the rotator shows.
for (const width of [1024, 1280]) {
  test.describe(`headline and towers at ${width}px`, () => {
    test.use({ viewport: { width, height: 860 } });

    test("every rotating word ends clear of the towers", async ({ page, isMobile }) => {
      test.skip(isMobile, "stacked layout: the towers sit under the actions");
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
        const scene = document
          .querySelector<HTMLElement>("[data-testid=hero-scene] img")!
          .getBoundingClientRect();
        // The first tower starts 9% into the picture; left of it there are only low roofs.
        const towers = scene.left + scene.width * 0.09;
        const copy = rot.cloneNode(false) as HTMLElement;
        copy.removeAttribute("data-testid");
        copy.style.cssText = `position:absolute;visibility:hidden;left:${box.left + scrollX}px;top:${
          box.top + scrollY
        }px;width:${box.width}px`;
        rot.after(copy);
        const right = words.map((w) => {
          const line = document.createElement("span");
          line.className = live.className;
          line.toggleAttribute("data-long", w.length > 16);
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
        return { towers, right };
      });
      expect(edges.right.map((e) => e.word)).toContain("emprendimiento");
      for (const { word, right } of edges.right) {
        expect(right, `"${word}" must end left of the towers`).toBeLessThanOrEqual(
          edges.towers - 24,
        );
      }
    });
  });
}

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
