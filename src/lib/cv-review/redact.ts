/**
 * "Quitar datos personales": a best-effort pass that runs in the browser before anything is sent.
 * It replaces the contact data and identifiers a CV usually carries with visible placeholders
 * (`[email]`, `[teléfono]`...) so the preview shows exactly what was taken out. It is a helper,
 * not a guarantee: the UI tells people to read the preview.
 */
import { SECTION_IDS, type CvSections, type SectionId } from "./sections";

export type RedactionCounts = {
  email: number;
  phone: number;
  link: number;
  address: number;
  id: number;
  name: number;
};

export const NO_REMOVALS: RedactionCounts = {
  email: 0,
  phone: 0,
  link: 0,
  address: 0,
  id: 0,
  name: 0,
};

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const LINK =
  /(?:https?:\/\/|www\.)\S+|\b(?:[\w-]+\.)?(?:linkedin|github|gitlab|behance)\.com\/\S*/giu;
const PHONE = /\(?(?:\+|00)?\d[\d\s().-]{6,}\d/g;
const DNI = /\b[XYZ]?\d{7,8}[-\s]?[A-Z]\b/g;
const POSTAL_CITY = /\b(?:0[1-9]|[1-4]\d|5[0-2])\d{3}\b/;
/** A line that starts with a street word (after an optional label) and carries a number. */
const STREET_LINE =
  /^\s*(?:(?:dirección|direccion|domicilio|address)\s*:?\s*)?(?:c\/|calle|c\.|avda?\.?|avenida|paseo|pº|plaza|pza\.?|camino|ronda|travesía|travesia|carrer|carretera)\s/iu;
/** Whole lines that are personal data by their label. */
const PERSONAL_LABEL =
  /^\s*(?:fecha de nacimiento|nacimiento|lugar de nacimiento|dni|nie|nif|pasaporte|nacionalidad|estado civil|edad|sexo|género|genero|date of birth|nationality)\b/iu;
const TITLE_LINES = new Set(["curriculum vitae", "currículum vitae", "curriculum", "cv", "resume"]);

const YEAR = /^(?:19|20)\d{2}$/;

/** True when a digit run is a phone number, not a date range ("2021-2025", "2019 2020 2021"). */
function looksLikePhone(candidate: string): boolean {
  const digits = candidate.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 14) return false;
  const tokens = candidate.split(/[\s().-]+/).filter(Boolean);
  return !tokens.every((t) => YEAR.test(t));
}

/** A first line that reads like a person's name: 2 to 5 words, letters only. */
function looksLikeName(line: string): boolean {
  const words = line.trim().split(/\s+/);
  return (
    words.length >= 2 && words.length <= 5 && words.every((w) => /^[\p{L}][\p{L}'.-]*$/u.test(w))
  );
}

/** The name line of a CV: the first non-title line of the text before any section, if it fits. */
export function findNameLine(text: string): string | null {
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (TITLE_LINES.has(line.toLowerCase())) continue;
    return looksLikeName(line) && !/[@\d]/.test(line) ? line : null;
  }
  return null;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Redacts one block of text. `name` (if known) is removed wherever it appears. */
export function redactText(
  text: string,
  name: string | null = null,
): { text: string; counts: RedactionCounts } {
  const counts = { ...NO_REMOVALS };
  const count = (key: keyof RedactionCounts, replacement: string) => () => {
    counts[key] += 1;
    return replacement;
  };

  const lines = text.split("\n").flatMap((line) => {
    if (PERSONAL_LABEL.test(line)) {
      counts.id += 1;
      return [];
    }
    if (STREET_LINE.test(line) && (/\d/.test(line) || POSTAL_CITY.test(line))) {
      counts.address += 1;
      return ["[dirección]"];
    }
    return [line];
  });

  let out = lines.join("\n");
  // Emails first (their domains look like links), then links, then DNI/NIE, then phones.
  out = out.replace(EMAIL, count("email", "[email]"));
  out = out.replace(LINK, count("link", "[enlace]"));
  out = out.replace(DNI, count("id", "[documento]"));
  out = out.replace(PHONE, (match) => {
    if (!looksLikePhone(match)) return match;
    counts.phone += 1;
    return "[teléfono]";
  });
  if (name) {
    out = out.replace(new RegExp(escapeRegExp(name), "giu"), count("name", "[nombre]"));
  }
  return { text: out, counts };
}

function add(a: RedactionCounts, b: RedactionCounts): RedactionCounts {
  return {
    email: a.email + b.email,
    phone: a.phone + b.phone,
    link: a.link + b.link,
    address: a.address + b.address,
    id: a.id + b.id,
    name: a.name + b.name,
  };
}

/**
 * Redacts every section. The name is looked for at the top of `other` (the block before the
 * first heading, where the engine puts the contact lines) and removed wherever it appears.
 */
export function redactSections(sections: CvSections): {
  sections: CvSections;
  counts: RedactionCounts;
} {
  const name = findNameLine(sections.other);
  let total = { ...NO_REMOVALS };
  const out = {} as CvSections;
  for (const id of SECTION_IDS) {
    const { text, counts } = redactText(sections[id], name);
    out[id as SectionId] = text;
    total = add(total, counts);
  }
  return { sections: out, counts: total };
}

/** One short Spanish line for the UI: "Quitado: 1 email, 1 teléfono" (or that nothing was found). */
export function describeRemovals(counts: RedactionCounts): string {
  const parts: string[] = [];
  const push = (n: number, one: string, many: string) => {
    if (n > 0) parts.push(`${n} ${n === 1 ? one : many}`);
  };
  push(counts.name, "nombre", "nombres");
  push(counts.email, "email", "emails");
  push(counts.phone, "teléfono", "teléfonos");
  push(counts.link, "enlace", "enlaces");
  push(counts.address, "dirección", "direcciones");
  push(counts.id, "dato de identidad", "datos de identidad");
  return parts.length ? `Quitado: ${parts.join(", ")}.` : "No hemos encontrado nada que quitar.";
}
