"use client";

import { useCallback, useEffect, useRef } from "react";

export type FocusRef = { readonly current: HTMLElement | null };

export interface FocusableElement {
  focus(options?: FocusOptions): void;
  isConnected?: boolean;
  disabled?: boolean;
}

/**
 * Returns true when `el` is a live, enabled element that can receive programmatic focus.
 * Safe in SSR/Node environments where DOM globals do not exist.
 */
export function isFocusableElement(el: unknown): el is FocusableElement {
  if (!el || typeof el !== "object") return false;
  const candidate = el as FocusableElement;
  if (typeof candidate.focus !== "function") return false;
  if (candidate.isConnected === false) return false;
  if (candidate.disabled === true) return false;
  return true;
}

/**
 * Programmatically focuses `el` if it is focusable. Returns true when focus was invoked.
 * SSR-safe: does nothing when `el` is null/undefined or disconnected.
 */
export function focusElement(
  el: FocusableElement | null | undefined,
  options?: FocusOptions,
): boolean {
  if (!isFocusableElement(el)) return false;
  if (options) el.focus(options);
  else el.focus();
  return true;
}

export interface FocusableHeadingElement extends FocusableElement {
  tabIndex?: number;
  hasAttribute?(qualifiedName: string): boolean;
  setAttribute?(qualifiedName: string, value: string): void;
}

/**
 * Programmatically focuses a heading element, ensuring `tabindex="-1"` when its `tabIndex` is
 * negative and no `tabindex` attribute exists so it can receive focus without entering sequential
 * `Tab` order. Returns true when focus was invoked. SSR-safe.
 */
export function focusHeading(
  el: FocusableHeadingElement | null | undefined,
  options?: FocusOptions,
): boolean {
  if (!isFocusableElement(el)) return false;
  if (
    typeof el.hasAttribute === "function" &&
    typeof el.setAttribute === "function" &&
    !el.hasAttribute("tabindex") &&
    typeof el.tabIndex === "number" &&
    el.tabIndex < 0
  ) {
    el.setAttribute("tabindex", "-1");
  }
  return focusElement(el, options);
}

function ensureProgrammaticallyFocusable(el: HTMLElement): HTMLElement {
  if (
    typeof el.hasAttribute === "function" &&
    typeof el.setAttribute === "function" &&
    !el.hasAttribute("tabindex") &&
    typeof el.tabIndex === "number" &&
    el.tabIndex < 0
  ) {
    el.setAttribute("tabindex", "-1");
  }
  return el;
}

/**
 * Fallback for server-rendered pages (e.g. PageHeader h1) when no explicit React ref was passed.
 * Ensures the heading is programmatically focusable (`tabindex="-1"`) without altering tab order.
 */
export function focusHeadingFallback(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const heading = document.querySelector<HTMLElement>("main h1, h1");
  if (!heading) return null;
  return ensureProgrammaticallyFocusable(heading);
}

export interface ResolveDismissFallbackOptions {
  /** Optional container to scope `selectors` queries (defaults to `document`). */
  root?: ParentNode | null;
  /** CSS selectors tried in order before `fallbackIds` and `focusHeadingFallback()`. */
  selectors?: readonly string[];
  /** Element IDs tried in order via `document.getElementById(id)`. */
  fallbackIds?: readonly string[];
  /** Whether to fall back to `focusHeadingFallback()` at the end. Defaults to `true`. */
  includeHeadingFallback?: boolean;
}

/**
 * Resolves the next logical focus target when a self-unmounting control or banner disappears:
 * tries `selectors` in order (within `root` or `document`), then `fallbackIds`, and finally
 * `focusHeadingFallback()`. Ensures non-interactive fallback containers receive `tabindex="-1"`.
 * SSR-safe in Node.
 */
export function resolveDismissFallback(
  options: ResolveDismissFallbackOptions = {},
): HTMLElement | null {
  const { root, selectors = [], fallbackIds = [], includeHeadingFallback = true } = options;
  const hasDocument = typeof document !== "undefined";
  const queryRoot = root ?? (hasDocument ? document : null);

  if (queryRoot && typeof queryRoot.querySelector === "function") {
    for (const selector of selectors) {
      const match = queryRoot.querySelector<HTMLElement>(selector);
      if (match && isFocusableElement(match)) {
        return ensureProgrammaticallyFocusable(match);
      }
    }
  }

  if (hasDocument && typeof document.getElementById === "function") {
    for (const id of fallbackIds) {
      const el = document.getElementById(id);
      if (el && isFocusableElement(el)) {
        return ensureProgrammaticallyFocusable(el);
      }
    }
  }

  return includeHeadingFallback ? focusHeadingFallback() : null;
}

/**
 * Pure helper for `useListRemovalFocus`: given the remaining item IDs after a deletion and the
 * index of the deleted row, picks the next remaining item, or the previous item if the last row
 * was deleted, or `null` when the list is now empty.
 */
export function pickRemovalTargetId(
  remainingIds: readonly string[],
  removedIndex: number,
): string | null {
  if (remainingIds.length === 0) return null;
  const clamped = Math.max(0, Math.min(removedIndex, remainingIds.length - 1));
  return remainingIds[clamped] ?? null;
}

