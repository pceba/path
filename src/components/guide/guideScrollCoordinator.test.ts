import { afterEach, describe, expect, it, vi } from "vitest";
import { createGuideScrollCoordinator } from "./guideScrollCoordinator";

type MockElement = {
  id: string;
  docTop: number;
  height: number;
  offsetHeight: number;
  scrollMarginTop: string;
  styleValues: Map<string, string>;
  style: {
    setProperty: (name: string, value: string) => void;
    getPropertyValue: (name: string) => string;
  };
  getBoundingClientRect: () => DOMRect;
};

type Harness = {
  scrollY: number;
  innerHeight: number;
  scrollHeight: number;
  rootScrollPaddingTop: string;
  hash: string;
  headerHeight: number;
  elements: Map<string, MockElement>;
  listeners: Map<string, Set<EventListener>>;
  scrollListenerOptions: Array<boolean | AddEventListenerOptions | undefined>;
  rafQueue: Map<number, FrameRequestCallback>;
  canceledRafs: number[];
  observedElements: Set<Element>;
  disconnectedObservers: number;
  getComputedStyleSpy: ReturnType<typeof vi.fn>;
  getBoundingClientRectSpy: ReturnType<typeof vi.fn>;
  querySelectorSpy: ReturnType<typeof vi.fn>;
  resolveFontsReady: () => void;
  createElement: (opts: {
    id?: string;
    docTop?: number;
    height?: number;
    offsetHeight?: number;
    scrollMarginTop?: string;
  }) => MockElement;
  dispatchWindowEvent: (type: string) => void;
  triggerResizeObserver: () => void;
  flushRaf: () => void;
  resetMeasureSpies: () => void;
  cleanup: () => void;
};

