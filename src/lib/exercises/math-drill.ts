/**
 * Deterministic mental-math drill engine for Spanish consulting and finance interviews.
 * Pure TypeScript, zero runtime dependencies, zero network calls.
 */

export type DrillCategory = "margenes" | "crecimiento" | "breakeven" | "estimacion";
export type DrillMode = "mixto" | DrillCategory;
export type DrillDifficulty = "base" | "entrevista" | "experto";

export const MATH_DRILL_KEY = "path:math-drill.v1";

export const DIFFICULTY_OPTIONS: readonly { id: DrillDifficulty; label: string }[] = [
  { id: "base", label: "Base" },
  { id: "entrevista", label: "Entrevista" },
  { id: "experto", label: "Experto" },
];

export const MAX_QUESTION_ELAPSED_MS = 120_000;

export type MathCategoryStats = {
  attempted: number;
  correct: number;
  totalMs: number;
};

export type MathDrillByCategory = Partial<Record<DrillCategory, MathCategoryStats>>;

export type MathDrillRecord = {
  bestStreak: number;
  bestSprintScore: number;
  totalAttempted: number;
  totalCorrect: number;
  byCategory?: MathDrillByCategory;
};

export const EMPTY_MATH_DRILL_RECORD: MathDrillRecord = {
  bestStreak: 0,
  bestSprintScore: 0,
  totalAttempted: 0,
  totalCorrect: 0,
};

function cleanNonNegInt(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export function isDrillCategory(value: unknown): value is DrillCategory {
  return (
    value === "margenes" ||
    value === "crecimiento" ||
    value === "breakeven" ||
    value === "estimacion"
  );
}

/** Clamps a single question duration to [0, MAX_QUESTION_ELAPSED_MS] so idle tabs do not skew averages. */
export function clampQuestionElapsedMs(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.min(MAX_QUESTION_ELAPSED_MS, Math.round(ms));
}

function sanitizeByCategory(raw: unknown): MathDrillByCategory | undefined {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return undefined;
  }
  const source = raw as Record<string, unknown>;
  const clean: MathDrillByCategory = {};
  let hasEntry = false;

  for (const cat of ALL_CATEGORIES) {
    if (!Object.prototype.hasOwnProperty.call(source, cat)) continue;
    const entry = source[cat];
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
    const entryObj = entry as Record<string, unknown>;
    const attempted = cleanNonNegInt(entryObj.attempted);
    const correct = Math.min(attempted, cleanNonNegInt(entryObj.correct));
    const totalMs = cleanNonNegInt(entryObj.totalMs);
    if (attempted > 0) {
      clean[cat] = { attempted, correct, totalMs };
      hasEntry = true;
    }
  }

  return hasEntry ? clean : undefined;
}

/** Sanitizes persisted personal record JSON; invalid or corrupted payloads fall back to zeros. */
export function parseMathDrillRecord(raw: string | null | undefined): MathDrillRecord {
  if (!raw) return { ...EMPTY_MATH_DRILL_RECORD };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...EMPTY_MATH_DRILL_RECORD };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { ...EMPTY_MATH_DRILL_RECORD };
  }
  const obj = parsed as Record<string, unknown>;
  const totalAttempted = cleanNonNegInt(obj.totalAttempted);
  const totalCorrect = Math.min(totalAttempted, cleanNonNegInt(obj.totalCorrect));
  const byCategory = sanitizeByCategory(obj.byCategory);
  const record: MathDrillRecord = {
    bestStreak: cleanNonNegInt(obj.bestStreak),
    bestSprintScore: cleanNonNegInt(obj.bestSprintScore),
    totalAttempted,
    totalCorrect,
  };
  if (byCategory) {
    record.byCategory = byCategory;
  }
  return record;
}

/** Loads the personal record from browser localStorage (safe in SSR and private browsing). */
export function loadMathDrillRecord(): MathDrillRecord {
  if (typeof window === "undefined") return { ...EMPTY_MATH_DRILL_RECORD };
  try {
    return parseMathDrillRecord(window.localStorage.getItem(MATH_DRILL_KEY));
  } catch {
    return { ...EMPTY_MATH_DRILL_RECORD };
  }
}

/** Saves the personal record to browser localStorage (safe in SSR and private browsing). */
export function saveMathDrillRecord(record: MathDrillRecord): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(MATH_DRILL_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export type MathDrillRecordUpdate = {
  attemptedDelta?: number;
  correctDelta?: number;
  streak?: number;
  sprintScore?: number;
  category?: DrillCategory;
  elapsedMs?: number;
};

/** Pure helper that updates personal-best metrics, cumulative totals, and optional per-category stats. */
export function updateMathDrillRecord(
  prev: MathDrillRecord,
  update: MathDrillRecordUpdate,
): MathDrillRecord {
  const attemptedDelta = Math.max(0, Math.floor(update.attemptedDelta ?? 0));
  const correctDelta = Math.min(attemptedDelta, Math.max(0, Math.floor(update.correctDelta ?? 0)));
  const totalAttempted = prev.totalAttempted + attemptedDelta;
  const totalCorrect = Math.min(totalAttempted, prev.totalCorrect + correctDelta);
  const bestStreak = Math.max(prev.bestStreak, Math.max(0, Math.floor(update.streak ?? 0)));
  const bestSprintScore = Math.max(
    prev.bestSprintScore,
    Math.max(0, Math.floor(update.sprintScore ?? 0)),
  );

  let nextByCategory: MathDrillByCategory | undefined;
  if (prev.byCategory) {
    nextByCategory = {};
    for (const cat of ALL_CATEGORIES) {
      const existing = prev.byCategory[cat];
      if (existing && existing.attempted > 0) {
        nextByCategory[cat] = { ...existing };
      }
    }
  }

  if (update.category && isDrillCategory(update.category) && attemptedDelta > 0) {
    const clampedMs = clampQuestionElapsedMs(update.elapsedMs ?? 0);
    if (!nextByCategory) {
      nextByCategory = {};
    }
    const prevCat = nextByCategory[update.category] ?? { attempted: 0, correct: 0, totalMs: 0 };
    const catAttempted = prevCat.attempted + attemptedDelta;
    const catCorrect = Math.min(catAttempted, prevCat.correct + correctDelta);
    nextByCategory[update.category] = {
      attempted: catAttempted,
      correct: catCorrect,
      totalMs: prevCat.totalMs + clampedMs,
    };
  }

  const next: MathDrillRecord = {
    bestStreak,
    bestSprintScore,
    totalAttempted,
    totalCorrect,
  };
  if (nextByCategory && Object.keys(nextByCategory).length > 0) {
    next.byCategory = nextByCategory;
  }
  return next;
}

export type SprintAttemptVerdict = "exact" | "tolerance" | "close" | "wrong" | "revealed";

export type SprintAttempt = {
  questionId: string;
  prompt: string;
  category: DrillCategory;
  categoryLabel: string;
  unit: string;
  userValue: number | null;
  exactAnswer: number;
  verdict: SprintAttemptVerdict;
  correct: boolean;
  revealed: boolean;
  shortcut: string;
  formula: string;
  elapsedMs: number;
};

export type WeakestSprintCategory = {
  category: DrillCategory;
  label: string;
  missed: number;
  total: number;
  accuracyPct: number;
};

/** Computes average response pace in seconds per question (1 decimal), or null if no attempts. */
export function computeAveragePaceSeconds(totalMs: number, count: number): number | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  if (!Number.isFinite(totalMs) || totalMs < 0) return null;
  return roundClean(totalMs / count / 1000, 1);
}

/** Formats a pace in seconds using Spanish decimal formatting (e.g. "4,2 s"). */
export function formatPaceSeconds(seconds: number): string {
  return `${formatSpanishNumber(seconds, 1)} s`;
}

/** Sorts sprint attempts with missed and revealed items first, preserving order within each group. */
export function sortSprintAttemptsForReview(attempts: readonly SprintAttempt[]): SprintAttempt[] {
  const missedOrRevealed: SprintAttempt[] = [];
  const correct: SprintAttempt[] = [];
  for (const attempt of attempts) {
    if (!attempt.correct || attempt.revealed) {
      missedOrRevealed.push(attempt);
    } else {
      correct.push(attempt);
    }
  }
  return [...missedOrRevealed, ...correct];
}

/**
 * Identifies the weakest category from a completed sprint among categories with at least one
 * missed or revealed problem. Tie-breaks by more misses, then slower average pace.
 */
export function findWeakestSprintCategory(
  attempts: readonly SprintAttempt[],
): WeakestSprintCategory | null {
  const buckets = new Map<
    DrillCategory,
    { total: number; correct: number; missed: number; totalMs: number }
  >();

  for (const attempt of attempts) {
    const entry = buckets.get(attempt.category) ?? {
      total: 0,
      correct: 0,
      missed: 0,
      totalMs: 0,
    };
    entry.total += 1;
    if (attempt.correct && !attempt.revealed) {
      entry.correct += 1;
    } else {
      entry.missed += 1;
    }
    entry.totalMs += clampQuestionElapsedMs(attempt.elapsedMs);
    buckets.set(attempt.category, entry);
  }

  let weakest: {
    category: DrillCategory;
    accuracy: number;
    missed: number;
    total: number;
    avgMs: number;
  } | null = null;

  for (const cat of ALL_CATEGORIES) {
    const stats = buckets.get(cat);
    if (!stats || stats.missed === 0) continue;
    const accuracy = stats.correct / stats.total;
    const avgMs = stats.totalMs / stats.total;
    if (
      !weakest ||
      accuracy < weakest.accuracy - 1e-9 ||
      (Math.abs(accuracy - weakest.accuracy) <= 1e-9 && stats.missed > weakest.missed) ||
      (Math.abs(accuracy - weakest.accuracy) <= 1e-9 &&
        stats.missed === weakest.missed &&
        avgMs > weakest.avgMs)
    ) {
      weakest = {
        category: cat,
        accuracy,
        missed: stats.missed,
        total: stats.total,
        avgMs,
      };
    }
  }

  if (!weakest) return null;
  return {
    category: weakest.category,
    label: CATEGORY_LABELS[weakest.category],
    missed: weakest.missed,
    total: weakest.total,
    accuracyPct: Math.round(weakest.accuracy * 100),
  };
}

/** Formats a zero-tracking plain-text summary for sharing a 60 s sprint result. */
export function formatMathSprintShareText(input: {
  correct: number;
  attempted: number;
  bestStreak: number;
  modeLabel: string;
  difficultyLabel: string;
}): string {
  const pct = input.attempted > 0 ? Math.round((input.correct / input.attempted) * 100) : 0;
  return [
    `He completado un contrarreloj de 60 s de cálculo mental en Path: ${input.correct}/${input.attempted} aciertos (${pct} %), mejor racha ${input.bestStreak} en ${input.modeLabel} (${input.difficultyLabel}).`,
    "Entrena cálculo rápido para entrevistas gratis y sin cuenta en https://pathcareers.app/preparacion/ejercicios",
  ].join("\n");
}

export const DRILL_CATEGORIES: readonly { id: DrillMode; label: string }[] = [
  { id: "mixto", label: "Mixto" },
  { id: "margenes", label: "Márgenes" },
  { id: "crecimiento", label: "Crecimiento" },
  { id: "breakeven", label: "Punto de equilibrio" },
  { id: "estimacion", label: "Estimación" },
];

export const CATEGORY_LABELS: Record<DrillCategory, string> = {
  margenes: "Márgenes",
  crecimiento: "Crecimiento",
  breakeven: "Punto de equilibrio",
  estimacion: "Estimación",
};

const ALL_CATEGORIES: readonly DrillCategory[] = [
  "margenes",
  "crecimiento",
  "breakeven",
  "estimacion",
];

