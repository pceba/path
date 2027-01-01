/**
 * Pure client-side Markdown export helpers for CV reviews. Formats only the AI feedback (never CV
 * text, job description body, or API keys) so candidates can copy or download `.md` notes.
 */
import { LEVEL_LABELS, type Review } from "./review";
import { SECTION_LABELS } from "./sections";

export type ExportReviewInput = {
  review: Review;
  industryTitle: string;
  roleLabel?: string;
  savedAt?: string;
};

function formatDateEs(iso?: string): string | null {
  if (!iso || Number.isNaN(Date.parse(iso))) return null;
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function slugify(value: string, maxLen: number): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen)
    .replace(/-+$/g, "");
}

/** Formats a review as clean Spanish Markdown ready to copy or download. */
export function formatReviewMarkdown(input: ExportReviewInput): string {
  const { review, industryTitle } = input;
  const role = input.roleLabel?.trim() ?? "";
  const heading = role
    ? `# Revisión de CV: ${role} (${industryTitle})`
    : `# Revisión de CV: ${industryTitle}`;

  const lines: string[] = [heading];
  const dateLabel = formatDateEs(input.savedAt);
  if (dateLabel) {
    lines.push("", `Fecha: ${dateLabel}`);
  }

  if (review.summary) {
    lines.push("", "## Resumen", "", review.summary);
  }

  if (
    review.jobMatch &&
    (review.jobMatch.matchedRequirements.length > 0 || review.jobMatch.missingKeywords.length > 0)
  ) {
    lines.push("", "## Ajuste a la oferta");
    if (review.jobMatch.matchedRequirements.length > 0) {
      lines.push("", "### Requisitos cubiertos", "");
      for (const req of review.jobMatch.matchedRequirements) {
        lines.push(`- ${req}`);
      }
    }
    if (review.jobMatch.missingKeywords.length > 0) {
      lines.push("", "### Palabras clave faltantes", "");
      for (const kw of review.jobMatch.missingKeywords) {
        lines.push(`- ${kw}`);
      }
    }
  }

  if (review.nextSteps.length > 0) {
    lines.push("", "## Qué hacer ahora", "");
    review.nextSteps.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step}`);
    });
  }

  lines.push("", "## Revisión por secciones");
  for (const section of review.sections) {
    const label = SECTION_LABELS[section.id];
    const levelSuffix = section.level ? ` (${LEVEL_LABELS[section.level]})` : "";
    lines.push("", `### ${label}${levelSuffix}`);
    if (section.comment) {
      lines.push("", section.comment);
    }
    if (section.fixes.length > 0) {
      lines.push("");
      for (const fix of section.fixes) {
        lines.push(`- ${fix}`);
      }
    }
    if (section.rewrites && section.rewrites.length > 0) {
      lines.push("", "#### Propuestas de reescritura");
      for (const rw of section.rewrites) {
        lines.push(
          "",
          `- **Antes:** ${rw.before}`,
          `- **Después:** ${rw.after}`,
          `- **Por qué mejora:** ${rw.why}`,
        );
      }
    }
  }

  lines.push("", "---", "", "*Revisión orientativa generada con IA a partir de tu CV en Path.*");
  return `${lines.join("\n")}\n`;
}

/** Builds a safe ASCII `.md` filename for downloading a review. */
export function reviewFilename(industrySlug: string, roleLabel?: string, dateIso?: string): string {
  const parts = ["revision-cv", slugify(industrySlug, 40) || "general"];
  const roleSlug = roleLabel ? slugify(roleLabel, 40) : "";
  if (roleSlug) parts.push(roleSlug);
  const datePart =
    dateIso && !Number.isNaN(Date.parse(dateIso))
      ? new Date(dateIso).toISOString().slice(0, 10)
      : null;
  if (datePart) parts.push(datePart);
  return `${parts.join("-")}.md`;
}
