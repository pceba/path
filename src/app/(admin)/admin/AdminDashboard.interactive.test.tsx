import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CommunityReportRecord, FeatureFlagRecord, SubmissionRecord } from "@/lib/admin/types";

// Lightweight React hook harness so we can exercise AdminDashboard's real state transitions,
// focus hooks, Notice announcements, and LiveRegionHost in Vitest's node environment without
// adding jsdom or @testing-library/react.
interface ComponentSlot {
  states: unknown[];
  refs: Array<{ current: unknown }>;
  effects: Array<{ deps: unknown[] | undefined; fn: () => void | (() => void) }>;
  callbacks: Array<{ deps: unknown[]; fn: unknown }>;
  stateIndex: number;
  refIndex: number;
  effectIndex: number;
  cbIndex: number;
}

const slots = new Map<string, ComponentSlot>();
let activeSlot: ComponentSlot;
let pendingEffects: Array<() => void> = [];

function getSlot(key: string): ComponentSlot {
  let slot = slots.get(key);
  if (!slot) {
    slot = {
      states: [],
      refs: [],
      effects: [],
      callbacks: [],
      stateIndex: 0,
      refIndex: 0,
      effectIndex: 0,
      cbIndex: 0,
    };
    slots.set(key, slot);
  }
  return slot;
}

function resetSlots() {
  slots.clear();
  pendingEffects = [];
}

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (prev === undefined || next === undefined) return true;
  if (prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useState: <T,>(initial: T | (() => T)) => {
      const slot = activeSlot;
      const idx = slot.stateIndex++;
      if (!(idx in slot.states)) {
        slot.states[idx] = typeof initial === "function" ? (initial as () => T)() : initial;
      }
      const setState = (next: T | ((prev: T) => T)) => {
        slot.states[idx] =
          typeof next === "function" ? (next as (prev: T) => T)(slot.states[idx] as T) : next;
      };
      return [slot.states[idx] as T, setState] as const;
    },
    useRef: <T,>(initial: T) => {
      const slot = activeSlot;
      const idx = slot.refIndex++;
      if (!(idx in slot.refs)) {
        slot.refs[idx] = { current: initial };
      }
      return slot.refs[idx] as { current: T };
    },
    useCallback: <T,>(fn: T, deps: unknown[]) => {
      const slot = activeSlot;
      const idx = slot.cbIndex++;
      const prev = slot.callbacks[idx];
      if (!prev || depsChanged(prev.deps, deps)) {
        slot.callbacks[idx] = { deps, fn };
      }
      return slot.callbacks[idx]!.fn as T;
    },
    useEffect: (fn: () => void | (() => void), deps?: unknown[]) => {
      const slot = activeSlot;
      const idx = slot.effectIndex++;
      const prev = slot.effects[idx];
      if (!prev || depsChanged(prev.deps, deps)) {
        slot.effects[idx] = { deps, fn };
        pendingEffects.push(() => {
          fn();
        });
      }
    },
    useSyncExternalStore: <T,>(_sub: unknown, getSnapshot: () => T) => getSnapshot(),
  };
});

import { clearAnnouncements, LiveRegionHost } from "@/components/ui/LiveRegion";
import { Notice } from "@/components/ui/Notice";
import { AdminDashboard } from "./AdminDashboard";

interface FakeElement {
  id?: string;
  tag: string;
  textContent: string;
  tabIndex?: number;
  disabled?: boolean;
  isConnected: boolean;
  focus: ReturnType<typeof vi.fn>;
}

function makeFakeElement(tag: string, id?: string, textContent = ""): FakeElement {
  return {
    id,
    tag,
    textContent,
    isConnected: true,
    disabled: false,
    focus: vi.fn(),
  };
}

function textOf(node: unknown): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function runWithSlot<T>(key: string, fn: () => T): T {
  const prev = activeSlot;
  const slot = getSlot(key);
  slot.stateIndex = 0;
  slot.refIndex = 0;
  slot.effectIndex = 0;
  slot.cbIndex = 0;
  activeSlot = slot;
  try {
    return fn();
  } finally {
    activeSlot = prev;
  }
}

