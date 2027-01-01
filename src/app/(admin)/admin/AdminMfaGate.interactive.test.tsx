import { isValidElement, type ReactElement, type ReactNode, type SubmitEvent } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

const { refreshMock } = vi.hoisted(() => ({
  refreshMock: vi.fn(),
}));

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

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

import { Field } from "@/components/ui/Form";
import { clearAnnouncements, LiveRegionHost } from "@/components/ui/LiveRegion";
import { Notice } from "@/components/ui/Notice";
import { AdminMfaGate, type AdminMfaGateProps } from "./AdminMfaGate";

type AnyElement = ReactElement<Record<string, unknown>>;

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
    if (n.props.children !== undefined) {
      walk(n.props.children as ReactNode);
    }
  }
  walk(node);
  return results;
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

function getRenderedCodeField(tree: ReactNode) {
  const fieldEl = findAllElements(
    tree,
    (el) => el.type === Field && el.props.id === "admin-totp-code",
  )[0]!;
  const rendered = Field(fieldEl.props as Parameters<typeof Field>[0]);
  const input = findAllElements(
    rendered,
    (el) => el.props.id === "admin-totp-code" && el.props.name === "code",
  )[0]!;
  const errorEl = findAllElements(
    rendered,
    (el) => el.type === "p" && el.props.id === "admin-totp-code-error",
  )[0];
  return { input, errorEl };
}

function createHarness(props: AdminMfaGateProps) {
  let currentTree: ReactNode = null;
  const inputFocus = vi.fn();
  let noticeMounted = false;

  function attachRefs(tree: ReactNode) {
    let sawNotice = false;
    function walk(node: ReactNode) {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        node.forEach(walk);
        return;
      }
      if (!isValidElement<Record<string, unknown>>(node)) return;

      if (node.type === Notice) {
        sawNotice = true;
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

      if (
        node.props.id === "admin-totp-code" &&
        node.props.ref &&
        typeof node.props.ref === "object"
      ) {
        (node.props.ref as { current: unknown }).current = { focus: inputFocus };
      }

      if (node.props.children !== undefined) {
        walk(node.props.children as ReactNode);
      }
    }

    walk(tree);
    if (noticeMounted && !sawNotice) slots.delete("notice");
    noticeMounted = sawNotice;
  }

  function render() {
    currentTree = runWithSlot("gate", () => AdminMfaGate(props));
    attachRefs(currentTree);
    flushEffects();
    return currentTree;
  }

  return {
    render,
    inputFocus,
    tree: () => currentTree,
  };
}

