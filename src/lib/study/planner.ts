/**
 * Local-only interview sprint planner and daily study activity tracker.
 *
 * Pure TypeScript, zero network calls, zero third-party dependencies.
 * All storage access is SSR-safe, private-browsing safe, and resilient to corrupted JSON.
 */

import { getIndustry, INDUSTRIES, pageHref, type IndustrySlug } from "../../../content/catalog";

export const STUDY_PLAN_KEY = "path:study-plan.v1";
export const STUDY_ACTIVITY_KEY = "path:study-activity.v1";
export const STUDY_SYNC_EVENT = "path:study-change";

export const STUDY_WATCHED_EVENTS = [
  STUDY_SYNC_EVENT,
  "path:guide-read-change",
  "path:exercise-done-change",
  "path:flashcards-change",
  "path:study-notes-change",
  "path:quick-check-change",
  "path:question-practice-change",
] as const;

export type StudyHorizon = "1-semana" | "2-semanas" | "1-mes" | "explorar";

export type HorizonOption = {
  id: StudyHorizon;
  label: string;
  shortLabel: string;
  summary: string;
};

export const HORIZONS: readonly HorizonOption[] = [
  {
    id: "1-semana",
    label: "Entrevista en 1 semana",
    shortLabel: "1 semana",
    summary: "Solo lo imprescindible para llegar con claridad y ritmo en 7 días.",
  },
  {
    id: "2-semanas",
    label: "En 2 semanas",
    shortLabel: "2 semanas",
    summary: "Mapa del sector, ejercicio guiado, preguntas clave y simulacro.",
  },
  {
    id: "1-mes",
    label: "En 1 mes",
    shortLabel: "1 mes",
    summary: "Preparación completa: guía, CV, ejercicio, gimnasio y candidaturas.",
  },
  {
    id: "explorar",
    label: "Sin prisa, explorando",
    shortLabel: "Explorar",
    summary: "Entiende cómo funciona la industria antes de decidir si aplicar.",
  },
] as const;

export type StudyTaskKind = "guia" | "simulador" | "gimnasio" | "preguntas" | "cv" | "aplicacion";

export const TASK_KIND_LABELS: Record<StudyTaskKind, string> = {
  guia: "Guía",
  simulador: "Simulador",
  gimnasio: "Gimnasio",
  preguntas: "Preguntas",
  cv: "CV",
  aplicacion: "Aplicación",
};

export type StudyPlanTask = {
  id: string;
  title: string;
  detail: string;
  href: string;
  kind: StudyTaskKind;
};

export type StudyPlanPhase = {
  id: string;
  title: string;
  window: string;
  tasks: readonly StudyPlanTask[];
};

export type StudyPlanState = {
  industry: IndustrySlug;
  horizon: StudyHorizon;
  interviewDate: string | null;
  completedTaskIds: string[];
};

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const INDUSTRY_SLUGS = new Set<string>(INDUSTRIES.map((industry) => industry.slug));
const HORIZON_IDS = new Set<string>(HORIZONS.map((horizon) => horizon.id));
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
const MAX_ACTIVITY_DAYS = 365;

/** Type guard for valid Path industry slugs. */
export function isValidIndustrySlug(value: unknown): value is IndustrySlug {
  return typeof value === "string" && INDUSTRY_SLUGS.has(value);
}

/** Type guard for valid study horizons. */
export function isValidStudyHorizon(value: unknown): value is StudyHorizon {
  return typeof value === "string" && HORIZON_IDS.has(value);
}

/** Validates a calendar date in strict `YYYY-MM-DD` format (rejects e.g. `2026-02-30`). */
export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function isoToUtcMs(iso: string): number | null {
  if (!isValidIsoDate(iso)) return null;
  const [yearStr, monthStr, dayStr] = iso.split("-");
  return Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr));
}