export type DrillQuestion = {
  id: string;
  category: DrillCategory;
  categoryLabel: string;
  prompt: string;
  unit: string;
  exactAnswer: number;
  /** Relative tolerance ratio (e.g. 0.005 for ±0.5%, 0.02 for ±2%). */
  tolerancePct: number;
  shortcut: string;
  formula: string;
};

export type CheckResult = {
  valid: boolean;
  /** True when the answer is exact or within the question's tolerancePct. */
  correct: boolean;
  /**
   * True when the answer is not exact, yet is either within tolerancePct
   * (accepted approximation) or just outside tolerancePct (within 5%).
   */
  close: boolean;
  userValue: number | null;
  /** Non-negative relative error ratio (e.g. 0.01 = 1% off), or null if invalid. */
  diffPct: number | null;
};

/** Mulberry32 deterministic 32-bit PRNG returning values in [0, 1). */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

import { formatSpanishNumber, parseSpanishNumber, roundClean } from "./number-format";

export { formatSpanishNumber, parseSpanishNumber };

function pick<T>(rng: () => number, list: readonly T[]): T {
  const index = Math.floor(rng() * list.length);
  return list[Math.min(index, list.length - 1)]!;
}

/**
 * Evaluates a user's raw input against a DrillQuestion using exactness and tolerancePct.
 */
export function checkAnswer(question: DrillQuestion, rawInput: string): CheckResult {
  const userValue = parseSpanishNumber(rawInput);
  if (userValue === null) {
    return { valid: false, correct: false, close: false, userValue: null, diffPct: null };
  }

  const absExact = Math.abs(question.exactAnswer);
  const diffPct =
    absExact === 0 ? Math.abs(userValue) : Math.abs(userValue - question.exactAnswer) / absExact;

  const isExact = diffPct <= 1e-6;
  const withinTolerance = diffPct <= question.tolerancePct + 1e-9;
  const nearMissLimit = Math.max(question.tolerancePct * 2.5, 0.05);
  const close = !isExact && diffPct <= nearMissLimit + 1e-9;

  return {
    valid: true,
    correct: withinTolerance,
    close,
    userValue,
    diffPct: roundClean(diffPct, 6),
  };
}

/* ---------------------------------------------------------------- generators */

const COMPANIES = [
  "Una cadena española de restauración",
  "Una firma industrial de Valencia",
  "Un operador logístico en Madrid",
  "Una empresa de software B2B",
  "Un distribuidor farmacéutico",
  "Una cadena regional de supermercados",
] as const;

function genMargenes(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 4);
  const company = pick(rng, COMPANIES);

  if (variant === 0) {
    type EbitdaCase = {
      margin: number;
      revs: readonly number[];
      shortcut: (rev: number, ans: number) => string;
    };
    const cases: readonly EbitdaCase[] = [
      {
        margin: 15,
        revs: [24, 32, 40, 48, 60, 80, 120, 160],
        shortcut: (rev, ans) =>
          `15 % = 10 % + la mitad de ese 10 %: ${formatSpanishNumber(rev * 0.1)} + ${formatSpanishNumber(rev * 0.05)} = ${formatSpanishNumber(ans)} M€`,
      },
      {
        margin: 25,
        revs: [36, 44, 52, 64, 72, 84, 120, 140],
        shortcut: (rev, ans) =>
          `25 % equivale a dividir entre 4: ${formatSpanishNumber(rev)} / 4 = ${formatSpanishNumber(ans)} M€`,
      },
      {
        margin: 12,
        revs: [50, 75, 80, 100, 120, 150, 200],
        shortcut: (rev, ans) =>
          `12 % = 10 % + 2 %: ${formatSpanishNumber(rev * 0.1)} + ${formatSpanishNumber(rev * 0.02)} = ${formatSpanishNumber(ans)} M€`,
      },
      {
        margin: 18,
        revs: [50, 80, 100, 120, 150, 200],
        shortcut: (rev, ans) =>
          `18 % = 20 % menos 2 %: ${formatSpanishNumber(rev * 0.2)} - ${formatSpanishNumber(rev * 0.02)} = ${formatSpanishNumber(ans)} M€`,
      },
      {
        margin: 35,
        revs: [40, 60, 80, 120, 140, 200],
        shortcut: (rev, ans) =>
          `35 % = 30 % + 5 %: ${formatSpanishNumber(rev * 0.3)} + ${formatSpanishNumber(rev * 0.05)} = ${formatSpanishNumber(ans)} M€`,
      },
      {
        margin: 12.5,
        revs: [48, 64, 80, 96, 120, 160],
        shortcut: (rev, ans) =>
          `12,5 % es 1/8: divide ${formatSpanishNumber(rev)} entre 8 (tres mitades seguidas) = ${formatSpanishNumber(ans)} M€`,
      },
    ];
    const picked = pick(rng, cases);
    const rev = pick(rng, picked.revs);
    const exactAnswer = roundClean((rev * picked.margin) / 100, 2);
    return {
      id: `margenes-ebitda-${rev}-${picked.margin}`,
      category: "margenes",
      categoryLabel: CATEGORY_LABELS.margenes,
      prompt: `${company} factura ${formatSpanishNumber(rev)} M€ al año con un margen EBITDA del ${formatSpanishNumber(picked.margin)} %. ¿Cuál es su EBITDA anual?`,
      unit: "M€",
      exactAnswer,
      tolerancePct: 0.005,
      shortcut: picked.shortcut(rev, exactAnswer),
      formula: `EBITDA = ${formatSpanishNumber(rev)} M€ × ${formatSpanishNumber(picked.margin)} % = ${formatSpanishNumber(exactAnswer)} M€`,
    };
  }

  if (variant === 1) {
    const pairs: readonly [number, number][] = [
      [40, 15],
      [40, 25],
      [50, 12],
      [50, 18],
      [60, 15],
      [60, 25],
      [80, 15],
      [80, 20],
      [80, 25],
      [120, 15],
      [120, 25],
      [150, 12],
      [160, 15],
      [200, 14],
      [250, 12],
    ];
    const [base, pct] = pick(rng, pairs);
    const delta = roundClean((base * pct) / 100, 2);
    const next = roundClean(base + delta, 2);
    const tenPct = roundClean(base / 10, 2);
    return {
      id: `margenes-growth-${base}-${pct}`,
      category: "margenes",
      categoryLabel: CATEGORY_LABELS.margenes,
      prompt: `${company} pasó de facturar ${formatSpanishNumber(base)} M€ a ${formatSpanishNumber(next)} M€ en un año. ¿Qué porcentaje crecieron sus ingresos?`,
      unit: "%",
      exactAnswer: pct,
      tolerancePct: 0.005,
      shortcut: `La subida es ${formatSpanishNumber(next)} - ${formatSpanishNumber(base)} = ${formatSpanishNumber(delta)} M€. Como el 10 % de ${formatSpanishNumber(base)} es ${formatSpanishNumber(tenPct)} M€, ${formatSpanishNumber(delta)} M€ equivale al ${formatSpanishNumber(pct)} %.`,
      formula: `(${formatSpanishNumber(next)} - ${formatSpanishNumber(base)}) / ${formatSpanishNumber(base)} = ${formatSpanishNumber(pct)} %`,
    };
  }

  if (variant === 2) {
    const pairs: readonly [number, number][] = [
      [40, 35],
      [50, 36],
      [60, 35],
      [60, 45],
      [80, 25],
      [80, 35],
      [80, 40],
      [120, 30],
      [120, 35],
      [150, 40],
      [200, 32],
      [250, 28],
    ];
    const [rev, marginPct] = pick(rng, pairs);
    const gross = roundClean((rev * marginPct) / 100, 2);
    const cogs = roundClean(rev - gross, 2);
    const tenPct = roundClean(rev / 10, 2);
    return {
      id: `margenes-bruto-${rev}-${marginPct}`,
      category: "margenes",
      categoryLabel: CATEGORY_LABELS.margenes,
      prompt: `${company} factura ${formatSpanishNumber(rev)} M€ al año y tiene costes directos de ${formatSpanishNumber(cogs)} M€. ¿Cuál es su margen bruto en porcentaje?`,
      unit: "%",
      exactAnswer: marginPct,
      tolerancePct: 0.005,
      shortcut: `Beneficio bruto = ${formatSpanishNumber(rev)} - ${formatSpanishNumber(cogs)} = ${formatSpanishNumber(gross)} M€. Como el 10 % de ${formatSpanishNumber(rev)} es ${formatSpanishNumber(tenPct)}, ${formatSpanishNumber(gross)} / ${formatSpanishNumber(rev)} = ${formatSpanishNumber(marginPct)} %.`,
      formula: `(${formatSpanishNumber(rev)} - ${formatSpanishNumber(cogs)}) / ${formatSpanishNumber(rev)} = ${formatSpanishNumber(marginPct)} %`,
    };
  }

  // Variant 3: Reverse revenue from EBITDA and margin %
  type ReverseCase = {
    ebitda: number;
    margin: number;
    rev: number;
    shortcut: string;
  };
  const reverseCases: readonly ReverseCase[] = [
    {
      ebitda: 9,
      margin: 15,
      rev: 60,
      shortcut: "Divide 9 entre 3 para obtener el 5 % (3 M€) y multiplica por 20: 3 × 20 = 60 M€.",
    },
    {
      ebitda: 12,
      margin: 15,
      rev: 80,
      shortcut: "Divide 12 entre 3 para obtener el 5 % (4 M€) y multiplica por 20: 4 × 20 = 80 M€.",
    },
    {
      ebitda: 18,
      margin: 15,
      rev: 120,
      shortcut:
        "Divide 18 entre 3 para obtener el 5 % (6 M€) y multiplica por 20: 6 × 20 = 120 M€.",
    },
    {
      ebitda: 24,
      margin: 15,
      rev: 160,
      shortcut:
        "Divide 24 entre 3 para obtener el 5 % (8 M€) y multiplica por 20: 8 × 20 = 160 M€.",
    },
    {
      ebitda: 13,
      margin: 20,
      rev: 65,
      shortcut: "Un 20 % es 1/5 de la facturación: multiplica 13 por 5 = 65 M€.",
    },
    {
      ebitda: 17,
      margin: 20,
      rev: 85,
      shortcut: "Un 20 % es 1/5 de la facturación: multiplica 17 por 5 = 85 M€.",
    },
    {
      ebitda: 14,
      margin: 25,
      rev: 56,
      shortcut: "Un 25 % es 1/4 de la facturación: multiplica 14 por 4 = 56 M€.",
    },
    {
      ebitda: 23,
      margin: 25,
      rev: 92,
      shortcut: "Un 25 % es 1/4 de la facturación: multiplica 23 por 4 = 92 M€.",
    },
    {
      ebitda: 9,
      margin: 12.5,
      rev: 72,
      shortcut: "Un 12,5 % es 1/8 de la facturación: multiplica 9 por 8 = 72 M€.",
    },
    {
      ebitda: 15,
      margin: 12.5,
      rev: 120,
      shortcut: "Un 12,5 % es 1/8 de la facturación: multiplica 15 por 8 = 120 M€.",
    },
  ];
  const picked = pick(rng, reverseCases);
  return {
    id: `margenes-reverse-${picked.ebitda}-${picked.margin}`,
    category: "margenes",
    categoryLabel: CATEGORY_LABELS.margenes,
    prompt: `Un equipo analiza una compañía con un EBITDA de ${formatSpanishNumber(picked.ebitda)} M€ y un margen EBITDA del ${formatSpanishNumber(picked.margin)} %. ¿Cuál es su facturación anual?`,
    unit: "M€",
    exactAnswer: picked.rev,
    tolerancePct: 0.005,
    shortcut: picked.shortcut,
    formula: `Facturación = ${formatSpanishNumber(picked.ebitda)} M€ / ${formatSpanishNumber(picked.margin)} % = ${formatSpanishNumber(picked.rev)} M€`,
  };
}