describe("AdminMfaGate interactive flows", () => {
  beforeEach(() => {
    resetSlots();
    clearAnnouncements();
    refreshMock.mockReset();
  });

  afterEach(() => {
    clearAnnouncements();
    vi.unstubAllGlobals();
  });

  it("enrolls inline on mount, copies the manual key, and refreshes /admin after a valid code", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          mode: "enroll",
          factorId: "00000000-0000-4000-8000-000000000011",
          qrCode: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
          secret: "JBSWY3DPEHPK3PXP",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const h = createHarness({ initialMode: "enroll", initialFactorId: null });
    h.render();
    await Promise.resolve();
    await Promise.resolve();
    h.render();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/mfa/enroll",
      expect.objectContaining({ method: "POST" }),
    );

    const secretCode = findAllElements(h.tree(), (el) => el.type === "code")[0];
    expect(textOf(secretCode?.props.children)).toBe("JBSW Y3DP EHPK 3PXP");
    expect(secretCode?.props["aria-labelledby"]).toBeUndefined();
    expect(secretCode?.props["aria-label"]).toBeUndefined();

    const secretGroup = findAllElements(
      h.tree(),
      (el) =>
        el.type === "div" &&
        el.props.role === "group" &&
        el.props["aria-labelledby"] === "admin-totp-secret-label",
    )[0];
    expect(secretGroup).toBeDefined();
    expect(
      findAllElements(
        secretGroup,
        (el) => el.type === "p" && el.props.id === "admin-totp-secret-label",
      ),
    ).toHaveLength(1);
    expect(findAllElements(secretGroup, (el) => el.type === "code")).toHaveLength(1);

    const copyBtn = findAllElements(
      h.tree(),
      (el) => el.type === "button" && textOf(el.props.children) === "Copiar clave",
    )[0]!;
    await (copyBtn.props.onClick as () => Promise<void>)();
    h.render();

    expect(writeText).toHaveBeenCalledWith("JBSWY3DPEHPK3PXP");
    expect(getLiveRegions().polite).toBe("Clave manual copiada al portapapeles.");

    const input = findAllElements(
      h.tree(),
      (el) => el.props.id === "admin-totp-code" && el.props.name === "code",
    )[0]!;
    (input.props.onChange as (e: { target: { value: string } }) => void)({
      target: { value: "654321" },
    });
    h.render();

    const form = findAllElements(h.tree(), (el) => el.type === "form")[0]!;
    await (form.props.onSubmit as (e: SubmitEvent<HTMLFormElement>) => Promise<void>)({
      preventDefault: vi.fn(),
    } as unknown as SubmitEvent<HTMLFormElement>);
    h.render();

    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/admin/mfa/verify",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          factorId: "00000000-0000-4000-8000-000000000011",
          code: "654321",
        }),
      }),
    );
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it("shows accessible Spanish errors on malformed and invalid codes and lets the operator retry", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          ok: false,
          error:
            "El código no es válido o ya ha caducado. Comprueba los 6 dígitos de tu aplicación e inténtalo de nuevo.",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const h = createHarness({
      initialMode: "verify",
      initialFactorId: "00000000-0000-4000-8000-000000000022",
    });
    h.render();

    // 1. Submit malformed code -> client-side Field error, no network call
    const form1 = findAllElements(h.tree(), (el) => el.type === "form")[0]!;
    await (form1.props.onSubmit as (e: SubmitEvent<HTMLFormElement>) => Promise<void>)({
      preventDefault: vi.fn(),
    } as unknown as SubmitEvent<HTMLFormElement>);
    h.render();

    expect(fetchMock).not.toHaveBeenCalled();
    const malformedField = getRenderedCodeField(h.tree());
    expect(malformedField.errorEl?.props.role).toBe("alert");
    expect(textOf(malformedField.errorEl?.props.children)).toBe(
      "Introduce un código de 6 dígitos de tu aplicación de autenticación.",
    );
    expect(malformedField.input.props["aria-invalid"]).toBe(true);
    expect(malformedField.input.props["aria-describedby"]).toBe(
      "admin-totp-code-error admin-totp-code-hint",
    );
    expect(getLiveRegions().assertive).toBe("");
    expect(h.inputFocus).toHaveBeenCalledTimes(1);

    // 2. Editing the input clears the field error; submitting an invalid 6-digit code shows the server error
    const input1 = findAllElements(
      h.tree(),
      (el) => el.props.id === "admin-totp-code" && el.props.name === "code",
    )[0]!;
    (input1.props.onChange as (e: { target: { value: string } }) => void)({
      target: { value: "000000" },
    });
    h.render();

    const clearedField = getRenderedCodeField(h.tree());
    expect(clearedField.errorEl).toBeUndefined();
    expect(clearedField.input.props["aria-invalid"]).toBeUndefined();
    expect(clearedField.input.props["aria-describedby"]).toBe("admin-totp-code-hint");

    const form2 = findAllElements(h.tree(), (el) => el.type === "form")[0]!;
    await (form2.props.onSubmit as (e: SubmitEvent<HTMLFormElement>) => Promise<void>)({
      preventDefault: vi.fn(),
    } as unknown as SubmitEvent<HTMLFormElement>);
    h.render();

    const rejectedField = getRenderedCodeField(h.tree());
    expect(rejectedField.errorEl?.props.role).toBe("alert");
    expect(textOf(rejectedField.errorEl?.props.children)).toContain("El código no es válido");
    expect(rejectedField.input.props["aria-invalid"]).toBe(true);
    expect(rejectedField.input.props["aria-describedby"]).toBe(
      "admin-totp-code-error admin-totp-code-hint",
    );
    expect(getLiveRegions().assertive).toBe("");
    expect(refreshMock).not.toHaveBeenCalled();
    expect(h.inputFocus).toHaveBeenCalledTimes(2);

    // 3. Retry with valid code -> refreshes /admin
    const input2 = findAllElements(
      h.tree(),
      (el) => el.props.id === "admin-totp-code" && el.props.name === "code",
    )[0]!;
    (input2.props.onChange as (e: { target: { value: string } }) => void)({
      target: { value: "123456" },
    });
    h.render();

    const retryField = getRenderedCodeField(h.tree());
    expect(retryField.errorEl).toBeUndefined();
    expect(retryField.input.props["aria-invalid"]).toBeUndefined();

    const form3 = findAllElements(h.tree(), (el) => el.type === "form")[0]!;
    await (form3.props.onSubmit as (e: SubmitEvent<HTMLFormElement>) => Promise<void>)({
      preventDefault: vi.fn(),
    } as unknown as SubmitEvent<HTMLFormElement>);
    h.render();

    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the code input valid when copying the manual secret fails", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        mode: "enroll",
        factorId: "00000000-0000-4000-8000-000000000033",
        qrCode: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
        secret: "JBSWY3DPEHPK3PXP",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const h = createHarness({ initialMode: "enroll", initialFactorId: null });
    h.render();
    await Promise.resolve();
    await Promise.resolve();
    h.render();

    const copyBtn = findAllElements(
      h.tree(),
      (el) => el.type === "button" && textOf(el.props.children) === "Copiar clave",
    )[0]!;
    await (copyBtn.props.onClick as () => Promise<void>)();
    h.render();

    expect(getLiveRegions().assertive).toBe(
      "No hemos podido copiarla automáticamente. Selecciona y copia la clave a mano.",
    );
    const field = getRenderedCodeField(h.tree());
    expect(field.errorEl).toBeUndefined();
    expect(field.input.props["aria-invalid"]).toBeUndefined();
    expect(field.input.props["aria-describedby"]).toBe("admin-totp-code-hint");
  });
});