export type RovingOrientation = "both" | "horizontal";

/**
 * Pure, SSR-safe helper for roving-tabindex keyboard navigation (radiogroups and tablists).
 * Returns the next wrapped index for arrow keys, `Home`, and `End`, or `null` when the key
 * is unhandled or `count <= 0`. Defaults to `"both"` (two-axis arrows for `role="radiogroup"`);
 * pass `"horizontal"` for `role="tablist"` so vertical arrows do not block page scroll.
 */
export function nextRovingIndex(
  key: string,
  currentIndex: number,
  count: number,
  orientation: RovingOrientation = "both",
): number | null {
  if (count <= 0) return null;
  const last = count - 1;
  if (key === "ArrowRight" || (orientation === "both" && key === "ArrowDown")) {
    return currentIndex >= last ? 0 : currentIndex + 1;
  }
  if (key === "ArrowLeft" || (orientation === "both" && key === "ArrowUp")) {
    return currentIndex <= 0 ? last : currentIndex - 1;
  }
  if (key === "Home") return 0;
  if (key === "End") return last;
  return null;
}

export interface FocusOnTransitionOptions {
  /** When false, skip focusing on this transition. Defaults to true. */
  enabled?: boolean;
  /** Optional predicate evaluated inside the effect (avoids reading refs during render). */
  shouldFocus?: () => boolean;
  /** Passed to `element.focus()`. */
  preventScroll?: boolean;
  /** Custom focus handler (e.g. `el.focus()` + `el.select()`). */
  onFocus?: (el: HTMLElement) => void;
}

/**
 * Moves focus to `targetRef.current` whenever `transitionKey` changes after initial mount.
 * Skips initial mount so page loads keep focus at the document start (WCAG 2.2 SC 2.4.3).
 */
export function useFocusOnTransition(
  transitionKey: unknown,
  targetRef: FocusRef,
  options?: FocusOnTransitionOptions,
): void {
  const mountedRef = useRef(false);
  const prevKeyRef = useRef(transitionKey);
  const targetBoxRef = useRef(targetRef);
  const optionsRef = useRef(options);

  useEffect(() => {
    targetBoxRef.current = targetRef;
    optionsRef.current = options;
  });

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      prevKeyRef.current = transitionKey;
      return;
    }
    if (Object.is(prevKeyRef.current, transitionKey)) return;
    prevKeyRef.current = transitionKey;

    const opts = optionsRef.current;
    if (opts?.enabled === false) return;
    if (opts?.shouldFocus && !opts.shouldFocus()) return;

    const target = targetBoxRef.current.current;
    if (!isFocusableElement(target)) return;
    if (opts?.onFocus) {
      opts.onFocus(target as unknown as HTMLElement);
    } else {
      focusElement(target, opts?.preventScroll ? { preventScroll: true } : undefined);
    }
  }, [transitionKey]);
}

export interface ReturnFocusOptions {
  /** Element to focus when `isOpen` changes from false to true. */
  initialFocusRef?: FocusRef;
  /** Passed to `element.focus()`. */
  preventScroll?: boolean;
  /** Custom focus handler when opening (e.g. select an input). */
  onOpenFocus?: (el: HTMLElement) => void;
  /** Optional predicate evaluated inside the effect before returning focus on close. */
  shouldReturnFocus?: () => boolean;
  /** Lazy fallback resolver when both `triggerRef` and `fallbackRef` are unavailable. */
  getFallback?: () => HTMLElement | null;
}

/**
 * Manages focus across open/close transitions for inline forms, confirmations, panels, and
 * dismissible banners. Skips initial mount; optionally focuses `initialFocusRef` when opening,
 * and restores focus to `triggerRef` (or `fallbackRef` / `getFallback`) when closing.
 */
export function useReturnFocus(
  isOpen: boolean,
  triggerRef: FocusRef,
  fallbackRef?: FocusRef,
  options?: ReturnFocusOptions,
): void {
  const wasOpenRef = useRef(isOpen);
  const triggerBoxRef = useRef(triggerRef);
  const fallbackBoxRef = useRef(fallbackRef);
  const optionsRef = useRef(options);

  useEffect(() => {
    triggerBoxRef.current = triggerRef;
    fallbackBoxRef.current = fallbackRef;
    optionsRef.current = options;
  });

  useEffect(() => {
    const wasOpen = wasOpenRef.current;
    if (wasOpen === isOpen) return;
    wasOpenRef.current = isOpen;

    const opts = optionsRef.current;
    const focusOpts = opts?.preventScroll ? { preventScroll: true } : undefined;

    if (!wasOpen && isOpen) {
      const initial = opts?.initialFocusRef?.current;
      if (isFocusableElement(initial)) {
        if (opts?.onOpenFocus) opts.onOpenFocus(initial as unknown as HTMLElement);
        else focusElement(initial, focusOpts);
      }
      return;
    }

    if (wasOpen && !isOpen) {
      if (opts?.shouldReturnFocus && !opts.shouldReturnFocus()) return;
      const restore = () => {
        if (focusElement(triggerBoxRef.current.current, focusOpts)) return;
        if (focusElement(fallbackBoxRef.current?.current, focusOpts)) return;
        const lazyFallback = opts?.getFallback?.() ?? null;
        focusElement(lazyFallback, focusOpts);
      };
      const trigger = triggerBoxRef.current.current as FocusableElement | null;
      // A sibling slot (e.g. PageActionSlot via useSyncExternalStore) may still be queued to
      // flip `disabled` back to `false` right after passive effects flush; wait one microtask
      // before falling back so focus returns to the re-enabled opener.
      if (
        trigger &&
        trigger.isConnected !== false &&
        trigger.disabled === true &&
        typeof queueMicrotask === "function"
      ) {
        let cancelled = false;
        queueMicrotask(() => {
          if (!cancelled) restore();
        });
        return () => {
          cancelled = true;
        };
      }
      restore();
    }
  }, [isOpen]);
}

