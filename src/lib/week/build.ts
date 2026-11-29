import type { Industry } from "@/lib/generated/Industry";
import { PROGRAMME_LABELS } from "@/lib/calendar/types";
import { STEP_IDS, type StepId } from "@/lib/onboarding/state";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import { INDUSTRIES } from "../../../content/catalog";
import { addDays, daysBetween, relativeDays, shortDate } from "./dates";
import {
  MAX_ACTIONS,
  type WeekAction,
  type WeekActionKind,
  type WeekApplication,
  type WeekInput,
} from "./types";

/** Open stages that wait for an answer from the company. */
const WAITING = new Set(["enviada", "pruebas", "entrevista"]);
/** An application with no change for this long is worth a nudge. */
const STALE_AFTER_DAYS = 14;
/** How far ahead a programme window counts as "this week or next". */
const PROGRAMME_HORIZON_DAYS = 14;
/** Per-kind caps so one pile (say, ten stale rows) cannot push everything else off the list. */
const CAP: Partial<Record<WeekActionKind, number>> = { stale: 2 };

/** Highest first. Overdue beats due, due beats everything the visitor has not dated themselves. */
const BASE: Record<WeekActionKind, number> = {
  overdue: 1000,
  due: 800,
  "programme-closes": 700,
  "programme-opens": 500,
  stale: 400,
  undated: 300,
  onboarding: 250,
  profile: 200,
  offers: 100,
};

type Scored = WeekAction & { score: number };

/** Drops the ranking score: callers get the action, not how it was weighed. */
function toAction(s: Scored): WeekAction {
  return {
    id: s.id,
    kind: s.kind,
    title: s.title,
    why: s.why,
    href: s.href,
    cta: s.cta,
    external: s.external,
    dueOn: s.dueOn,
  };
}

const ONBOARDING: Record<StepId, { title: string; why: string; href: string; cta: string }> = {
  diagnostico: {
    title: "Haz el diagnóstico",
    why: "Ocho preguntas, un minuto: te dice qué industria te queda más cerca.",
    href: "/diagnostico",
    cta: "Hacer el diagnóstico",
  },
  guia: {
    title: "Lee la guía de tu industria",
    why: "Cómo se entra, qué se hace en el día a día y cómo es el proceso, con fuentes.",
    href: "/industrias",
    cta: "Elegir una guía",
  },
  encaje: {
    title: "Prueba Encaje",
    why: "Compara tu CV con lo que piden las industrias. Se procesa en tu navegador.",
    href: "/encaje",
    cta: "Probar Encaje",
  },
  candidatura: {
    title: "Añade tu primera candidatura",
    why: "Apunta un proceso real para no perder el hilo ni las fechas.",
    href: "/candidaturas",
    cta: "Abrir candidaturas",
  },
};

function guideFor(industry: Industry): { slug: string } | null {
  const found = INDUSTRIES.find((i) => i.rust === industry && i.status === "live");
  return found ? { slug: found.slug } : null;
}

function stepLabel(a: WeekApplication): string {
  return `${a.firm}: ${a.next_step ?? "Próximo paso"}`;
}

/** Date of the last change, `YYYY-MM-DD` (the stored timestamp is ISO, so this is its date part). */
function touchedOn(a: WeekApplication): string | null {
  const day = a.updated_at?.slice(0, 10);
  return day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
}

function fromTracker(apps: readonly WeekApplication[], today: string): Scored[] {
  const out: Scored[] = [];
  for (const a of apps) {
    if (a.stage === "descartada") continue;
    const due = a.next_step_on;
    if (due && a.stage !== "oferta") {
      const n = daysBetween(today, due);
      if (n < 0) {
        out.push({
          id: `overdue:${a.id}:${due}`,
          kind: "overdue",
          title: stepLabel(a),
          why: `Tenía fecha el ${shortDate(due)} (${relativeDays(today, due)}). Hazlo o dale otra fecha.`,
          href: "/candidaturas",
          cta: "Abrir candidaturas",
          external: false,
          dueOn: due,
          score: BASE.overdue + Math.min(-n, 99),
        });
      } else if (n <= 7) {
        out.push({
          id: `due:${a.id}:${due}`,
          kind: "due",
          title: stepLabel(a),
          why: `Toca ${relativeDays(today, due)} (${shortDate(due)}).`,
          href: "/candidaturas",
          cta: "Abrir candidaturas",
          external: false,
          dueOn: due,
          score: BASE.due - n,
        });
      }
      // Dated further out: nothing to do this week.
      continue;
    }
    if (WAITING.has(a.stage) && !due) {
      const touched = touchedOn(a);
      const idle = touched ? daysBetween(touched, today) : 0;
      if (touched && idle >= STALE_AFTER_DAYS) {
        out.push({
          id: `stale:${a.id}:${touched}`,
          kind: "stale",
          title: `${a.firm}: ¿hay novedades?`,
          why: `Lleva ${idle} días sin cambios y sin próximo paso con fecha. Apunta uno o escribe a la empresa.`,
          href: "/candidaturas",
          cta: "Abrir candidaturas",
          external: false,
          dueOn: null,
          score: BASE.stale + Math.min(idle, 99),
        });
      }
    }
  }
  // One line for every "Me interesa" row without a date, however many there are.
  const undated = apps.filter((a) => a.stage === "interes" && !a.next_step_on);
  if (undated.length > 0) {
    const many = undated.length > 1;
    out.push({
      id: `undated:${undated
        .map((a) => a.id)
        .sort()
        .join(",")}`,
      kind: "undated",
      title: many
        ? `Decide qué haces con ${undated.length} candidaturas`
        : `Decide qué haces con ${undated[0]!.firm}`,
      why: many
        ? "Siguen en «Me interesa» sin un próximo paso con fecha."
        : "Sigue en «Me interesa» sin un próximo paso con fecha.",
      href: "/candidaturas",
      cta: "Abrir candidaturas",
      external: false,
      dueOn: null,
      score: BASE.undated,
    });
  }
  return out;
}

