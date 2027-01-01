import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Typography";
import { normalizeNextActions, type NextAction } from "@/lib/next-step/actions";
import styles from "./next-step.module.css";

export interface NextStepBandProps {
  /** One or two concrete next actions; deduplicated by `href` and capped at two. */
  actions: readonly NextAction[];
  /** Optional section heading (defaults to "Siguiente paso"). */
  title?: string;
}

/**
 * "Siguiente paso": one or two concrete actions at the end of a content or tool page.
 * Pages opt in explicitly so actions never duplicate on-page CTAs or drop query parameters.
 */
export function NextStepBand({ actions, title = "Siguiente paso" }: NextStepBandProps) {
  const items = normalizeNextActions(actions);
  if (items.length === 0) return null;
  return (
    <aside className={styles.band} aria-labelledby="next-step-title" data-testid="next-step">
      <div className={styles.inner}>
        <Heading level="h2" id="next-step-title">
          {title}
        </Heading>
        <ul className={styles.list}>
          {items.map((a) => (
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
