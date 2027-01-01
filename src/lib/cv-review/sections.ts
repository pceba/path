/**
 * The CV split into sections by the Rust engine (`cv_sections`), as the browser sees it. Pure
 * types and helpers; the WASM call lives in `engine.ts`.
 */

export type CvKind = "txt" | "docx" | "pdf";

/** File kind from the name, or null when it is not one we read. */
export function cvFileKind(fileName: string): CvKind | null {
  const ext = fileName.toLowerCase().split(".").pop();
  return ext === "txt" || ext === "docx" || ext === "pdf" ? ext : null;
}

export const SECTION_IDS = ["education", "experience", "skills", "languages", "other"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export type CvSections = Record<SectionId, string>;

export const SECTION_LABELS: Record<SectionId, string> = {
  education: "Formación",
  experience: "Experiencia",
  skills: "Habilidades",
  languages: "Idiomas",
  other: "Otros datos",
};

/** Section ids the model answers with (Spanish, stable) mapped to ours. */
export const SECTION_KEYS: Record<string, SectionId> = {
  formacion: "education",
  experiencia: "experience",
  habilidades: "skills",
  idiomas: "languages",
  otros: "other",
};

export const EMPTY_SECTIONS: CvSections = {
  education: "",
  experience: "",
  skills: "",
  languages: "",
  other: "",
};

/** Validates the engine's JSON: every field a string, anything else becomes "". Never throws. */
export function parseSections(raw: unknown): CvSections {
  const source = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const out = { ...EMPTY_SECTIONS };
  for (const id of SECTION_IDS) {
    const value = source[id];
    out[id] = typeof value === "string" ? value.trim() : "";
  }
  return out;
}

export const MAX_JOB_DESCRIPTION_CHARS = 12_000;

export function hasText(sections: CvSections): boolean {
  return SECTION_IDS.some((id) => sections[id].length > 0);
}

/** Sections that exist and are ticked: the ones the model is asked about. */
export function sectionsToSend(sections: CvSections, include: ReadonlySet<SectionId>): SectionId[] {
  return SECTION_IDS.filter((id) => include.has(id) && sections[id].length > 0);
}
