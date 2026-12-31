import Link from "next/link";
import type { ReactNode } from "react";
import type { MDXComponents } from "mdx/types";
import { Accordion } from "./Accordion";
import { Callout } from "./Callout";
import { ButtonLink } from "./Button";
import { Cite, ReviewedBy } from "./Sources";
import { SourceList } from "./SourceList";
import { Stat } from "./Stat";
import { Tabs } from "./Tabs";
import { Tag } from "./Tag";
import { Timeline } from "./Timeline";
import { Heading, Prose } from "./Typography";
import styles from "./mdx.module.css";

/**
 * Pull quote: a markdown `>` block, or `<PullQuote by="…">` when it needs an attribution.
 * Semantic <figure>/<blockquote>, so it reads as a quotation to assistive technology.
 */
export function PullQuote({ by, children }: { by?: string; children: ReactNode }) {
  return (
    <figure className={styles.pull}>
      <blockquote className={styles.quote}>{children}</blockquote>
      {by ? <figcaption className={styles.by}>{by}</figcaption> : null}
    </figure>
  );
}

/**
 * Component map for MDX guides. `src/mdx-components.tsx` (WS0) should spread this in:
 * `return { ...uiMdxComponents, ...components }`. Plain markdown headings map to the system's.
 */
export const uiMdxComponents: MDXComponents = {
  h1: (p) => (
    <Heading level="h1" as="h1">
      {p.children}
    </Heading>
  ),
  h2: (p) => (
    <Heading level="h2" as="h2" id={p.id}>
      {p.children}
    </Heading>
  ),
  h3: (p) => (
    <Heading level="h3" as="h3" id={p.id}>
      {p.children}
    </Heading>
  ),
  blockquote: (p) => <PullQuote>{p.children}</PullQuote>,
  // Internal links go through next/link (prefetch, client navigation); external ones stay <a>.
  a: ({ href = "", children, ...rest }) =>
    href.startsWith("/") ? (
      <Link href={href}>{children}</Link>
    ) : (
      <a href={href} {...rest}>
        {children}
      </a>
    ),
  Accordion,
  Button: ButtonLink,
  Callout,
  Cite,
  Prose,
  PullQuote,
  ReviewedBy,
  SourceList,
  Stat,
  Tabs,
  Tag,
  Timeline,
};
