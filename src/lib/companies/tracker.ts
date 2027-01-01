import { newId } from "@/lib/tracker/store";
import type { Application } from "@/lib/tracker/types";
import type { RustIndustry } from "../../../content/catalog";

/** What "Añadir a candidaturas" on a profile needs. */
export type TrackedFirm = { name: string; industry: RustIndustry | null; careers: string | null };

/** A tracker entry in "Me interesa" with a concrete first step instead of an empty card. */
export function firmToApplication(firm: TrackedFirm, now: Date = new Date()): Application {
  const iso = now.toISOString();
  return {
    id: newId(),
    firm: firm.name.slice(0, 120),
    industry: firm.industry,
    role: null,
    stage: "interes",
    applied_on: null,
    next_step: "Buscar una vacante en su web",
    next_step_on: null,
    checklist: [],
    url: firm.careers,
    notes: null,
    contact_name: null,
    contact_role: null,
    contact_url_or_email: null,
    created_at: iso,
    updated_at: iso,
  };
}