function utcMsToIso(ms: number): string {
  const date = new Date(ms);
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Formats a Date object as local calendar `YYYY-MM-DD`. */
export function toLocalIsoDate(date: Date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Signed integer calendar days from `todayIso` (default local today) to `isoDate`.
 * Returns `0` for today, positive for future dates, negative for past dates, and `null` if invalid.
 */
export function daysUntilInterview(
  isoDate: string | null | undefined,
  todayIso?: string,
): number | null {
  if (!isoDate) return null;
  const targetMs = isoToUtcMs(isoDate);
  if (targetMs === null) return null;
  const baseIso = todayIso ?? toLocalIsoDate();
  const baseMs = isoToUtcMs(baseIso);
  if (baseMs === null) return null;
  return Math.round((targetMs - baseMs) / MS_PER_DAY);
}

type IndustryNuance = {
  simulatorTitle: string;
  simulatorDetail: string;
  gymTitle: string;
  gymDetail: string;
  questionsDetail: string;
  aiDetail: string;
};

const INDUSTRY_NUANCES: Record<IndustrySlug, IndustryNuance> = {
  consultoria: {
    simulatorTitle: "Resuelve el caso práctico guiado",
    simulatorDetail: "Practica una estimación de mercado paso a paso con estructura MECE.",
    gymTitle: "Entrena cálculo mental y lectura de gráficos",
    gymDetail:
      "Haz una ronda de márgenes y breakeven y lee dos gráficos ejecutivos sin calculadora.",
    questionsDetail: "Ensaya casos, encaje personal y motivación con la rúbrica de consultoría.",
    aiDetail: "Simula una entrevista completa con tu clave local para pulir la síntesis final.",
  },
  "inteligencia-artificial": {
    simulatorTitle: "Completa el diseño guiado de sistema ML o LLM",
    simulatorDetail:
      "Recorre datos, evaluación, latencia y modos de fallo en el ejercicio del sector.",
    gymTitle: "Entrena lectura rápida de gráficos y métricas",
    gymDetail:
      "Practica interpretación de tablas de rendimiento y órdenes de magnitud en el gimnasio.",
    questionsDetail:
      "Repasa preguntas técnicas de ML, evaluación y arquitectura para puestos junior.",
    aiDetail: "Haz un simulacro de entrevista técnica usando tu propia clave en el navegador.",
  },
  "data-science": {
    simulatorTitle: "Completa el ejercicio guiado de SQL y test A/B",
    simulatorDetail:
      "Trabaja hipótesis, métricas de producto y lectura de experimentos paso a paso.",
    gymTitle: "Entrena interpretación de gráficos y porcentajes",
    gymDetail: "Afina lectura de tablas de negocio y cálculo rápido de variaciones en el gimnasio.",
    questionsDetail: "Practica preguntas de estadística aplicada, producto y SQL con rúbrica.",
    aiDetail: "Simula una ronda técnica y de negocio con tu propia clave de IA.",
  },
  "private-equity": {
    simulatorTitle: "Resuelve el mini-caso guiado de LBO",
    simulatorDetail:
      "Identifica las palancas de retorno, apalancamiento y salida sin salir de la guía.",
    gymTitle: "Entrena cálculo mental financiero y gráficos",
    gymDetail: "Practica márgenes, crecimiento compuesto y tablas financieras bajo reloj.",
    questionsDetail: "Repasa preguntas de inversión, tesis de compra y modelización.",
    aiDetail: "Haz un simulacro de entrevista técnica y de inversión con tu propia clave.",
  },
  "banca-de-inversion": {
    simulatorTitle: "Completa la lectura de resultados y valoración",
    simulatorDetail: "Recorre múltiplos, cuenta de resultados y fundamentos de DCF paso a paso.",
    gymTitle: "Entrena cálculo rápido de márgenes y múltiplos",
    gymDetail: "Haz un sprint de cálculo mental y practica lectura ejecutiva de tablas.",
    questionsDetail: "Ensaya preguntas técnicas de contabilidad, valoración y motivación.",
    aiDetail: "Simula una entrevista de banca de inversión por escrito con tu propia clave.",
  },
  "big-law": {
    simulatorTitle: "Completa el análisis guiado de cláusula mercantil",
    simulatorDetail: "Estructura riesgos, argumentos y recomendación como en una prueba escrita.",
    gymTitle: "Practica lectura analítica de datos y tablas",
    gymDetail: "Ejercita síntesis rápida de información económica y cifras en el gimnasio.",
    questionsDetail:
      "Ensaya preguntas de motivación jurídica, actualidad y entrevistas con socios.",
    aiDetail: "Haz un simulacro de entrevista de despacho con tu propia clave local.",
  },
  emprendimiento: {
    simulatorTitle: "Resuelve el caso guiado de unit economics",
    simulatorDetail: "Calcula LTV/CAC, payback, runway y cap table paso a paso.",
    gymTitle: "Entrena cálculo de márgenes, breakeven y gráficos",
    gymDetail: "Afina agilidad con métricas de crecimiento y tablas de negocio en el gimnasio.",
    questionsDetail: "Practica preguntas de fit, autonomía y criterio de producto para startups.",
    aiDetail: "Simula una conversación de encaje y resolución de problemas con tu clave.",
  },
};

function makeTask(
  industry: IndustrySlug,
  key: string,
  title: string,
  detail: string,
  href: string,
  kind: StudyTaskKind,
): StudyPlanTask {
  return { id: `${industry}:${key}`, title, detail, href, kind };
}

/**
 * Deterministically builds a phased study plan for an industry and preparation horizon.
 * Every task `href` resolves to a real Path route.
 */
export function generateStudyPlan(industry: IndustrySlug, horizon: StudyHorizon): StudyPlanPhase[] {
  const info = getIndustry(industry);
  const industryName = info?.title ?? industry;
  const nuance = INDUSTRY_NUANCES[industry];

  const tComoFunciona = makeTask(
    industry,
    "como-funciona",
    `Lee «Cómo funciona» de ${industryName}`,
    "Entiende el modelo de negocio, los equipos y cómo se organiza el trabajo.",
    pageHref(industry, "como-funciona"),
    "guia",
  );
  const tSubsectores = makeTask(
    industry,
    "subsectores",
    "Distingue subsectores y roles",
    "Ubica qué equipos existen y en cuál encaja mejor tu perfil.",
    pageHref(industry, "subsectores"),
    "guia",
  );
  const tElTrabajo = makeTask(
    industry,
    "el-trabajo",
    "Revisa cómo es el día a día",
    "Contrasta ritmo, tareas habituales y habilidades que se usan de verdad.",
    pageHref(industry, "el-trabajo"),
    "guia",
  );
  const tPerfiles = makeTask(
    industry,
    "perfiles",
    "Comprueba perfiles y grados habituales",
    "Revisa qué buscan en candidatos junior y cómo compensar lo que te falte.",
    pageHref(industry, "perfiles"),
    "guia",
  );
  const tEmpresas = makeTask(
    industry,
    "empresas",
    "Mapea las empresas que contratan en España",
    "Haz una lista corta de programas de entrada y oficinas donde aplicar.",
    pageHref(industry, "empresas"),
    "guia",
  );
  const tSueldos = makeTask(
    industry,
    "sueldos",
    "Consulta los rangos salariales citados",
    "Ten referencias reales con año y fuente antes de comparar ofertas.",
    pageHref(industry, "sueldos"),
    "guia",
  );
  const tProceso = makeTask(
    industry,
    "proceso",
    "Revisa las fases del proceso de selección",
    "Anota el orden de pruebas, fechas habituales y qué evalúa cada ronda.",
    pageHref(industry, "proceso"),
    "guia",
  );
  const tPersonas = makeTask(
    industry,
    "personas",
    "Prepara dos mensajes de networking",
    "Usa la plantilla del capítulo para hablar con alguien que ya trabaje en el sector.",
    pageHref(industry, "personas"),
    "guia",
  );
  const tSimulador = makeTask(
    industry,
    "simulador",
    nuance.simulatorTitle,
    nuance.simulatorDetail,
    pageHref(industry, "ejercicio"),
    "simulador",
  );
  const tGimnasio = makeTask(
    industry,
    "gimnasio",
    nuance.gymTitle,
    nuance.gymDetail,
    "/preparacion/ejercicios",
    "gimnasio",
  );
  const tPreguntas = makeTask(
    industry,
    "preguntas",
    `Ensaya preguntas de ${industryName}`,
    nuance.questionsDetail,
    `/preparacion/preguntas?industria=${industry}`,
    "preguntas",
  );
  const tCv = makeTask(
    industry,
    "cv",
    "Ajusta tu CV al estándar del sector",
    "Revisa formato, logros cuantificados y carta antes de enviar la solicitud.",
    "/preparacion/cv",
    "cv",
  );
  const tEncaje = makeTask(
    industry,
    "encaje",
    "Comprueba el encaje de tu perfil",
    "Contrasta tu CV frente a las señales clave del sector sin salir del navegador.",
    "/encaje",
    "aplicacion",
  );
  const tCalendario = makeTask(
    industry,
    "calendario",
    "Anota las ventanas del calendario",
    "Identifica cuándo abren las prácticas y programas de graduados.",
    "/calendario",
    "aplicacion",
  );
  const tOfertas = makeTask(
    industry,
    "ofertas",
    "Revisa ofertas abiertas de fuentes oficiales",
    "Guarda las convocatorias activas que encajen con tu disponibilidad.",
    "/ofertas",
    "aplicacion",
  );
  const tPracticaIa = makeTask(
    industry,
    "practica-ia",
    "Haz un simulacro completo con IA (opcional)",
    nuance.aiDetail,
    `/preparacion/practica-ia?industria=${industry}`,
    "preguntas",
  );

  if (horizon === "1-semana") {
    return [
      {
        id: "sprint-foco",
        title: "Días 1 y 2: proceso y ejercicio principal",
        window: "Días 1 y 2",
        tasks: [tProceso, tSimulador],
      },
      {
        id: "sprint-practica",
        title: "Días 3 a 5: agilidad y preguntas tipo",
        window: "Días 3 a 5",
        tasks: [tGimnasio, tPreguntas],
      },
      {
        id: "sprint-cierre",
        title: "Días 6 y 7: simulacro y últimos ajustes",
        window: "Días 6 y 7",
        tasks: [tCv, tPracticaIa],
      },
    ];
  }

  if (horizon === "2-semanas") {
    return [
      {
        id: "w1-contexto",
        title: "Días 1 a 4: entender el sector y el proceso",
        window: "Semana 1 (inicio)",
        tasks: [tComoFunciona, tSubsectores, tProceso],
      },
      {
        id: "w1-ejercicio",
        title: "Días 5 a 8: ejercicio guiado y gimnasio",
        window: "Semana 1 (cierre)",
        tasks: [tSimulador, tGimnasio, tCv],
      },
      {
        id: "w2-ensayo",
        title: "Días 9 a 14: banco de preguntas y simulacro",
        window: "Semana 2",
        tasks: [tPreguntas, tEmpresas, tPracticaIa],
      },
    ];
  }

  if (horizon === "1-mes") {
    return [
      {
        id: "m-semana-1",
        title: "Semana 1: fundamentos del sector",
        window: "Semana 1",
        tasks: [tComoFunciona, tSubsectores, tElTrabajo, tPerfiles],
      },
      {
        id: "m-semana-2",
        title: "Semana 2: CV, empresas y calendario",
        window: "Semana 2",
        tasks: [tEmpresas, tCv, tEncaje, tCalendario],
      },
      {
        id: "m-semana-3",
        title: "Semana 3: ejercicio guiado y gimnasio",
        window: "Semana 3",
        tasks: [tProceso, tSimulador, tGimnasio],
      },
      {
        id: "m-semana-4",
        title: "Semana 4: entrevistas, networking y candidaturas",
        window: "Semana 4",
        tasks: [tPreguntas, tPersonas, tPracticaIa, tOfertas],
      },
    ];
  }

  // "explorar"
  return [
    {
      id: "exp-panorama",
      title: "Paso 1: panorama real del sector",
      window: "A tu ritmo",
      tasks: [tComoFunciona, tElTrabajo, tSueldos],
    },
    {
      id: "exp-encaje",
      title: "Paso 2: prueba si encaja contigo",
      window: "Cuando te apetezca",
      tasks: [tPerfiles, tSimulador, tEncaje],
    },
    {
      id: "exp-siguiente",
      title: "Paso 3: mapa de entradas y fechas",
      window: "Antes de aplicar",
      tasks: [tEmpresas, tCalendario, tOfertas],
    },
  ];
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Dispatches the local study change event so sibling components re-sync immediately. */
export function dispatchStudyChange(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(STUDY_SYNC_EVENT));
  } catch {
    // Ignore environments without CustomEvent support.
  }
}

function sanitizeCompletedTaskIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim().length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

/** Parses raw JSON into a sanitized `StudyPlanState`, or `null` when missing/invalid. */
export function parseStudyPlan(raw: string | null | undefined): StudyPlanState | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const record = parsed as Record<string, unknown>;
    if (!isValidIndustrySlug(record.industry)) return null;
    if (!isValidStudyHorizon(record.horizon)) return null;
    const interviewDate = isValidIsoDate(record.interviewDate) ? record.interviewDate : null;
    const completedTaskIds = sanitizeCompletedTaskIds(record.completedTaskIds);
    return {
      industry: record.industry,
      horizon: record.horizon,
      interviewDate,
      completedTaskIds,
    };
  } catch {
    return null;
  }
}

