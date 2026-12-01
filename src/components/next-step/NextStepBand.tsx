"use client";

import { usePathname } from "next/navigation";
import { Card, Heading } from "@/components/ui";
import { resolveNextSteps } from "@/lib/next-step/resolve";
import styles from "./next-step.module.css";

/**
 * "Siguiente paso": one or two concrete actions at the end of a content or tool page. The actions
 * come from the pathname alone (src/lib/next-step/resolve.ts), so the band needs no props and
 * works on every page the layout wraps. A page without an entry renders nothing.
 */
export function NextStepBand() {
  const actions = resolveNextSteps(usePathname());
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
