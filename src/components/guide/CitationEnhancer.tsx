"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Icon } from "@/components/icons";
import styles from "./citations.module.css";

export const CITES_STORAGE_KEY = "path:guide-cites";
export const ARTICLE_ID = "guia-articulo";
const CITES_VISIBILITY_EVENT = "path:cites-visibility";

type CiteVisibility = "visible" | "hidden";

type SourcePreviewData = {
  id: string;
  number: string;
  title: string;
  meta: string;
};

type RectBox = {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
};

type PreviewPosition = {
  left: number;
  top: number;
  placement: "above" | "below";
};

const VIEWPORT_MARGIN = 12;
const ANCHOR_GAP = 8;
const CLOSE_DELAY_MS = 180;
const HEADER_SAFE_TOP = 68;
const DEFAULT_CARD_WIDTH = 304;
const DEFAULT_CARD_HEIGHT = 96;

/** Reads the user's local citation preference; defaults to visible and never throws. */
export function readCitePref(storage?: Pick<Storage, "getItem"> | null): CiteVisibility {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    return target?.getItem(CITES_STORAGE_KEY) === "hidden" ? "hidden" : "visible";
  } catch {
    return "visible";
  }
}

/** Saves the user's local citation preference; silently ignores storage errors. */
export function writeCitePref(
  value: CiteVisibility,
  storage?: Pick<Storage, "setItem"> | null,
): void {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    target?.setItem(CITES_STORAGE_KEY, value);
  } catch {
    // Private browsing or disabled storage: keep in-memory state only.
  }
}

/** Syncs `data-cites="hidden"` on `#guia-articulo` so citations collapse cleanly. */
export function applyCiteVisibility(
  value: CiteVisibility,
  doc: Pick<Document, "getElementById"> | null = typeof document !== "undefined" ? document : null,
): boolean {
  const article = doc?.getElementById(ARTICLE_ID);
  if (!article) return false;
  if (value === "hidden") {
    article.setAttribute("data-cites", "hidden");
  } else {
    article.removeAttribute("data-cites");
  }
  return true;
}

/** Extracts title and publisher/meta text from the matching `#fuente-N` entry in `<SourceList>`. */
export function readSourcePreview(
  sourceId: string,
  doc: Pick<Document, "getElementById"> | null = typeof document !== "undefined" ? document : null,
): SourcePreviewData | null {
  if (!sourceId.startsWith("fuente-")) return null;
  const item = doc?.getElementById(sourceId);
  if (!item) return null;

  const link = item.querySelector("a");
  const title = link?.textContent?.trim() ?? "";
  if (!title) return null;

  const metaEl = item.querySelector("span");
  let meta = metaEl?.textContent?.trim() ?? "";
  if (!meta) {
    const href = link?.getAttribute("href") ?? "";
    try {
      meta = new URL(href).hostname.replace(/^www\./, "");
    } catch {
      meta = "";
    }
  }

  const number = item.getAttribute("data-n")?.trim() || sourceId.slice("fuente-".length);
  return { id: sourceId, number, title, meta };
}

/** Places the floating preview card inside viewport bounds, preferring above the citation. */
export function computePreviewPosition(
  anchor: RectBox,
  card: { width: number; height: number },
  viewport: { width: number; height: number },
): PreviewPosition {
  const maxLeft = Math.max(VIEWPORT_MARGIN, viewport.width - card.width - VIEWPORT_MARGIN);
  const idealLeft = anchor.left + anchor.width / 2 - card.width / 2;
  const left = Math.round(Math.min(Math.max(idealLeft, VIEWPORT_MARGIN), maxLeft));

  const aboveTop = anchor.top - card.height - ANCHOR_GAP;
  if (aboveTop >= HEADER_SAFE_TOP) {
    return { left, top: Math.round(aboveTop), placement: "above" };
  }

  const belowTop = anchor.bottom + ANCHOR_GAP;
  const maxTop = Math.max(VIEWPORT_MARGIN, viewport.height - card.height - VIEWPORT_MARGIN);
  return {
    left,
    top: Math.round(Math.min(Math.max(belowTop, VIEWPORT_MARGIN), maxTop)),
    placement: "below",
  };
}

let memoryFallbackPref: CiteVisibility | null = null;

