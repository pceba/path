/**
 * Browser-local exercise completion store and pure math/grading helpers
 * for the interactive industry case simulators.
 * Zero runtime dependencies, zero network/tracking calls, SSR-safe.
 */

import { formatSpanishNumber, parseSpanishNumber } from "@/lib/exercises/math-drill";

export { formatSpanishNumber, parseSpanishNumber };

export const EXERCISE_DONE_KEY = "path:exercise-done.v1";
export const EXERCISE_DONE_EVENT = "path:exercise-done-change";

function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/* ----------------------------------------------------- local completion store */

/**
 * Sanitizes raw JSON from localStorage into a deduplicated list of exercise slugs.
 * Never throws on malformed or unexpected values.
 */
export function parseDoneExercises(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== "string") continue;
      const slug = item.trim();
      if (!slug || slug.includes(",") || seen.has(slug)) continue;
      seen.add(slug);
      out.push(slug);
    }
    return out;
  } catch {
    return [];
  }
}

/** Reads completed exercise slugs from localStorage (SSR- and private-mode-safe). */
export function getDoneExercises(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return parseDoneExercises(window.localStorage.getItem(EXERCISE_DONE_KEY));
  } catch {
    return [];
  }
}

/** Primitive snapshot string suitable for React's useSyncExternalStore. */
export function getDoneExercisesSnapshot(): string {
  return getDoneExercises().join(",");
}

/** Splits a primitive snapshot returned by getDoneExercisesSnapshot back into slugs. */
export function splitDoneExercisesSnapshot(snapshot: string): string[] {
  if (!snapshot) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of snapshot.split(",")) {
    const slug = part.trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
  }
  return out;
}

function notifyExerciseDoneChange(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(EXERCISE_DONE_EVENT));
  } catch {
    // Ignore environments where CustomEvent dispatch is restricted.
  }
}

/** Marks an industry exercise slug as completed locally and notifies subscribers. */
export function markExerciseDone(slug: string): string[] {
  const cleaned = slug.trim();
  const current = getDoneExercises();
  if (!cleaned || cleaned.includes(",")) return current;
  if (current.includes(cleaned)) return current;
  const next = [...current, cleaned];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(EXERCISE_DONE_KEY, JSON.stringify(next));
    } catch {
      // Private browsing / quota errors: fail silently without crashing UI.
    }
    notifyExerciseDoneChange();
  }
  return next;
}

/** Clears all locally stored completed exercises and notifies subscribers. */
export function resetExerciseDone(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(EXERCISE_DONE_KEY);
  } catch {
    // Ignore storage access errors.
  }
  notifyExerciseDoneChange();
}

/**
 * Subscribes to both same-tab completion updates and cross-tab localStorage updates.
 * Safe to pass directly as the subscribe argument to useSyncExternalStore.
 */
export function subscribeExerciseDone(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onCustom = () => listener();
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === EXERCISE_DONE_KEY) {
      listener();
    }
  };

  window.addEventListener(EXERCISE_DONE_EVENT, onCustom);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener(EXERCISE_DONE_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

/* ----------------------------------------------------------- numeric grading */

export type NumericGradeStatus = "invalid" | "exact" | "close" | "wrong";

export type NumericGradeResult = {
  status: NumericGradeStatus;
  valid: boolean;
  /** True when exact or within tolerancePct. */
  correct: boolean;
  /** True when not exact, yet accepted within tolerancePct. */
  close: boolean;
  userValue: number | null;
  expected: number;
  diffPct: number | null;
};

/**
 * Strips common financial/unit suffixes entered by users (e.g. "9,0x", "162 M€", "10 meses")
 * before delegating to parseSpanishNumber.
 */
export function parseSimulatorNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withoutUnits = trimmed
    .replace(/\s*(?:m€|€\/acción|€\/mes|€|%|x|meses|mes|pp)\s*$/iu, "")
    .trim();
  return parseSpanishNumber(withoutUnits);
}

/**
 * Grades a user-entered numeric string against an expected number with relative tolerance.
 * tolerancePct is a ratio (e.g. 0.02 = ±2%).
 */
export function gradeNumeric(
  raw: string,
  expected: number,
  tolerancePct = 0.02,
): NumericGradeResult {
  const userValue = parseSimulatorNumber(raw);
  if (userValue === null) {
    return {
      status: "invalid",
      valid: false,
      correct: false,
      close: false,
      userValue: null,
      expected,
      diffPct: null,
    };
  }

  const tol = Math.max(0, tolerancePct);
  const absExpected = Math.abs(expected);

  if (absExpected === 0) {
    const absDiff = Math.abs(userValue);
    if (absDiff <= 1e-6) {
      return {
        status: "exact",
        valid: true,
        correct: true,
        close: false,
        userValue,
        expected,
        diffPct: 0,
      };
    }
    if (absDiff <= tol + 1e-9) {
      return {
        status: "close",
        valid: true,
        correct: true,
        close: true,
        userValue,
        expected,
        diffPct: roundTo(absDiff, 6),
      };
    }
    return {
      status: "wrong",
      valid: true,
      correct: false,
      close: false,
      userValue,
      expected,
      diffPct: roundTo(absDiff, 6),
    };
  }

  const diffPct = Math.abs(userValue - expected) / absExpected;
  if (diffPct <= 1e-6) {
    return {
      status: "exact",
      valid: true,
      correct: true,
      close: false,
      userValue,
      expected,
      diffPct: 0,
    };
  }
  if (diffPct <= tol + 1e-9) {
    return {
      status: "close",
      valid: true,
      correct: true,
      close: true,
      userValue,
      expected,
      diffPct: roundTo(diffPct, 6),
    };
  }
  return {
    status: "wrong",
    valid: true,
    correct: false,
    close: false,
    userValue,
    expected,
    diffPct: roundTo(diffPct, 6),
  };
}

