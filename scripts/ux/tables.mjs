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
const real = Object.keys(g.nodes).filter((r) => g.nodes[r].status === 200 && g.nodes[r].finalPath === r && !r.startsWith("/dev/"));
const rows = [];
for (const r of real.filter((x) => !isGuide(x))) {
  const inb = g.inbound[r] ?? {};
  const shell = Object.keys(inb).filter((s) => s.startsWith("shell:")).map((s) => ABBR[s] ?? s);
  const pages = Object.keys(inb).filter((s) => s.startsWith("page:") && s !== `page:${r}`).map((s) => s.slice(5));
  const out = Object.keys(g.outbound[r] ?? {});
  rows.push(`| \`${r}\` | ${shell.join(", ") || "-"} | ${pages.length}${pages.length ? ": " + pages.slice(0, 6).map((p) => "`" + p + "`").join(", ") + (pages.length > 6 ? ", …" : "") : ""} | ${out.length}${out.length ? ": " + out.slice(0, 7).map((p) => "`" + p + "`").join(", ") + (out.length > 7 ? ", …" : "") : ""} |`);
}
console.log("| Route | Shell entry points | Pages that link here | Content exits (default state) |\n| --- | --- | --- | --- |\n" + rows.join("\n"));

console.log("\nGUIDE PAGES");
const gp = real.filter(isGuide);
const byInd = {};
for (const r of gp) {
  const [, , ind, sec] = r.split("/");
  const inb = g.inbound[r] ?? {};
  const shell = Object.keys(inb).filter((s) => s.startsWith("shell:")).map((s) => ABBR[s] ?? s);
  const pages = Object.keys(inb).filter((s) => s.startsWith("page:") && s !== `page:${r}`).length;
  const out = Object.keys(g.outbound[r] ?? {}).length;
  (byInd[ind] ??= []).push(`${sec}: shell=${shell.length ? shell.join("+") : "none"}, pages-in=${pages}, exits=${out}`);
}
for (const [i, v] of Object.entries(byInd)) console.log(i, "\n  " + v.join("\n  "));
