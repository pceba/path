"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { focusHeading } from "@/lib/a11y/focus";
import { industryHref, pageHref } from "../../../content/catalog-meta";
import { Icon } from "../icons";
import { Sheet } from "../ui/Sheet";
import { useTopStickyInset } from "../ui/useTopStickyInset";
import type { TocItem } from "./headings";
import { RailChapterStatus } from "./RailProgress";
import { useHeadingScrollSpy } from "./useHeadingScrollSpy";
import styles from "./mobile-guide-bar.module.css";

/**
 * Compact sticky guide bar + unified bottom Sheet for industry chapters below `60rem`.
 * Replaces the two stacked `<details>` disclosures (`SectionNav` + `GuideToc`) on phones and
 * narrow viewports while staying hidden (`display: none`) on desktop where `SectionNav` renders
 * the left sticky rail.
 *
 * Inside `<Sheet>`, the `<dialog>` keeps its `<nav aria-label="En esta página">` links in the DOM
 * even while closed so anchor-integrity checks see every heading target.
 */
export type MobileGuideBarPage = {
  slug: string;
  title: string;
};

export type MobileGuideBarIndustry = {
  slug: string;
  title: string;
  sections: readonly MobileGuideBarPage[];
  segments: readonly MobileGuideBarPage[];
};

