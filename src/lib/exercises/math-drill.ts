/**
 * Deterministic mental-math drill engine for Spanish consulting and finance interviews.
 * Pure TypeScript, zero runtime dependencies, zero network calls.
 */

export type DrillCategory = "margenes" | "crecimiento" | "breakeven" | "estimacion";
export type DrillMode = "mixto" | DrillCategory;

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
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  const index = Math.floor(rng() * list.length);
  return list[Math.min(index, list.length - 1)]!;
}

function roundClean(value: number, decimals = 4): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Formats a number in crisp Spanish notation (dot thousands grouping for 4+ digits,
 * decimal comma, no trailing decimal zeros).
 */
export function formatSpanishNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return "0";
  const sign = value < 0 ? "-" : "";
  const abs = roundClean(Math.abs(value), maxDecimals);
  const fixed = abs.toFixed(maxDecimals);
  const [rawInt = "0", rawDec = ""] = fixed.split(".");
  const dec = rawDec.replace(/0+$/, "");
  const intGrouped = rawInt.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return dec ? `${sign}${intGrouped},${dec}` : `${sign}${intGrouped}`;
}

/**
 * Parses a user-entered number in Spanish or English decimal format.
 * Supports decimal comma ("7,2"), decimal dot ("7.2"), Spanish thousand dots ("4.000", "1.250,5"),
 * space thousand separators ("4 000"), leading +/-, and trailing "%" or "€".
 */
export function parseSpanishNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Strip optional trailing unit markers "%" or "€" (and spaces right before them).
  let cleaned = trimmed.replace(/\s*(?:€|%)\s*$/u, "").trim();
  if (!cleaned) return null;

  // Remove space between leading sign and first digit if any ("- 15" -> "-15").
  cleaned = cleaned.replace(/^([+-])\s+/, "$1");

  // Collapse space thousand groups ("4 000", "1 250 000,5").
  if (/^[+-]?\d{1,3}(?: \d{3})+(?:[.,]\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/ /g, "");
  }

  // Reject any unexpected characters or strings without digits.
  if (!/^[+-]?[\d.,]+$/.test(cleaned) || !/\d/.test(cleaned)) {
    return null;
  }

  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");
  let normalized = cleaned;

  if (hasComma && hasDot) {
    const lastComma = cleaned.lastIndexOf(",");
    const lastDot = cleaned.lastIndexOf(".");
    if (lastComma > lastDot) {
      // Spanish format: 1.250,5
      const [intPart, decPart, extra] = cleaned.split(",");
      if (extra !== undefined || !intPart || !decPart) return null;
      if (!/^[+-]?\d{1,3}(?:\.\d{3})+$/.test(intPart)) return null;
      if (!/^\d+$/.test(decPart)) return null;
      normalized = `${intPart.replace(/\./g, "")}.${decPart}`;
    } else {
      // English format: 1,250.5
      const [intPart, decPart, extra] = cleaned.split(".");
      if (extra !== undefined || !intPart || !decPart) return null;
      if (!/^[+-]?\d{1,3}(?:,\d{3})+$/.test(intPart)) return null;
      if (!/^\d+$/.test(decPart)) return null;
      normalized = `${intPart.replace(/,/g, "")}.${decPart}`;
    }
  } else if (hasComma) {
    const commaCount = (cleaned.match(/,/g) ?? []).length;
    if (commaCount > 1) {
      if (!/^[+-]?\d{1,3}(?:,\d{3})+$/.test(cleaned)) return null;
      normalized = cleaned.replace(/,/g, "");
    } else {
      const [intPart, decPart] = cleaned.split(",");
      if (!intPart || !decPart || !/^[+-]?\d+$/.test(intPart) || !/^\d+$/.test(decPart)) {
        return null;
      }
      normalized = `${intPart}.${decPart}`;
    }
  } else if (hasDot) {
    const dotCount = (cleaned.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      if (!/^[+-]?\d{1,3}(?:\.\d{3})+$/.test(cleaned)) return null;
      normalized = cleaned.replace(/\./g, "");
    } else if (/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(cleaned)) {
      // Spanish thousand separator (e.g. "4.000", "12.500").
      // Values like "0.125" keep the decimal dot because the integer part is 0.
      normalized = cleaned.replace(/\./g, "");
    } else {
      const [intPart, decPart] = cleaned.split(".");
      if (!intPart || !decPart || !/^[+-]?\d+$/.test(intPart) || !/^\d+$/.test(decPart)) {
        return null;
      }
      normalized = `${intPart}.${decPart}`;
    }
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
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

/**
 * Generates a single mental-math drill question for the chosen mode.
 * Pass `seed` for deterministic generation in tests or SSR hydration.
 */
export function generateQuestion(mode: DrillMode, seed?: number): DrillQuestion {
  const effectiveSeed = seed !== undefined ? seed : Math.floor(Math.random() * 0xffffffff) >>> 0;
  const rng = createRng(effectiveSeed);
  const category: DrillCategory = mode === "mixto" ? pick(rng, ALL_CATEGORIES) : mode;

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
): DrillQuestion {
  const baseSeed = seed !== undefined ? seed : Math.floor(Math.random() * 0xffffffff) >>> 0;
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = generateQuestion(mode, (baseSeed + attempt * 7919) >>> 0);
    if (candidate.id !== previousId) return candidate;
  }
  return generateQuestion(mode, baseSeed);
}