export interface DismissFocusOptions {
  /** Passed to `element.focus()`. Defaults to `true` to prevent viewport jumps on dismiss. */
  preventScroll?: boolean;
  /** Lazy fallback resolver when `targetRef` is omitted or unavailable. */
  getFallback?: () => HTMLElement | null;
}

/**
 * Wraps `useReturnFocus` for self-unmounting controls and dismissible banners that should only
 * transfer focus after explicit user activation. Call `markDismissed()` inside the click/activate
 * handler right before hiding the element; background or route-driven hides stay a no-op.
 */
export function useDismissFocus(
  isVisible: boolean,
  targetRef?: FocusRef,
  options?: DismissFocusOptions,
): {
  markDismissed: () => void;
  cancelDismiss: () => void;
} {
  const emptyRef = useRef<HTMLElement>(null);
  const dismissedByUserRef = useRef(false);

  const markDismissed = useCallback(() => {
    dismissedByUserRef.current = true;
  }, []);

  const cancelDismiss = useCallback(() => {
    dismissedByUserRef.current = false;
  }, []);

  useReturnFocus(isVisible, targetRef ?? emptyRef, undefined, {
    preventScroll: options?.preventScroll ?? true,
    shouldReturnFocus: () => {
      if (!dismissedByUserRef.current) return false;
      dismissedByUserRef.current = false;
      return true;
    },
    getFallback: options?.getFallback,
  });

  useEffect(() => {
    if (isVisible) {
      dismissedByUserRef.current = false;
    }
  }, [isVisible]);

  return { markDismissed, cancelDismiss };
}

export interface ListRemovalFocusOptions {
  /** Passed to `element.focus()`. */
  preventScroll?: boolean;
  /** Lazy fallback resolver when the list empties and `fallbackRef` is unavailable. */
  getFallback?: () => HTMLElement | null;
}

/**
 * Preserves keyboard focus when a list row is deleted. Call `recordRemoval(id)` right before
 * removing the row; once `id` leaves `itemIds`, focus moves to the next remaining row, the
 * previous row if the last item was removed, or `fallbackRef` / `getFallback` when empty.
 */
export function useListRemovalFocus(
  itemIds: readonly string[],
  getElement: (id: string) => HTMLElement | null | undefined,
  fallbackRef?: FocusRef,
  options?: ListRemovalFocusOptions,
): {
  recordRemoval: (id: string) => void;
  cancelRemoval: () => void;
} {
  const pendingRef = useRef<{ id: string; index: number } | null>(null);
  const itemIdsRef = useRef(itemIds);
  const getElementRef = useRef(getElement);
  const fallbackBoxRef = useRef(fallbackRef);
  const optionsRef = useRef(options);

  useEffect(() => {
    itemIdsRef.current = itemIds;
    getElementRef.current = getElement;
    fallbackBoxRef.current = fallbackRef;
    optionsRef.current = options;
  });

  const recordRemoval = useCallback((id: string) => {
    const index = itemIdsRef.current.indexOf(id);
    if (index >= 0) {
      pendingRef.current = { id, index };
    }
  }, []);

  const cancelRemoval = useCallback(() => {
    pendingRef.current = null;
  }, []);

  const idsKey = itemIds.join("\0");

  useEffect(() => {
    const pending = pendingRef.current;
    if (!pending) return;

    const currentIds = itemIdsRef.current;
    // Wait until the item is actually absent from the rendered list (e.g. async deletion).
    if (currentIds.includes(pending.id)) return;

    pendingRef.current = null;
    const opts = optionsRef.current;
    const focusOpts = opts?.preventScroll ? { preventScroll: true } : undefined;

    const targetId = pickRemovalTargetId(currentIds, pending.index);
    if (targetId !== null) {
      const targetEl = getElementRef.current(targetId);
      if (focusElement(targetEl, focusOpts)) return;
    }

    if (focusElement(fallbackBoxRef.current?.current, focusOpts)) return;
    const lazyFallback = opts?.getFallback?.() ?? null;
    focusElement(lazyFallback, focusOpts);
  }, [idsKey]);

  return { recordRemoval, cancelRemoval };
}
