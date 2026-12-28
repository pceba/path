import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeAbProportions,
  computeBurnMultiple,
  computeBurnRunway,
  computeLboSensitivity,
  computeSeedCapTable,
  computeUnitEconomics,
  computeValuationBridge,
  EXERCISE_DONE_EVENT,
  EXERCISE_DONE_KEY,
  formatSpanishNumber,
  getDoneExercises,
  getDoneExercisesSnapshot,
  gradeNumeric,
  markExerciseDone,
  parseDoneExercises,
  parseSimulatorNumber,
  resetExerciseDone,
  splitDoneExercisesSnapshot,
  subscribeExerciseDone,
} from "./simulators";

function installMockWindow() {
  const store = new Map<string, string>();
  const listeners = new Map<string, Set<EventListener>>();

  const localStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };

  const mockWindow = {
    localStorage,
    addEventListener: (type: string, fn: EventListener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: EventListener) => {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent: (event: Event) => {
      const set = listeners.get(event.type);
      if (set) {
        for (const fn of set) fn(event);
      }
      return true;
    },
  };

  vi.stubGlobal("window", mockWindow);
  return { store, mockWindow };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseDoneExercises & local completion store", () => {
  it("sanitizes missing, corrupted, non-array, and duplicate JSON", () => {
    expect(parseDoneExercises(null)).toEqual([]);
    expect(parseDoneExercises(undefined)).toEqual([]);
    expect(parseDoneExercises("")).toEqual([]);
    expect(parseDoneExercises("{broken json")).toEqual([]);
    expect(parseDoneExercises('{"slug":"consultoria"}')).toEqual([]);
    expect(
      parseDoneExercises('[123, "", "  ", "big-law", "big-law", "a,b", " data-science "]'),
    ).toEqual(["big-law", "data-science"]);
  });

  it("is SSR-safe when window is undefined", () => {
    expect(getDoneExercises()).toEqual([]);
    expect(getDoneExercisesSnapshot()).toBe("");
    expect(splitDoneExercisesSnapshot("")).toEqual([]);
    expect(markExerciseDone("private-equity")).toEqual(["private-equity"]);
    const unsubscribe = subscribeExerciseDone(() => {});
    expect(() => unsubscribe()).not.toThrow();
    expect(() => resetExerciseDone()).not.toThrow();
  });

  it("persists slugs, builds primitive snapshots, notifies subscribers, and resets cleanly", () => {
    const { store, mockWindow } = installMockWindow();
    const calls = vi.fn();
    const unsub = subscribeExerciseDone(calls);

    expect(getDoneExercises()).toEqual([]);
    expect(getDoneExercisesSnapshot()).toBe("");

    expect(markExerciseDone("banca-de-inversion")).toEqual(["banca-de-inversion"]);
    expect(calls).toHaveBeenCalledTimes(1);
    expect(store.get(EXERCISE_DONE_KEY)).toBe('["banca-de-inversion"]');

    // Marking an already-done slug is idempotent and does not re-emit.
    expect(markExerciseDone("banca-de-inversion")).toEqual(["banca-de-inversion"]);
    expect(calls).toHaveBeenCalledTimes(1);

    expect(markExerciseDone("private-equity")).toEqual(["banca-de-inversion", "private-equity"]);
    expect(calls).toHaveBeenCalledTimes(2);

    const snapshot = getDoneExercisesSnapshot();
    expect(snapshot).toBe("banca-de-inversion,private-equity");
    expect(splitDoneExercisesSnapshot(snapshot)).toEqual(["banca-de-inversion", "private-equity"]);

    // Cross-tab storage event triggers listener only for matching key or clear (null).
    mockWindow.dispatchEvent({ type: "storage", key: "other-key" } as unknown as Event);
    expect(calls).toHaveBeenCalledTimes(2);
    mockWindow.dispatchEvent({ type: "storage", key: EXERCISE_DONE_KEY } as unknown as Event);
    expect(calls).toHaveBeenCalledTimes(3);

    // Custom event triggers listener.
    mockWindow.dispatchEvent(new CustomEvent(EXERCISE_DONE_EVENT));
    expect(calls).toHaveBeenCalledTimes(4);

    resetExerciseDone();
    expect(getDoneExercises()).toEqual([]);
    expect(getDoneExercisesSnapshot()).toBe("");
    expect(calls).toHaveBeenCalledTimes(5);

    unsub();
    markExerciseDone("consultoria");
    expect(calls).toHaveBeenCalledTimes(5);
  });

  it("handles private-browsing localStorage exceptions without throwing", () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };
    vi.stubGlobal("window", {
      localStorage: throwingStorage,
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    });

    expect(getDoneExercises()).toEqual([]);
    expect(getDoneExercisesSnapshot()).toBe("");
    expect(markExerciseDone("big-law")).toEqual(["big-law"]);
    expect(() => resetExerciseDone()).not.toThrow();
  });
});