/** Loads the saved study plan from `localStorage` (or an injected storage). */
export function loadStudyPlan(storage?: StorageLike): StudyPlanState | null {
  const store = storage ?? getBrowserStorage();
  if (!store) return null;
  try {
    return parseStudyPlan(store.getItem(STUDY_PLAN_KEY));
  } catch {
    return null;
  }
}

/** Sanitizes and persists a study plan, broadcasting `STUDY_SYNC_EVENT`. */
export function saveStudyPlan(plan: StudyPlanState, storage?: StorageLike): StudyPlanState {
  const clean: StudyPlanState = {
    industry: isValidIndustrySlug(plan.industry) ? plan.industry : "consultoria",
    horizon: isValidStudyHorizon(plan.horizon) ? plan.horizon : "2-semanas",
    interviewDate: isValidIsoDate(plan.interviewDate) ? plan.interviewDate : null,
    completedTaskIds: sanitizeCompletedTaskIds(plan.completedTaskIds),
  };
  const store = storage ?? getBrowserStorage();
  if (store) {
    try {
      store.setItem(STUDY_PLAN_KEY, JSON.stringify(clean));
    } catch {
      // Private browsing or quota exceeded: degrade silently.
    }
  }
  if (!storage) dispatchStudyChange();
  return clean;
}

