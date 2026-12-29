import Link from "next/link";
import { Children, type ComponentProps, type ReactNode } from "react";
import type { MDXComponents } from "mdx/types";
import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { Icon } from "@/components/icons";
import { uiMdxComponents } from "@/components/ui";
import { companyByName, companyHref, companyLogo } from "@/lib/companies/data";
import { ComparisonTable, StudyCards } from "./StudyCards";
import { textOf } from "./headings";
import styles from "./article.module.css";

const SUMMARY_ID = "en-30-segundos";
const NEXT = /^(siguiente paso|cómo dar el siguiente paso|para seguir)/i;
/** Headings marked as first-hand experience, not a sourced fact. */
const EXPERIENCE = /\s*\((Experiencia)\)\s*$/;

/**
 * Body of a guide. The MDX arrives already split in sections and shaped lists by
 * `config/mdx/guide-blocks.mjs`; the styles here give each section its own surface.
 */
export function GuideArticleBody({ children }: { children: ReactNode }) {
  return <div className={styles.body}>{children}</div>;
}

/** "Una semana de ejemplo (Experiencia)": the mark becomes a tag, the words stay in the heading. */
function withExperienceTag(children: ReactNode): ReactNode {
  const parts = Children.toArray(children);
  const last = parts.at(-1);
  if (typeof last !== "string" || !EXPERIENCE.test(last)) return children;
  return (
    <>
      {parts.slice(0, -1)}
      {last.replace(EXPERIENCE, "")}{" "}
      <span className={styles.experience}>
        <span className={styles.paren}>(</span>Experiencia<span className={styles.paren}>)</span>
      </span>
    </>
  );
}

/**
 * Term of a list entry. When it names a firm with a profile, it carries the logo and links there;
 * anything else renders as written.
 */
function Term(props: ComponentProps<"div">) {
  const company = companyByName(textOf(props.children).replace(/[:.]\s*$/, ""));
  if (!company) return <div {...props} />;
  return (
    <div {...props} data-firm="">
      <Link href={companyHref(company.slug)} prefetch={false} className={styles.firm}>
        <CompanyLogo name={company.name} logo={companyLogo(company)} />
        <span className={styles.firmName}>{props.children}</span>
      </Link>
    </div>
  );
}

/**
 * MDX component overrides for industry guide chapters. Keeps `h2` ids identical to `extractHeadings`
 * via the caller's `slugFor` slugger.
 */
export function guideMdxComponents(slugFor: (text: string) => string): MDXComponents {
  return {
    ...uiMdxComponents,
    StudyCards,
    ComparisonTable,
    div: (p) => ("data-term" in p ? <Term {...p} /> : <div {...p} />),
    h2: (p) => {
      const title = textOf(p.children);
      const id = slugFor(title);
      const icon = id === SUMMARY_ID ? "spark" : NEXT.test(title) ? "route" : null;
      return (
        <h2 id={id} className={styles.h2}>
          {icon ? (
            <span className={styles.h2Icon}>
              <Icon name={icon} size={20} />
            </span>
          ) : null}
          <span>{withExperienceTag(p.children)}</span>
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
