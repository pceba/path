"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";
import { guideScrollCoordinator } from "./guideScrollCoordinator";
import type { TocItem } from "./headings";

export type HeadingScrollSpyOptions = {
  /**
   * Optional sticky bar element whose height contributes to the active-heading offset when visible
   * (non-zero height). Hidden bars (`display: none`) are ignored without querying the DOM on scroll.
   */
  stickyBarRef?: RefObject<HTMLElement | null>;
};

const getServerActiveHeading = (): string | null => null;

/**
 * Tracks the active `##` heading for table-of-contents navigation via the shared
 * `guideScrollCoordinator` (single passive scroll listener with cached layout geometry).
 */
export function useHeadingScrollSpy(
  items: TocItem[],
  options?: HeadingScrollSpyOptions,
): {
  active: string | null;
  setActive: Dispatch<SetStateAction<string | null>>;
} {
  const enabled = items.length >= 2;
  const idsKey = useMemo(
    () => (enabled ? items.map((i) => i.id).join("\0") : ""),
    [enabled, items],
  );
  const stickyBarRef = options?.stickyBarRef;

  const active = useSyncExternalStore(
    guideScrollCoordinator.subscribeActive,
    () => (enabled ? guideScrollCoordinator.getActiveHeading() : null),
    getServerActiveHeading,
  );

  useEffect(() => {
    if (!idsKey) return;
    const ids = idsKey.split("\0");
    return guideScrollCoordinator.registerHeadings(ids);
  }, [idsKey]);

  useEffect(() => {
    if (!idsKey || !stickyBarRef) return;
    const barEl = stickyBarRef.current;
    if (!barEl) return;
    return guideScrollCoordinator.registerStickyBar(barEl);
  }, [idsKey, stickyBarRef]);

  const setActive = useCallback<Dispatch<SetStateAction<string | null>>>((next) => {
    guideScrollCoordinator.setActiveHeading(next);
  }, []);

  return { active, setActive };
}
