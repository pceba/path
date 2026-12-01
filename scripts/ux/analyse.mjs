// Throwaway A1 analysis: crawl JSON (both viewports) + catalog -> docs/ux/link-graph.json and a
// summary on stdout (orphans, dead ends, duplicates, dangling). Run after crawl.mjs.
import fs from "node:fs";
import path from "node:path";

const OUT = path.join("scripts", "ux", "out");
const crawl = Object.fromEntries(
  [1280, 375].map((w) => [
    w,
    JSON.parse(fs.readFileSync(path.join(OUT, `crawl-${w}.json`), "utf8")),
  ]),
);
const { INDUSTRIES, PREP_GUIDES } = await import(
  new URL("../../content/catalog.ts", import.meta.url)
);
const { TOOLS, ROUTES } = await import(
  new URL("../../src/components/ui/site-data.ts", import.meta.url)
);

const pathOf = (h) => {
  if (!h || h.startsWith("#") || /^(https?:|mailto:)/.test(h)) return null;
  return h.split("#")[0].split("?")[0].replace(/\/$/, "") || "/";
};

// ---- palette targets (src/components/nav/palette-data.ts, replicated: hrefs only) -------------
const palette = [];
for (const t of TOOLS) palette.push({ title: t.label, href: t.href, group: "Herramientas" });
palette.push({ title: "Todas las industrias", href: ROUTES.industries, group: "Industrias" });
for (const i of INDUSTRIES) {
  palette.push({ title: i.title, href: `/industrias/${i.slug}`, group: "Industrias" });
  for (const p of [...i.sections, ...i.segments])
    palette.push({
      title: `${i.title}: ${p.title}`,
      href: `/industrias/${i.slug}/${p.slug}`,
      group: "Guías de industria",
      queryOnly: true,
    });
}
palette.push({ title: "Todas las guías de preparación", href: ROUTES.prep, group: "Preparación" });
for (const g of PREP_GUIDES)
  palette.push({ title: g.title, href: `/preparacion/${g.slug}`, group: "Preparación" });
palette.push({ title: "Biblioteca de recursos", href: ROUTES.resources, group: "Preparación" });
palette.push({ title: "Entrar o crear cuenta", href: ROUTES.signIn, group: "Cuenta" });
palette.push({ title: "Mi cuenta", href: ROUTES.account, group: "Cuenta" });

// ---- nodes -----------------------------------------------------------------------------------
const d = crawl[1280];
const nodes = {};
for (const [route, p] of Object.entries(d.pages)) {
  const base = pathOf(route);
  if (route.includes("?") && nodes[base]) continue;
  nodes[base] = {
    status: p.status,
    finalPath: pathOf(p.finalUrl),
    h1: p.h1,
    eyebrow: p.eyebrow,
    title: p.title,
  };
}
// Shell surfaces: [surface, viewport, links]
const shell = [];
const s1 = crawl[1280].shell;
const s2 = crawl[375].shell;
const persistent = new Set(s1.headerAlways.map((l) => l.href + "|" + l.text)); // brand + 3 buttons are in every menu capture
for (const [menu, links] of Object.entries(s1.menus))
  shell.push([
    `header:${menu}`,
    "desktop",
    links.filter((l) => !persistent.has(l.href + "|" + l.text)),
  ]);
shell.push(["header:buttons", "desktop", s1.headerAlways]);
shell.push(["phone-menu", "phone", s2.phoneMenu]);
shell.push(["bottom-bar", "phone", s2.bottomBar]);
shell.push(["tools-sheet", "phone", s2.toolsSheet]);
const home1 = d.pages["/"].links;
shell.push(["footer", "both", home1.filter((l) => l.region === "footer" && !l.external)]);
shell.push(["announcement", "both", home1.filter((l) => l.region === "announcement")]);
shell.push(["palette", "both", palette.map((p) => ({ href: p.href, text: p.title }))]);

const inbound = {}; // path -> { surface -> Set(labels) }
const add = (target, source, label) => {
  const t = pathOf(target);
  if (!t) return;
  ((inbound[t] ??= {})[source] ??= new Set()).add(label);
};
for (const [surface, , links] of shell)
  for (const l of links) add(l.href, `shell:${surface}`, l.text);

const outbound = {}; // path -> { path -> Set(labels) }
const regionLinks = (p, region) => p.links.filter((l) => l.region === region);
for (const [route, p] of Object.entries(d.pages)) {
  const from = pathOf(route);
  if (route.includes("?") && outbound[from]) continue;
  // Redirects, 404 pages and /dev showcases are not real sources of navigation.
  if (p.status !== 200 || pathOf(p.finalUrl) !== from || from.startsWith("/dev/")) continue;
  const bag = (outbound[from] ??= {});
  for (const l of p.links) {
    if (!["main", "breadcrumb", "other"].includes(l.region)) continue;
    const t = pathOf(l.href);
    if (!t || t === from) continue;
    (bag[t] ??= new Set()).add(l.text);
    add(l.href, `page:${from}`, l.text);
  }
}