function subscribeCitePref(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CITES_STORAGE_KEY) {
      memoryFallbackPref = null;
      onStoreChange();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CITES_VISIBILITY_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CITES_VISIBILITY_EVENT, onStoreChange);
  };
}

function getClientCitePref(): CiteVisibility {
  return memoryFallbackPref ?? readCitePref();
}

function getServerCitePref(): CiteVisibility {
  return "visible";
}

/**
 * Quiet chapter-header control that lets readers temporarily hide inline `[n]` citation markers
 * for distraction-free study while keeping all sources accessible in the Sources drawer.
 * Uses `useSyncExternalStore` so SSR always renders visible with zero hydration mismatch.
 */
export function CitationsToggle() {
  const visibility = useSyncExternalStore(subscribeCitePref, getClientCitePref, getServerCitePref);
  const hidden = visibility === "hidden";

  useEffect(() => {
    applyCiteVisibility(visibility);
  }, [visibility]);

  const onToggle = () => {
    const nextValue: CiteVisibility = hidden ? "visible" : "hidden";
    memoryFallbackPref = nextValue;
    writeCitePref(nextValue);
    applyCiteVisibility(nextValue);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(CITES_VISIBILITY_EVENT, { detail: nextValue }));
    }
  };

  return (
    <button
      type="button"
      className={styles.toggle}
      data-hidden={hidden ? "true" : undefined}
      onClick={onToggle}
    >
      <span className={styles.toggleInner}>
        <Icon name={hidden ? "brackets-off" : "brackets"} size={16} className={styles.toggleIcon} />
        <span>{hidden ? "Mostrar citas" : "Ocultar citas"}</span>
      </span>
    </button>
  );
}

type ActivePreview = {
  data: SourcePreviewData;
  position: PreviewPosition;
};

const CITE_SELECTOR = `#${ARTICLE_ID} a[href^="#fuente-"]`;

/**
 * Mounted once on industry chapter pages. Listens via event delegation on inline citation links
 * and renders a non-blocking floating preview card reading the matching `#fuente-N` entry.
 * Clicking a citation still triggers `SourcesDisclosure`'s drawer untouched.
 */