function genCrecimiento(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 4);

  if (variant === 0) {
    // Rule of 72 doubling time (forward or reverse)
    const forward = rng() < 0.65;
    if (forward) {
      const rates = [4, 6, 8, 9, 12] as const;
      const rate = pick(rng, rates);
      const years = 72 / rate;
      return {
        id: `crecimiento-regla72-fwd-${rate}`,
        category: "crecimiento",
        categoryLabel: CATEGORY_LABELS.crecimiento,
        prompt: `Un mercado crece a un ritmo compuesto del ${formatSpanishNumber(rate)} % anual. Con la regla del 72, ¿en cuántos años aproximadamente duplicará su tamaño?`,
        unit: "años",
        exactAnswer: years,
        tolerancePct: 0.02,
        shortcut: `Regla del 72: divide 72 entre la tasa anual (${formatSpanishNumber(rate)}): 72 / ${formatSpanishNumber(rate)} = ${formatSpanishNumber(years)} años.`,
        formula: `Años ≈ 72 / ${formatSpanishNumber(rate)} = ${formatSpanishNumber(years)} años`,
      };
    }
    const yearsList = [4, 6, 8, 9, 12] as const;
    const years = pick(rng, yearsList);
    const rate = 72 / years;
    return {
      id: `crecimiento-regla72-rev-${years}`,
      category: "crecimiento",
      categoryLabel: CATEGORY_LABELS.crecimiento,
      prompt: `Un fondo quiere duplicar el EBITDA de una participada en ${formatSpanishNumber(years)} años. Según la regla del 72, ¿qué crecimiento anual compuesto necesita?`,
      unit: "%",
      exactAnswer: rate,
      tolerancePct: 0.02,
      shortcut: `Regla del 72 inversa: divide 72 entre el número de años (${formatSpanishNumber(years)}): 72 / ${formatSpanishNumber(years)} = ${formatSpanishNumber(rate)} % anual.`,
      formula: `Tasa anual ≈ 72 / ${formatSpanishNumber(years)} = ${formatSpanishNumber(rate)} %`,
    };
  }

  if (variant === 1) {
    // 2-year compound growth
    const cases: readonly { base: number; rate: number; y1: number; y2: number; factor: string }[] =
      [
        { base: 100, rate: 10, y1: 110, y2: 121, factor: "1,21 (+21 %)" },
        { base: 200, rate: 10, y1: 220, y2: 242, factor: "1,21 (+21 %)" },
        { base: 300, rate: 10, y1: 330, y2: 363, factor: "1,21 (+21 %)" },
        { base: 500, rate: 10, y1: 550, y2: 605, factor: "1,21 (+21 %)" },
        { base: 50, rate: 20, y1: 60, y2: 72, factor: "1,44 (+44 %)" },
        { base: 100, rate: 20, y1: 120, y2: 144, factor: "1,44 (+44 %)" },
        { base: 150, rate: 20, y1: 180, y2: 216, factor: "1,44 (+44 %)" },
        { base: 200, rate: 20, y1: 240, y2: 288, factor: "1,44 (+44 %)" },
        { base: 80, rate: 25, y1: 100, y2: 125, factor: "1,5625 (+56,25 %)" },
        { base: 160, rate: 25, y1: 200, y2: 250, factor: "1,5625 (+56,25 %)" },
        { base: 240, rate: 25, y1: 300, y2: 375, factor: "1,5625 (+56,25 %)" },
        { base: 100, rate: 30, y1: 130, y2: 169, factor: "1,69 (+69 %)" },
        { base: 200, rate: 30, y1: 260, y2: 338, factor: "1,69 (+69 %)" },
        { base: 400, rate: 5, y1: 420, y2: 441, factor: "1,1025 (+10,25 %)" },
      ];
    const c = pick(rng, cases);
    return {
      id: `crecimiento-compuesto2-${c.base}-${c.rate}`,
      category: "crecimiento",
      categoryLabel: CATEGORY_LABELS.crecimiento,
      prompt: `Una empresa factura ${formatSpanishNumber(c.base)} M€ hoy y crece un ${formatSpanishNumber(c.rate)} % cada año durante 2 años seguidos. ¿Cuánto facturará al final del segundo año?`,
      unit: "M€",
      exactAnswer: c.y2,
      tolerancePct: 0.005,
      shortcut: `Aplica el crecimiento año a año: año 1 = ${formatSpanishNumber(c.y1)} M€; año 2 = ${formatSpanishNumber(c.y2)} M€ (factor total ${c.factor}, siempre mayor que sumar el doble).`,
      formula: `${formatSpanishNumber(c.base)} × (1 + ${formatSpanishNumber(c.rate / 100)})² = ${formatSpanishNumber(c.y2)} M€`,
    };
  }

  if (variant === 2) {
    // New market share after growth
    const cases: readonly {
      m0: number;
      s0: number;
      m1: number;
      s1: number;
      share: number;
      trick: string;
    }[] = [
      {
        m0: 400,
        s0: 60,
        m1: 500,
        s1: 90,
        share: 18,
        trick:
          "Dividir entre 500 es multiplicar por 2 y dividir entre 1.000: 90 × 2 = 180, es decir, 18 %.",
      },
      {
        m0: 200,
        s0: 30,
        m1: 250,
        s1: 40,
        share: 16,
        trick:
          "Dividir entre 250 es multiplicar por 4 y dividir entre 1.000: 40 × 4 = 160, es decir, 16 %.",
      },
      {
        m0: 400,
        s0: 80,
        m1: 500,
        s1: 120,
        share: 24,
        trick: "Multiplica numerador y denominador por 2: 240 / 1.000 = 24 %.",
      },
      {
        m0: 300,
        s0: 45,
        m1: 400,
        s1: 72,
        share: 18,
        trick: "Divide entre 4 para pasar a base 100: 72 / 4 = 18 %.",
      },
      {
        m0: 250,
        s0: 50,
        m1: 400,
        s1: 100,
        share: 25,
        trick: "100 sobre 400 es exactamente 1/4, es decir, 25 %.",
      },
      {
        m0: 500,
        s0: 60,
        m1: 600,
        s1: 90,
        share: 15,
        trick: "El 10 % de 600 es 60 y el 5 % es 30: 60 + 30 = 90, así que es el 15 %.",
      },
      {
        m0: 600,
        s0: 90,
        m1: 800,
        s1: 160,
        share: 20,
        trick: "El 10 % de 800 es 80; 160 es el doble, luego 20 %.",
      },
    ];
    const c = pick(rng, cases);
    return {
      id: `crecimiento-cuota-${c.m1}-${c.s1}`,
      category: "crecimiento",
      categoryLabel: CATEGORY_LABELS.crecimiento,
      prompt: `En un sector que crece de ${formatSpanishNumber(c.m0)} M€ a ${formatSpanishNumber(c.m1)} M€, una compañía pasa de vender ${formatSpanishNumber(c.s0)} M€ a ${formatSpanishNumber(c.s1)} M€. ¿Qué cuota de mercado tendrá tras ese cambio?`,
      unit: "%",
      exactAnswer: c.share,
      tolerancePct: 0.005,
      shortcut: c.trick,
      formula: `Cuota = ${formatSpanishNumber(c.s1)} M€ / ${formatSpanishNumber(c.m1)} M€ = ${formatSpanishNumber(c.share)} %`,
    };
  }

  // Variant 3: Additional revenue from market share gain
  const cases: readonly { market: number; from: number; to: number }[] = [
    { market: 250, from: 8, to: 12 },
    { market: 400, from: 12, to: 17 },
    { market: 600, from: 10, to: 15 },
    { market: 350, from: 14, to: 18 },
    { market: 800, from: 7, to: 10 },
    { market: 500, from: 9, to: 15 },
    { market: 1200, from: 5, to: 8 },
  ];
  const c = pick(rng, cases);
  const deltaPts = c.to - c.from;
  const deltaRev = roundClean((c.market * deltaPts) / 100, 2);
  const onePct = roundClean(c.market / 100, 2);
  return {
    id: `crecimiento-ganancia-cuota-${c.market}-${c.from}-${c.to}`,
    category: "crecimiento",
    categoryLabel: CATEGORY_LABELS.crecimiento,
    prompt: `En un mercado de ${formatSpanishNumber(c.market)} M€ anuales, un competidor sube su cuota del ${formatSpanishNumber(c.from)} % al ${formatSpanishNumber(c.to)} %. ¿Cuántos millones de euros adicionales factura al año?`,
    unit: "M€",
    exactAnswer: deltaRev,
    tolerancePct: 0.005,
    shortcut: `Gana ${formatSpanishNumber(deltaPts)} puntos porcentuales. El 1 % del mercado son ${formatSpanishNumber(onePct)} M€: multiplica ${formatSpanishNumber(onePct)} × ${formatSpanishNumber(deltaPts)} = ${formatSpanishNumber(deltaRev)} M€.`,
    formula: `${formatSpanishNumber(c.market)} M€ × (${formatSpanishNumber(c.to)} % - ${formatSpanishNumber(c.from)} %) = ${formatSpanishNumber(deltaRev)} M€`,
  };
}