/**
 * Toggles completion of a plan task by ID. Creates a default plan if none was saved yet.
 * Records today's study activity when checking a task off.
 */
export function togglePlanTask(
  taskId: string,
  fallback?: { industry?: IndustrySlug; horizon?: StudyHorizon; interviewDate?: string | null },
  storage?: StorageLike,
): StudyPlanState {
  const existing = loadStudyPlan(storage);
  const base: StudyPlanState = existing ?? {
    industry: fallback?.industry ?? "consultoria",
    horizon: fallback?.horizon ?? "2-semanas",
    interviewDate: isValidIsoDate(fallback?.interviewDate) ? fallback.interviewDate : null,
    completedTaskIds: [],
  };

  if (!taskId || typeof taskId !== "string") {
    return saveStudyPlan(base, storage);
  }

  const alreadyDone = base.completedTaskIds.includes(taskId);
  const completedTaskIds = alreadyDone
    ? base.completedTaskIds.filter((id) => id !== taskId)
    : [...base.completedTaskIds, taskId];

  const saved = saveStudyPlan({ ...base, completedTaskIds }, storage);
  if (!alreadyDone) {
    recordStudyActivity(undefined, storage);
  }
  return saved;
}

/** Parses raw JSON into a sorted, deduplicated list of valid `YYYY-MM-DD` activity dates. */
export function parseStudyActivity(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique = new Set<string>();
    for (const item of parsed) {
      if (isValidIsoDate(item)) unique.add(item);
    }
    return [...unique].sort();
  } catch {
    return [];
  }
}