describe("parseSimulatorNumber & gradeNumeric", () => {
  it("parses Spanish numbers with financial units", () => {
    expect(parseSimulatorNumber("9,0x")).toBe(9);
    expect(parseSimulatorNumber("162 M€")).toBe(162);
    expect(parseSimulatorNumber("4.800 €")).toBe(4800);
    expect(parseSimulatorNumber("21,5 %")).toBe(21.5);
    expect(parseSimulatorNumber("10 meses")).toBe(10);
    expect(parseSimulatorNumber("11,00 €/acción")).toBe(11);
    expect(parseSimulatorNumber("no es un número")).toBeNull();
  });

  it("grades exact, close (within tolerance), wrong, and invalid inputs", () => {
    expect(gradeNumeric("162", 162, 0.02)).toMatchObject({
      status: "exact",
      valid: true,
      correct: true,
      close: false,
    });
    expect(gradeNumeric("160", 162, 0.02)).toMatchObject({
      status: "close",
      valid: true,
      correct: true,
      close: true,
    });
    expect(gradeNumeric("140", 162, 0.02)).toMatchObject({
      status: "wrong",
      valid: true,
      correct: false,
      close: false,
    });
    expect(gradeNumeric("abc", 162, 0.02)).toMatchObject({
      status: "invalid",
      valid: false,
      correct: false,
      userValue: null,
    });
    // Zero expected value (e.g. multiple expansion = 0 M€)
    expect(gradeNumeric("0", 0, 0.02)).toMatchObject({
      status: "exact",
      correct: true,
    });
    expect(gradeNumeric("5", 0, 0.02)).toMatchObject({
      status: "wrong",
      correct: false,
    });
  });

  it("re-exports Spanish number formatting cleanly", () => {
    expect(formatSpanishNumber(4800)).toBe("4.800");
    expect(formatSpanishNumber(2.65)).toBe("2,65");
  });
});

describe("computeValuationBridge (Ibérica de Componentes S.A.)", () => {
  it("matches base case 9,0x and range 8,0x–10,0x", () => {
    expect(computeValuationBridge(18, 9, 38, 8, 12)).toEqual({
      evM: 162,
      netDebtM: 30,
      equityM: 132,
      pricePerShare: 11,
    });
    expect(computeValuationBridge(18, 8, 38, 8, 12)).toEqual({
      evM: 144,
      netDebtM: 30,
      equityM: 114,
      pricePerShare: 9.5,
    });
    expect(computeValuationBridge(18, 10, 38, 8, 12)).toEqual({
      evM: 180,
      netDebtM: 30,
      equityM: 150,
      pricePerShare: 12.5,
    });
  });
});

describe("computeLboSensitivity (Iberia Envases Industriales S.L.)", () => {
  it("matches base case (8,0x, 40 % cash sweep)", () => {
    const base = computeLboSensitivity(8.0, 40);
    expect(base).toEqual({
      cashSweepM: 52,
      exitDebtM: 28,
      exitEvM: 240,
      exitEquityM: 212,
      moic: 2.65,
      irrPct: 21.5,
      growthValueM: 80,
      deleveragingValueM: 52,
      multipleValueM: 0,
    });
    expect(80 + base.growthValueM + base.deleveragingValueM + base.multipleValueM).toBe(
      base.exitEquityM,
    );
  });

  it("matches downside case (6,5x, 40 % cash sweep)", () => {
    const down = computeLboSensitivity(6.5, 40);
    expect(down).toEqual({
      cashSweepM: 52,
      exitDebtM: 28,
      exitEvM: 195,
      exitEquityM: 167,
      moic: 2.09,
      irrPct: 15.9,
      growthValueM: 80,
      deleveragingValueM: 52,
      multipleValueM: -45,
    });
    expect(80 + down.growthValueM + down.deleveragingValueM + down.multipleValueM).toBe(
      down.exitEquityM,
    );
  });

  it("recomputes returns accurately when both multiple and cash sweep move", () => {
    const up = computeLboSensitivity(9.5, 50);
    expect(up.cashSweepM).toBe(65);
    expect(up.exitDebtM).toBe(15);
    expect(up.exitEvM).toBe(285);
    expect(up.exitEquityM).toBe(270);
    expect(up.moic).toBe(3.38);
    expect(up.multipleValueM).toBe(45);
    expect(80 + up.growthValueM + up.deleveragingValueM + up.multipleValueM).toBe(up.exitEquityM);
  });
});

describe("Emprendimiento helpers (NubeTaller SaaS S.L.)", () => {
  it("computes unit economics, burn/runway, burn multiple, and seed cap table", () => {
    expect(computeUnitEconomics(150, 80, 2.5, 1200)).toEqual({
      grossMarginPerCustomer: 120,
      lifetimeMonths: 40,
      ltv: 4800,
      ltvCacRatio: 4,
      cacPaybackMonths: 10,
    });

    expect(computeBurnRunway(30000, 65000, 420000)).toEqual({
      netBurnMonthly: 35000,
      runwayMonths: 12,
    });

    expect(computeBurnMultiple(105000, 7000)).toEqual({
      newNetArr: 84000,
      burnMultiple: 1.25,
    });

    expect(computeSeedCapTable(4, 1, 10)).toEqual({
      postMoneyM: 5,
      investorPct: 20,
      esopPct: 10,
      foundersTotalPct: 70,
      cofounderPct: 35,
      effectivePreMoneyM: 3.5,
    });

    // Higher ESOP dilutes cofounders further and lowers effective pre-money
    const highEsop = computeSeedCapTable(4, 1, 15);
    expect(highEsop.foundersTotalPct).toBe(65);
    expect(highEsop.cofounderPct).toBe(32.5);
    expect(highEsop.effectivePreMoneyM).toBe(3.25);
  });
});

describe("computeAbProportions (BiciSur A/B test)", () => {
  it("matches relative lift +6,25 % and non-significant z-score ~1,29", () => {
    const ab = computeAbProportions(10000, 800, 10000, 850);
    expect(ab.rateAPct).toBe(8);
    expect(ab.rateBPct).toBe(8.5);
    expect(ab.absDiffPp).toBe(0.5);
    expect(ab.relLiftPct).toBe(6.25);
    expect(ab.zScore).toBe(1.29);
    expect(ab.significantAt5Pct).toBe(false);
  });
});