function genBreakeven(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 4);

  if (variant === 0) {
    // Unit breakeven
    const cases: readonly {
      fixed: number;
      price: number;
      variable: number;
      units: number;
      biz: string;
    }[] = [
      {
        fixed: 120000,
        price: 45,
        variable: 15,
        units: 4000,
        biz: "Una fábrica de equipamiento deportivo",
      },
      {
        fixed: 180000,
        price: 80,
        variable: 35,
        units: 4000,
        biz: "Una marca de calzado producida en España",
      },
      {
        fixed: 90000,
        price: 25,
        variable: 10,
        units: 6000,
        biz: "Una editorial independiente",
      },
      {
        fixed: 240000,
        price: 120,
        variable: 40,
        units: 3000,
        biz: "Un fabricante de pequeño electrodoméstico",
      },
      {
        fixed: 75000,
        price: 40,
        variable: 15,
        units: 3000,
        biz: "Una marca de cosmética directa al cliente",
      },
      {
        fixed: 360000,
        price: 95,
        variable: 35,
        units: 6000,
        biz: "Una planta de envases reutilizables",
      },
      {
        fixed: 150000,
        price: 55,
        variable: 25,
        units: 5000,
        biz: "Una empresa de mobiliario modular",
      },
      {
        fixed: 210000,
        price: 105,
        variable: 35,
        units: 3000,
        biz: "Un proveedor de componentes solares",
      },
    ];
    const c = pick(rng, cases);
    const cm = c.price - c.variable;
    return {
      id: `breakeven-unidades-${c.fixed}-${cm}`,
      category: "breakeven",
      categoryLabel: CATEGORY_LABELS.breakeven,
      prompt: `${c.biz} tiene costes fijos anuales de ${formatSpanishNumber(c.fixed)} €. Vende cada unidad a ${formatSpanishNumber(c.price)} € con un coste variable de ${formatSpanishNumber(c.variable)} €. ¿Cuántas unidades necesita vender al año para alcanzar el punto de equilibrio?`,
      unit: "unidades",
      exactAnswer: c.units,
      tolerancePct: 0.005,
      shortcut: `Margen de contribución = ${formatSpanishNumber(c.price)} - ${formatSpanishNumber(c.variable)} = ${formatSpanishNumber(cm)} € por unidad. Divide ${formatSpanishNumber(c.fixed)} / ${formatSpanishNumber(cm)} = ${formatSpanishNumber(c.units)} unidades.`,
      formula: `${formatSpanishNumber(c.fixed)} € / (${formatSpanishNumber(c.price)} € - ${formatSpanishNumber(c.variable)} €) = ${formatSpanishNumber(c.units)} unidades`,
    };
  }

  if (variant === 1) {
    // Monthly subscription / member breakeven
    const cases: readonly {
      fixed: number;
      price: number;
      variable: number;
      members: number;
      biz: string;
      noun: string;
    }[] = [
      {
        fixed: 18000,
        price: 50,
        variable: 10,
        members: 450,
        biz: "Un gimnasio urbano",
        noun: "socios",
      },
      {
        fixed: 24000,
        price: 80,
        variable: 20,
        members: 400,
        biz: "Un espacio de coworking",
        noun: "clientes",
      },
      {
        fixed: 15000,
        price: 35,
        variable: 10,
        members: 600,
        biz: "Una academia online",
        noun: "alumnos",
      },
      {
        fixed: 30000,
        price: 100,
        variable: 25,
        members: 400,
        biz: "Un software B2B de gestión",
        noun: "clientes",
      },
      {
        fixed: 12000,
        price: 20,
        variable: 5,
        members: 800,
        biz: "Una plataforma de formación",
        noun: "suscriptores",
      },
      {
        fixed: 27000,
        price: 60,
        variable: 15,
        members: 600,
        biz: "Un servicio de mantenimiento mensual",
        noun: "clientes",
      },
    ];
    const c = pick(rng, cases);
    const cm = c.price - c.variable;
    return {
      id: `breakeven-mensual-${c.fixed}-${cm}`,
      category: "breakeven",
      categoryLabel: CATEGORY_LABELS.breakeven,
      prompt: `${c.biz} asume costes fijos de ${formatSpanishNumber(c.fixed)} € al mes. Cobra una cuota de ${formatSpanishNumber(c.price)} €/mes y su coste variable es de ${formatSpanishNumber(c.variable)} € por usuario. ¿Cuántos ${c.noun} activos necesita para cubrir costes?`,
      unit: c.noun,
      exactAnswer: c.members,
      tolerancePct: 0.005,
      shortcut: `Cada cuota aporta ${formatSpanishNumber(c.price)} - ${formatSpanishNumber(c.variable)} = ${formatSpanishNumber(cm)} € netos al mes. Divide ${formatSpanishNumber(c.fixed)} / ${formatSpanishNumber(cm)} = ${formatSpanishNumber(c.members)} ${c.noun}.`,
      formula: `${formatSpanishNumber(c.fixed)} € / (${formatSpanishNumber(c.price)} € - ${formatSpanishNumber(c.variable)} €) = ${formatSpanishNumber(c.members)} ${c.noun}`,
    };
  }

  if (variant === 2) {
    // Investment payback in months
    const cases: readonly {
      capex: number;
      rev: number;
      cost: number;
      months: number;
      project: string;
    }[] = [
      {
        capex: 360000,
        rev: 45000,
        cost: 30000,
        months: 24,
        project: "Abrir una nueva tienda",
      },
      {
        capex: 240000,
        rev: 38000,
        cost: 26000,
        months: 20,
        project: "Instalar una nueva línea de envasado",
      },
      {
        capex: 180000,
        rev: 35000,
        cost: 25000,
        months: 18,
        project: "Renovar una cafetería de barrio",
      },
      {
        capex: 300000,
        rev: 60000,
        cost: 40000,
        months: 15,
        project: "Montar un centro logístico urbano",
      },
      {
        capex: 144000,
        rev: 32000,
        cost: 20000,
        months: 12,
        project: "Automatizar un almacén regional",
      },
      {
        capex: 450000,
        rev: 55000,
        cost: 40000,
        months: 30,
        project: "Abrir una clínica dental",
      },
    ];
    const c = pick(rng, cases);
    const monthlyProfit = c.rev - c.cost;
    return {
      id: `breakeven-payback-${c.capex}-${monthlyProfit}`,
      category: "breakeven",
      categoryLabel: CATEGORY_LABELS.breakeven,
      prompt: `${c.project} requiere una inversión inicial de ${formatSpanishNumber(c.capex)} €. Se estiman ingresos de ${formatSpanishNumber(c.rev)} €/mes y costes totales de ${formatSpanishNumber(c.cost)} €/mes. ¿En cuántos meses se recupera la inversión?`,
      unit: "meses",
      exactAnswer: c.months,
      tolerancePct: 0.005,
      shortcut: `Beneficio mensual = ${formatSpanishNumber(c.rev)} - ${formatSpanishNumber(c.cost)} = ${formatSpanishNumber(monthlyProfit)} €. Quita tres ceros a ambos: ${formatSpanishNumber(c.capex / 1000)} / ${formatSpanishNumber(monthlyProfit / 1000)} = ${formatSpanishNumber(c.months)} meses.`,
      formula: `${formatSpanishNumber(c.capex)} € / (${formatSpanishNumber(c.rev)} € - ${formatSpanishNumber(c.cost)} €) = ${formatSpanishNumber(c.months)} meses`,
    };
  }

  // Variant 3: Units needed for target profit
  const cases: readonly { fixed: number; profit: number; cm: number; units: number }[] = [
    { fixed: 160000, profit: 40000, cm: 200, units: 1000 },
    { fixed: 180000, profit: 60000, cm: 150, units: 1600 },
    { fixed: 120000, profit: 30000, cm: 60, units: 2500 },
    { fixed: 200000, profit: 50000, cm: 125, units: 2000 },
    { fixed: 90000, profit: 30000, cm: 80, units: 1500 },
    { fixed: 220000, profit: 80000, cm: 250, units: 1200 },
  ];
  const c = pick(rng, cases);
  const totalNeeded = c.fixed + c.profit;
  return {
    id: `breakeven-objetivo-${c.fixed}-${c.profit}-${c.cm}`,
    category: "breakeven",
    categoryLabel: CATEGORY_LABELS.breakeven,
    prompt: `Una empresa tiene costes fijos anuales de ${formatSpanishNumber(c.fixed)} € y obtiene ${formatSpanishNumber(c.cm)} € de margen de contribución por unidad. ¿Cuántas unidades debe vender para lograr ${formatSpanishNumber(c.profit)} € de beneficio operativo?`,
    unit: "unidades",
    exactAnswer: c.units,
    tolerancePct: 0.005,
    shortcut: `Suma fijos y beneficio objetivo: ${formatSpanishNumber(c.fixed)} + ${formatSpanishNumber(c.profit)} = ${formatSpanishNumber(totalNeeded)} €. Divide ${formatSpanishNumber(totalNeeded)} / ${formatSpanishNumber(c.cm)} = ${formatSpanishNumber(c.units)} unidades.`,
    formula: `(${formatSpanishNumber(c.fixed)} € + ${formatSpanishNumber(c.profit)} €) / ${formatSpanishNumber(c.cm)} € = ${formatSpanishNumber(c.units)} unidades`,
  };
}

