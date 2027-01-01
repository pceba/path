import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

interface HookHarness {
  memos: Array<{ value: unknown; deps?: readonly unknown[] }>;
  callbacks: Array<{ fn: unknown; deps?: readonly unknown[] }>;
  subscriptions: Array<{ unsubscribe: () => void }>;
  cursor: { memo: number; callback: number; store: number };
  onStoreChange: () => void;
}

let activeHarness: HookHarness | null = null;

function depsChanged(
  prev: readonly unknown[] | undefined,
  next: readonly unknown[] | undefined,
): boolean {
  if (!prev || !next || prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useSyncExternalStore<T>(
      subscribe: (onStoreChange: () => void) => () => void,
      getSnapshot: () => T,
      getServerSnapshot?: () => T,
    ): T {
      const h = activeHarness;
      if (!h) {
        return actual.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
      }
      const idx = h.cursor.store++;
      if (!h.subscriptions[idx]) {
        const unsubscribe = subscribe(h.onStoreChange);
        h.subscriptions[idx] = { unsubscribe };
      }
      return getSnapshot();
    },
    useMemo<T>(factory: () => T, deps: readonly unknown[]): T {
      const h = activeHarness;
      if (!h) {
        return actual.useMemo(factory, deps);
      }
      const idx = h.cursor.memo++;
      const prev = h.memos[idx];
      if (!prev || depsChanged(prev.deps, deps)) {
        h.memos[idx] = { value: factory(), deps };
      }
      return h.memos[idx]!.value as T;
    },
    useCallback<T extends (...args: never[]) => unknown>(fn: T, deps: readonly unknown[]): T {
      const h = activeHarness;
      if (!h) {
        return actual.useCallback(fn, deps);
      }
      const idx = h.cursor.callback++;
      const prev = h.callbacks[idx];
      if (!prev || depsChanged(prev.deps, deps)) {
        h.callbacks[idx] = { fn, deps };
      }
      return h.callbacks[idx]!.fn as T;
    },
  };
});

import { useLocalSaved } from "@/components/postings/useLocalSaved";
import { useLocalApplications } from "@/components/tracker/useLocalApplications";
import type { SavedItem } from "@/lib/saved/types";
import {
  APPLICATIONS_EVENT,
  saveLocal as saveTrackerLocal,
  STORAGE_KEY as TRACKER_STORAGE_KEY,
} from "@/lib/tracker/store";
import type { Application } from "@/lib/tracker/types";
import { createLocalStoreHook } from "./create-local-store-hook";

function mountHook<T>(useHook: () => T) {
  let latest!: T;
  let renders = 0;

  const harness: HookHarness = {
    memos: [],
    callbacks: [],
    subscriptions: [],
    cursor: { memo: 0, callback: 0, store: 0 },
    onStoreChange: () => {
      Render();
    },
  };

  function Render(): T {
    activeHarness = harness;
    harness.cursor = { memo: 0, callback: 0, store: 0 };
    try {
      latest = useHook();
      renders++;
      return latest;
    } finally {
      activeHarness = null;
    }
  }

  function unmount() {
    for (const sub of harness.subscriptions) {
      sub.unsubscribe();
    }
    harness.subscriptions = [];
  }

  Render();

  return {
    get current() {
      return latest;
    },
    get renders() {
      return renders;
    },
    render: Render,
    unmount,
  };
}

function installBrowser(opts: { blocked?: boolean; initial?: Record<string, string> } = {}) {
  const store = new Map<string, string>(Object.entries(opts.initial ?? {}));
  const target = new EventTarget();
  let blocked = opts.blocked ?? false;

  const localStorage = {
    getItem: (key: string) => {
      if (blocked) throw new Error("SecurityError");
      return store.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (blocked) throw new Error("SecurityError");
      store.set(key, value);
    },
    removeItem: (key: string) => {
      if (blocked) throw new Error("SecurityError");
      store.delete(key);
    },
  };

  const eventCounts = new Map<string, number>();
  const dispatchEvent = vi.fn((event: Event) => {
    eventCounts.set(event.type, (eventCounts.get(event.type) ?? 0) + 1);
    return target.dispatchEvent(event);
  });

  vi.stubGlobal("window", {
    localStorage,
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent,
  });

  return {
    store,
    dispatchEvent,
    countEvents: (type: string) => eventCounts.get(type) ?? 0,
    resetEventCounts: () => eventCounts.clear(),
    setBlocked: (next: boolean) => {
      blocked = next;
    },
  };
}