/* ------------------------------------------- Investment Banking: EV -> Equity */

export type ValuationBridgeResult = {
  evM: number;
  netDebtM: number;
  equityM: number;
  pricePerShare: number;
};

/** Computes EV, Net Debt, Equity Value, and implied price per share (in M€ and €/share). */
export function computeValuationBridge(
  ebitdaM: number,
  multiple: number,
  grossDebtM: number,
  cashM: number,
  sharesM: number,
): ValuationBridgeResult {
  const evM = roundTo(ebitdaM * multiple, 2);
  const netDebtM = roundTo(grossDebtM - cashM, 2);
  const equityM = roundTo(evM - netDebtM, 2);
  const pricePerShare = sharesM > 0 ? roundTo(equityM / sharesM, 2) : 0;
  return { evM, netDebtM, equityM, pricePerShare };
}

/* ------------------------------------------ Private Equity: Paper LBO model */

export const LBO_CASE_PARAMS = {
  entryEbitdaM: 20,
  entryMultiple: 8,
  entryEvM: 160,
  entryDebtM: 80,
  entryEquityM: 80,
  yearlyEbitdaM: [22, 24, 26, 28, 30] as const,
  totalEbitdaM: 130,
  exitEbitdaM: 30,
  years: 5,
} as const;

export type LboSensitivityResult = {
  cashSweepM: number;
  exitDebtM: number;
  exitEvM: number;
  exitEquityM: number;
  moic: number;
  irrPct: number;
  growthValueM: number;
  deleveragingValueM: number;
  multipleValueM: number;
};

/**
 * Computes 5-year Paper LBO returns and waterfall decomposition for
 * Iberia Envases Industriales S.L.
 * @param exitMultiple Exit EV/EBITDA multiple (e.g. 8.0 or 6.5)
 * @param cashSweepPct Percentage of cumulative Y1..Y5 EBITDA (130 M€) swept to repay debt (0–100, e.g. 40 for 40 %)
 */
export function computeLboSensitivity(
  exitMultiple: number,
  cashSweepPct: number,
): LboSensitivityResult {
  const {
    entryEbitdaM,
    entryMultiple,
    entryDebtM,
    entryEquityM,
    totalEbitdaM,
    exitEbitdaM,
    years,
  } = LBO_CASE_PARAMS;
  const sweepRatio = Math.max(0, cashSweepPct) / 100;
  const cashSweepM = roundTo(totalEbitdaM * sweepRatio, 2);
  const exitDebtM = roundTo(entryDebtM - cashSweepM, 2);
  const exitEvM = roundTo(exitEbitdaM * exitMultiple, 2);
  const exitEquityM = roundTo(exitEvM - exitDebtM, 2);
  const rawMoic = entryEquityM > 0 ? exitEquityM / entryEquityM : 0;
  const moic = roundTo(rawMoic, 2);
  const irrPct = rawMoic > 0 ? roundTo((Math.pow(rawMoic, 1 / years) - 1) * 100, 1) : -100;

  const growthValueM = roundTo((exitEbitdaM - entryEbitdaM) * entryMultiple, 2);
  const deleveragingValueM = roundTo(entryDebtM - exitDebtM, 2);
  const multipleValueM = roundTo(exitEbitdaM * (exitMultiple - entryMultiple), 2);

  return {
    cashSweepM,
    exitDebtM,
    exitEvM,
    exitEquityM,
    moic,
    irrPct,
    growthValueM,
    deleveragingValueM,
    multipleValueM,
  };
}

/* ----------------------------------- Emprendimiento: Unit Economics & Cap Table */

export type UnitEconomicsResult = {
  grossMarginPerCustomer: number;
  lifetimeMonths: number;
  ltv: number;
  ltvCacRatio: number;
  cacPaybackMonths: number;
};

/**
 * Computes SaaS unit economics on a gross-margin basis.
 * @param arpu Monthly average revenue per user (€)
 * @param grossMarginPct Gross margin percentage (0–100, e.g. 80)
 * @param monthlyChurnPct Monthly logo churn percentage (0–100, e.g. 2.5)
 * @param cac Customer acquisition cost (€)
 */