function setupDomHarness(): Harness {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalGetComputedStyle = globalThis.getComputedStyle;
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancelRaf = globalThis.cancelAnimationFrame;

  const elements = new Map<string, MockElement>();
  const listeners = new Map<string, Set<EventListener>>();
  const scrollListenerOptions: Array<boolean | AddEventListenerOptions | undefined> = [];
  const rafQueue = new Map<number, FrameRequestCallback>();
  const canceledRafs: number[] = [];
  const observedElements = new Set<Element>();
  const observerCallbacks: ResizeObserverCallback[] = [];
  let nextRafId = 1;
  let resolveFontsReady = () => {};
  const fontsReady = new Promise<void>((resolve) => {
    resolveFontsReady = resolve;
  });

  const getBoundingClientRectSpy = vi.fn();
  const getComputedStyleSpy = vi.fn();
  const querySelectorSpy = vi.fn();

  const harness: Harness = {
    scrollY: 0,
    innerHeight: 800,
    scrollHeight: 3000,
    rootScrollPaddingTop: "76px",
    hash: "",
    headerHeight: 60,
    elements,
    listeners,
    scrollListenerOptions,
    rafQueue,
    canceledRafs,
    observedElements,
    disconnectedObservers: 0,
    getComputedStyleSpy,
    getBoundingClientRectSpy,
    querySelectorSpy,
    resolveFontsReady: () => resolveFontsReady(),
    createElement({
      id = "",
      docTop = 0,
      height = 40,
      offsetHeight = height,
      scrollMarginTop = "0px",
    }) {
      const styleValues = new Map<string, string>();
      const el: MockElement = {
        id,
        docTop,
        height,
        offsetHeight,
        scrollMarginTop,
        styleValues,
        style: {
          setProperty(name: string, value: string) {
            styleValues.set(name, value);
          },
          getPropertyValue(name: string) {
            return styleValues.get(name) ?? "";
          },
        },
        getBoundingClientRect() {
          getBoundingClientRectSpy(el.id || "anonymous");
          const top = el.docTop - harness.scrollY;
          return {
            top,
            bottom: top + el.height,
            left: 0,
            right: 100,
            width: 100,
            height: el.height,
            x: 0,
            y: top,
            toJSON: () => ({}),
          } as DOMRect;
        },
      };
      if (id) elements.set(id, el);
      return el;
    },
    dispatchWindowEvent(type: string) {
      const set = listeners.get(type);
      if (!set) return;
      for (const fn of [...set]) {
        fn({ type } as Event);
      }
    },
    triggerResizeObserver() {
      for (const cb of [...observerCallbacks]) {
        cb([], {} as ResizeObserver);
      }
    },
    flushRaf() {
      const entries = [...rafQueue.entries()];
      rafQueue.clear();
      for (const [, cb] of entries) {
        cb(16);
      }
    },
    resetMeasureSpies() {
      getComputedStyleSpy.mockClear();
      getBoundingClientRectSpy.mockClear();
      querySelectorSpy.mockClear();
    },
    cleanup() {
      globalThis.window = originalWindow;
      globalThis.document = originalDocument;
      globalThis.getComputedStyle = originalGetComputedStyle;
      globalThis.ResizeObserver = originalResizeObserver;
      globalThis.requestAnimationFrame = originalRaf;
      globalThis.cancelAnimationFrame = originalCancelRaf;
    },
  };

  const docElement = {
    id: "__documentElement__",
    get scrollHeight() {
      return harness.scrollHeight;
    },
  } as unknown as HTMLElement;

  const headerEl = {
    getBoundingClientRect() {
      getBoundingClientRectSpy("header");
      return { height: harness.headerHeight } as DOMRect;
    },
  };

  querySelectorSpy.mockImplementation((selector: string) => {
    if (selector === "header") return headerEl;
    return null;
  });

  getComputedStyleSpy.mockImplementation((target: unknown) => {
    if (target === docElement) {
      return { scrollPaddingTop: harness.rootScrollPaddingTop } as CSSStyleDeclaration;
    }
    const mock = target as MockElement | undefined;
    return { scrollMarginTop: mock?.scrollMarginTop ?? "0px" } as CSSStyleDeclaration;
  });

  class MockResizeObserver {
    private readonly cb: ResizeObserverCallback;
    constructor(cb: ResizeObserverCallback) {
      this.cb = cb;
      observerCallbacks.push(cb);
    }
    observe(el: Element) {
      observedElements.add(el);
    }
    unobserve(el: Element) {
      observedElements.delete(el);
    }
    disconnect() {
      harness.disconnectedObservers += 1;
      observedElements.clear();
      const idx = observerCallbacks.indexOf(this.cb);
      if (idx >= 0) observerCallbacks.splice(idx, 1);
    }
  }

  const fakeWindow = {
    get scrollY() {
      return harness.scrollY;
    },
    get innerHeight() {
      return harness.innerHeight;
    },
    location: {
      get hash() {
        return harness.hash;
      },
    },
    addEventListener(
      type: string,
      listener: EventListener,
      options?: boolean | AddEventListenerOptions,
    ) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
      if (type === "scroll") {
        scrollListenerOptions.push(options);
      }
    },
    removeEventListener(type: string, listener: EventListener) {
      listeners.get(type)?.delete(listener);
    },
  };

  const fakeDocument = {
    documentElement: docElement,
    fonts: { ready: fontsReady },
    getElementById(id: string) {
      return (elements.get(id) as unknown as HTMLElement | undefined) ?? null;
    },
    querySelector: querySelectorSpy,
  };

  globalThis.window = fakeWindow as unknown as Window & typeof globalThis;
  globalThis.document = fakeDocument as unknown as Document;
  globalThis.getComputedStyle = getComputedStyleSpy as unknown as typeof getComputedStyle;
  globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
  globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
    const id = nextRafId++;
    rafQueue.set(id, cb);
    return id;
  }) as typeof requestAnimationFrame;
  globalThis.cancelAnimationFrame = ((id: number) => {
    if (rafQueue.delete(id)) {
      canceledRafs.push(id);
    }
  }) as typeof cancelAnimationFrame;

  return harness;
}

let activeHarness: Harness | null = null;

afterEach(() => {
  activeHarness?.cleanup();
  activeHarness = null;
});