export function CitationEnhancer() {
  const tooltipId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const activeAnchorRef = useRef<HTMLAnchorElement | null>(null);
  const hoveredAnchorRef = useRef<HTMLAnchorElement | null>(null);
  const pointerOverCardRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<ActivePreview | null>(null);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const clearAnchorAria = useCallback(() => {
    const anchor = activeAnchorRef.current;
    if (anchor && anchor.getAttribute("aria-describedby") === tooltipId) {
      anchor.removeAttribute("aria-describedby");
    }
    activeAnchorRef.current = null;
  }, [tooltipId]);

  const dismiss = useCallback(() => {
    cancelClose();
    hoveredAnchorRef.current = null;
    pointerOverCardRef.current = false;
    clearAnchorAria();
    setOpen(false);
  }, [cancelClose, clearAnchorAria]);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      const activeAnchor = activeAnchorRef.current;
      if (!activeAnchor) return;
      if (pointerOverCardRef.current || hoveredAnchorRef.current === activeAnchor) return;
      if (document.activeElement === activeAnchor) return;
      dismiss();
    }, CLOSE_DELAY_MS);
  }, [cancelClose, dismiss]);

  const showForAnchor = useCallback(
    (anchor: HTMLAnchorElement) => {
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("#fuente-")) return;
      const data = readSourcePreview(href.slice(1));
      if (!data) return;

      cancelClose();
      if (activeAnchorRef.current && activeAnchorRef.current !== anchor) {
        clearAnchorAria();
      }
      activeAnchorRef.current = anchor;
      anchor.setAttribute("aria-describedby", tooltipId);

      const rect = anchor.getBoundingClientRect();
      const cardRect = cardRef.current?.getBoundingClientRect();
      const cardSize = {
        width:
          cardRect && cardRect.width > 0
            ? cardRect.width
            : Math.min(DEFAULT_CARD_WIDTH, window.innerWidth - 2 * VIEWPORT_MARGIN),
        height: cardRect && cardRect.height > 0 ? cardRect.height : DEFAULT_CARD_HEIGHT,
      };
      const position = computePreviewPosition(rect, cardSize, {
        width: window.innerWidth,
        height: window.innerHeight,
      });

      setPreview({ data, position });
      setOpen(true);
    },
    [cancelClose, clearAnchorAria, tooltipId],
  );

  // Refine position directly on the DOM node after the new preview text lays out.
  useEffect(() => {
    const card = cardRef.current;
    const anchor = activeAnchorRef.current;
    if (!open || !preview || !anchor || !card) return;
    const cardRect = card.getBoundingClientRect();
    if (cardRect.width === 0 || cardRect.height === 0) return;
    const next = computePreviewPosition(
      anchor.getBoundingClientRect(),
      { width: cardRect.width, height: cardRect.height },
      { width: window.innerWidth, height: window.innerHeight },
    );
    card.style.left = `${next.left}px`;
    card.style.top = `${next.top}px`;
    card.dataset.placement = next.placement;
  }, [open, preview]);

  useEffect(() => {
    const findCite = (target: EventTarget | null): HTMLAnchorElement | null => {
      if (!(target instanceof Element)) return null;
      const el = target.closest(CITE_SELECTOR);
      return el instanceof HTMLAnchorElement ? el : null;
    };

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const anchor = findCite(e.target);
      if (!anchor) return;
      hoveredAnchorRef.current = anchor;
      showForAnchor(anchor);
    };

    const onPointerOut = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const anchor = findCite(e.target);
      if (!anchor) return;
      if (e.relatedTarget instanceof Node && anchor.contains(e.relatedTarget)) return;
      if (hoveredAnchorRef.current === anchor) {
        hoveredAnchorRef.current = null;
      }
      if (anchor !== activeAnchorRef.current) return;
      if (e.relatedTarget instanceof Node && cardRef.current?.contains(e.relatedTarget)) return;
      scheduleClose();
    };

    const onFocusIn = (e: FocusEvent) => {
      const anchor = findCite(e.target);
      if (!anchor) return;
      showForAnchor(anchor);
    };

    const onFocusOut = (e: FocusEvent) => {
      const anchor = findCite(e.target);
      if (!anchor || anchor !== activeAnchorRef.current) return;
      if (e.relatedTarget instanceof Node && anchor.contains(e.relatedTarget)) return;
      if (hoveredAnchorRef.current === anchor || pointerOverCardRef.current) return;
      dismiss();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };

    const onClick = (e: MouseEvent) => {
      if (findCite(e.target)) dismiss();
    };

    const onScroll = () => dismiss();
    const onResize = () => dismiss();
    const onVisibilityChange = () => dismiss();

    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerout", onPointerOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener(CITES_VISIBILITY_EVENT, onVisibilityChange);

    return () => {
      cancelClose();
      hoveredAnchorRef.current = null;
      pointerOverCardRef.current = false;
      clearAnchorAria();
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      window.removeEventListener(CITES_VISIBILITY_EVENT, onVisibilityChange);
    };
  }, [cancelClose, clearAnchorAria, dismiss, scheduleClose, showForAnchor]);

  const onCardPointerEnter = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "touch") return;
      pointerOverCardRef.current = true;
      cancelClose();
    },
    [cancelClose],
  );

  const onCardPointerLeave = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "touch") return;
      pointerOverCardRef.current = false;
      const activeAnchor = activeAnchorRef.current;
      if (!activeAnchor) return;
      if (e.relatedTarget instanceof Node && activeAnchor.contains(e.relatedTarget)) {
        hoveredAnchorRef.current = activeAnchor;
        cancelClose();
        return;
      }
      scheduleClose();
    },
    [cancelClose, scheduleClose],
  );

  return (
    <div
      ref={cardRef}
      id={tooltipId}
      role="tooltip"
      aria-hidden={!open}
      className={styles.preview}
      data-open={open ? "true" : "false"}
      data-placement={preview?.position.placement ?? "above"}
      onPointerEnter={onCardPointerEnter}
      onPointerLeave={onCardPointerLeave}
      style={
        preview
          ? {
              left: `${preview.position.left}px`,
              top: `${preview.position.top}px`,
            }
          : undefined
      }
    >
      {preview ? (
        <>
          <span className={styles.previewLabel}>Fuente {preview.data.number}</span>
          <span className={styles.previewTitle}>{preview.data.title}</span>
          {preview.data.meta ? (
            <span className={styles.previewMeta}>{preview.data.meta}</span>
          ) : null}
          <span className={styles.previewHint}>Pulsa para abrir en fuentes</span>
        </>
      ) : null}
    </div>
  );
}
