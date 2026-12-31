import { formatDate, type Source } from "./Sources";
import { SourcesDisclosure } from "./SourcesDisclosure";
import styles from "./sources.module.css";

/** Numbered list of sources. Every factual claim in `content/` must end up here (AGENTS.md rule 8). */
export function SourceList({
  sources,
  title = "Fuentes",
  only,
}: {
  sources: Source[];
  title?: string;
  /** 1-based numbers to show (e.g. the ones cited on this page). Numbers stay as in `sources`. */
  only?: readonly number[];
}) {
  const rows = sources
    .map((s, i) => ({ s, n: i + 1 }))
    .filter(({ n }) => !only || only.includes(n));
  return (
    <SourcesDisclosure title={title} count={rows.length}>
      <ol className={styles.list}>
        {rows.map(({ s, n }) => (
          <li key={`${n}-${s.url}`} id={`fuente-${n}`} data-n={n}>
            <a href={s.url} rel="noopener noreferrer" target="_blank">
              {s.title}
            </a>
            {s.publisher || s.accessed ? (
              <span className={styles.meta}>
                {" "}
                {[s.publisher, s.accessed ? `consultado ${formatDate(s.accessed)}` : null]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </SourcesDisclosure>
  );
}
