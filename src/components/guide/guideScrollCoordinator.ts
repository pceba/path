"use client";

/**
 * Minimum distance from the top of the viewport (sticky header plus margin) where a heading counts
 * as "current". If the root scroll-padding, a heading's scroll-margin, or dynamic sticky chrome
 * pushes anchor targets lower, the threshold adapts so clicking a TOC link always marks its target
 * current.
 */
const MIN_OFFSET = 112;
const DEFAULT_ARTICLE_ID = "guia-articulo";

type CachedHeading = {
  id: string;
  docTop: number;
  scrollMarginTop: number;
};

type ProgressEntry = {
  el: HTMLElement;
  targetId: string;
  targetEl: HTMLElement | null;
  docTop: number;
  height: number;
  lastWritten: string | null;
};

type CachedGeometry = {
  rootScrollPaddingTop: number;
  headerHeight: number;
  stickyBarHeight: number;
  extraOffset: number;
  innerHeight: number;
  scrollHeight: number;
  headings: CachedHeading[];
};

export type ActiveHeadingListener = () => void;
export type ActiveHeadingUpdater = string | null | ((prev: string | null) => string | null);

export type GuideScrollCoordinator = {
  registerProgress: (el: HTMLElement, targetId?: string) => () => void;
  registerHeadings: (ids: readonly string[]) => () => void;
  registerStickyBar: (el: HTMLElement) => () => void;
  subscribeActive: (listener: ActiveHeadingListener) => () => void;
  getActiveHeading: () => string | null;
  setActiveHeading: (next: ActiveHeadingUpdater) => void;
  invalidateGeometry: () => void;
};

/**
 * Shared client scroll coordinator for long-form reading pages.
 *
 * Owns a single passive `scroll` listener, `resize` listener, `hashchange` listener,
 * `ResizeObserver`, `document.fonts.ready` subscription, and `requestAnimationFrame` loop.
 * All layout-derived geometry is cached outside the scroll callback so steady-state scroll frames
 * perform zero `getComputedStyle()` and zero `getBoundingClientRect()` queries.
 */
