/**
 * Local-only interview sprint planner and daily study activity tracker.
 *
 * Pure TypeScript, zero network calls, zero third-party dependencies.
 * All storage access is SSR-safe, private-browsing safe, and resilient to corrupted JSON.
 */

import {
  activeDaysLast7,
  computeStudyStreak,
  dispatchStudyChange,
  getBrowserStorage,
  isoToUtcMs,
  isValidIsoDate,
  parseStudyActivity,
  recordStudyActivity,
  STUDY_ACTIVITY_KEY,
  STUDY_WATCHED_EVENTS,
  subscribeStudyStorage,
  toLocalIsoDate,
  type StorageLike,
} from "./activity";
import {
  getIndustryMeta,
  INDUSTRY_META,
  pageHref,
  type IndustrySlug,
} from "../../../content/catalog-meta";

export {
  activeDaysLast7,
  computeStudyStreak,
  isValidIsoDate,
  parseStudyActivity,
  recordStudyActivity,
  STUDY_ACTIVITY_KEY,
  STUDY_WATCHED_EVENTS,
  subscribeStudyStorage,
  toLocalIsoDate,
  type StorageLike,
};

export const STUDY_PLAN_KEY = "path:study-plan.v1";

export type StudyHorizon = "1-semana" | "2-semanas" | "1-mes" | "explorar";

type HorizonOption = {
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

type StudyTaskKind = "guia" | "simulador" | "gimnasio" | "preguntas" | "cv" | "aplicacion";

export const TASK_KIND_LABELS: Record<StudyTaskKind, string> = {
  guia: "Guía",
  simulador: "Simulador",
  gimnasio: "Gimnasio",
  preguntas: "Preguntas",
  cv: "CV",
  aplicacion: "Aplicación",
};

type StudyPlanTask = {
  id: string;
  title: string;
  detail: string;
  href: string;
  kind: StudyTaskKind;
};

type StudyPlanPhase = {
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

const INDUSTRY_SLUGS = new Set<string>(INDUSTRY_META.map((industry) => industry.slug));
const HORIZON_IDS = new Set<string>(HORIZONS.map((horizon) => horizon.id));
const MS_PER_DAY = 86_400_000;

/** Type guard for valid Path industry slugs. */
export function isValidIndustrySlug(value: unknown): value is IndustrySlug {
  return typeof value === "string" && INDUSTRY_SLUGS.has(value);
}

/** Type guard for valid study horizons. */
export function isValidStudyHorizon(value: unknown): value is StudyHorizon {
  return typeof value === "string" && HORIZON_IDS.has(value);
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
    gymDetail: "Haz un contrarreloj de cálculo mental y practica lectura ejecutiva de tablas.",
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
  const info = getIndustryMeta(industry);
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

export type PlanAutoSyncProgress = {
  readChaptersByIndustry: Partial<Record<IndustrySlug, readonly string[]>>;
  completedSimulators: readonly IndustrySlug[];
  hasGymPractice: boolean;
  questionsPracticed: number;
  aiPracticeSessions: number;
};

/**
 * Derives sprint plan task IDs that are already satisfied by aggregated local study progress
 * (chapters read, industry simulator done, gym practice logged, question bank & AI sessions).
 * Manual-only tasks (`cv`, `encaje`, `calendario`, `ofertas`) are never auto-completed.
 */
export function deriveAutoCompletedTaskIds(
  industry: IndustrySlug,
  horizon: StudyHorizon,
  progress: PlanAutoSyncProgress,
): string[] {
  const phases = generateStudyPlan(industry, horizon);
  const readSet = new Set(progress.readChaptersByIndustry[industry] ?? []);
  const simulatorDone = progress.completedSimulators.includes(industry);
  const prefix = `${industry}:`;
  const autoIds: string[] = [];

  for (const phase of phases) {
    for (const task of phase.tasks) {
      if (!task.id.startsWith(prefix)) continue;
      const key = task.id.slice(prefix.length);

      if (task.kind === "guia") {
        if (readSet.has(key)) autoIds.push(task.id);
      } else if (task.kind === "simulador") {
        if (simulatorDone) autoIds.push(task.id);
      } else if (task.kind === "gimnasio") {
        if (progress.hasGymPractice) autoIds.push(task.id);
      } else if (key === "preguntas") {
        if (progress.questionsPracticed > 0) autoIds.push(task.id);
      } else if (key === "practica-ia") {
        if (progress.aiPracticeSessions > 0) autoIds.push(task.id);
      }
    }
  }

  return autoIds;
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