/**
 * Records a study activity day (`todayIso` or local today) into `path:study-activity.v1`.
 * Keeps dates sorted, unique, and capped at the most recent 365 days.
 */
export function recordStudyActivity(todayIso?: string, storage?: StorageLike): string[] {
  const day = todayIso && isValidIsoDate(todayIso) ? todayIso : toLocalIsoDate();
  const store = storage ?? getBrowserStorage();
  if (!store) return [day];

  let existing: string[] = [];
  try {
    existing = parseStudyActivity(store.getItem(STUDY_ACTIVITY_KEY));
  } catch {
    existing = [];
  }

  if (existing.includes(day)) return existing;
  const updated = [...existing, day].sort().slice(-MAX_ACTIVITY_DAYS);
  try {
    store.setItem(STUDY_ACTIVITY_KEY, JSON.stringify(updated));
  } catch {
    // Private browsing or quota exceeded: degrade silently.
  }
  if (!storage) dispatchStudyChange();
  return updated;
}

/**
 * Computes the active daily study streak ending on `todayIso` (or `todayIso - 1` if today
 * has not been logged yet so an active streak does not vanish at midnight).
 */
export function computeStudyStreak(dates: readonly string[], todayIso?: string): number {
  const baseIso = todayIso ?? toLocalIsoDate();
  const baseMs = isoToUtcMs(baseIso);
  if (baseMs === null) return 0;

  const valid = new Set<string>();
  for (const item of dates) {
    if (isValidIsoDate(item) && item <= baseIso) {
      valid.add(item);
    }
  }
  if (valid.size === 0) return 0;

  let cursorMs = baseMs;
  if (!valid.has(baseIso)) {
    const yesterdayMs = baseMs - MS_PER_DAY;
    if (!valid.has(utcMsToIso(yesterdayMs))) return 0;
    cursorMs = yesterdayMs;
  }

  let streak = 0;
  while (valid.has(utcMsToIso(cursorMs))) {
    streak += 1;
    cursorMs -= MS_PER_DAY;
  }
  return streak;
}

/** Counts distinct active study days in the inclusive 7-day window ending on `todayIso`. */
export function activeDaysLast7(dates: readonly string[], todayIso?: string): number {
  const baseIso = todayIso ?? toLocalIsoDate();
  const baseMs = isoToUtcMs(baseIso);
  if (baseMs === null) return 0;

  const startMs = baseMs - 6 * MS_PER_DAY;
  const seen = new Set<string>();
  for (const item of dates) {
    const ms = isoToUtcMs(item);
    if (ms !== null && ms >= startMs && ms <= baseMs) {
      seen.add(item);
    }
  }
  return seen.size;
}

/**
 * Subscribes to same-tab custom events across all Path study tools and cross-tab `storage` events.
 * Safe during SSR (returns a no-op cleanup).
 */
export function subscribeStudyStorage(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onEvent = () => listener();
  window.addEventListener("storage", onEvent);
  for (const eventName of STUDY_WATCHED_EVENTS) {
    window.addEventListener(eventName, onEvent);
  }

  return () => {
    window.removeEventListener("storage", onEvent);
    for (const eventName of STUDY_WATCHED_EVENTS) {
      window.removeEventListener(eventName, onEvent);
    }
  };
}