export function computeUnitEconomics(
  arpu: number,
  grossMarginPct: number,
  monthlyChurnPct: number,
  cac: number,
): UnitEconomicsResult {
  const grossMarginPerCustomer = roundTo(arpu * (grossMarginPct / 100), 2);
  const churnRatio = monthlyChurnPct / 100;
  const lifetimeMonths = churnRatio > 0 ? roundTo(1 / churnRatio, 2) : 0;
  const ltv = roundTo(grossMarginPerCustomer * lifetimeMonths, 2);
  const ltvCacRatio = cac > 0 ? roundTo(ltv / cac, 2) : 0;
  const cacPaybackMonths =
    grossMarginPerCustomer > 0 ? roundTo(cac / grossMarginPerCustomer, 2) : 0;
  return {
    grossMarginPerCustomer,
    lifetimeMonths,
    ltv,
    ltvCacRatio,
    cacPaybackMonths,
  };
}

export type BurnRunwayResult = {
  netBurnMonthly: number;
  runwayMonths: number;
};

/** Computes monthly net burn and conservative cash runway in months. */
export function computeBurnRunway(
  mrr: number,
  monthlyOpex: number,
  cashOnHand: number,
): BurnRunwayResult {
  const netBurnMonthly = roundTo(Math.max(0, monthlyOpex - mrr), 2);
  const runwayMonths = netBurnMonthly > 0 ? roundTo(cashOnHand / netBurnMonthly, 2) : Infinity;
  return { netBurnMonthly, runwayMonths };
}

export type BurnMultipleResult = {
  newNetArr: number;
  burnMultiple: number;
};

/** Computes quarterly/period Burn Multiple = Net Burn / New Net ARR. */
export function computeBurnMultiple(
  periodNetBurn: number,
  periodNewNetMrr: number,
): BurnMultipleResult {
  const newNetArr = roundTo(periodNewNetMrr * 12, 2);
  const burnMultiple = newNetArr > 0 ? roundTo(periodNetBurn / newNetArr, 2) : 0;
  return { newNetArr, burnMultiple };
}

export type SeedCapTableResult = {
  postMoneyM: number;
  investorPct: number;
  esopPct: number;
  foundersTotalPct: number;
  cofounderPct: number;
  effectivePreMoneyM: number;
};

/**
 * Computes Seed round ownership with an ESOP pool carved out of the pre-money valuation
 * (diluting only the two equal cofounders).
 * @param preMoneyM Pre-money valuation in M€ (e.g. 4)
 * @param investmentM Investment amount in M€ (e.g. 1)
 * @param esopPostPct Post-money ESOP pool percentage (0–100, e.g. 10)
 */
export function computeSeedCapTable(
  preMoneyM: number,
  investmentM: number,
  esopPostPct: number,
): SeedCapTableResult {
  const postMoneyM = roundTo(preMoneyM + investmentM, 2);
  const investorPct = postMoneyM > 0 ? roundTo((investmentM / postMoneyM) * 100, 1) : 0;
  const esopPct = roundTo(Math.max(0, Math.min(100 - investorPct, esopPostPct)), 1);
  const foundersTotalPct = roundTo(Math.max(0, 100 - investorPct - esopPct), 1);
  const cofounderPct = roundTo(foundersTotalPct / 2, 1);
  const effectivePreMoneyM = roundTo((foundersTotalPct / 100) * postMoneyM, 2);

  return {
    postMoneyM,
    investorPct,
    esopPct,
    foundersTotalPct,
    cofounderPct,
    effectivePreMoneyM,
  };
}

/* ------------------------------------------- Data Science: A/B proportions */

export type AbProportionResult = {
  rateAPct: number;
  rateBPct: number;
  absDiffPp: number;
  relLiftPct: number;
  pooledStdErr: number;
  zScore: number;
  significantAt5Pct: boolean;
};

/** Computes two-proportion z-test summary for an A/B experiment. */
export function computeAbProportions(
  nA: number,
  convA: number,
  nB: number,
  convB: number,
): AbProportionResult {
  const pA = nA > 0 ? convA / nA : 0;
  const pB = nB > 0 ? convB / nB : 0;
  const rateAPct = roundTo(pA * 100, 2);
  const rateBPct = roundTo(pB * 100, 2);
  const absDiffPp = roundTo((pB - pA) * 100, 2);
  const relLiftPct = pA > 0 ? roundTo(((pB - pA) / pA) * 100, 2) : 0;

  const totalN = nA + nB;
  const pooledP = totalN > 0 ? (convA + convB) / totalN : 0;
  const pooledStdErr =
    nA > 0 && nB > 0 ? roundTo(Math.sqrt(pooledP * (1 - pooledP) * (1 / nA + 1 / nB)), 5) : 0;
  const zScore = pooledStdErr > 0 ? roundTo((pB - pA) / pooledStdErr, 2) : 0;

  return {
    rateAPct,
    rateBPct,
    absDiffPp,
    relLiftPct,
    pooledStdErr,
    zScore,
    significantAt5Pct: Math.abs(zScore) >= 1.96,
  };
}
