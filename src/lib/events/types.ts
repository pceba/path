import type { IndustrySlug } from "../../../content/catalog";

export const EVENT_KINDS = ["feria", "hackathon", "concurso", "congreso", "programa"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const KIND_LABELS: Record<EventKind, string> = {
  feria: "Feria de empleo",
  hackathon: "Hackathon",
  concurso: "Concurso",
  congreso: "Congreso",
  programa: "Programa",
};

export const FORMATS = ["presencial", "online", "hibrido"] as const;
export type EventFormat = (typeof FORMATS)[number];

export const FORMAT_LABELS: Record<EventFormat, string> = {
  presencial: "Presencial",
  online: "En línea",
  hibrido: "Mixto",
};

/** One row of `content/eventos/eventos.yaml`, as parsed (industries still a comma list). */
export interface RawEvent {
  id: string;
  name: string;
  organiser: string;
  kind: string;
  industries: string | null;
  city: string | null;
  format: string | null;
  /** ISO dates, only when the official page states them. */
  starts: string | null;
  ends: string | null;
  edition: string;
  note: string;
  source_url: string;
  reviewed_at: string;
  next_review: string;
}

export interface RawEventFile {
  reviewer: string;
  reviewed_at: string;
  next_review: string;
  events: RawEvent[];
}

/** A validated event. `industries` empty means open to every industry. */
export interface CareerEvent {
  id: string;
  name: string;
  organiser: string;
  kind: EventKind;
  industries: IndustrySlug[];
  city: string | null;
  format: EventFormat | null;
  starts: string | null;
  ends: string | null;
  edition: string;
  note: string;
  source_url: string;
  reviewed_at: string;
  next_review: string;
}

export interface EventFile {
  reviewer: string;
  reviewed_at: string;
  next_review: string;
  events: CareerEvent[];
}

/** `upcoming` includes events happening today; `nodates` is never guessed. */
export type EventStatus = "upcoming" | "past" | "nodates";

export interface EventFilters {
  industria: IndustrySlug | null;
  ciudad: string | null;
  formato: EventFormat | null;
}
