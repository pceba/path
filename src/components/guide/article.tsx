import type { ReactNode } from "react";
import type { MDXComponents } from "mdx/types";
import { uiMdxComponents } from "@/components/ui";
import { ComparisonTable, StudyCards } from "./StudyCards";
import { textOf } from "./headings";
import styles from "./article.module.css";

const SUMMARY_ID = "en-30-segundos";
const SELF_NUMBERED = /^(?:paso\s+\d+|\d+[.)]\s)/i;

/** Scoped study-typography wrapper for industry guide chapter bodies. */
export function GuideArticleBody({ children }: { children: ReactNode }) {
  return <div className={styles.body}>{children}</div>;
}

/**
 * MDX component overrides for industry guide chapters. Keeps `h2` ids identical to `extractHeadings`
 * via the caller's `slugFor` slugger while giving the body its section hierarchy and summary box.
 */
export function guideMdxComponents(slugFor: (text: string) => string): MDXComponents {
  return {
    ...uiMdxComponents,
    StudyCards,
    ComparisonTable,
    h2: (p) => {
      const title = textOf(p.children);
      const id = slugFor(title);
      if (id === SUMMARY_ID) {
        return (
          <h2 id={id} className={styles.summaryHeading}>
            {p.children}
          </h2>
        );
      }
      const selfNumbered = SELF_NUMBERED.test(title.trim());
      return (
        <h2 id={id} className={styles.h2} data-self-numbered={selfNumbered ? "" : undefined}>
          {p.children}
        </h2>
      );
    },
    h3: (p) => (
      <h3 id={p.id} className={styles.h3}>
        {p.children}
      </h3>
    ),
    h4: (p) => (
      <h4 id={p.id} className={styles.h4}>
        {p.children}
      </h4>
    ),
  };
}