/** Only dates the official page published; a row with null dates never produces an action. */
function fromCalendar(
  programmes: WeekInput["programmes"],
  apps: readonly WeekApplication[],
  today: string,
): Scored[] {
  const horizon = addDays(today, PROGRAMME_HORIZON_DAYS);
  const out: Scored[] = [];
  for (const p of programmes) {
    const kind = PROGRAMME_LABELS[p.programme].toLowerCase();
    const { opens, closes } = p;
    if (closes && closes >= today && closes <= horizon) {
      // "Añadir al tablero" copies the closing date into the tracker: don't list it twice.
      const tracked = apps.some(
        (a) => a.firm === p.firm && a.next_step_on === closes && a.stage !== "descartada",
      );
      if (tracked) continue;
      out.push({
        id: `programme-closes:${p.firm}:${p.programme}:${closes}`,
        kind: "programme-closes",
        title: `${p.firm}: cierra la solicitud de ${kind}`,
        why: `La web oficial indica el cierre el ${shortDate(closes)} (${relativeDays(today, closes)}).`,
        href: p.source_url,
        cta: "Ver la web oficial",
        external: true,
        dueOn: closes,
        score: BASE["programme-closes"] - daysBetween(today, closes),
      });
    } else if (opens && opens >= today && opens <= horizon) {
      out.push({
        id: `programme-opens:${p.firm}:${p.programme}:${opens}`,
        kind: "programme-opens",
        title: `${p.firm}: abre la solicitud de ${kind}`,
        why: `La web oficial indica la apertura el ${shortDate(opens)} (${relativeDays(today, opens)}).`,
        href: p.source_url,
        cta: "Ver la web oficial",
        external: true,
        dueOn: opens,
        score: BASE["programme-opens"] - daysBetween(today, opens),
      });
    }
  }
  return out;
}

function fromOnboarding(input: WeekInput): Scored[] {
  const step = STEP_IDS.find((id) => !input.onboardingDone.includes(id));
  if (!step) return [];
  const info = ONBOARDING[step];
  const first = input.profile?.industries[0];
  const guide = step === "guia" && first ? guideFor(first) : null;
  return [
    {
      id: `onboarding:${step}`,
      kind: "onboarding",
      title: guide ? `Lee la guía de ${INDUSTRY_LABELS[first!]}` : info.title,
      why: guide ? "Es la primera industria de tu perfil de Encaje." : info.why,
      href: guide ? `/industrias/${guide.slug}` : info.href,
      cta: guide ? "Abrir la guía" : info.cta,
      external: false,
      dueOn: null,
      score: BASE.onboarding,
    },
  ];
}

function fromProfile(input: WeekInput): Scored[] {
  const { profile } = input;
  if (!profile) return [];
  if (profile.industries.length === 0) {
    return [
      {
        id: "profile:industries",
        kind: "profile",
        title: "Elige tus industrias en Encaje",
        why: "Tu perfil guardado no tiene industrias, así que no podemos ordenar nada por ti.",
        href: "/encaje",
        cta: "Completar mi perfil",
        external: false,
        dueOn: null,
        score: BASE.profile,
      },
    ];
  }
  const label = INDUSTRY_LABELS[profile.industries[0]!];
  return [
    {
      id: "offers:weekly",
      kind: "offers",
      title: `Revisa las ofertas de ${label}`,
      why: "Las ofertas se actualizan una vez al día y tu perfil apunta a esta industria.",
      href: "/ofertas",
      cta: "Ver ofertas",
      external: false,
      dueOn: null,
      score: BASE.offers,
    },
  ];
}

/**
 * The week as at most five ranked actions, each with a one-line reason and a link. Pure and
 * deterministic: same input and `today` (`YYYY-MM-DD`), same output.
 *
 * Sources, in the order they weigh: the tracker's overdue and dated next steps, programme windows
 * whose dates the official page publishes (null dates stay null and never appear), applications
 * that went quiet, the first onboarding step still open, and the saved profile.
 */
export function buildWeek(input: WeekInput, today: string): WeekAction[] {
  const scored: Scored[] = [
    ...fromTracker(input.applications, today),
    ...fromCalendar(input.programmes, input.applications, today),
    ...fromOnboarding(input),
    ...fromProfile(input),
  ];
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      (a.dueOn ?? "9999-99-99").localeCompare(b.dueOn ?? "9999-99-99") ||
      a.id.localeCompare(b.id),
  );
  const taken: Partial<Record<WeekActionKind, number>> = {};
  const out: WeekAction[] = [];
  for (const item of scored) {
    const action = toAction(item);
    const cap = CAP[action.kind];
    const n = taken[action.kind] ?? 0;
    if (cap !== undefined && n >= cap) continue;
    taken[action.kind] = n + 1;
    out.push(action);
    if (out.length === MAX_ACTIONS) break;
  }
  return out;
}

/** The first action not ticked off: what to do next. `null` when everything is done. */
export function nextAction(
  actions: readonly WeekAction[],
  done: ReadonlySet<string>,
): WeekAction | null {
  return actions.find((a) => !done.has(a.id)) ?? null;
}

/** True when there is a list and every action on it is ticked. */
export function allDone(actions: readonly WeekAction[], done: ReadonlySet<string>): boolean {
  return actions.length > 0 && actions.every((a) => done.has(a.id));
}