function flushEffects() {
  const queued = pendingEffects.splice(0);
  for (const eff of queued) eff();
}

function getLiveRegions(): { polite: string; assertive: string } {
  const tree = runWithSlot("live-region-host", () => LiveRegionHost());
  const divs = findAllElements(tree, (el) => el.type === "div");
  const polite = divs.find((d) => d.props["data-live-region"] === "polite");
  const assertive = divs.find((d) => d.props["data-live-region"] === "assertive");
  return {
    polite: textOf(polite?.props.children),
    assertive: textOf(assertive?.props.children),
  };
}

type AnyElement = ReactElement<Record<string, unknown>>;

function findAllElements(node: ReactNode, predicate: (el: AnyElement) => boolean): AnyElement[] {
  const results: AnyElement[] = [];
  function walk(n: ReactNode) {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) {
      for (const child of n) walk(child);
      return;
    }
    if (!isValidElement<Record<string, unknown>>(n)) return;
    if (predicate(n)) results.push(n);
    if (n.props.items && Array.isArray(n.props.items)) {
      for (const item of n.props.items as Array<{ content?: ReactNode }>) {
        walk(item.content);
      }
    }
    if (n.props.children !== undefined) {
      walk(n.props.children as ReactNode);
    }
  }
  walk(node);
  return results;
}

function makeSubmission(
  id: string,
  title: string,
  status: SubmissionRecord["status"] = "pending",
): SubmissionRecord {
  return {
    id,
    kind: "evento",
    title,
    organization: "Org",
    industry_slug: "consultoria",
    url: null,
    details: "Detalles",
    contact_email: null,
    status,
    review_note: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: "2026-12-01T10:00:00Z",
    updated_at: "2026-12-01T10:00:00Z",
  };
}

function makeReport(
  id: string,
  targetId: string,
  status: CommunityReportRecord["status"] = "open",
): CommunityReportRecord {
  return {
    id,
    target_type: "question",
    target_id: targetId,
    category: "spam",
    details: "Detalle del aviso",
    status,
    created_at: "2026-12-02T10:00:00Z",
  };
}

const FLAGS: FeatureFlagRecord[] = [
  {
    key: "sponsorships_enabled",
    enabled: false,
    environments: ["production"],
    note: "Test flag",
    updated_by: null,
    updated_at: "2026-12-01T10:00:00Z",
  },
];

