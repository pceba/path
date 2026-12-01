// Throwaway A1 script: every internal link literal per source file (code-derived link graph input).
// Usage: node scripts/ux/extract-links.mjs > out.txt
import fs from "node:fs";
import path from "node:path";

const SKIP = new Set(["node_modules", ".next", "generated"]);
function walk(d, o = []) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(f.name)) continue;
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p, o);
    else if (/\.(ts|tsx|mdx)$/.test(f.name) && !/\.test\.|\.d\.ts/.test(f.name)) o.push(p);
  }
  return o;
}
const files = [...walk("src"), ...walk("content")];
const AREAS =
  "industrias|preparacion|recursos|ofertas|candidaturas|diagnostico|encaje|cv|practica|calendario|empezar|semana|contribuir|entrar|cuenta|legal|alertas";
const quoted = new RegExp("[\"'`](/(?:" + AREAS + ")[^\"'`\\s{}$]*)[\"'`]", "g");
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  const found = new Set();
  for (const m of s.matchAll(/href=\{?["'`](\/[^"'`{}$]*)["'`]/g)) found.add(m[1]);
  for (const m of s.matchAll(quoted)) found.add(m[1]);
  for (const m of s.matchAll(/ROUTES\.([a-zA-Z]+)/g)) found.add("ROUTES." + m[1]);
  for (const m of s.matchAll(/\]\((\/[^)\s]*)\)/g)) found.add(m[1]);
  if (found.size) console.log(f.split(path.sep).join("/") + ": " + [...found].sort().join(" "));
}