export function MobileGuideBar({
  industry,
  current,
  toc = [],
}: {
  industry: MobileGuideBarIndustry;
  current: string;
  toc?: TocItem[];
}) {
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const sheetBodyRef = useRef<HTMLDivElement>(null);
  const currentItemRef = useRef<HTMLLIElement>(null);
  const pendingHeadingIdRef = useRef<string | null>(null);
  const pendingFramesRef = useRef<{ outer: number | null; inner: number | null }>({
    outer: null,
    inner: null,
  });

  const cancelPendingScroll = useCallback(() => {
    if (pendingFramesRef.current.outer !== null) {
      cancelAnimationFrame(pendingFramesRef.current.outer);
      pendingFramesRef.current.outer = null;
    }
    if (pendingFramesRef.current.inner !== null) {
      cancelAnimationFrame(pendingFramesRef.current.inner);
      pendingFramesRef.current.inner = null;
    }
  }, []);

  const scheduleHeadingFocusAndScroll = useCallback(
    (id: string) => {
      cancelPendingScroll();
      // Two frames after Sheet's dialog.close() effect: lets layout and scroll lock settle,
      // then moves focus to the target heading and scrolls below the sticky header and guide bar.
      pendingFramesRef.current.outer = requestAnimationFrame(() => {
        pendingFramesRef.current.outer = null;
        pendingFramesRef.current.inner = requestAnimationFrame(() => {
          pendingFramesRef.current.inner = null;
          const target = document.getElementById(id);
          if (target) {
            focusHeading(target, { preventScroll: true });
          }
          // Update the URL hash after moving focus so Next.js App Router's patched pushState
          // (and any ViewTransition commit it starts) captures the focused heading rather than
          // restoring focus to the opener button.
          const hash = `#${id}`;
          if (window.location.hash !== hash) {
            window.history.pushState(null, "", hash);
          }
          if (!target) return;
          const headerHeight =
            document.querySelector("header")?.getBoundingClientRect().height ?? 60;
          const barHeight = barRef.current?.getBoundingClientRect().height ?? 0;
          const top =
            target.getBoundingClientRect().top + window.scrollY - headerHeight - barHeight - 16;
          const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
          window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
        });
      });
    },
    [cancelPendingScroll],
  );

  useEffect(() => cancelPendingScroll, [cancelPendingScroll]);

  // Runs after child Sheet's useEffect synchronously calls dialog.close() and restores opener
  // focus, so modal inertness is already cleared before we focus and scroll to the target heading.
  useEffect(() => {
    if (open) {
      cancelPendingScroll();
      return;
    }
    const id = pendingHeadingIdRef.current;
    if (!id) return;
    pendingHeadingIdRef.current = null;
    scheduleHeadingFocusAndScroll(id);
  }, [open, cancelPendingScroll, scheduleHeadingFocusAndScroll]);

  useTopStickyInset(barRef);

  const { active, setActive } = useHeadingScrollSpy(toc, {
    getMinOffset: () => {
      const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      const barHeight = barRef.current?.getBoundingClientRect().height ?? 0;
      return headerHeight + barHeight + 24;
    },
  });

  const all = [...industry.sections, ...industry.segments];
  const here = all.find((p) => p.slug === current);
  const index = industry.sections.findIndex((s) => s.slug === current);
  const currentTitle = here?.title ?? "Resumen";
  const counter =
    index >= 0 ? `${index + 1}/${industry.sections.length}` : here ? "Segmento" : null;

  // Close the sheet automatically if the viewport widens to desktop (`>= 60rem`).
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(min-width: 60rem)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // When opening on a later chapter, bring the current chapter into view inside the sheet only.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const container = sheetBodyRef.current;
      const currentEl = currentItemRef.current;
      if (!container || !currentEl) return;
      const cRect = container.getBoundingClientRect();
      const eRect = currentEl.getBoundingClientRect();
      if (eRect.top < cRect.top || eRect.bottom > cRect.bottom) {
        const offset = eRect.top - cRect.top + container.scrollTop - cRect.height / 3;
        container.scrollTop = Math.max(0, offset);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  function handleTocClick(e: MouseEvent<HTMLAnchorElement>, id: string) {
    e.preventDefault();
    cancelPendingScroll();
    setActive(id);
    if (open) {
      pendingHeadingIdRef.current = id;
      setOpen(false);
    } else {
      scheduleHeadingFocusAndScroll(id);
    }
  }

  const renderNestedToc = () => {
    if (toc.length < 2) return null;
    return (
      <nav aria-label="En esta página" className={styles.tocNav}>
        <ol className={styles.tocList}>
          {toc.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={styles.tocLink}
                aria-current={active === item.id ? "location" : undefined}
                onClick={(e) => handleTocClick(e, item.id)}
              >
                {item.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    );
  };

  return (
    <>
      <div ref={barRef} className={styles.bar} data-mobile-guide-bar>
        <button
          type="button"
          className={styles.trigger}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <span className={styles.where}>
            <span className={styles.title}>{currentTitle}</span>
            {counter ? <span className={styles.count}>{counter}</span> : null}
          </span>
          <span className={styles.action}>
            <span>Índice</span>
            <Icon name="chevron-down" className={styles.chevron} />
          </span>
        </button>
      </div>

      <div className={styles.sheetHost}>
        <Sheet open={open} onClose={() => setOpen(false)} title={industry.title} placement="bottom">
          <div ref={sheetBodyRef} className={styles.sheetBody}>
            <nav aria-label="En esta guía">
              <ol className={styles.chapterList}>
                <li>
                  <Link
                    href={industryHref(industry.slug)}
                    className={styles.chapterLink}
                    aria-current={current === "" ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    <span className={styles.chapterNum} aria-hidden="true">
                      00
                    </span>
                    <span>Resumen</span>
                  </Link>
                </li>
                {industry.sections.map((s, i) => {
                  const isCurrent = s.slug === current;
                  return (
                    <li
                      key={s.slug}
                      ref={isCurrent ? currentItemRef : undefined}
                      className={isCurrent ? styles.chapterCurrent : undefined}
                    >
                      <Link
                        href={pageHref(industry.slug, s.slug)}
                        className={styles.chapterLink}
                        aria-current={isCurrent ? "page" : undefined}
                        onClick={() => setOpen(false)}
                      >
                        <span className={styles.chapterNum} aria-hidden="true">
                          {i + 1}
                        </span>
                        <span>{s.title}</span>
                        <RailChapterStatus
                          industrySlug={industry.slug}
                          chapterSlug={s.slug}
                          showBookmark={false}
                          className={styles.chapterIndicators}
                          checkClassName={styles.chapterReadIcon}
                        />
                      </Link>
                      {isCurrent ? renderNestedToc() : null}
                    </li>
                  );
                })}
              </ol>

              {industry.segments.length ? (
                <>
                  <p className={styles.groupLabel}>Segmentos</p>
                  <ul className={styles.chapterList}>
                    {industry.segments.map((s) => {
                      const isCurrent = s.slug === current;
                      return (
                        <li
                          key={s.slug}
                          ref={isCurrent ? currentItemRef : undefined}
                          className={isCurrent ? styles.chapterCurrent : undefined}
                        >
                          <Link
                            href={pageHref(industry.slug, s.slug)}
                            className={styles.chapterLink}
                            aria-current={isCurrent ? "page" : undefined}
                            onClick={() => setOpen(false)}
                          >
                            <span className={styles.chapterNum} aria-hidden="true">
                              -
                            </span>
                            <span>{s.title}</span>
                            <RailChapterStatus
                              industrySlug={industry.slug}
                              chapterSlug={s.slug}
                              showBookmark={false}
                              className={styles.chapterIndicators}
                              checkClassName={styles.chapterReadIcon}
                            />
                          </Link>
                          {isCurrent ? renderNestedToc() : null}
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : null}
            </nav>
          </div>
        </Sheet>
      </div>
    </>
  );
}