function genEstimacion(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 4);

  if (variant === 0) {
    // Households subscription market sizing
    const cases: readonly {
      hhM: number;
      pen: number;
      monthly: number;
      annualM: number;
      service: string;
    }[] = [
      { hhM: 20, pen: 30, monthly: 10, annualM: 720, service: "una plataforma de vídeo" },
      {
        hhM: 20,
        pen: 25,
        monthly: 12,
        annualM: 720,
        service: "un servicio de música y audiolibros",
      },
      { hhM: 20, pen: 40, monthly: 5, annualM: 480, service: "almacenamiento en la nube" },
      {
        hhM: 18,
        pen: 25,
        monthly: 10,
        annualM: 540,
        service: "un plan de entregas a domicilio",
      },
      { hhM: 20, pen: 15, monthly: 20, annualM: 720, service: "un seguro doméstico conectado" },
      { hhM: 20, pen: 20, monthly: 15, annualM: 720, service: "una suscripción de prensa digital" },
      { hhM: 20, pen: 35, monthly: 10, annualM: 840, service: "un paquete de televisión de pago" },
      { hhM: 18, pen: 50, monthly: 8, annualM: 864, service: "un servicio adicional de fibra" },
    ];
    const c = pick(rng, cases);
    const activeM = roundClean((c.hhM * c.pen) / 100, 2);
    const annualPerHh = c.monthly * 12;
    return {
      id: `estimacion-hogares-${c.hhM}-${c.pen}-${c.monthly}`,
      category: "estimacion",
      categoryLabel: CATEGORY_LABELS.estimacion,
      prompt: `Supón ${formatSpanishNumber(c.hhM)} millones de hogares en España, una penetración del ${formatSpanishNumber(c.pen)} % para ${c.service} y una cuota media de ${formatSpanishNumber(c.monthly)} € al mes. ¿Cuánto factura al año ese mercado?`,
      unit: "M€",
      exactAnswer: c.annualM,
      tolerancePct: 0.02,
      shortcut: `Hogares activos: ${formatSpanishNumber(c.hhM)} M × ${formatSpanishNumber(c.pen)} % = ${formatSpanishNumber(activeM)} M. Gasto anual por hogar: ${formatSpanishNumber(c.monthly)} × 12 = ${formatSpanishNumber(annualPerHh)} €. Multiplica ${formatSpanishNumber(activeM)} M × ${formatSpanishNumber(annualPerHh)} € = ${formatSpanishNumber(c.annualM)} M€.`,
      formula: `${formatSpanishNumber(c.hhM)} M × ${formatSpanishNumber(c.pen)} % × ${formatSpanishNumber(c.monthly)} € × 12 = ${formatSpanishNumber(c.annualM)} M€`,
    };
  }

  if (variant === 1) {
    // Urban frequency * ticket sizing
    const cases: readonly {
      cityM: number;
      pen: number;
      days: number;
      ticket: number;
      annualM: number;
      item: string;
    }[] = [
      { cityM: 3, pen: 40, days: 250, ticket: 2, annualM: 600, item: "un café fuera de casa" },
      { cityM: 4, pen: 25, days: 200, ticket: 3, annualM: 600, item: "un desayuno en cafetería" },
      { cityM: 2, pen: 50, days: 250, ticket: 4, annualM: 1000, item: "un almuerzo rápido" },
      { cityM: 5, pen: 20, days: 100, ticket: 12, annualM: 1200, item: "un menú del día" },
      {
        cityM: 3,
        pen: 25,
        days: 200,
        ticket: 2,
        annualM: 300,
        item: "un trayecto en transporte urbano",
      },
      { cityM: 4, pen: 30, days: 50, ticket: 15, annualM: 900, item: "una cena a domicilio" },
    ];
    const c = pick(rng, cases);
    const buyersM = roundClean((c.cityM * c.pen) / 100, 2);
    const perPerson = c.days * c.ticket;
    return {
      id: `estimacion-consumo-${c.cityM}-${c.pen}-${c.days}-${c.ticket}`,
      category: "estimacion",
      categoryLabel: CATEGORY_LABELS.estimacion,
      prompt: `Asume una ciudad de ${formatSpanishNumber(c.cityM)} millones de habitantes donde un ${formatSpanishNumber(c.pen)} % compra ${c.item} ${formatSpanishNumber(c.days)} veces al año con un ticket medio de ${formatSpanishNumber(c.ticket)} €. ¿Cuál es el gasto anual total?`,
      unit: "M€",
      exactAnswer: c.annualM,
      tolerancePct: 0.02,
      shortcut: `Agrupa primero frecuencia y ticket: ${formatSpanishNumber(c.days)} × ${formatSpanishNumber(c.ticket)} € = ${formatSpanishNumber(perPerson)} €/año por persona. Compradores: ${formatSpanishNumber(c.cityM)} M × ${formatSpanishNumber(c.pen)} % = ${formatSpanishNumber(buyersM)} M. Resultado: ${formatSpanishNumber(buyersM)} M × ${formatSpanishNumber(perPerson)} € = ${formatSpanishNumber(c.annualM)} M€.`,
      formula: `${formatSpanishNumber(c.cityM)} M × ${formatSpanishNumber(c.pen)} % × ${formatSpanishNumber(c.days)} × ${formatSpanishNumber(c.ticket)} € = ${formatSpanishNumber(c.annualM)} M€`,
    };
  }

  if (variant === 2) {
    // National population funnel sizing
    const cases: readonly {
      popM: number;
      adultPct: number;
      buyerPct: number;
      ticket: number;
      annualM: number;
      product: string;
    }[] = [
      {
        popM: 48,
        adultPct: 75,
        buyerPct: 25,
        ticket: 80,
        annualM: 720,
        product: "unas zapatillas deportivas",
      },
      {
        popM: 48,
        adultPct: 75,
        buyerPct: 50,
        ticket: 40,
        annualM: 720,
        product: "libros al año",
      },
      {
        popM: 50,
        adultPct: 80,
        buyerPct: 20,
        ticket: 60,
        annualM: 480,
        product: "entradas de conciertos",
      },
      {
        popM: 50,
        adultPct: 80,
        buyerPct: 25,
        ticket: 50,
        annualM: 500,
        product: "unas gafas de sol",
      },
      {
        popM: 48,
        adultPct: 50,
        buyerPct: 25,
        ticket: 100,
        annualM: 600,
        product: "ropa técnica deportiva",
      },
      {
        popM: 48,
        adultPct: 75,
        buyerPct: 20,
        ticket: 50,
        annualM: 360,
        product: "una maleta de cabina",
      },
    ];
    const c = pick(rng, cases);
    const adultsM = roundClean((c.popM * c.adultPct) / 100, 2);
    const buyersM = roundClean((adultsM * c.buyerPct) / 100, 2);
    return {
      id: `estimacion-poblacion-${c.popM}-${c.adultPct}-${c.buyerPct}-${c.ticket}`,
      category: "estimacion",
      categoryLabel: CATEGORY_LABELS.estimacion,
      prompt: `Supón ${formatSpanishNumber(c.popM)} millones de habitantes, un ${formatSpanishNumber(c.adultPct)} % en el grupo de edad objetivo y que un ${formatSpanishNumber(c.buyerPct)} % de ese grupo gasta ${formatSpanishNumber(c.ticket)} € al año en ${c.product}. ¿Qué tamaño tiene ese mercado?`,
      unit: "M€",
      exactAnswer: c.annualM,
      tolerancePct: 0.02,
      shortcut: `Paso 1: ${formatSpanishNumber(c.popM)} M × ${formatSpanishNumber(c.adultPct)} % = ${formatSpanishNumber(adultsM)} M. Paso 2: ${formatSpanishNumber(adultsM)} M × ${formatSpanishNumber(c.buyerPct)} % = ${formatSpanishNumber(buyersM)} M compradores. Paso 3: ${formatSpanishNumber(buyersM)} M × ${formatSpanishNumber(c.ticket)} € = ${formatSpanishNumber(c.annualM)} M€.`,
      formula: `${formatSpanishNumber(c.popM)} M × ${formatSpanishNumber(c.adultPct)} % × ${formatSpanishNumber(c.buyerPct)} % × ${formatSpanishNumber(c.ticket)} € = ${formatSpanishNumber(c.annualM)} M€`,
    };
  }

  // Variant 3: Capacity & occupancy sizing
  const cases: readonly {
    id: string;
    prompt: string;
    unit: string;
    answer: number;
    shortcut: string;
    formula: string;
  }[] = [
    {
      id: "estimacion-cap-trenes",
      prompt:
        "Supón que una estación opera 12 trenes al día, cada tren tiene 400 plazas y viaja con una ocupación media del 75 %. ¿Cuántos pasajeros diarios salen de esa estación?",
      unit: "pasajeros",
      answer: 3600,
      shortcut:
        "Calcula primero por tren: 75 % (3/4) de 400 = 300 pasajeros. Luego 300 × 12 = 3.600 pasajeros.",
      formula: "12 × 400 × 75 % = 3.600 pasajeros",
    },
    {
      id: "estimacion-cap-cine",
      prompt:
        "Asume un cine con 10 salas de 150 butacas, 3 sesiones al día y una ocupación media del 40 %. ¿Cuántos espectadores recibe en un día?",
      unit: "espectadores",
      answer: 1800,
      shortcut:
        "40 % de 150 butacas = 60 espectadores por sesión (10 % es 15, por 4 son 60). En 3 sesiones son 180 por sala; por 10 salas = 1.800 espectadores.",
      formula: "10 × 150 × 3 × 40 % = 1.800 espectadores",
    },
    {
      id: "estimacion-cap-autobus",
      prompt:
        "Supón una flota de 25 autobuses de 60 plazas que hacen 4 viajes diarios con una ocupación media del 80 %. ¿Cuántos viajeros transportan al día?",
      unit: "viajeros",
      answer: 4800,
      shortcut:
        "Empareja 25 × 4 = 100 viajes al día. Cada viaje lleva el 80 % de 60 = 48 viajeros. 100 × 48 = 4.800 viajeros.",
      formula: "25 × 4 × 60 × 80 % = 4.800 viajeros",
    },
    {
      id: "estimacion-cap-vuelos",
      prompt:
        "Asume una ruta aérea con 16 vuelos diarios en aviones de 180 plazas y una ocupación media del 75 %. ¿Cuántos pasajeros vuelan cada día en esa ruta?",
      unit: "pasajeros",
      answer: 2160,
      shortcut:
        "75 % de 180 = 135 pasajeros por vuelo. Para multiplicar 135 × 16, dobla y divide entre 2: 270 × 8 = 540 × 4 = 1.080 × 2 = 2.160.",
      formula: "16 × 180 × 75 % = 2.160 pasajeros",
    },
    {
      id: "estimacion-cap-hotel",
      prompt:
        "Supón un hotel urbano de 40 habitaciones abierto 30 días al mes con una ocupación media del 75 %. ¿Cuántas noches de habitación vende al mes?",
      unit: "noches",
      answer: 900,
      shortcut:
        "75 % de 40 habitaciones = 30 habitaciones ocupadas por noche. Por 30 días: 30 × 30 = 900 noches.",
      formula: "40 × 30 × 75 % = 900 noches",
    },
  ];
  const c = pick(rng, cases);
  return {
    id: c.id,
    category: "estimacion",
    categoryLabel: CATEGORY_LABELS.estimacion,
    prompt: c.prompt,
    unit: c.unit,
    exactAnswer: c.answer,
    tolerancePct: 0.02,
    shortcut: c.shortcut,
    formula: c.formula,
  };
}

/* ---------------------------------------------- base & experto generators */

function genMargenesBase(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 3);
  const company = pick(rng, COMPANIES);

  if (variant === 0) {
    const cases: readonly { margin: number; revs: readonly number[]; rule: string }[] = [
      {
        margin: 10,
        revs: [20, 40, 60, 80, 120, 200],
        rule: "mueve la coma un lugar a la izquierda",
      },
      { margin: 20, revs: [25, 40, 50, 75, 100, 150], rule: "divide entre 5 (o duplica el 10 %)" },
      {
        margin: 25,
        revs: [20, 40, 60, 80, 100, 120],
        rule: "divide entre 4 (dos mitades seguidas)",
      },
      { margin: 50, revs: [18, 30, 46, 64, 90, 140], rule: "calcula la mitad exacta" },
    ];
    const picked = pick(rng, cases);
    const rev = pick(rng, picked.revs);
    const exactAnswer = roundClean((rev * picked.margin) / 100, 2);
    return {
      id: `base-margenes-ebitda-${rev}-${picked.margin}`,
      category: "margenes",
      categoryLabel: CATEGORY_LABELS.margenes,
      prompt: `${company} factura ${formatSpanishNumber(rev)} M€ al año con un margen EBITDA del ${formatSpanishNumber(picked.margin)} %. ¿Cuál es su EBITDA anual?`,
      unit: "M€",
      exactAnswer,
      tolerancePct: 0.005,
      shortcut: `Para hallar el ${formatSpanishNumber(picked.margin)} %, ${picked.rule}: resultado = ${formatSpanishNumber(exactAnswer)} M€`,
      formula: `EBITDA = ${formatSpanishNumber(rev)} M€ × ${formatSpanishNumber(picked.margin)} % = ${formatSpanishNumber(exactAnswer)} M€`,
    };
  }

  if (variant === 1) {
    const pairs: readonly [number, number][] = [
      [20, 50],
      [40, 25],
      [50, 20],
      [50, 40],
      [80, 25],
      [100, 15],
      [100, 30],
      [200, 10],
    ];
    const [base, pct] = pick(rng, pairs);
    const delta = roundClean((base * pct) / 100, 2);
    const next = roundClean(base + delta, 2);
    return {
      id: `base-margenes-growth-${base}-${pct}`,
      category: "margenes",
      categoryLabel: CATEGORY_LABELS.margenes,
      prompt: `${company} pasó de facturar ${formatSpanishNumber(base)} M€ a ${formatSpanishNumber(next)} M€ en un año. ¿Qué porcentaje crecieron sus ingresos?`,
      unit: "%",
      exactAnswer: pct,
      tolerancePct: 0.005,
      shortcut: `Subida de ${formatSpanishNumber(delta)} M€ sobre una base de ${formatSpanishNumber(base)} M€: ${formatSpanishNumber(delta)} / ${formatSpanishNumber(base)} = ${formatSpanishNumber(pct)} %.`,
      formula: `(${formatSpanishNumber(next)} - ${formatSpanishNumber(base)}) / ${formatSpanishNumber(base)} = ${formatSpanishNumber(pct)} %`,
    };
  }

  const pairs: readonly [number, number][] = [
    [20, 50],
    [40, 50],
    [50, 40],
    [50, 60],
    [100, 30],
    [100, 45],
    [200, 25],
    [200, 40],
  ];
  const [rev, marginPct] = pick(rng, pairs);
  const gross = roundClean((rev * marginPct) / 100, 2);
  const cogs = roundClean(rev - gross, 2);
  return {
    id: `base-margenes-bruto-${rev}-${marginPct}`,
    category: "margenes",
    categoryLabel: CATEGORY_LABELS.margenes,
    prompt: `${company} factura ${formatSpanishNumber(rev)} M€ y tiene costes directos de ${formatSpanishNumber(cogs)} M€. ¿Cuál es su margen bruto en porcentaje?`,
    unit: "%",
    exactAnswer: marginPct,
    tolerancePct: 0.005,
    shortcut: `Beneficio bruto = ${formatSpanishNumber(rev)} - ${formatSpanishNumber(cogs)} = ${formatSpanishNumber(gross)} M€. Sobre ${formatSpanishNumber(rev)} M€ supone un ${formatSpanishNumber(marginPct)} %.`,
    formula: `(${formatSpanishNumber(rev)} - ${formatSpanishNumber(cogs)}) / ${formatSpanishNumber(rev)} = ${formatSpanishNumber(marginPct)} %`,
  };
}

