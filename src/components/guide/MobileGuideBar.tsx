"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { industryHref, pageHref } from "../../../content/catalog-meta";
import { Icon } from "../icons";
import { Sheet } from "../ui/Sheet";
import type { TocItem } from "./headings";
import { RailChapterStatus } from "./RailProgress";
import styles from "./mobile-guide-bar.module.css";

/**
 * Fallback threshold (px from viewport top) for scroll-spy when header/bar heights are unavailable.
 */
const MIN_OFFSET = 112;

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
  const [active, setActive] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const sheetBodyRef = useRef<HTMLDivElement>(null);
  const currentItemRef = useRef<HTMLLIElement>(null);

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

  // Scroll-spy for the current chapter's `##` headings, compensating for sticky header + guide bar.
  useEffect(() => {
    if (toc.length < 2) return;
    const heads = toc
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!heads.length) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const rootPad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      const barHeight = barRef.current?.getBoundingClientRect().height ?? 0;
      const stickyOffset = headerHeight + barHeight;
      let currentId: string | null = null;
      for (const h of heads) {
        const margin = parseFloat(getComputedStyle(h).scrollMarginTop) || 0;
        const threshold = Math.max(MIN_OFFSET, rootPad + margin + 16, stickyOffset + 24);
        if (h.getBoundingClientRect().top <= threshold) currentId = h.id;
        else break;
      }
      if (
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4
      ) {
        const hashId = window.location.hash.slice(1);
        const hashed = heads.find((h) => h.id === hashId);
        const last = heads[heads.length - 1];
        if (hashed && hashed.getBoundingClientRect().top < window.innerHeight) {
          currentId = hashed.id;
        } else if (last && last.getBoundingClientRect().top < window.innerHeight) {
          currentId = last.id;
        }
      }
      setActive(currentId);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [toc]);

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
    setOpen(false);
    setActive(id);
    const hash = `#${id}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, "", hash);
    }
    // Two frames: first lets Sheet call dialog.close() and release the scroll lock / focus return,
    // second scrolls cleanly below the sticky header and guide bar.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const target = document.getElementById(id);
        if (!target) return;
        const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 60;
        const barHeight = barRef.current?.getBoundingClientRect().height ?? 0;
        const top =
          target.getBoundingClientRect().top + window.scrollY - headerHeight - barHeight - 16;
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
        window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
      });
    });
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
