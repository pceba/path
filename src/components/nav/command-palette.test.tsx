import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { CommandPalette } from "./CommandPalette";

describe("CommandPalette markup", () => {
  const out = renderToStaticMarkup(<CommandPalette open onClose={() => {}} />);

  it("renders an inline Cerrar button in the search bar instead of a kbd Esc badge", () => {
    const closeButtons = out.match(/<button[^>]*aria-label="Cerrar"[^>]*>/g) ?? [];
    expect(closeButtons).toHaveLength(1);
    expect(closeButtons[0]).toContain('type="button"');
    expect(out).toMatch(/<button[^>]*aria-label="Cerrar"[^>]*><svg /);
  });

  it("uses the shorter placeholder while keeping the full aria-label", () => {
    expect(out).toContain('placeholder="Buscar en Path…"');
    expect(out).toContain('aria-label="Buscar industrias, guías, ofertas, herramientas o alertas"');
  });

  it("shows the Esc cerrar hint in the desktop footer alongside arrow and Enter hints", () => {
    expect(out).toContain("<kbd>↑</kbd> <kbd>↓</kbd> moverse");
    expect(out).toContain("<kbd>↵</kbd> abrir");
    expect(out).toContain("<kbd>Esc</kbd> cerrar");
  });

  it("keeps Dialog hideTitle enabled", () => {
    expect(out).toContain('data-placement="top"');
    expect(out).toMatch(/<div class="sr-only"><h2[^>]*>Buscar en Path<\/h2><\/div>/);
  });
});

interface HookHarness {
  states: unknown[];
  refs: Array<{ current: unknown }>;
  memos: Array<{ value: unknown; deps?: unknown[] }>;
  cursor: { state: number; ref: number; memo: number };
}

function createHarness(): HookHarness {
  return {
    states: [],
    refs: [],
    memos: [],
    cursor: { state: 0, ref: 0, memo: 0 },
  };
}

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (!prev || !next || prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

type ElementWithProps = ReactElement<{
  children?: ReactNode;
  "aria-label"?: string;
  role?: string;
  value?: string;
  "aria-selected"?: boolean;
  onClick?: () => void;
  onChange?: (e: { target: { value: string } }) => void;
  onKeyDown?: (e: { key: string; preventDefault: () => void }) => void;
  onClose?: () => void;
}>;

function findElements(
  node: ReactNode,
  predicate: (el: ElementWithProps) => boolean,
): ElementWithProps[] {
  const matches: ElementWithProps[] = [];
  function walk(n: ReactNode) {
    if (Array.isArray(n)) {
      for (const child of n) walk(child);
      return;
    }
    if (!n || typeof n !== "object" || !("type" in n)) return;
    const el = n as ElementWithProps;
    if (predicate(el)) matches.push(el);
    if (el.props?.children) walk(el.props.children);
  }
  walk(node);
  return matches;
}

describe("CommandPalette close button behavior", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetModules();
    vi.doUnmock("react");
  });

  it("wires the Cerrar button to Dialog onClose, resetting query, active selection, and linger state", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("document", { getElementById: () => null });
    const harness = createHarness();

    vi.resetModules();
    vi.doMock("react", async (importOriginal) => {
      const actual = await importOriginal<typeof import("react")>();
      return {
        ...actual,
        useId: () => "palette-test",
        useState<T>(initial: T | (() => T)) {
          const idx = harness.cursor.state++;
          if (!(idx in harness.states)) {
            harness.states[idx] = typeof initial === "function" ? (initial as () => T)() : initial;
          }
          const setState = (next: T | ((prev: T) => T)) => {
            const prev = harness.states[idx] as T;
            harness.states[idx] = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
          };
          return [harness.states[idx] as T, setState] as const;
        },
        useRef<T>(initial: T) {
          const idx = harness.cursor.ref++;
          if (!(idx in harness.refs)) {
            harness.refs[idx] = { current: initial };
          }
          return harness.refs[idx] as { current: T };
        },
        useMemo<T>(factory: () => T, deps?: unknown[]) {
          const idx = harness.cursor.memo++;
          const prev = harness.memos[idx];
          if (!prev || depsChanged(prev.deps, deps)) {
            harness.memos[idx] = { value: factory(), deps };
          }
          return harness.memos[idx]!.value as T;
        },
      };
    });

    const { CommandPalette: InteractivePalette } = await import("./CommandPalette");
    const onClose = vi.fn();

    function render(open: boolean) {
      harness.cursor = { state: 0, ref: 0, memo: 0 };
      return InteractivePalette({ open, onClose }) as ElementWithProps;
    }

    let tree = render(true);
    const input = findElements(tree, (el) => el.type === "input")[0]!;
    input.props.onChange?.({ target: { value: "banca" } });

    tree = render(true);
    const filteredInput = findElements(tree, (el) => el.type === "input")[0]!;
    expect(filteredInput.props.value).toBe("banca");
    filteredInput.props.onKeyDown?.({ key: "ArrowDown", preventDefault: () => {} });

    tree = render(true);
    const optionsBeforeClose = findElements(tree, (el) => el.props?.role === "option");
    expect(optionsBeforeClose[1]?.props["aria-selected"]).toBe(true);

    const closeBtn = findElements(
      tree,
      (el) => el.type === "button" && el.props?.["aria-label"] === "Cerrar",
    )[0]!;
    expect(closeBtn.props.onClick).toBe(tree.props.onClose);

    closeBtn.props.onClick?.();
    expect(onClose).toHaveBeenCalledTimes(1);

    // While lingering after close, content stays mounted with reset query and active index 0.
    tree = render(false);
    const resetInput = findElements(tree, (el) => el.type === "input")[0]!;
    expect(resetInput.props.value).toBe("");
    const optionsAfterClose = findElements(tree, (el) => el.props?.role === "option");
    expect(optionsAfterClose[0]?.props["aria-selected"]).toBe(true);

    // After the 320 ms exit animation timer, content unmounts cleanly.
    vi.advanceTimersByTime(320);
    tree = render(false);
    expect(findElements(tree, (el) => el.type === "input")).toHaveLength(0);
  });
});