function genCrecimientoBase(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 3);

  if (variant === 0) {
    const rates = [6, 8, 9, 12, 18] as const;
    const rate = pick(rng, rates);
    const years = 72 / rate;
    return {
      id: `base-crecimiento-r72-${rate}`,
      category: "crecimiento",
      categoryLabel: CATEGORY_LABELS.crecimiento,
      prompt: `Un mercado crece a un ritmo anual del ${formatSpanishNumber(rate)} %. Con la regla del 72, ¿en cuántos años aproximados se duplicará?`,
      unit: "años",
      exactAnswer: years,
      tolerancePct: 0.02,
      shortcut: `Divide 72 entre ${formatSpanishNumber(rate)}: 72 / ${formatSpanishNumber(rate)} = ${formatSpanishNumber(years)} años.`,
      formula: `Años ≈ 72 / ${formatSpanishNumber(rate)} = ${formatSpanishNumber(years)} años`,
    };
  }

  if (variant === 1) {
    const cases: readonly { base: number; rate: number; next: number }[] = [
      { base: 50, rate: 20, next: 60 },
      { base: 80, rate: 25, next: 100 },
      { base: 100, rate: 15, next: 115 },
      { base: 120, rate: 10, next: 132 },
      { base: 200, rate: 10, next: 220 },
      { base: 200, rate: 25, next: 250 },
      { base: 300, rate: 20, next: 360 },
      { base: 400, rate: 5, next: 420 },
    ];
    const c = pick(rng, cases);
    const delta = c.next - c.base;
    return {
      id: `base-crecimiento-1y-${c.base}-${c.rate}`,
      category: "crecimiento",
      categoryLabel: CATEGORY_LABELS.crecimiento,
      prompt: `Una empresa factura ${formatSpanishNumber(c.base)} M€ y crece un ${formatSpanishNumber(c.rate)} % en un año. ¿Cuál es su nueva facturación?`,
      unit: "M€",
      exactAnswer: c.next,
      tolerancePct: 0.005,
      shortcut: `El ${formatSpanishNumber(c.rate)} % de ${formatSpanishNumber(c.base)} M€ son ${formatSpanishNumber(delta)} M€; suma ${formatSpanishNumber(c.base)} + ${formatSpanishNumber(delta)} = ${formatSpanishNumber(c.next)} M€.`,
      formula: `${formatSpanishNumber(c.base)} M€ × (1 + ${formatSpanishNumber(c.rate / 100)}) = ${formatSpanishNumber(c.next)} M€`,
    };
  }

  const cases: readonly { market: number; sales: number; share: number }[] = [
    { market: 100, sales: 20, share: 20 },
    { market: 200, sales: 30, share: 15 },
    { market: 200, sales: 50, share: 25 },
    { market: 400, sales: 80, share: 20 },
    { market: 400, sales: 100, share: 25 },
    { market: 500, sales: 50, share: 10 },
    { market: 500, sales: 100, share: 20 },
  ];
  const c = pick(rng, cases);
  return {
    id: `base-crecimiento-cuota-${c.market}-${c.sales}`,
    category: "crecimiento",
    categoryLabel: CATEGORY_LABELS.crecimiento,
    prompt: `En un mercado de ${formatSpanishNumber(c.market)} M€ anuales, una compañía vende ${formatSpanishNumber(c.sales)} M€. ¿Qué cuota de mercado tiene?`,
    unit: "%",
    exactAnswer: c.share,
    tolerancePct: 0.005,
    shortcut: `Divide ${formatSpanishNumber(c.sales)} entre ${formatSpanishNumber(c.market)} para expresarlo sobre 100: ${formatSpanishNumber(c.share)} %.`,
    formula: `${formatSpanishNumber(c.sales)} M€ / ${formatSpanishNumber(c.market)} M€ = ${formatSpanishNumber(c.share)} %`,
  };
}

function genBreakevenBase(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 2);

  if (variant === 0) {
    const cases: readonly { fixed: number; price: number; variable: number; units: number }[] = [
      { fixed: 10000, price: 30, variable: 10, units: 500 },
      { fixed: 20000, price: 50, variable: 10, units: 500 },
      { fixed: 40000, price: 60, variable: 20, units: 1000 },
      { fixed: 50000, price: 75, variable: 25, units: 1000 },
      { fixed: 60000, price: 40, variable: 10, units: 2000 },
      { fixed: 80000, price: 100, variable: 60, units: 2000 },
      { fixed: 90000, price: 45, variable: 15, units: 3000 },
      { fixed: 100000, price: 70, variable: 20, units: 2000 },
    ];
    const c = pick(rng, cases);
    const cm = c.price - c.variable;
    return {
      id: `base-breakeven-u-${c.fixed}-${cm}`,
      category: "breakeven",
      categoryLabel: CATEGORY_LABELS.breakeven,
      prompt: `Un negocio tiene costes fijos de ${formatSpanishNumber(c.fixed)} €, vende a ${formatSpanishNumber(c.price)} € y su coste variable es de ${formatSpanishNumber(c.variable)} € por unidad. ¿Cuántas unidades necesita para cubrir costes?`,
      unit: "unidades",
      exactAnswer: c.units,
      tolerancePct: 0.005,
      shortcut: `Cada unidad aporta ${formatSpanishNumber(cm)} € netos. Divide ${formatSpanishNumber(c.fixed)} / ${formatSpanishNumber(cm)} = ${formatSpanishNumber(c.units)} unidades.`,
      formula: `${formatSpanishNumber(c.fixed)} € / (${formatSpanishNumber(c.price)} € - ${formatSpanishNumber(c.variable)} €) = ${formatSpanishNumber(c.units)} unidades`,
    };
  }

  const cases: readonly { capex: number; rev: number; cost: number; months: number }[] = [
    { capex: 60000, rev: 15000, cost: 10000, months: 12 },
    { capex: 80000, rev: 30000, cost: 20000, months: 8 },
    { capex: 100000, rev: 20000, cost: 10000, months: 10 },
    { capex: 120000, rev: 25000, cost: 15000, months: 12 },
    { capex: 150000, rev: 40000, cost: 25000, months: 10 },
    { capex: 180000, rev: 35000, cost: 20000, months: 12 },
  ];
  const c = pick(rng, cases);
  const profit = c.rev - c.cost;
  return {
    id: `base-breakeven-payback-${c.capex}-${profit}`,
    category: "breakeven",
    categoryLabel: CATEGORY_LABELS.breakeven,
    prompt: `Una reforma cuesta ${formatSpanishNumber(c.capex)} €. Genera ${formatSpanishNumber(c.rev)} €/mes en ingresos y ${formatSpanishNumber(c.cost)} €/mes en costes. ¿En cuántos meses se recupera?`,
    unit: "meses",
    exactAnswer: c.months,
    tolerancePct: 0.005,
    shortcut: `Beneficio mensual = ${formatSpanishNumber(profit)} €. Divide ${formatSpanishNumber(c.capex / 1000)} / ${formatSpanishNumber(profit / 1000)} = ${formatSpanishNumber(c.months)} meses.`,
    formula: `${formatSpanishNumber(c.capex)} € / (${formatSpanishNumber(c.rev)} € - ${formatSpanishNumber(c.cost)} €) = ${formatSpanishNumber(c.months)} meses`,
  };
}

function genEstimacionBase(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 2);

  if (variant === 0) {
    const cases: readonly { hhM: number; pen: number; monthly: number; annualM: number }[] = [
      { hhM: 20, pen: 50, monthly: 10, annualM: 1200 },
      { hhM: 20, pen: 25, monthly: 10, annualM: 600 },
      { hhM: 20, pen: 10, monthly: 10, annualM: 240 },
      { hhM: 10, pen: 50, monthly: 10, annualM: 600 },
      { hhM: 10, pen: 20, monthly: 10, annualM: 240 },
      { hhM: 20, pen: 50, monthly: 5, annualM: 600 },
      { hhM: 20, pen: 20, monthly: 10, annualM: 480 },
      { hhM: 10, pen: 40, monthly: 10, annualM: 480 },
    ];
    const c = pick(rng, cases);
    const activeM = roundClean((c.hhM * c.pen) / 100, 2);
    const annualPerHh = c.monthly * 12;
    return {
      id: `base-estimacion-hh-${c.hhM}-${c.pen}-${c.monthly}`,
      category: "estimacion",
      categoryLabel: CATEGORY_LABELS.estimacion,
      prompt: `Supón ${formatSpanishNumber(c.hhM)} millones de hogares, una penetración del ${formatSpanishNumber(c.pen)} % y una cuota de ${formatSpanishNumber(c.monthly)} € al mes. ¿Cuánto factura al año ese servicio?`,
      unit: "M€",
      exactAnswer: c.annualM,
      tolerancePct: 0.02,
      shortcut: `${formatSpanishNumber(activeM)} M hogares activos × ${formatSpanishNumber(annualPerHh)} €/año = ${formatSpanishNumber(c.annualM)} M€.`,
      formula: `${formatSpanishNumber(c.hhM)} M × ${formatSpanishNumber(c.pen)} % × ${formatSpanishNumber(c.monthly)} € × 12 = ${formatSpanishNumber(c.annualM)} M€`,
    };
  }

  const cases: readonly {
    id: string;
    prompt: string;
    unit: string;
    answer: number;
    shortcut: string;
    formula: string;
  }[] = [
    {
      id: "base-est-trenes",
      prompt:
        "Supón 10 trenes al día de 200 plazas con una ocupación media del 50 %. ¿Cuántos pasajeros diarios salen?",
      unit: "pasajeros",
      answer: 1000,
      shortcut: "50 % de 200 son 100 pasajeros por tren; por 10 trenes = 1.000 pasajeros.",
      formula: "10 × 200 × 50 % = 1.000 pasajeros",
    },
    {
      id: "base-est-vuelos",
      prompt:
        "Supón 10 vuelos diarios de 200 plazas con una ocupación media del 80 %. ¿Cuántos pasajeros vuelan cada día?",
      unit: "pasajeros",
      answer: 1600,
      shortcut: "80 % de 200 son 160 pasajeros por vuelo; por 10 vuelos = 1.600 pasajeros.",
      formula: "10 × 200 × 80 % = 1.600 pasajeros",
    },
    {
      id: "base-est-hotel",
      prompt:
        "Supón un hotel de 50 habitaciones abierto 30 días al mes con una ocupación del 60 %. ¿Cuántas noches vende al mes?",
      unit: "noches",
      answer: 900,
      shortcut: "60 % de 50 son 30 habitaciones por noche; por 30 días = 900 noches.",
      formula: "50 × 30 × 60 % = 900 noches",
    },
    {
      id: "base-est-cine",
      prompt:
        "Supón un cine con 20 salas de 100 butacas, 3 sesiones diarias y ocupación del 50 %. ¿Cuántos espectadores recibe al día?",
      unit: "espectadores",
      answer: 3000,
      shortcut: "50 espectadores por sesión × 3 sesiones = 150 por sala; por 20 salas = 3.000.",
      formula: "20 × 100 × 3 × 50 % = 3.000 espectadores",
    },
  ];
  const c = pick(rng, cases);
  return {
    id: c.id,
    category: "estimacion",
    categoryLabel: CATEGORY_LABELS.estimacion,
    prompt: c.prompt,
    unit: c.unit,
    exactAnswer: c.answer,
    tolerancePct: 0.02,
    shortcut: c.shortcut,
    formula: c.formula,
  };
}