function createHarness(props: Parameters<typeof AdminDashboard>[0]) {
  const elements = new Map<string, FakeElement>();
  let noticeMounted = false;

  function getOrCreateEl(key: string, tag: string, id?: string, text = ""): FakeElement {
    let el = elements.get(key);
    if (!el) {
      el = makeFakeElement(tag, id, text);
      elements.set(key, el);
    }
    el.isConnected = true;
    el.textContent = text;
    return el;
  }

  function attachRefs(tree: ReactNode) {
    const mountedKeys = new Set<string>();

    function walk(node: ReactNode, path: string) {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        node.forEach((child, i) => walk(child, `${path}[${i}]`));
        return;
      }
      if (!isValidElement<Record<string, unknown>>(node)) return;

      // Render Notice so its useEffect announces into LiveRegionHost
      if (node.type === Notice) {
        noticeMounted = true;
        const noticeTree = runWithSlot("notice", () =>
          Notice(node.props as Parameters<typeof Notice>[0]),
        );
        if (isValidElement<Record<string, unknown>>(noticeTree)) {
          const refObj = noticeTree.props.ref as { current: unknown } | undefined;
          if (refObj && typeof refObj === "object") {
            refObj.current = { textContent: textOf(noticeTree.props.children) };
          }
        }
        return;
      }

      const refProp = node.props.ref;
      if (typeof refProp === "function") {
        const id = typeof node.props.id === "string" ? node.props.id : undefined;
        const key = id ?? (node.key ? `${String(node.type)}:${String(node.key)}` : path);
        mountedKeys.add(key);
        const el = getOrCreateEl(key, String(node.type), id, textOf(node.props.children));
        refProp(el);
      } else if (refProp && typeof refProp === "object" && "current" in refProp) {
        const key = `ref:${path}`;
        mountedKeys.add(key);
        const el = getOrCreateEl(key, String(node.type), undefined, textOf(node.props.children));
        (refProp as { current: unknown }).current = el;
      }

      if (node.props.items && Array.isArray(node.props.items)) {
        (node.props.items as Array<{ id: string; content?: ReactNode }>).forEach((item) => {
          walk(item.content, `${path}.tab(${item.id})`);
        });
      }
      if (node.props.children !== undefined) {
        walk(node.props.children as ReactNode, `${path}.c`);
      }
    }

    const prevNoticeMounted = noticeMounted;
    noticeMounted = false;
    walk(tree, "root");
    if (prevNoticeMounted && !noticeMounted) {
      slots.delete("notice");
    }

    // Mark any previously created fake elements that were unmounted as disconnected
    for (const [key, el] of elements.entries()) {
      if (!mountedKeys.has(key)) {
        el.isConnected = false;
      }
    }
  }

  let currentTree: ReactNode = null;

  function render() {
    currentTree = runWithSlot("dashboard", () => AdminDashboard(props));
    attachRefs(currentTree);
    flushEffects();
    return currentTree;
  }

  function findButtonByLabel(ariaLabel: string): AnyElement {
    const buttons = findAllElements(
      currentTree,
      (el) => el.type === "button" && el.props["aria-label"] === ariaLabel,
    );
    if (!buttons[0]) throw new Error(`Button not found: ${ariaLabel}`);
    return buttons[0];
  }

  function findFilterButton(label: string): AnyElement {
    const buttons = findAllElements(
      currentTree,
      (el) => el.type === "button" && textOf(el.props.children) === label,
    );
    if (!buttons[0]) throw new Error(`Filter button not found: ${label}`);
    return buttons[0];
  }

  return { render, elements, findButtonByLabel, findFilterButton };
}

