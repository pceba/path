import { chromium } from "@playwright/test";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto("http://localhost:5110/", { waitUntil: "networkidle" });
const other = await p.evaluate(() =>
  [...document.querySelectorAll("a[href]")]
    .filter(
      (a) =>
        !a.closest("header") &&
        !a.closest("main") &&
        !a.closest("footer") &&
        !a.closest("#menu-movil") &&
        !a.closest('nav[aria-label="Barra inferior"]'),
    )
    .map((a) => [a.getAttribute("href"), a.textContent.trim(), a.parentElement.className]),
);
console.log(JSON.stringify(other));
await p.hover("header button[data-menu-trigger] >> nth=1");
await p.waitForTimeout(300);
console.log(
  await p.evaluate(() =>
    [...document.querySelectorAll("header [data-menu-item]")].map((a) => a.getAttribute("href")),
  ),
);
await b.close();