function genMargenesExperto(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 3);
  const company = pick(rng, COMPANIES);

  if (variant === 0) {
    const cases: readonly { margin: number; revs: readonly number[]; hint: string }[] = [
      {
        margin: 17.5,
        revs: [40, 80, 120, 160, 200],
        hint: "17,5 % = 20 % menos 2,5 % (un octavo de 20 %)",
      },
      {
        margin: 22.5,
        revs: [40, 80, 120, 160, 200],
        hint: "22,5 % = 20 % más 2,5 % (un octavo de 20 %)",
      },
      { margin: 14, revs: [50, 150, 250, 350, 450], hint: "14 % = 10 % más 4 %" },
      { margin: 16, revs: [75, 125, 175, 225, 325], hint: "16 % = 20 % menos 4 %" },
    ];
    const picked = pick(rng, cases);
    const rev = pick(rng, picked.revs);
    const exactAnswer = roundClean((rev * picked.margin) / 100, 2);
    return {
      id: `exp-margenes-ebitda-${rev}-${picked.margin}`,
      category: "margenes",
      categoryLabel: CATEGORY_LABELS.margenes,
      prompt: `${company} factura ${formatSpanishNumber(rev)} M€ con un margen EBITDA del ${formatSpanishNumber(picked.margin)} %. ¿Cuál es su EBITDA anual?`,
      unit: "M€",
      exactAnswer,
      tolerancePct: 0.005,
      shortcut: `Descompón el porcentaje: ${picked.hint}. Resultado = ${formatSpanishNumber(exactAnswer)} M€`,
      formula: `EBITDA = ${formatSpanishNumber(rev)} M€ × ${formatSpanishNumber(picked.margin)} % = ${formatSpanishNumber(exactAnswer)} M€`,
    };
  }

  if (variant === 1) {
    const cases: readonly {
      rev0: number;
      changePct: number;
      rev1: number;
      margin1: number;
      ebitda1: number;
    }[] = [
      { rev0: 100, changePct: 20, rev1: 120, margin1: 17.5, ebitda1: 21 },
      { rev0: 80, changePct: 25, rev1: 100, margin1: 18.5, ebitda1: 18.5 },
      { rev0: 200, changePct: -10, rev1: 180, margin1: 15, ebitda1: 27 },
      { rev0: 150, changePct: 20, rev1: 180, margin1: 25, ebitda1: 45 },
      { rev0: 120, changePct: 25, rev1: 150, margin1: 14, ebitda1: 21 },
      { rev0: 160, changePct: -25, rev1: 120, margin1: 22.5, ebitda1: 27 },
    ];
    const c = pick(rng, cases);
    const verb =
      c.changePct >= 0 ? `crece un ${c.changePct} %` : `cae un ${Math.abs(c.changePct)} %`;
    return {
      id: `exp-margenes-2pasos-${c.rev0}-${c.changePct}-${c.margin1}`,
      category: "margenes",
      categoryLabel: CATEGORY_LABELS.margenes,
      prompt: `${company} parte de ${formatSpanishNumber(c.rev0)} M€ de ventas. Al año siguiente ${verb} y alcanza un margen EBITDA del ${formatSpanishNumber(c.margin1)} %. ¿Cuál es el nuevo EBITDA?`,
      unit: "M€",
      exactAnswer: c.ebitda1,
      tolerancePct: 0.005,
      shortcut: `Paso 1: ventas nuevas = ${formatSpanishNumber(c.rev1)} M€. Paso 2: ${formatSpanishNumber(c.margin1)} % de ${formatSpanishNumber(c.rev1)} M€ = ${formatSpanishNumber(c.ebitda1)} M€.`,
      formula: `${formatSpanishNumber(c.rev1)} M€ × ${formatSpanishNumber(c.margin1)} % = ${formatSpanishNumber(c.ebitda1)} M€`,
    };
  }

  const cases: readonly { ebitda: number; margin: number; rev: number; hint: string }[] = [
    {
      ebitda: 18,
      margin: 12,
      rev: 150,
      hint: "Divide 18 entre 12 para hallar el 1 % (1,5 M€) y multiplica por 100 = 150 M€.",
    },
    {
      ebitda: 27,
      margin: 18,
      rev: 150,
      hint: "Divide entre 9: 3 M€ equivale al 2 %, luego 100 % son 3 × 50 = 150 M€.",
    },
    {
      ebitda: 24,
      margin: 16,
      rev: 150,
      hint: "Divide entre 8: 3 M€ equivale al 2 %, luego 100 % son 150 M€.",
    },
    {
      ebitda: 28,
      margin: 17.5,
      rev: 160,
      hint: "17,5 % son 7/40: divide 28 entre 7 (= 4) y multiplica por 40 = 160 M€.",
    },
    {
      ebitda: 36,
      margin: 22.5,
      rev: 160,
      hint: "22,5 % son 9/40: divide 36 entre 9 (= 4) y multiplica por 40 = 160 M€.",
    },
    {
      ebitda: 33,
      margin: 15,
      rev: 220,
      hint: "Divide 33 entre 3 para obtener el 5 % (11 M€) y multiplica por 20 = 220 M€.",
    },
  ];
  const c = pick(rng, cases);
  return {
    id: `exp-margenes-rev-${c.ebitda}-${c.margin}`,
    category: "margenes",
    categoryLabel: CATEGORY_LABELS.margenes,
    prompt: `Una compañía objetivo genera ${formatSpanishNumber(c.ebitda)} M€ de EBITDA con un margen del ${formatSpanishNumber(c.margin)} %. ¿Cuál es su facturación anual?`,
    unit: "M€",
    exactAnswer: c.rev,
    tolerancePct: 0.005,
    shortcut: c.hint,
    formula: `${formatSpanishNumber(c.ebitda)} M€ / ${formatSpanishNumber(c.margin)} % = ${formatSpanishNumber(c.rev)} M€`,
  };
}

function genCrecimientoExperto(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 3);

  if (variant === 0) {
    const cases: readonly { base: number; rate: number; y3: number; factor: string }[] = [
      { base: 100, rate: 10, y3: 133.1, factor: "1,331" },
      { base: 200, rate: 10, y3: 266.2, factor: "1,331" },
      { base: 500, rate: 10, y3: 665.5, factor: "1,331" },
      { base: 100, rate: 20, y3: 172.8, factor: "1,728" },
      { base: 250, rate: 20, y3: 432, factor: "1,728" },
      { base: 500, rate: 20, y3: 864, factor: "1,728" },
      { base: 64, rate: 25, y3: 125, factor: "(5/4)³ = 125/64" },
      { base: 128, rate: 25, y3: 250, factor: "(5/4)³ = 125/64" },
    ];
    const c = pick(rng, cases);
    return {
      id: `exp-crec-3y-${c.base}-${c.rate}`,
      category: "crecimiento",
      categoryLabel: CATEGORY_LABELS.crecimiento,
      prompt: `Una participada factura ${formatSpanishNumber(c.base)} M€ hoy y crece a un ${formatSpanishNumber(c.rate)} % compuesto durante 3 años seguidos. ¿Cuánto facturará al final del año 3?`,
      unit: "M€",
      exactAnswer: c.y3,
      tolerancePct: 0.005,
      shortcut: `Multiplica por el factor compuesto a 3 años (${c.factor}): ${formatSpanishNumber(c.base)} × ${c.factor} = ${formatSpanishNumber(c.y3)} M€.`,
      formula: `${formatSpanishNumber(c.base)} × (1 + ${formatSpanishNumber(c.rate / 100)})³ = ${formatSpanishNumber(c.y3)} M€`,
    };
  }

  if (variant === 1) {
    const cases: readonly {
      base: number;
      step1: number;
      step2: number;
      mid: number;
      final: number;
    }[] = [
      { base: 200, step1: 25, step2: -20, mid: 250, final: 200 },
      { base: 100, step1: 20, step2: -20, mid: 120, final: 96 },
      { base: 250, step1: 20, step2: -20, mid: 300, final: 240 },
      { base: 400, step1: 15, step2: -10, mid: 460, final: 414 },
      { base: 300, step1: -10, step2: 20, mid: 270, final: 324 },
      { base: 500, step1: 10, step2: -15, mid: 550, final: 467.5 },
      { base: 200, step1: -25, step2: 20, mid: 150, final: 180 },
    ];
    const c = pick(rng, cases);
    const t1 = c.step1 > 0 ? `suben un ${c.step1} %` : `bajan un ${Math.abs(c.step1)} %`;
    const t2 = c.step2 > 0 ? `suben un ${c.step2} %` : `bajan un ${Math.abs(c.step2)} %`;
    return {
      id: `exp-crec-encadenado-${c.base}-${c.step1}-${c.step2}`,
      category: "crecimiento",
      categoryLabel: CATEGORY_LABELS.crecimiento,
      prompt: `Las ventas de una empresa son de ${formatSpanishNumber(c.base)} M€. El primer año ${t1} y el segundo año ${t2}. ¿Cuál es la facturación tras los dos años?`,
      unit: "M€",
      exactAnswer: c.final,
      tolerancePct: 0.005,
      shortcut: `Los porcentajes encadenados no se suman: año 1 = ${formatSpanishNumber(c.mid)} M€; aplica el segundo cambio sobre ${formatSpanishNumber(c.mid)} M€ para obtener ${formatSpanishNumber(c.final)} M€.`,
      formula: `${formatSpanishNumber(c.base)} × ${formatSpanishNumber(1 + c.step1 / 100)} × ${formatSpanishNumber(1 + c.step2 / 100)} = ${formatSpanishNumber(c.final)} M€`,
    };
  }

  const cases: readonly {
    m0: number;
    mChange: number;
    m1: number;
    share: number;
    sales: number;
  }[] = [
    { m0: 400, mChange: 25, m1: 500, share: 17, sales: 85 },
    { m0: 500, mChange: 20, m1: 600, share: 15, sales: 90 },
    { m0: 300, mChange: 20, m1: 360, share: 12.5, sales: 45 },
    { m0: 800, mChange: -10, m1: 720, share: 15, sales: 108 },
    { m0: 600, mChange: 25, m1: 750, share: 12, sales: 90 },
    { m0: 400, mChange: 15, m1: 460, share: 15, sales: 69 },
  ];
  const c = pick(rng, cases);
  const verb =
    c.mChange >= 0 ? `crece un ${c.mChange} %` : `se contrae un ${Math.abs(c.mChange)} %`;
  return {
    id: `exp-crec-cuota-${c.m0}-${c.mChange}-${c.share}`,
    category: "crecimiento",
    categoryLabel: CATEGORY_LABELS.crecimiento,
    prompt: `Un mercado de ${formatSpanishNumber(c.m0)} M€ ${verb} en un año. Si una firma capta el ${formatSpanishNumber(c.share)} % del nuevo mercado, ¿cuántos millones factura?`,
    unit: "M€",
    exactAnswer: c.sales,
    tolerancePct: 0.005,
    shortcut: `Mercado nuevo = ${formatSpanishNumber(c.m1)} M€. Aplica el ${formatSpanishNumber(c.share)} % sobre ${formatSpanishNumber(c.m1)} M€ = ${formatSpanishNumber(c.sales)} M€.`,
    formula: `${formatSpanishNumber(c.m1)} M€ × ${formatSpanishNumber(c.share)} % = ${formatSpanishNumber(c.sales)} M€`,
  };
}