const sampleSaved: SavedItem = {
  kind: "posting",
  ref: "https://example.test/postings/1",
  data: { title: "Analyst", company: "Firma" },
  created_at: "2026-12-01T10:00:00.000Z",
};

const sampleApp: Application = {
  id: "app-1",
  firm: "Alantra",
  industry: "investment-banking",
  role: "Analyst Intern",
  stage: "interes",
  applied_on: null,
  next_step: null,
  next_step_on: null,
  checklist: [],
  url: "https://example.test/jobs/alantra-1",
  notes: null,
  contact_name: null,
  contact_role: null,
  contact_url_or_email: null,
  created_at: "2026-12-30T10:00:00.000Z",
  updated_at: "2026-12-30T10:00:00.000Z",
};

describe("createLocalStoreHook", () => {
  afterEach(() => {
    activeHarness = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns null items during SSR for hydration gating", () => {
    const useTestStore = createLocalStoreHook<string>({
      storageKey: "test.ssr.v1",
      event: "test:ssr",
      parseStored: (raw) => (raw ? (JSON.parse(raw) as string[]) : []),
      serialize: (items) => JSON.stringify(items),
      saveLocal: () => true,
      clearLocal: () => {},
    });

    function Probe() {
      const { items, persisted } = useTestStore();
      return createElement("span", null, `${items === null ? "null" : "ready"}:${persisted}`);
    }

    expect(renderToString(createElement(Probe))).toBe("<span>null:true</span>");
  });

  it("reads initial storage, persists writes, reacts to storage events, and clears with single event dispatch", () => {
    const storageName = "test.normal.v1";
    const eventName = "test:normal";
    const env = installBrowser({ initial: { [storageName]: JSON.stringify(["a"]) } });

    const useTestStore = createLocalStoreHook<string>({
      storageKey: storageName,
      event: eventName,
      parseStored: (raw) => (raw ? (JSON.parse(raw) as string[]) : []),
      serialize: (items) => JSON.stringify(items),
      saveLocal: (items) => {
        try {
          window.localStorage.setItem(storageName, JSON.stringify(items));
          return true;
        } catch {
          return false;
        }
      },
      clearLocal: () => {
        try {
          window.localStorage.removeItem(storageName);
        } catch {
          /* ignore */
        }
      },
    });

    const hook = mountHook(useTestStore);
    expect(hook.current.items).toEqual(["a"]);
    expect(hook.current.persisted).toBe(true);

    const ok = hook.current.save(["a", "b"]);
    expect(ok).toBe(true);
    expect(hook.current.items).toEqual(["a", "b"]);
    expect(hook.current.persisted).toBe(true);
    expect(env.store.get(storageName)).toBe(JSON.stringify(["a", "b"]));
    expect(env.countEvents(eventName)).toBe(1);

    // External tab update via storage event refreshes snapshot.
    env.store.set(storageName, JSON.stringify(["from-other-tab"]));
    window.dispatchEvent(new Event("storage"));
    expect(hook.current.items).toEqual(["from-other-tab"]);

    env.resetEventCounts();
    hook.current.clear();
    expect(hook.current.items).toEqual([]);
    expect(hook.current.persisted).toBe(true);
    expect(env.store.has(storageName)).toBe(false);
    expect(env.countEvents(eventName)).toBe(1);

    hook.unmount();
  });

  it("falls back to memory when storage is blocked and recovers on clear or later successful write", () => {
    const storageName = "test.blocked.v1";
    const eventName = "test:blocked";
    const env = installBrowser({ blocked: true });

    const useTestStore = createLocalStoreHook<string>({
      storageKey: storageName,
      event: eventName,
      parseStored: (raw) => (raw ? (JSON.parse(raw) as string[]) : []),
      serialize: (items) => JSON.stringify(items),
      saveLocal: (items) => {
        try {
          window.localStorage.setItem(storageName, JSON.stringify(items));
          window.dispatchEvent(new Event(eventName));
          return true;
        } catch {
          return false;
        }
      },
      clearLocal: () => {
        try {
          window.localStorage.removeItem(storageName);
          window.dispatchEvent(new Event(eventName));
        } catch {
          /* ignore */
        }
      },
    });

    const hook = mountHook(useTestStore);
    expect(hook.current.items).toEqual([]);
    expect(hook.current.persisted).toBe(true);

    const ok = hook.current.save(["in-memory"]);
    expect(ok).toBe(false);
    expect(hook.current.items).toEqual(["in-memory"]);
    expect(hook.current.persisted).toBe(false);
    expect(env.countEvents(eventName)).toBe(1);

    // Clearing while storage is still blocked resets memory and still notifies once.
    env.resetEventCounts();
    hook.current.clear();
    expect(hook.current.items).toEqual([]);
    expect(hook.current.persisted).toBe(true);
    expect(env.countEvents(eventName)).toBe(1);

    // Fail once more, then unblock storage: synchronous store dispatch must see reset memory/failed.
    expect(hook.current.save(["temp"])).toBe(false);
    expect(hook.current.persisted).toBe(false);

    env.setBlocked(false);
    env.resetEventCounts();
    expect(hook.current.save(["persisted-now"])).toBe(true);
    expect(hook.current.items).toEqual(["persisted-now"]);
    expect(hook.current.persisted).toBe(true);
    expect(env.store.get(storageName)).toBe(JSON.stringify(["persisted-now"]));
    expect(env.countEvents(eventName)).toBe(1);

    hook.unmount();
  });
});

