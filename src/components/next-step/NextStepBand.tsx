"use client";

import { usePathname } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Typography";
import { resolveNextSteps } from "@/lib/next-step/resolve";
import styles from "./next-step.module.css";

/**
 * Industry chapter pages (`/industrias/[slug]/[seccion]`) render their own unified `ChapterEnd`
 * inside the article footer, so the global "Siguiente paso" band stays hidden there to avoid
 * duplicating "what next" at the bottom of the page. The index (`/industrias`) keeps the band;
 * hubs (`/industrias/[slug]`) are omitted from `resolveNextSteps`.
 */
export function isIndustryChapterPath(pathname: string): boolean {
  const clean = (pathname.split(/[?#]/)[0] ?? "").replace(/\/+$/, "");
  const segments = clean.split("/").filter(Boolean);
  return segments.length === 3 && segments[0] === "industrias";
}

/**
 * "Siguiente paso": one or two concrete actions at the end of a content or tool page. The actions
 * come from the pathname alone (src/lib/next-step/resolve.ts), so the band needs no props and
 * works on every page the layout wraps. A page without an entry renders nothing.
 */
export function NextStepBand() {
  const pathname = usePathname();
  if (isIndustryChapterPath(pathname)) return null;
  const actions = resolveNextSteps(pathname);
  if (actions.length === 0) return null;
  return (
    <aside className={styles.band} aria-labelledby="next-step-title" data-testid="next-step">
      <div className={styles.inner}>
        <Heading level="h2" id="next-step-title">
          Siguiente paso
        </Heading>
        <ul className={styles.list}>
          {actions.map((a) => (
            <li key={a.href}>
              <Card variant="link" href={a.href} title={a.label} headingLevel="h3">
                {a.text}
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
