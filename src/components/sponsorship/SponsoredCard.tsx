import { Tag } from "@/components/ui/Tag";
import styles from "./sponsored-card.module.css";

type SponsoredKind = "programa" | "evento" | "reto";

export type SponsoredPlacement = {
  id: string;
  sponsor: string;
  title: string;
  summary: string;
  href: string;
  ctaLabel: string;
  industrySlugs: readonly string[];
  startsAt: string;
  expiresAt: string;
  kind: SponsoredKind;
};

const KIND_LABELS: Record<SponsoredKind, string> = {
  programa: "Programa",
  evento: "Evento",
  reto: "Reto",
};

type SponsoredCardProps = {
  placement: SponsoredPlacement;
  className?: string;
};

/**
 * Displays a single sponsored placement with an unmistakable disclosure badge
 * and an external link carrying `rel="sponsored noopener noreferrer"`.
 */
export function SponsoredCard({ placement, className }: SponsoredCardProps) {
  const rootClassName = className ? `${styles.card} ${className}` : styles.card;

  return (
    <article className={rootClassName}>
      <div className={styles.metaRow}>
        <div className={styles.badges}>
          <span role="note" className={styles.badge} aria-label="Contenido patrocinado">
            Patrocinado
          </span>
          <Tag tone="neutral" variant="outline">
            {KIND_LABELS[placement.kind]}
          </Tag>
        </div>
      </div>

      <p className={styles.sponsor}>{placement.sponsor}</p>
      <h3 className={styles.title}>{placement.title}</h3>
      <p className={styles.summary}>{placement.summary}</p>

      <div className={styles.footer}>
        <a
          href={placement.href}
          target="_blank"
          rel="sponsored noopener noreferrer"
          className={styles.link}
        >
          <span>{placement.ctaLabel}</span>
          <span className="sr-only">
            {" "}
            ({placement.title}, de {placement.sponsor}, se abre en una nueva pestaña)
          </span>
          <span className={styles.arrow} aria-hidden="true">
            &rarr;
          </span>
        </a>
      </div>
    </article>
  );
}
