/**
 * Rehype plugin: gives the guides their blocks at build time, without touching a word of the MDX.
 *
 * - Every `##` and what follows it becomes `<section data-kind>`: `summary` ("En 30 segundos"),
 *   `next` ("Siguiente paso", "Para seguir…"), `step` ("Paso 1: …") or `topic`.
 * - A list whose items all open with a bold term becomes `<ul data-list>`, each item split into
 *   `<div data-term>` and `<div data-desc>`. The layout follows the content: `grid` with
 *   `data-cols` when the items are short enough to sit side by side, `rows` (term beside its text)
 *   when they are long or would leave a card alone on a line.
 * - Two or more paragraphs in a row that open the same way ("**Uría Menéndez.** …") are such a list
 *   written as prose, and get the same rows.
 *
 * Styles in `src/components/guide/article.module.css`. Only files under `content/industrias` and
 * `content/preparacion` are changed. Named by absolute path in next.config.mjs: Turbopack takes
 * plugins as strings only.
 */
const GUIDES = /[\\/]content[\\/](industrias|preparacion)[\\/]/;

const isElement = (node, tag) => node?.type === "element" && (!tag || node.tagName === tag);
const isBlank = (node) => node?.type === "text" && node.value.trim() === "";

function textOf(node) {
  if (node.type === "text") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

export function kindOf(title) {
  if (/^en 30 segundos/i.test(title)) return "summary";
  if (/^(siguiente paso|cómo dar el siguiente paso|para seguir)/i.test(title)) return "next";
  if (/^paso\s+\d+/i.test(title)) return "step";
  return "topic";
}

const element = (tagName, properties, children) => ({
  type: "element",
  tagName,
  properties,
  children,
});

/**
 * "**Deloitte:** text" -> term and description, or null when the item does not open with a bold
 * term. The colon stays in the text for whoever copies or listens, in a span the styles hide.
 */
function splitItem(li) {
  const kids = li.children.filter((c) => !isBlank(c));
  const paragraph = isElement(kids[0], "p") ? kids[0] : null;
  const line = paragraph ? paragraph.children : li.children;
  const start = line.findIndex((c) => !isBlank(c));
  const strong = line[start];
  if (!isElement(strong, "strong")) return null;

  const rest = line.slice(start + 1);
  const term = { ...strong, children: [...strong.children] };
  const last = term.children.at(-1);
  if (last?.type === "text" && /[:.]\s*$/.test(last.value)) {
    const [, words, mark] = /^([\s\S]*?)([:.])\s*$/.exec(last.value);
    term.children[term.children.length - 1] = { ...last, value: words };
    term.children.push(element("span", { dataMark: "" }, [{ type: "text", value: mark }]));
  } else if (rest[0]?.type === "text" && /^\s*:/.test(rest[0].value)) {
    rest[0] = { ...rest[0], value: rest[0].value.replace(/^\s*:\s*/, "") };
    term.children.push(element("span", { dataMark: "" }, [{ type: "text", value: ":" }]));
  } else if (rest.some((c) => !isBlank(c))) {
    // The bold words are the start of a sentence, not a term: splitting would break it.
    return null;
  }
  if (rest[0]?.type === "text") rest[0] = { ...rest[0], value: rest[0].value.trimStart() };

  const desc = paragraph
    ? [{ ...paragraph, children: rest }, ...li.children.slice(li.children.indexOf(paragraph) + 1)]
    : rest;
  return { term, desc: desc.some((c) => !isBlank(c)) ? desc : null };
}

const words = (nodes) =>
  nodes
    .map(textOf)
    .join(" ")
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const hasBlockChild = (nodes) => nodes.some((n) => isElement(n, "ul") || isElement(n, "ol"));

/** How many cards fit on a line, or 0 for rows. */
export function columnsFor(lengths) {
  const longest = Math.max(...lengths);
  if (lengths.length % 3 === 0 && longest <= 32) return 3;
  if (lengths.length % 2 === 0 && longest <= 64) return 2;
  return 0;
}

function shapeList(list) {
  const items = list.children.filter((c) => isElement(c, "li"));
  if (items.length < 2) return;
  const split = items.map(splitItem);
  if (split.some((s) => !s)) return;
  const nested = split.some((s) => s.desc && hasBlockChild(s.desc));
  const cols = nested || isElement(list, "ol") ? 0 : columnsFor(split.map((s) => words(s.desc ?? [])));
  list.properties = {
    ...list.properties,
    dataList: isElement(list, "ol") ? "steps" : cols ? "grid" : "rows",
    ...(cols ? { dataCols: String(cols) } : {}),
  };
  items.forEach((li, i) => {
    const { term, desc } = split[i];
    li.children = [
      element("div", { dataTerm: "" }, [term]),
      ...(desc ? [{ type: "text", value: " " }, element("div", { dataDesc: "" }, desc)] : []),
    ];
  });
}

/** "**Uría Menéndez.** Proceso abierto…": a paragraph that is one entry of a list. */
const isEntry = (node) => {
  if (!isElement(node, "p")) return false;
  const strong = node.children.find((c) => !isBlank(c));
  return isElement(strong, "strong") && /[:.]\s*$/.test(textOf(strong)) && Boolean(splitItem(node)?.desc);
};

/** Turns each run of two or more entry paragraphs into one list. */
function gatherEntries(section) {
  const out = [];
  let run = [];
  const close = () => {
    const entries = run.filter((n) => isElement(n));
    if (entries.length < 2) out.push(...run);
    else {
      const items = entries.map((p) => element("li", {}, p.children));
      out.push(element("ul", {}, items), { type: "text", value: "\n" });
    }
    run = [];
  };
  for (const node of section.children) {
    if (isEntry(node) || (run.length && isBlank(node))) run.push(node);
    else {
      close();
      out.push(node);
    }
  }
  close();
  section.children = out;
}

export function shapeGuide(tree) {
  const before = [];
  const sections = [];
  for (const node of tree.children) {
    if (node.type === "mdxjsEsm") {
      before.push(node);
    } else if (isElement(node, "h2")) {
      sections.push(element("section", { dataKind: kindOf(textOf(node).trim()) }, [node]));
    } else if (sections.length) {
      sections.at(-1).children.push(node);
    } else if (!isBlank(node)) {
      sections.push(element("section", { dataKind: "intro" }, [node]));
    }
  }
  for (const section of sections) {
    if (section.properties.dataKind === "summary") continue;
    gatherEntries(section);
    for (const node of section.children) {
      if (isElement(node, "ul") || isElement(node, "ol")) shapeList(node);
    }
  }
  tree.children = [...before, ...sections];
  return tree;
}

export default function rehypeGuideBlocks() {
  return (tree, file) => {
    if (GUIDES.test(file.path ?? "")) shapeGuide(tree);
  };
}
