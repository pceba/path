// Throwaway A1: markdown tables for docs/ux/link-graph.md from docs/ux/link-graph.json.
import fs from "node:fs";

const g = JSON.parse(fs.readFileSync("docs/ux/link-graph.json", "utf8"));
const ABBR = {
  "shell:header:Industrias": "Hd:Industrias",
  "shell:header:Herramientas": "Hd:Herramientas",
  "shell:header:Recursos": "Hd:Recursos",
  "shell:header:buttons": "Hd:botones",
  "shell:phone-menu": "Menú móvil",
  "shell:bottom-bar": "Barra inf.",
  "shell:tools-sheet": "Hoja Herram.",
  "shell:footer": "Pie",
  "shell:palette": "Paleta",
  "shell:announcement": "Aviso",
};
const isGuide = (p) => /^\/industrias\/[^/]+\/[^/]+$/.test(p);
const real = Object.keys(g.nodes).filter(
  (r) => g.nodes[r].status === 200 && g.nodes[r].finalPath === r && !r.startsWith("/dev/"),
);
const rows = [];
for (const r of real.filter((x) => !isGuide(x))) {
  const inb = g.inbound[r] ?? {};
  const shell = Object.keys(inb)
    .filter((s) => s.startsWith("shell:"))
    .map((s) => ABBR[s] ?? s);
  const pages = Object.keys(inb)
    .filter((s) => s.startsWith("page:") && s !== `page:${r}`)
    .map((s) => s.slice(5));
  const out = Object.keys(g.outbound[r] ?? {});
  rows.push(
    `| \`${r}\` | ${shell.join(", ") || "-"} | ${pages.length}${
      pages.length
        ? ": " +
          pages
            .slice(0, 4)
            .map((p) => "`" + p + "`")
            .join(", ") +
          (pages.length > 4 ? ", …" : "")
        : ""
    } | ${out.length}${
      out.length
        ? ": " +
          out
            .slice(0, 5)
            .map((p) => "`" + p + "`")
            .join(", ") +
          (out.length > 5 ? ", …" : "")
        : ""
    } |`,
  );
}
console.log(
  "| Route | Shell entry points | Pages that link here | Content exits (default state) |\n| --- | --- | --- | --- |\n" +
    rows.join("\n"),
);

console.log("\nGUIDE PAGES");
const gp = real.filter(isGuide);
const byInd = {};
for (const r of gp) {
  const [, , ind, sec] = r.split("/");
  const inb = g.inbound[r] ?? {};
  const shell = Object.keys(inb)
    .filter((s) => s.startsWith("shell:"))
    .map((s) => ABBR[s] ?? s);
  const pages = Object.keys(inb).filter((s) => s.startsWith("page:") && s !== `page:${r}`).length;
  const out = Object.keys(g.outbound[r] ?? {}).length;
  (byInd[ind] ??= []).push(
    `${sec}: shell=${shell.length ? shell.join("+") : "none"}, pages-in=${pages}, exits=${out}`,
  );
}
for (const [i, v] of Object.entries(byInd)) console.log(i, "\n  " + v.join("\n  "));

// ---- destination x surface matrix ------------------------------------------------------------
const COLS = [
  [
    "Hd menús",
    (i) =>
      ["shell:header:Industrias", "shell:header:Herramientas", "shell:header:Recursos"].some(
        (s) => i[s],
      ),
  ],
  ["Hd botones", (i) => i["shell:header:buttons"]],
  ["Menú móvil", (i) => i["shell:phone-menu"]],
  ["Barra inf.", (i) => i["shell:bottom-bar"]],
  ["Hoja Herr.", (i) => i["shell:tools-sheet"]],
  ["Pie", (i) => i["shell:footer"]],
  ["Paleta", (i) => i["shell:palette"]],
  ["Aviso", (i) => i["shell:announcement"]],
  ["Home", (i) => i["page:/"]],
  [
    "Otras págs.",
    (i) => Object.keys(i).filter((s) => s.startsWith("page:") && s !== "page:/").length,
  ],
];
const DEST = [
  "/",
  "/industrias",
  "/preparacion",
  "/recursos",
  "/empezar",
  "/diagnostico",
  "/encaje",
  "/cv",
  "/practica",
  "/candidaturas",
  "/semana",
  "/ofertas",
  "/calendario",
  "/contribuir",
  "/entrar",
  "/cuenta",
  "/legal/privacidad",
];
console.log(
  "\nMATRIX\n| Destination | " +
    COLS.map((c) => c[0]).join(" | ") +
    " |\n| --- |" +
    COLS.map(() => " --- |").join(""),
);
for (const d of DEST) {
  const i = g.inbound[d] ?? {};
  console.log(
    `| \`${d}\` | ` +
      COLS.map(([, f]) => {
        const v = f(i);
        return typeof v === "number" ? String(v) : v ? "x" : "·";
      }).join(" | ") +
      " |",
  );
}