describe("useLocalSaved and useLocalApplications wrappers", () => {
  afterEach(() => {
    activeHarness = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("useLocalSaved preserves SSR null, boolean save return, and single path:saved event", () => {
    function Probe() {
      const { items } = useLocalSaved();
      return createElement("span", null, items === null ? "null" : "ready");
    }
    expect(renderToString(createElement(Probe))).toBe("<span>null</span>");

    const env = installBrowser();
    const hook = mountHook(useLocalSaved);
    expect(hook.current.items).toEqual([]);

    const savedOk: boolean = hook.current.save([sampleSaved]);
    expect(savedOk).toBe(true);
    expect(hook.current.items).toHaveLength(1);
    expect(hook.current.persisted).toBe(true);
    expect(env.countEvents("path:saved")).toBe(1);

    env.setBlocked(true);
    env.resetEventCounts();
    const blockedOk: boolean = hook.current.save([sampleSaved]);
    expect(blockedOk).toBe(false);
    expect(hook.current.persisted).toBe(false);
    expect(env.countEvents("path:saved")).toBe(1);

    env.resetEventCounts();
    hook.current.clear();
    expect(hook.current.items).toEqual([]);
    expect(hook.current.persisted).toBe(true);
    expect(env.countEvents("path:saved")).toBe(1);

    hook.unmount();
  });

  it("useLocalApplications preserves void save, fires path:applications once on success and failure, and receives direct saveLocal updates", () => {
    function Probe() {
      const { items } = useLocalApplications();
      return createElement("span", null, items === null ? "null" : "ready");
    }
    expect(renderToString(createElement(Probe))).toBe("<span>null</span>");

    const env = installBrowser();
    const hook = mountHook(useLocalApplications);
    expect(hook.current.items).toEqual([]);

    // Normal save: store dispatches APPLICATIONS_EVENT once; hook must not dispatch a second time.
    const ret = hook.current.save([sampleApp]);
    expect(ret).toBeUndefined();
    expect(hook.current.items?.map((a) => a.firm)).toEqual(["Alantra"]);
    expect(hook.current.persisted).toBe(true);
    expect(env.store.get(TRACKER_STORAGE_KEY)).toContain('"firm":"Alantra"');
    expect(env.countEvents(APPLICATIONS_EVENT)).toBe(1);

    // Normal clear: store dispatches APPLICATIONS_EVENT once; hook must not dispatch a second time.
    env.resetEventCounts();
    hook.current.clear();
    expect(hook.current.items).toEqual([]);
    expect(hook.current.persisted).toBe(true);
    expect(env.countEvents(APPLICATIONS_EVENT)).toBe(1);

    // Direct call to tracker/store.ts saveLocal still fires APPLICATIONS_EVENT once and updates subscribers.
    env.resetEventCounts();
    expect(saveTrackerLocal([sampleApp])).toBe(true);
    expect(env.countEvents(APPLICATIONS_EVENT)).toBe(1);
    expect(hook.current.items?.map((a) => a.firm)).toEqual(["Alantra"]);

    // Blocked storage save & clear: store does not dispatch, so factory dispatches once each.
    env.setBlocked(true);
    env.resetEventCounts();
    hook.current.save([{ ...sampleApp, firm: "McKinsey" }]);
    expect(hook.current.items?.map((a) => a.firm)).toEqual(["McKinsey"]);
    expect(hook.current.persisted).toBe(false);
    expect(env.countEvents(APPLICATIONS_EVENT)).toBe(1);

    env.resetEventCounts();
    hook.current.clear();
    expect(hook.current.items).toEqual([]);
    expect(hook.current.persisted).toBe(true);
    expect(env.countEvents(APPLICATIONS_EVENT)).toBe(1);

    hook.unmount();
  });
});