describe("guideScrollCoordinator", () => {
  it("registers a single passive scroll listener and runs 0 DOM layout queries during steady-state scrolling", () => {
    const h = (activeHarness = setupDomHarness());
    const coordinator = createGuideScrollCoordinator();

    const progressEl = h.createElement({ id: "progress-bar" });
    h.createElement({ id: "guia-articulo", docTop: 200, height: 2400 });
    h.createElement({ id: "h1", docTop: 400, scrollMarginTop: "40px" });
    h.createElement({ id: "h2", docTop: 1100, scrollMarginTop: "40px" });
    h.createElement({ id: "h3", docTop: 1900, scrollMarginTop: "40px" });
    const hiddenBar = h.createElement({ id: "mobile-bar", height: 0, offsetHeight: 0 });

    const unsubProgress = coordinator.registerProgress(progressEl as unknown as HTMLElement);
    const unsubTocA = coordinator.registerHeadings(["h1", "h2", "h3"]);
    const unsubTocB = coordinator.registerHeadings(["h1", "h2", "h3"]);
    const unsubBar = coordinator.registerStickyBar(hiddenBar as unknown as HTMLElement);

    // Exactly one passive scroll listener across progress + two TOC consumers + sticky bar.
    expect(h.listeners.get("scroll")?.size).toBe(1);
    expect(h.scrollListenerOptions[0]).toEqual({ passive: true });
    expect(h.listeners.get("resize")?.size).toBe(1);
    expect(h.listeners.get("hashchange")?.size).toBe(1);

    // Hidden mobile bar (offsetHeight === 0) must not query <header> on desktop.
    expect(h.querySelectorSpy).not.toHaveBeenCalledWith("header");

    // Steady-state scrolling must trigger 0 getComputedStyle and 0 getBoundingClientRect calls.
    h.resetMeasureSpies();

    h.scrollY = 300;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBe("h1");
    expect(Number(progressEl.style.getPropertyValue("--read"))).toBeCloseTo(
      (300 - 200) / (2400 - 800 * 0.6),
      5,
    );

    h.scrollY = 1000;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBe("h2");

    h.scrollY = 2200;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBe("h3");
    expect(Number(progressEl.style.getPropertyValue("--read"))).toBe(1);

    expect(h.getComputedStyleSpy).toHaveBeenCalledTimes(0);
    expect(h.getBoundingClientRectSpy).toHaveBeenCalledTimes(0);
    expect(h.querySelectorSpy).toHaveBeenCalledTimes(0);

    unsubBar();
    unsubTocB();
    unsubTocA();
    unsubProgress();
  });

  it("matches exact threshold formula Math.max(112, rootPad + margin + 16, extraOffset)", () => {
    const h = (activeHarness = setupDomHarness());
    const coordinator = createGuideScrollCoordinator();

    // Case 1: MIN_OFFSET (112) wins when rootPad + margin + 16 = 60 + 20 + 16 = 96.
    h.rootScrollPaddingTop = "60px";
    h.createElement({ id: "sec-a", docTop: 500, scrollMarginTop: "20px" });
    h.createElement({ id: "sec-b", docTop: 900, scrollMarginTop: "20px" });
    const unsubHeadings = coordinator.registerHeadings(["sec-a", "sec-b"]);

    // docTop - scrollY = 500 - 387 = 113 > 112 -> null
    h.scrollY = 387;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBeNull();

    // docTop - scrollY = 500 - 388 = 112 <= 112 -> sec-a
    h.scrollY = 388;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBe("sec-a");

    // Case 2: visible sticky bar sets extraOffset = header(60) + bar(48) + 24 = 132 > 112.
    const visibleBar = h.createElement({ id: "mobile-bar", height: 48, offsetHeight: 48 });
    const unsubBar = coordinator.registerStickyBar(visibleBar as unknown as HTMLElement);
    expect(h.querySelectorSpy).toHaveBeenCalledWith("header");

    // docTop - scrollY = 900 - 767 = 133 > 132 -> still sec-a
    h.scrollY = 767;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBe("sec-a");

    // docTop - scrollY = 900 - 768 = 132 <= 132 -> sec-b
    h.scrollY = 768;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBe("sec-b");

    unsubBar();
    unsubHeadings();
  });

  it("handles bottom-of-page fallback preferring a visible hash target or the last visible heading", () => {
    const h = (activeHarness = setupDomHarness());
    const coordinator = createGuideScrollCoordinator();

    h.innerHeight = 800;
    h.scrollHeight = 2000;
    h.createElement({ id: "first", docTop: 300, scrollMarginTop: "40px" });
    h.createElement({ id: "second", docTop: 1500, scrollMarginTop: "40px" });
    h.createElement({ id: "third", docTop: 1750, scrollMarginTop: "40px" });

    const unsub = coordinator.registerHeadings(["first", "second", "third"]);

    // At the bottom of the page (scrollY = 1200, scrollY + innerHeight = 2000 >= 1996).
    // Neither second (top=300) nor third (top=550) crossed threshold (132), so fallback picks last visible heading.
    h.scrollY = 1200;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBe("third");

    // When URL hash points to a visible heading (#second), bottom fallback prefers it.
    h.hash = "#second";
    h.dispatchWindowEvent("hashchange");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBe("second");

    // Scroll back to top (scrollY = 0) does not trigger bottom fallback.
    h.scrollY = 0;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBeNull();

    unsub();
  });

  it("broadcasts setActiveHeading overrides immediately to all subscribed consumers", () => {
    const h = (activeHarness = setupDomHarness());
    const coordinator = createGuideScrollCoordinator();

    h.createElement({ id: "a", docTop: 400 });
    h.createElement({ id: "b", docTop: 1000 });
    const unsubHeadings = coordinator.registerHeadings(["a", "b"]);

    const listenerA = vi.fn();
    const listenerB = vi.fn();
    const unsubA = coordinator.subscribeActive(listenerA);
    const unsubB = coordinator.subscribeActive(listenerB);

    coordinator.setActiveHeading("b");
    expect(coordinator.getActiveHeading()).toBe("b");
    expect(listenerA).toHaveBeenCalledTimes(1);
    expect(listenerB).toHaveBeenCalledTimes(1);

    coordinator.setActiveHeading((prev) => (prev === "b" ? "a" : null));
    expect(coordinator.getActiveHeading()).toBe("a");
    expect(listenerA).toHaveBeenCalledTimes(2);
    expect(listenerB).toHaveBeenCalledTimes(2);

    unsubA();
    unsubB();
    unsubHeadings();
  });

  it("refreshes cached geometry on ResizeObserver, window resize, and document.fonts.ready", async () => {
    const h = (activeHarness = setupDomHarness());
    const coordinator = createGuideScrollCoordinator();

    const progressEl = h.createElement({ id: "progress-bar" });
    const articleEl = h.createElement({ id: "guia-articulo", docTop: 200, height: 1800 });
    const h1 = h.createElement({ id: "h1", docTop: 400, scrollMarginTop: "40px" });
    const h2 = h.createElement({ id: "h2", docTop: 1000, scrollMarginTop: "40px" });

    const unsubProgress = coordinator.registerProgress(progressEl as unknown as HTMLElement);
    const unsubHeadings = coordinator.registerHeadings(["h1", "h2"]);

    // ResizeObserver must observe both #guia-articulo and document.documentElement.
    expect(h.observedElements.has(articleEl as unknown as Element)).toBe(true);
    expect(h.observedElements.has(document.documentElement)).toBe(true);

    // Simulate layout shift (e.g. toggling reading size or expanding <details> above the article).
    articleEl.docTop = 500;
    articleEl.height = 2400;
    h1.docTop = 700;
    h2.docTop = 1500;

    h.scrollY = 600;
    h.resetMeasureSpies();

    // Trigger ResizeObserver invalidation -> next rAF re-measures geometry once.
    h.triggerResizeObserver();
    h.flushRaf();
    expect(h.getBoundingClientRectSpy).toHaveBeenCalled();
    expect(coordinator.getActiveHeading()).toBe("h1");
    expect(Number(progressEl.style.getPropertyValue("--read"))).toBeCloseTo(
      (600 - 500) / (2400 - 800 * 0.6),
      5,
    );

    // Subsequent scroll uses refreshed cache with 0 DOM queries.
    h.resetMeasureSpies();
    h.scrollY = 1400;
    h.dispatchWindowEvent("scroll");
    h.flushRaf();
    expect(coordinator.getActiveHeading()).toBe("h2");
    expect(h.getComputedStyleSpy).toHaveBeenCalledTimes(0);
    expect(h.getBoundingClientRectSpy).toHaveBeenCalledTimes(0);

    // Window resize invalidates geometry.
    h.dispatchWindowEvent("resize");
    h.flushRaf();
    expect(h.getComputedStyleSpy).toHaveBeenCalled();

    // document.fonts.ready invalidates geometry.
    h.resetMeasureSpies();
    h.resolveFontsReady();
    await Promise.resolve();
    h.flushRaf();
    expect(h.getComputedStyleSpy).toHaveBeenCalled();

    unsubHeadings();
    unsubProgress();
  });

  it("cleans up all listeners, observers, and pending rAF when the last subscriber unmounts", async () => {
    const h = (activeHarness = setupDomHarness());
    const coordinator = createGuideScrollCoordinator();

    const progressEl = h.createElement({ id: "progress-bar" });
    h.createElement({ id: "guia-articulo", docTop: 200, height: 1800 });
    h.createElement({ id: "h1", docTop: 400 });
    h.createElement({ id: "h2", docTop: 900 });

    const unsubProgress = coordinator.registerProgress(progressEl as unknown as HTMLElement);
    const unsubHeadings = coordinator.registerHeadings(["h1", "h2"]);

    // Queue a pending rAF before unmounting.
    h.scrollY = 350;
    h.dispatchWindowEvent("scroll");
    expect(h.rafQueue.size).toBe(1);

    // Unmount first registration: coordinator stays active.
    unsubProgress();
    expect(h.listeners.get("scroll")?.size).toBe(1);

    // Unmount last registration: everything detaches cleanly.
    unsubHeadings();
    expect(h.listeners.get("scroll")?.size).toBe(0);
    expect(h.listeners.get("resize")?.size).toBe(0);
    expect(h.listeners.get("hashchange")?.size).toBe(0);
    expect(h.disconnectedObservers).toBe(1);
    expect(h.canceledRafs.length).toBe(1);
    expect(h.rafQueue.size).toBe(0);
    expect(coordinator.getActiveHeading()).toBeNull();

    // Late fonts.ready resolution after unmount must be ignored.
    h.resetMeasureSpies();
    h.resolveFontsReady();
    await Promise.resolve();
    expect(h.rafQueue.size).toBe(0);
    expect(h.getComputedStyleSpy).toHaveBeenCalledTimes(0);
  });
});