function genBreakevenExperto(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 3);

  if (variant === 0) {
    const cases: readonly { fixed: number; price: number; variable: number; units: number }[] = [
      { fixed: 144000, price: 72, variable: 40, units: 4500 },
      { fixed: 225000, price: 90, variable: 45, units: 5000 },
      { fixed: 315000, price: 110, variable: 65, units: 7000 },
      { fixed: 288000, price: 84, variable: 48, units: 8000 },
      { fixed: 390000, price: 125, variable: 60, units: 6000 },
      { fixed: 420000, price: 98, variable: 42, units: 7500 },
    ];
    const c = pick(rng, cases);
    const cm = c.price - c.variable;
    return {
      id: `exp-be-unidades-${c.fixed}-${cm}`,
      category: "breakeven",
      categoryLabel: CATEGORY_LABELS.breakeven,
      prompt: `Una planta soporta ${formatSpanishNumber(c.fixed)} € de costes fijos anuales, vende cada unidad a ${formatSpanishNumber(c.price)} € y asume ${formatSpanishNumber(c.variable)} € de coste variable. ¿Cuántas unidades necesita para alcanzar el equilibrio?`,
      unit: "unidades",
      exactAnswer: c.units,
      tolerancePct: 0.005,
      shortcut: `Margen unitario = ${formatSpanishNumber(cm)} €. Divide ${formatSpanishNumber(c.fixed)} / ${formatSpanishNumber(cm)} simplificando factores comunes = ${formatSpanishNumber(c.units)} unidades.`,
      formula: `${formatSpanishNumber(c.fixed)} € / (${formatSpanishNumber(c.price)} € - ${formatSpanishNumber(c.variable)} €) = ${formatSpanishNumber(c.units)} unidades`,
    };
  }

  if (variant === 1) {
    const cases: readonly { fixedM: number; cmPct: number; revM: number }[] = [
      { fixedM: 1.8, cmPct: 24, revM: 7.5 },
      { fixedM: 2.7, cmPct: 36, revM: 7.5 },
      { fixedM: 3.6, cmPct: 45, revM: 8 },
      { fixedM: 4.2, cmPct: 35, revM: 12 },
      { fixedM: 5.4, cmPct: 30, revM: 18 },
      { fixedM: 2.1, cmPct: 28, revM: 7.5 },
    ];
    const c = pick(rng, cases);
    return {
      id: `exp-be-rev-${c.fixedM}-${c.cmPct}`,
      category: "breakeven",
      categoryLabel: CATEGORY_LABELS.breakeven,
      prompt: `Una división tiene costes fijos de ${formatSpanishNumber(c.fixedM)} M€ al año y un margen de contribución del ${formatSpanishNumber(c.cmPct)} % sobre ventas. ¿Qué facturación mínima necesita para no perder dinero?`,
      unit: "M€",
      exactAnswer: c.revM,
      tolerancePct: 0.005,
      shortcut: `Equilibrio en ventas = Costes fijos / Margen de contribución (%). Simplifica ${formatSpanishNumber(c.fixedM)} / ${formatSpanishNumber(c.cmPct / 100)} = ${formatSpanishNumber(c.revM)} M€.`,
      formula: `${formatSpanishNumber(c.fixedM)} M€ / ${formatSpanishNumber(c.cmPct)} % = ${formatSpanishNumber(c.revM)} M€`,
    };
  }

  const cases: readonly {
    capex: number;
    rev: number;
    marginPct: number;
    fixed: number;
    months: number;
  }[] = [
    { capex: 540000, rev: 100000, marginPct: 30, fixed: 15000, months: 36 },
    { capex: 480000, rev: 120000, marginPct: 25, fixed: 10000, months: 24 },
    { capex: 360000, rev: 80000, marginPct: 35, fixed: 13000, months: 24 },
    { capex: 600000, rev: 150000, marginPct: 40, fixed: 35000, months: 24 },
    { capex: 450000, rev: 90000, marginPct: 30, fixed: 12000, months: 30 },
    { capex: 720000, rev: 160000, marginPct: 35, fixed: 26000, months: 24 },
  ];
  const c = pick(rng, cases);
  const gross = (c.rev * c.marginPct) / 100;
  const monthlyProfit = gross - c.fixed;
  return {
    id: `exp-be-payback-${c.capex}-${monthlyProfit}`,
    category: "breakeven",
    categoryLabel: CATEGORY_LABELS.breakeven,
    prompt: `Un centro requiere ${formatSpanishNumber(c.capex)} € de inversión inicial. Factura ${formatSpanishNumber(c.rev)} €/mes con un margen bruto del ${formatSpanishNumber(c.marginPct)} % y soporta ${formatSpanishNumber(c.fixed)} €/mes de costes fijos. ¿En cuántos meses recupera la inversión?`,
    unit: "meses",
    exactAnswer: c.months,
    tolerancePct: 0.005,
    shortcut: `Margen bruto mensual = ${formatSpanishNumber(gross)} €; menos ${formatSpanishNumber(c.fixed)} € de fijos = ${formatSpanishNumber(monthlyProfit)} €/mes. Divide ${formatSpanishNumber(c.capex / 1000)} / ${formatSpanishNumber(monthlyProfit / 1000)} = ${formatSpanishNumber(c.months)} meses.`,
    formula: `${formatSpanishNumber(c.capex)} € / (${formatSpanishNumber(gross)} € - ${formatSpanishNumber(c.fixed)} €) = ${formatSpanishNumber(c.months)} meses`,
  };
}

function genEstimacionExperto(rng: () => number): DrillQuestion {
  const variant = Math.floor(rng() * 2);

  if (variant === 0) {
    const cases: readonly {
      id: string;
      prompt: string;
      answer: number;
      shortcut: string;
      formula: string;
    }[] = [
      {
        id: "exp-est-cuota-1",
        prompt:
          "Supón 48 millones de habitantes, un 75 % adultos, un 25 % compradores activos que gastan 60 € al año y una firma con un 15 % de cuota. ¿Cuántos millones de euros factura la firma?",
        answer: 81,
        shortcut:
          "48 M × 75 % = 36 M; × 25 % = 9 M compradores; × 60 € = 540 M€ de mercado; 15 % de 540 = 54 + 27 = 81 M€.",
        formula: "48 M × 75 % × 25 % × 60 € × 15 % = 81 M€",
      },
      {
        id: "exp-est-cuota-2",
        prompt:
          "Supón 20 millones de hogares, un 40 % de penetración, una cuota de 15 € al mes y un competidor con un 12,5 % del mercado. ¿Cuánto factura al año?",
        answer: 180,
        shortcut:
          "8 M hogares × 180 €/año = 1.440 M€ de mercado. El 12,5 % es 1/8: 1.440 / 8 = 180 M€.",
        formula: "20 M × 40 % × 15 € × 12 × 12,5 % = 180 M€",
      },
      {
        id: "exp-est-cuota-3",
        prompt:
          "Asume 50 millones de personas, un 80 % población objetivo, un 15 % clientes anuales con gasto de 120 € y una cuota objetivo del 20 %. ¿Cuántos millones de euros supone esa cuota?",
        answer: 144,
        shortcut:
          "40 M × 15 % = 6 M clientes; × 120 € = 720 M€ totales; el 20 % (1/5) de 720 = 144 M€.",
        formula: "50 M × 80 % × 15 % × 120 € × 20 % = 144 M€",
      },
      {
        id: "exp-est-cuota-4",
        prompt:
          "Supón 40 millones de adultos, un 30 % usuarios recurrentes, un gasto medio de 25 € al año y una firma con un 18 % de cuota. ¿Cuántos millones de euros ingresa al año?",
        answer: 54,
        shortcut: "12 M usuarios × 25 € = 300 M€ totales. El 18 % de 300 son 3 × 18 = 54 M€.",
        formula: "40 M × 30 % × 25 € × 18 % = 54 M€",
      },
      {
        id: "exp-est-cuota-5",
        prompt:
          "Supón 25 millones de vehículos, un 60 % particulares, un gasto anual de 80 € en mantenimiento preventivo y un taller en red con un 12,5 % de cuota. ¿Cuánto factura al año?",
        answer: 150,
        shortcut: "15 M vehículos × 80 € = 1.200 M€ totales. Divide entre 8 (12,5 %) = 150 M€.",
        formula: "25 M × 60 % × 80 € × 12,5 % = 150 M€",
      },
    ];
    const c = pick(rng, cases);
    return {
      id: c.id,
      category: "estimacion",
      categoryLabel: CATEGORY_LABELS.estimacion,
      prompt: c.prompt,
      unit: "M€",
      exactAnswer: c.answer,
      tolerancePct: 0.02,
      shortcut: c.shortcut,
      formula: c.formula,
    };
  }

  const cases: readonly {
    id: string;
    prompt: string;
    answer: number;
    shortcut: string;
    formula: string;
  }[] = [
    {
      id: "exp-est-red-1",
      prompt:
        "Supón una cadena de 25 tiendas con 200 clientes diarios cada una, 300 días de apertura al año y un ticket medio de 16 €. ¿Cuánto factura al año en millones de euros?",
      answer: 24,
      shortcut: "25 × 200 = 5.000 clientes/día; × 300 días = 1,5 M visitas; × 16 € = 24 M€.",
      formula: "25 × 200 × 300 × 16 € = 24 M€",
    },
    {
      id: "exp-est-red-2",
      prompt:
        "Supón 40 cafeterías con 250 tickets diarios cada una, 300 días al año y un ticket medio de 4,5 €. ¿Cuál es su facturación anual en millones de euros?",
      answer: 13.5,
      shortcut: "40 × 250 = 10.000 tickets/día; × 300 = 3 M tickets/año; × 4,5 € = 13,5 M€.",
      formula: "40 × 250 × 300 × 4,5 € = 13,5 M€",
    },
    {
      id: "exp-est-red-3",
      prompt:
        "Asume una red de 30 clínicas con 40 pacientes diarios, 250 días laborables al año y una consulta media de 60 €. ¿Cuánto ingresa al año en millones de euros?",
      answer: 18,
      shortcut: "30 × 40 = 1.200 pacientes/día; × 250 = 300.000 visitas; × 60 € = 18 M€.",
      formula: "30 × 40 × 250 × 60 € = 18 M€",
    },
    {
      id: "exp-est-red-4",
      prompt:
        "Supón 50 hoteles de 80 habitaciones, ocupación media del 75 %, 300 noches operativas al año y tarifa media de 90 €. ¿Cuánto facturan al año en millones de euros?",
      answer: 81,
      shortcut:
        "75 % de 80 = 60 habitaciones/hotel; × 50 = 3.000 noches/día; × 300 = 900.000 noches; × 90 € = 81 M€.",
      formula: "50 × 80 × 75 % × 300 × 90 € = 81 M€",
    },
    {
      id: "exp-est-red-5",
      prompt:
        "Supón 20 centros de ocio con 1.500 visitas diarias, 200 días de apertura al año y entrada media de 18 €. ¿Cuál es la facturación anual en millones de euros?",
      answer: 108,
      shortcut: "20 × 1.500 = 30.000 visitas/día; × 200 = 6 M visitas/año; × 18 € = 108 M€.",
      formula: "20 × 1.500 × 200 × 18 € = 108 M€",
    },
  ];
  const c = pick(rng, cases);
  return {
    id: c.id,
    category: "estimacion",
    categoryLabel: CATEGORY_LABELS.estimacion,
    prompt: c.prompt,
    unit: "M€",
    exactAnswer: c.answer,
    tolerancePct: 0.02,
    shortcut: c.shortcut,
    formula: c.formula,
  };
}

/**
 * Generates a single mental-math drill question for the chosen mode and difficulty.
 * Pass `seed` for deterministic generation in tests or SSR hydration.
 * Default difficulty ("entrevista") preserves exact historical deterministic output.
 */
export function generateQuestion(
  mode: DrillMode,
  seed?: number,
  difficulty: DrillDifficulty = "entrevista",
): DrillQuestion {
  const effectiveSeed = seed !== undefined ? seed : Math.floor(Math.random() * 0xffffffff) >>> 0;
  const rng = createRng(effectiveSeed);
  const category: DrillCategory = mode === "mixto" ? pick(rng, ALL_CATEGORIES) : mode;

  if (difficulty === "base") {
    switch (category) {
      case "margenes":
        return genMargenesBase(rng);
      case "crecimiento":
        return genCrecimientoBase(rng);
      case "breakeven":
        return genBreakevenBase(rng);
      case "estimacion":
        return genEstimacionBase(rng);
    }
  }

  if (difficulty === "experto") {
    switch (category) {
      case "margenes":
        return genMargenesExperto(rng);
      case "crecimiento":
        return genCrecimientoExperto(rng);
      case "breakeven":
        return genBreakevenExperto(rng);
      case "estimacion":
        return genEstimacionExperto(rng);
    }
  }

  switch (category) {
    case "margenes":
      return genMargenes(rng);
    case "crecimiento":
      return genCrecimiento(rng);
    case "breakeven":
      return genBreakeven(rng);
    case "estimacion":
      return genEstimacion(rng);
  }
}

/**
 * Generates a fresh question avoiding an immediate repeat of `previousId`.
 */
export function generateNextQuestion(
  mode: DrillMode,
  previousId?: string,
  seed?: number,
  difficulty: DrillDifficulty = "entrevista",
): DrillQuestion {
  const baseSeed = seed !== undefined ? seed : Math.floor(Math.random() * 0xffffffff) >>> 0;
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = generateQuestion(mode, (baseSeed + attempt * 7919) >>> 0, difficulty);
    if (candidate.id !== previousId) return candidate;
  }
  return generateQuestion(mode, baseSeed, difficulty);
}
