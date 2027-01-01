import type { Industry } from "@/lib/generated/Industry";
import { buildVCalendar, compactDate } from "@/lib/ics/vcalendar";
import { localDate } from "./derive";
import { STAGE_LABELS, type Application } from "./types";

interface Stats {
  total: number;
  /** Sent and still open: enviada, pruebas or entrevista. */
  inProgress: number;
  /** Entries that left "Me interesa" (a real application was made). */
  sent: number;
  /** Share of sent entries that reached pruebas, entrevista or oferta; null with nothing sent. */
  responseRate: number | null;
}

/**
 * "Tasa de respuesta" counts progress only (pruebas and beyond). A "descartada" is not counted as a
 * response because the user may have discarded it themselves.
 */
export function computeStats(items: readonly Application[]): Stats {
  const sent = items.filter((a) => a.stage !== "interes");
  const responded = sent.filter(
    (a) => a.stage === "pruebas" || a.stage === "entrevista" || a.stage === "oferta",
  );
  return {
    total: items.length,
    inProgress: items.filter(
      (a) => a.stage === "enviada" || a.stage === "pruebas" || a.stage === "entrevista",
    ).length,
    sent: sent.length,
    responseRate: sent.length === 0 ? null : Math.round((responded.length / sent.length) * 100),
  };
}

export type SectorFilter = "all" | "none" | Industry;

export function filterBySector(items: Application[], filter: SectorFilter): Application[] {
  if (filter === "all") return items;
  if (filter === "none") return items.filter((a) => a.industry === null);
  return items.filter((a) => a.industry === filter);
}