describe("AdminDashboard focus management and live-region announcements", () => {
  beforeEach(() => {
    resetSlots();
    clearAnnouncements();
  });

  afterEach(() => {
    clearAnnouncements();
    vi.unstubAllGlobals();
  });

  it("moves focus to the next remaining submission card and then to the empty-state fallback after review", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ok: true,
          submission: {
            status: "approved",
            review_note: null,
            reviewed_at: "2026-12-30T10:00:00Z",
            updated_at: "2026-12-30T10:00:00Z",
          },
        }),
      }),
    );

    const h = createHarness({
      role: "owner",
      email: "admin@example.org",
      initialSubmissions: [makeSubmission("sub-1", "Envío 1"), makeSubmission("sub-2", "Envío 2")],
      initialFlags: FLAGS,
      initialMetrics: [],
      initialAudit: [],
      initialReports: [],
      initialModActions: [],
      initialSponsorships: [],
    });

    h.render();

    // Approve first submission -> removes sub-1 from pending, focuses sub-2 input
    const approve1 = h.findButtonByLabel("Aprobar Envío 1");
    await (approve1.props.onClick as () => Promise<void>)();
    h.render();

    expect(h.elements.get("review-note-sub-2")?.focus).toHaveBeenCalledTimes(1);
    expect(getLiveRegions().polite).toBe("Envío marcado como aprobada.");
    expect(getLiveRegions().assertive).toBe("");

    // Approve last remaining submission -> focuses empty-state fallback paragraph
    const approve2 = h.findButtonByLabel("Aprobar Envío 2");
    await (approve2.props.onClick as () => Promise<void>)();
    h.render();

    const emptyFallback = Array.from(h.elements.values()).find(
      (el) => el.textContent === "No hay envíos en este estado.",
    );
    expect(emptyFallback?.focus).toHaveBeenCalledTimes(1);
  });

  it("moves focus to the card input when reviewing under the 'all' filter keeps the card mounted", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ok: true,
          submission: {
            status: "approved",
            review_note: null,
            reviewed_at: "2026-12-30T10:00:00Z",
            updated_at: "2026-12-30T10:00:00Z",
          },
        }),
      }),
    );

    const h = createHarness({
      role: "owner",
      email: "admin@example.org",
      initialSubmissions: [makeSubmission("sub-1", "Envío 1")],
      initialFlags: [],
      initialMetrics: [],
      initialAudit: [],
      initialReports: [],
      initialModActions: [],
      initialSponsorships: [],
    });

    h.render();
    (h.findFilterButton("Todos").props.onClick as () => void)();
    h.render();

    const approve1 = h.findButtonByLabel("Aprobar Envío 1");
    await (approve1.props.onClick as () => Promise<void>)();
    h.render();

    expect(h.elements.get("review-note-sub-1")?.focus).toHaveBeenCalledTimes(1);
  });

  it("moves focus to the next open DSA report control, then to the moderated card when no open reports remain", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ok: true,
          reportStatus: "resolved",
          action: {
            id: 1,
            report_id: "rep-1",
            target_type: "question",
            target_id: "q-1",
            action: "hide",
            reason_code: "spam",
            statement_of_reasons: "Contenido publicitario no permitido.",
            created_at: "2026-12-30T10:00:00Z",
          },
        }),
      }),
    );

    const h = createHarness({
      role: "moderator",
      email: "mod@example.org",
      initialSubmissions: [],
      initialFlags: [],
      initialMetrics: [],
      initialAudit: [],
      initialReports: [makeReport("rep-1", "q-1"), makeReport("rep-2", "q-2")],
      initialModActions: [],
      initialSponsorships: [],
    });

    h.render();

    // Moderate first open report -> focuses second open report input
    await (h.findButtonByLabel("Ocultar contenido q-1").props.onClick as () => Promise<void>)();
    h.render();

    expect(h.elements.get("dsa-statement-rep-2")?.focus).toHaveBeenCalledTimes(1);
    expect(getLiveRegions().polite).toBe("Decisión DSA registrada en moderation_actions.");

    // Moderate last open report -> focuses moderated report card article (tabIndex={-1})
    await (h.findButtonByLabel("Descartar aviso q-2").props.onClick as () => Promise<void>)();
    h.render();

    expect(h.elements.get("article:rep-2")?.focus).toHaveBeenCalledTimes(1);
  });

  it("announces API and network errors via the assertive alert channel and re-announces repeated identical errors", async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          ok: false,
          error: "La declaración DSA debe tener al menos 10 caracteres.",
        }),
      }),
    );

    const h = createHarness({
      role: "owner",
      email: "admin@example.org",
      initialSubmissions: [],
      initialFlags: FLAGS,
      initialMetrics: [],
      initialAudit: [],
      initialReports: [makeReport("rep-1", "q-1")],
      initialModActions: [],
      initialSponsorships: [],
    });

    h.render();

    // First validation failure -> assertive live region receives error
    const hideBtn = h.findButtonByLabel("Ocultar contenido q-1");
    await (hideBtn.props.onClick as () => Promise<void>)();
    h.render();

    expect(getLiveRegions().assertive).toBe(
      "La declaración DSA debe tener al menos 10 caracteres.",
    );
    expect(getLiveRegions().polite).toBe("");

    // Second identical failure -> feedback resets to null while pending, then Notice remounts
    // and announce() clears and schedules re-application on the next animation frame.
    const pendingPromise = (hideBtn.props.onClick as () => Promise<void>)();
    h.render(); // renders with feedback === null (unmounts Notice)
    await pendingPromise;
    h.render(); // remounts Notice with identical error

    expect(frames).toHaveLength(1);
    expect(getLiveRegions().assertive).toBe("");
    frames[0]!(16);
    expect(getLiveRegions().assertive).toBe(
      "La declaración DSA debe tener al menos 10 caracteres.",
    );

    // Network error in flag toggle -> assertive live region receives network error
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await (
      h.findButtonByLabel("Activar sponsorships_enabled").props.onClick as () => Promise<void>
    )();
    h.render();

    expect(getLiveRegions().assertive).toBe("Error de red al actualizar el flag.");
  });
});