export function createGuideScrollCoordinator(): GuideScrollCoordinator {
  const progressEntries = new Map<HTMLElement, ProgressEntry>();
  const headingRegistrations = new Map<symbol, readonly string[]>();
  const stickyBars = new Set<HTMLElement>();
  const activeListeners = new Set<ActiveHeadingListener>();

  let activeHeading: string | null = null;
  let attached = false;
  let geometryDirty = true;
  let rafId = 0;
  let lifecycleEpoch = 0;
  let resizeObserver: ResizeObserver | null = null;
  const observedElements = new Set<Element>();

  let geometry: CachedGeometry = {
    rootScrollPaddingTop: 0,
    headerHeight: 0,
    stickyBarHeight: 0,
    extraOffset: 0,
    innerHeight: 0,
    scrollHeight: 0,
    headings: [],
  };

  const hasRegistrations = () =>
    progressEntries.size > 0 || headingRegistrations.size > 0 || stickyBars.size > 0;

  const notifyActiveListeners = () => {
    for (const listener of activeListeners) {
      listener();
    }
  };

  const setActiveInternal = (next: string | null) => {
    if (next === activeHeading) return;
    activeHeading = next;
    notifyActiveListeners();
  };

  const getMergedHeadingIds = (): string[] => {
    const seen = new Set<string>();
    const merged: string[] = [];
    for (const ids of headingRegistrations.values()) {
      for (const id of ids) {
        if (!seen.has(id)) {
          seen.add(id);
          merged.push(id);
        }
      }
    }
    return merged;
  };

  const syncObservedElements = () => {
    if (!resizeObserver || typeof document === "undefined") return;

    const desired = new Set<Element>();
    if (document.documentElement) {
      desired.add(document.documentElement);
    }

    const defaultArticle = document.getElementById(DEFAULT_ARTICLE_ID);
    if (defaultArticle) {
      desired.add(defaultArticle);
    }

    for (const entry of progressEntries.values()) {
      if (entry.targetEl) {
        desired.add(entry.targetEl);
      }
    }

    for (const barEl of stickyBars) {
      desired.add(barEl);
    }

    for (const el of observedElements) {
      if (!desired.has(el)) {
        resizeObserver.unobserve(el);
        observedElements.delete(el);
      }
    }

    for (const el of desired) {
      if (!observedElements.has(el)) {
        resizeObserver.observe(el);
        observedElements.add(el);
      }
    }
  };

  const measureGeometry = () => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    const docEl = document.documentElement;
    const scrollY = window.scrollY;
    const innerHeight = window.innerHeight;
    const scrollHeight = docEl.scrollHeight;
    const rootScrollPaddingTop = parseFloat(getComputedStyle(docEl).scrollPaddingTop) || 0;

    // Measure sticky bar and header only when a registered sticky bar is visible (non-zero height).
    let stickyBarHeight = 0;
    for (const barEl of stickyBars) {
      if (barEl.offsetHeight > 0) {
        const rectHeight = barEl.getBoundingClientRect().height;
        if (rectHeight > stickyBarHeight) {
          stickyBarHeight = rectHeight;
        }
      }
    }

    let headerHeight = 0;
    let extraOffset = 0;
    if (stickyBarHeight > 0) {
      headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      extraOffset = headerHeight + stickyBarHeight + 24;
    }

    const headingIds = getMergedHeadingIds();
    const headings: CachedHeading[] = [];
    for (const id of headingIds) {
      const el = document.getElementById(id);
      if (!el) continue;
      const scrollMarginTop = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      const docTop = el.getBoundingClientRect().top + scrollY;
      headings.push({ id: el.id, docTop, scrollMarginTop });
    }

    for (const entry of progressEntries.values()) {
      const targetEl = document.getElementById(entry.targetId);
      entry.targetEl = targetEl;
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        entry.docTop = rect.top + scrollY;
        entry.height = rect.height;
      } else {
        entry.docTop = 0;
        entry.height = 0;
      }
    }

    geometry = {
      rootScrollPaddingTop,
      headerHeight,
      stickyBarHeight,
      extraOffset,
      innerHeight,
      scrollHeight,
      headings,
    };

    geometryDirty = false;
    syncObservedElements();
  };

  const computeAndApply = () => {
    if (typeof window === "undefined") return;

    // Read phase: refresh geometry only when invalidated; steady-state scroll reads only scrollY.
    if (geometryDirty) {
      measureGeometry();
    }
    const scrollY = window.scrollY;
    const { rootScrollPaddingTop, extraOffset, innerHeight, scrollHeight, headings } = geometry;

    // Compute active heading from cached offsets.
    let nextActive: string | null = activeHeading;
    if (headings.length > 0) {
      let current: string | null = null;
      for (const h of headings) {
        const threshold = Math.max(
          MIN_OFFSET,
          rootScrollPaddingTop + h.scrollMarginTop + 16,
          extraOffset,
        );
        if (h.docTop - scrollY <= threshold) {
          current = h.id;
        } else {
          break;
        }
      }
      // If the page reaches the bottom before the final heading can scroll past threshold
      // (for example on a short closing section), highlight the hash target or last visible heading.
      if (scrollY > 0 && scrollY + innerHeight >= scrollHeight - 4) {
        const hashId = window.location.hash.slice(1);
        const hashed = headings.find((h) => h.id === hashId);
        const last = headings[headings.length - 1];
        if (hashed && hashed.docTop - scrollY < innerHeight) {
          current = hashed.id;
        } else if (last && last.docTop - scrollY < innerHeight) {
          current = last.id;
        }
      }
      nextActive = current;
    } else if (headingRegistrations.size === 0) {
      nextActive = null;
    }

    // Compute reading progress for each registered bar from cached article bounds.
    const progressUpdates: Array<{ entry: ProgressEntry; value: string }> = [];
    for (const entry of progressEntries.values()) {
      if (!entry.targetEl) continue;
      const total = entry.height - innerHeight * 0.6;
      const done = total > 0 ? Math.min(1, Math.max(0, (scrollY - entry.docTop) / total)) : 0;
      const serialized = String(done);
      if (serialized !== entry.lastWritten) {
        progressUpdates.push({ entry, value: serialized });
      }
    }

    // Write phase: apply DOM style updates and notify subscribers after all reads complete.
    for (const { entry, value } of progressUpdates) {
      entry.lastWritten = value;
      entry.el.style.setProperty("--read", value);
    }
    setActiveInternal(nextActive);
  };

  const flushFrame = () => {
    rafId = 0;
    if (!attached) return;
    computeAndApply();
  };

  const scheduleFrame = () => {
    if (!attached || typeof requestAnimationFrame === "undefined") return;
    if (!rafId) {
      rafId = requestAnimationFrame(flushFrame);
    }
  };

  const onScroll = () => {
    scheduleFrame();
  };

  const onHashChange = () => {
    scheduleFrame();
  };

  const invalidateGeometry = () => {
    geometryDirty = true;
    scheduleFrame();
  };

  const attach = () => {
    if (attached || typeof window === "undefined" || typeof document === "undefined") return;
    attached = true;
    lifecycleEpoch += 1;
    const epoch = lifecycleEpoch;

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", invalidateGeometry);
    window.addEventListener("hashchange", onHashChange);

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        invalidateGeometry();
      });
    }

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!attached || epoch !== lifecycleEpoch) return;
        invalidateGeometry();
      });
    }
  };

  const detachIfIdle = () => {
    if (!attached || hasRegistrations()) return;
    attached = false;
    lifecycleEpoch += 1;

    if (typeof window !== "undefined") {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", invalidateGeometry);
      window.removeEventListener("hashchange", onHashChange);
    }

    if (rafId && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }

    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    observedElements.clear();

    geometryDirty = true;
    geometry = {
      rootScrollPaddingTop: 0,
      headerHeight: 0,
      stickyBarHeight: 0,
      extraOffset: 0,
      innerHeight: 0,
      scrollHeight: 0,
      headings: [],
    };
    setActiveInternal(null);
  };

  const registerProgress = (el: HTMLElement, targetId = DEFAULT_ARTICLE_ID) => {
    progressEntries.set(el, {
      el,
      targetId,
      targetEl: null,
      docTop: 0,
      height: 0,
      lastWritten: null,
    });
    attach();
    geometryDirty = true;
    computeAndApply();

    return () => {
      progressEntries.delete(el);
      syncObservedElements();
      detachIfIdle();
    };
  };

  const registerHeadings = (ids: readonly string[]) => {
    const token = Symbol("heading-spy");
    headingRegistrations.set(token, ids);
    attach();
    geometryDirty = true;
    computeAndApply();

    return () => {
      headingRegistrations.delete(token);
      if (hasRegistrations()) {
        geometryDirty = true;
        scheduleFrame();
      } else {
        detachIfIdle();
      }
    };
  };

  const registerStickyBar = (el: HTMLElement) => {
    stickyBars.add(el);
    attach();
    geometryDirty = true;
    computeAndApply();

    return () => {
      stickyBars.delete(el);
      syncObservedElements();
      if (hasRegistrations()) {
        geometryDirty = true;
        scheduleFrame();
      } else {
        detachIfIdle();
      }
    };
  };

  const subscribeActive = (listener: ActiveHeadingListener) => {
    activeListeners.add(listener);
    return () => {
      activeListeners.delete(listener);
    };
  };

  const getActiveHeading = () => activeHeading;

  const setActiveHeading = (next: ActiveHeadingUpdater) => {
    const resolved = typeof next === "function" ? next(activeHeading) : next;
    setActiveInternal(resolved);
  };

  return {
    registerProgress,
    registerHeadings,
    registerStickyBar,
    subscribeActive,
    getActiveHeading,
    setActiveHeading,
    invalidateGeometry,
  };
}

export const guideScrollCoordinator = createGuideScrollCoordinator();
