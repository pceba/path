import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const WATCHLIST_KEY = "path:calendar-watchlist:v1";

test("calendario watchlist: toggle, localStorage persistence, solo seguidos filter, and /alertas link", async ({
  page,
}) => {
  await page.goto("/calendario");

  // Zero-state helper prompt points honestly to /alertas.
  const promptLink = page.getByRole("link", { name: /Activa las alertas semanales/ });
  await expect(promptLink).toBeVisible();
  await expect(promptLink).toHaveAttribute("href", "/alertas");

  const listSection = page.locator('section[aria-labelledby="cal-sin-fechas"]');
  const initialCount = await listSection.getByRole("heading", { level: 4 }).count();
  expect(initialCount).toBeGreaterThan(1);

  const watchBtn = page.getByRole("button", {
    name: /^Seguir programa \(Boston Consulting Group \(BCG\)/,
  });
  await expect(watchBtn).toBeVisible();
  await expect(watchBtn).not.toHaveAttribute("aria-pressed");

  await watchBtn.click();

  const followingBtn = page.getByRole("button", {
    name: /^Siguiendo \(Boston Consulting Group \(BCG\)/,
  });
  await expect(followingBtn).toBeVisible();
  await expect(followingBtn).not.toHaveAttribute("aria-pressed");
  await expect(page.getByText(/Guardado solo en este navegador/)).toBeVisible();

  // Persisted in localStorage under the expected key.
  const stored = await page.evaluate((k) => window.localStorage.getItem(k), WATCHLIST_KEY);
  expect(stored).not.toBeNull();
  expect(JSON.parse(stored!)).toEqual(["Boston Consulting Group (BCG)::internship"]);

  // Summary bar appears with count, browser-only note, filter chip, and /alertas?origen=calendario link.
  const summaryBar = page.getByRole("region", { name: "Programas seguidos" });
  await expect(summaryBar).toBeVisible();
  await expect(summaryBar).toContainText("Sigues 1 programa en este navegador.");
  await expect(summaryBar).toContainText("Esta lista se guarda solo en tu navegador");
  await expect(
    summaryBar.getByRole("link", { name: "Configurar avisos por email" }),
  ).toHaveAttribute("href", "/alertas?origen=calendario");

  // Reload preserves watched state from localStorage.
  await page.reload();
  const persistedFollowingBtn = page.getByRole("button", {
    name: /^Siguiendo \(Boston Consulting Group \(BCG\)/,
  });
  await expect(persistedFollowingBtn).toBeVisible();
  await expect(persistedFollowingBtn).not.toHaveAttribute("aria-pressed");
  await expect(page.getByRole("region", { name: "Programas seguidos" })).toContainText(
    "Sigues 1 programa en este navegador.",
  );

  // "Ver solo seguidos" chip narrows the visible list to watched programmes only.
  const onlyFollowedChip = page.getByRole("button", { name: /Ver solo seguidos/ });
  await expect(onlyFollowedChip).toHaveAttribute("aria-pressed", "false");
  await onlyFollowedChip.click();
  await expect(onlyFollowedChip).toHaveAttribute("aria-pressed", "true");

  await expect(listSection.getByRole("heading", { level: 4 })).toHaveCount(1);
  await expect(
    listSection.getByRole("heading", { level: 4, name: "Boston Consulting Group (BCG)" }),
  ).toBeVisible();
  await expect(listSection.getByRole("heading", { level: 4, name: "Cuatrecasas" })).toHaveCount(0);

  // Unfollowing the last watched programme restores the full list and zero-state prompt.
  await page.getByRole("button", { name: /^Siguiendo \(Boston Consulting Group \(BCG\)/ }).click();
  await expect(page.getByRole("link", { name: /Activa las alertas semanales/ })).toBeVisible();
  expect(await listSection.getByRole("heading", { level: 4 }).count()).toBe(initialCount);
});

test("calendario watchlist passes WCAG 2.2 AA and fits without overflow at desktop and 375px", async ({
  page,
}) => {
  const viewports = [
    { name: "desktop", width: 1280, height: 800 },
    { name: "mobile-375", width: 375, height: 812 },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/calendario");
    await page.evaluate((k) => window.localStorage.removeItem(k), WATCHLIST_KEY);
    await page.reload();
    await page.waitForLoadState("networkidle");

    // Toggle a programme so the active state, toast, and summary bar are all audited.
    await page
      .getByRole("button", { name: /^Seguir programa/ })
      .first()
      .click();
    await expect(page.getByRole("region", { name: "Programas seguidos" })).toBeVisible();
    await page.waitForTimeout(300);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow at ${vp.name}`).toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    const summary = violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
    }));
    expect(summary, `axe WCAG 2.2 AA violations at ${vp.name}`).toEqual([]);
  }
});
