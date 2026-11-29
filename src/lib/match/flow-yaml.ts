/**
 * Reader for the tiny YAML subset used by `config/skills.yaml` and `config/lexicon.yaml`:
 * top-level `section:` keys followed by lines of the form `- { key: value, key: [a, "b"] }`.
 * Comments (`#`) and blank lines are skipped. It is not a general YAML parser on purpose (no
 * dependency, auditable in one screen); anything it does not understand throws, so a typo in a
 * config file fails the unit test instead of silently dropping a row.
 */
export type FlowValue = string | string[];
export type FlowRow = Record<string, FlowValue>;

/** Split on commas that are outside quotes and brackets. */
function splitTop(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = false;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === '"') quote = false;
    } else if (c === '"') quote = true;
    else if (c === "[") depth++;
    else if (c === "]") depth--;
    else if (c === "," && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

function scalar(raw: string): string {
  const text = raw.trim();
  if (text.startsWith('"')) {
    if (!text.endsWith('"') || text.length < 2) throw new Error(`Unterminated string: ${raw}`);
    return JSON.parse(text) as string;
  }
  return text;
}

function value(raw: string): FlowValue {
  const text = raw.trim();
  if (text.startsWith("[")) {
    if (!text.endsWith("]")) throw new Error(`Unterminated list: ${raw}`);
    return splitTop(text.slice(1, -1)).map(scalar);
  }
  return scalar(text);
}

/** Index of the first `:` followed by a space that is outside quotes (the key/value split). */
function colonAt(pair: string): number {
  let quote = false;
  for (let i = 0; i < pair.length; i++) {
    const c = pair[i];
    if (c === '"') quote = !quote;
    else if (c === ":" && !quote && pair[i + 1] === " ") return i;
  }
  return -1;
}

export function parseFlowYaml(text: string): Record<string, FlowRow[]> {
  const out: Record<string, FlowRow[]> = {};
  let section: FlowRow[] | null = null;
  for (const [n, line] of text.split(/\r?\n/).entries()) {
    const where = `line ${n + 1}`;
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const head = /^([a-z_]+):\s*$/.exec(line);
    if (head?.[1]) {
      section = [];
      out[head[1]] = section;
      continue;
    }
    const item = /^\s+-\s*\{(.*)\}\s*$/.exec(line);
    if (!item || section === null) throw new Error(`Unsupported YAML at ${where}: ${line}`);
    const row: FlowRow = {};
    for (const pair of splitTop(item[1] ?? "")) {
      const at = colonAt(pair);
      if (at < 0) throw new Error(`Expected "key: value" at ${where}: ${pair}`);
      row[pair.slice(0, at).trim()] = value(pair.slice(at + 1));
    }
    section.push(row);
  }
  return out;
}