/** Case- and accent-insensitive normalization for client-side tracker search. */
export function normalizeSearchText(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Matches `query` against firm, role, next step, checklist steps, notes and contact fields without extra network calls. */
export function filterByQuery(items: readonly Application[], query: string): Application[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [...items];
  return items.filter((a) => {
    const fields = [
      a.firm,
      a.role,
      a.next_step,
      a.notes,
      a.contact_name,
      a.contact_role,
      ...(a.checklist ?? []).map((item) => item.text),
    ];
    return fields.some((field) => field !== null && normalizeSearchText(field).includes(needle));
  });
}

export function filterApplications(
  items: Application[],
  { sector, query }: { sector: SectorFilter; query: string },
): Application[] {
  return filterByQuery(filterBySector(items, sector), query);
}

export type TrackerSort = "next_step" | "applied" | "firm" | "created";

export const TRACKER_SORT_OPTIONS: { value: TrackerSort; label: string }[] = [
  { value: "created", label: "Añadidas primero" },
  { value: "next_step", label: "Próximo paso" },
  { value: "applied", label: "Fecha de envío" },
  { value: "firm", label: "Empresa (A-Z)" },
];

export const TRACKER_SORT_LABELS: Record<TrackerSort, string> = {
  created: "Añadidas primero",
  next_step: "Próximo paso",
  applied: "Fecha de envío",
  firm: "Empresa (A-Z)",
};

function compareTextEs(a: string, b: string): number {
  return a.localeCompare(b, "es", { sensitivity: "base" });
}

function compareCreated(a: Application, b: Application): number {
  if (a.created_at < b.created_at) return -1;
  if (a.created_at > b.created_at) return 1;
  return 0;
}

function compareTieBreak(a: Application, b: Application): number {
  return (
    compareTextEs(a.firm, b.firm) ||
    compareCreated(a, b) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}

/**
 * Returns a new sorted array of applications:
 * - `next_step`: soonest `next_step_on` first (overdue before upcoming), undated last.
 * - `applied`: newest `applied_on` first, undated last.
 * - `firm`: alphabetical in Spanish locale (case- and accent-insensitive).
 * - `created`: ascending `created_at` (existing default order).
 */
export function sortApplications(items: readonly Application[], sort: TrackerSort): Application[] {
  const copy = [...items];
  switch (sort) {
    case "created":
      return copy.sort(compareCreated);
    case "next_step":
      return copy.sort((a, b) => {
        if (a.next_step_on && b.next_step_on) {
          if (a.next_step_on !== b.next_step_on) {
            return a.next_step_on < b.next_step_on ? -1 : 1;
          }
        } else if (a.next_step_on) {
          return -1;
        } else if (b.next_step_on) {
          return 1;
        }
        return compareTieBreak(a, b);
      });
    case "applied":
      return copy.sort((a, b) => {
        if (a.applied_on && b.applied_on) {
          if (a.applied_on !== b.applied_on) {
            return a.applied_on > b.applied_on ? -1 : 1;
          }
        } else if (a.applied_on) {
          return -1;
        } else if (b.applied_on) {
          return 1;
        }
        return compareTieBreak(a, b);
      });
    case "firm":
      return copy.sort(
        (a, b) =>
          compareTextEs(a.firm, b.firm) ||
          compareTextEs(a.role ?? "", b.role ?? "") ||
          compareCreated(a, b) ||
          (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
      );
  }
}

export type Deadline = "overdue" | "week" | null;

/** Open entries only: past dates are "overdue", today through the next 7 days are "this week". */
export function deadlineStatus(a: Application, today: string): Deadline {
  if (!a.next_step_on || a.stage === "descartada" || a.stage === "oferta") return null;
  if (a.next_step_on < today) return "overdue";
  const end = new Date(`${today}T00:00:00`);
  end.setDate(end.getDate() + 7);
  return a.next_step_on <= localDate(end) ? "week" : null;
}

/** Spreadsheets run text starting with these as formulas; a leading apostrophe defuses it. */
function csvCell(value: string | null): string {
  let text = value ?? "";
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const CSV_HEADER = [
  "Empresa",
  "Sector",
  "Puesto",
  "Fase",
  "Fecha de envío",
  "Próximo paso",
  "Fecha del paso",
  "Enlace",
  "Nombre del contacto",
  "Rol o relación",
  "Correo o perfil",
  "Notas",
  "Pasos",
];

function formatChecklistCsv(items: Application["checklist"]): string | null {
  if (!items || items.length === 0) return null;
  return items
    .map(
      (item) =>
        `${item.done ? "[x]" : "[ ]"} ${item.text}${item.due_on ? ` (${item.due_on})` : ""}`,
    )
    .join(" | ");
}

export function toCsv(items: readonly Application[], sectorLabel: (i: Industry) => string): string {
  const rows = items.map((a) =>
    [
      a.firm,
      a.industry ? sectorLabel(a.industry) : null,
      a.role,
      STAGE_LABELS[a.stage],
      a.applied_on,
      a.next_step,
      a.next_step_on,
      a.url,
      a.contact_name,
      a.contact_role,
      a.contact_url_or_email,
      a.notes,
      formatChecklistCsv(a.checklist),
    ]
      .map(csvCell)
      .join(","),
  );
  return [CSV_HEADER.join(","), ...rows].join("\r\n") + "\r\n";
}

/** One all-day event per dated next step of an open entry; null when there is none. */
export function nextStepsIcs(items: readonly Application[], stamp = new Date()): string | null {
  const dated = items.filter((a) => a.next_step_on && a.stage !== "descartada");
  if (dated.length === 0) return null;
  const events = dated.map((a) => {
    const date = a.next_step_on!;
    const summary = `${a.firm}: ${a.next_step ?? "Próximo paso"}`;
    const parts = [
      a.role ? `Puesto: ${a.role}` : null,
      `Fase: ${STAGE_LABELS[a.stage]}`,
      a.notes ? `Notas: ${a.notes}` : null,
    ].filter((part): part is string => part !== null);
    return {
      uid: `${a.id}-${compactDate(date)}@path`,
      startDate: date,
      summary,
      description: parts.join("\n"),
      ...(a.url ? { url: a.url } : {}),
      alarm: {
        trigger: "-P1D",
        description: `Recordatorio: ${summary}`,
      },
    };
  });
  return buildVCalendar(events, { prodId: "-//Path//Candidaturas//ES", stamp });
}