// ---- classification --------------------------------------------------------------------------
const routes = Object.keys(nodes).filter((r) => nodes[r].status === 200 || nodes[r].status === 404);
const realRoutes = routes.filter((r) => nodes[r].status === 200 && nodes[r].finalPath === r);
const summary = {
  orphans: [],
  shellOnly: [],
  deadEnds: [],
  dangling: [],
  duplicates: [],
  noContentInbound: [],
};
const surfacesOf = (r) => Object.keys(inbound[r] ?? {});
for (const r of realRoutes) {
  const srcs = surfacesOf(r).filter((s) => s !== `page:${r}`);
  const shellSrc = srcs.filter((s) => s.startsWith("shell:"));
  const pageSrc = srcs.filter((s) => s.startsWith("page:"));
  if (!srcs.length) summary.orphans.push(r);
  else if (!pageSrc.length) summary.shellOnly.push({ route: r, via: shellSrc });
  else if (!shellSrc.length) summary.noContentInbound.push({ route: r, from: pageSrc.length });
  const out = Object.keys(outbound[r] ?? {}).filter((t) => nodes[t] ?? true);
  if (!out.length) summary.deadEnds.push(r);
}
// dangling: link targets that are not 200 pages, and redirects
const targets = new Set();
for (const m of Object.values(inbound)) void m;
for (const t of Object.keys(inbound)) {
  const n = nodes[t];
  if (!n)
    summary.dangling.push({
      target: t,
      why: "not crawled (no node)",
      from: Object.keys(inbound[t]).slice(0, 4),
    });
  else if (n.status !== 200)
    summary.dangling.push({
      target: t,
      why: `status ${n.status}`,
      from: Object.keys(inbound[t]).slice(0, 4),
    });
  else if (n.finalPath !== t)
    summary.dangling.push({
      target: t,
      why: `redirects to ${n.finalPath}`,
      from: Object.keys(inbound[t]).slice(0, 6),
    });
}
// duplicates: one target, more than one distinct label (case-insensitive, first line only)
const clean = (s) => s.replace(/\s+/g, " ").trim();
for (const [t, srcs] of Object.entries(inbound)) {
  const labels = {};
  for (const [src, set] of Object.entries(srcs))
    for (const l of set) (labels[clean(l).slice(0, 48)] ??= []).push(src);
  if (Object.keys(labels).length > 1 && /^\/[a-z-]+$/.test(t))
    summary.duplicates.push({
      target: t,
      labels: Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, v.length])),
    });
}

// viewport differences: main links visible at one width only
const diffs = [];
for (const route of Object.keys(crawl[1280].pages)) {
  const a = crawl[1280].pages[route],
    b = crawl[375].pages[route];
  if (!a?.links || !b?.links) continue;
  const key = (p) =>
    new Set(p.links.filter((l) => l.region === "main" && l.visible).map((l) => l.href));
  const ka = key(a),
    kb = key(b);
  const onlyA = [...ka].filter((x) => !kb.has(x)),
    onlyB = [...kb].filter((x) => !ka.has(x));
  if (onlyA.length || onlyB.length) diffs.push({ route, onlyDesktop: onlyA, onlyPhone: onlyB });
}
summary.viewportDiffs = diffs;

const json = {
  generated: "scripts/ux/analyse.mjs from scripts/ux/crawl.mjs against a local production build",
  base: crawl[1280].base,
  nodes,
  shell: Object.fromEntries(
    shell.map(([s, vp, links]) => [
      s,
      {
        viewport: vp,
        links: links.map((l) => ({ href: l.href, text: clean(l.text).slice(0, 60) })),
      },
    ]),
  ),
  inbound: Object.fromEntries(
    Object.entries(inbound).map(([t, m]) => [
      t,
      Object.fromEntries(
        Object.entries(m).map(([s, set]) => [s, [...set].map((x) => clean(x).slice(0, 60))]),
      ),
    ]),
  ),
  outbound: Object.fromEntries(
    Object.entries(outbound).map(([f, m]) => [
      f,
      Object.fromEntries(
        Object.entries(m).map(([t, set]) => [t, [...set].map((x) => clean(x).slice(0, 60))]),
      ),
    ]),
  ),
  summary,
};
fs.mkdirSync("docs/ux", { recursive: true });
fs.writeFileSync("docs/ux/link-graph.json", JSON.stringify(json, null, 1));

console.log("real routes:", realRoutes.length);
console.log("ORPHANS", summary.orphans);
console.log(
  "SHELL-ONLY (no in-content link)",
  JSON.stringify(
    summary.shellOnly.map(
      (x) => `${x.route} <- ${x.via.map((v) => v.replace("shell:", "")).join(",")}`,
    ),
    null,
    0,
  ),
);
console.log("NO SHELL INBOUND (content only)", JSON.stringify(summary.noContentInbound));
console.log("DEAD ENDS (no content/breadcrumb exit)", summary.deadEnds);
console.log("DANGLING", JSON.stringify(summary.dangling, null, 0));
console.log("DUPLICATE LABELS", JSON.stringify(summary.duplicates, null, 0));
console.log(
  "VIEWPORT DIFFS",
  JSON.stringify(
    summary.viewportDiffs.map((x) => [x.route, x.onlyDesktop.length, x.onlyPhone.length]),
  ),
);
