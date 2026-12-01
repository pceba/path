import { EmptyState, Tag } from "@/components/ui";
import { formatDate } from "@/components/ui/Sources";
import { formatRange } from "@/lib/events/events";
import { FORMAT_LABELS, KIND_LABELS, type CareerEvent, type EventStatus } from "@/lib/events/types";
import { INDUSTRIES } from "../../../content/catalog";
import styles from "./events.module.css";

const INDUSTRY_TITLES = new Map<string, string>(INDUSTRIES.map((i) => [i.slug, i.title]));

const STATUS_TAG: Record<EventStatus, { label: string; tone: "accent" | "neutral" | "muted" }> = {
  upcoming: { label: "Próximo", tone: "accent" },
  nodates: { label: "Sin fechas", tone: "neutral" },
  past: { label: "Ya celebrado", tone: "muted" },
};

/** Where and how, only what the official page states. */
function whereLine(e: CareerEvent): string {
  const parts = [e.city, e.format ? FORMAT_LABELS[e.format] : null].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "Ciudad y formato en la web oficial";
}

function Row({ e, status }: { e: CareerEvent; status: EventStatus }) {
  const topics =
    e.industries.length === 0
      ? "Todas las industrias"
      : e.industries.map((s) => INDUSTRY_TITLES.get(s) ?? s).join(", ");
  return (
    <li className={styles.row}>
      <div className={styles.head}>
        <h3 className={styles.name}>{e.name}</h3>
        <Tag tone={STATUS_TAG[status].tone}>{STATUS_TAG[status].label}</Tag>
        <Tag tone="muted">{KIND_LABELS[e.kind]}</Tag>
      </div>
      <p className={styles.when}>
        {e.starts ? (
          <>
            {status === "past" ? "Última edición: " : ""}
            <time dateTime={e.starts}>{formatRange(e.starts, e.ends)}</time>
            {` (${e.edition})`}
          </>
        ) : (
          <>Fechas en la web oficial ({e.edition})</>
        )}
      </p>
      <p className={styles.where}>
        {whereLine(e)}. {topics}.
      </p>
      <p className={styles.organiser}>Organiza: {e.organiser}.</p>
      <p className={styles.note}>
        {e.note}
        {status === "past" ? " Para la próxima edición, mira la web oficial." : ""}
      </p>
      <div className={styles.actions}>
        <a className={styles.link} href={e.source_url} target="_blank" rel="noopener noreferrer">
          Web oficial
          <span className={styles.sr}> de {e.name} (se abre en una pestaña nueva)</span>
        </a>
        {status === "upcoming" ? (
          <a className={styles.link} href={`/eventos/ics/${e.id}`} download={`${e.id}.ics`}>
            Añadir al calendario
            <span className={styles.sr}> ({e.name})</span>
          </a>
        ) : null}
      </div>
      <p className={styles.checked}>
        Comprobado el <time dateTime={e.reviewed_at}>{formatDate(e.reviewed_at)}</time>; próxima
        revisión <time dateTime={e.next_review}>{formatDate(e.next_review)}</time>.
      </p>
    </li>
  );
}

function Group({
  id,
  title,
  lede,
  rows,
}: {
  id: string;
  title: string;
  lede: string;
  rows: { e: CareerEvent; status: EventStatus }[];
}) {
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={styles.h2}>
        {title}
      </h2>
      <p className={styles.lede}>{lede}</p>
      <ul className={styles.list}>
        {rows.map(({ e, status }) => (
          <Row key={e.id} e={e} status={status} />
        ))}
      </ul>
    </section>
  );
}

/** Three groups, in this order: dated and ahead, no dates published, already held. */
export function EventList({
  events,
  statusOf,
  clearHref,
}: {
  events: CareerEvent[];
  statusOf: (e: CareerEvent) => EventStatus;
  /** Link that removes every filter, shown when nothing matches. */
  clearHref: string;
}) {
  const all = events.map((e) => ({ e, status: statusOf(e) }));
  const upcoming = all
    .filter((r) => r.status === "upcoming")
    .sort((a, b) => a.e.starts!.localeCompare(b.e.starts!));
  const nodates = all.filter((r) => r.status === "nodates");
  const past = all
    .filter((r) => r.status === "past")
    .sort((a, b) => b.e.starts!.localeCompare(a.e.starts!));

  if (all.length === 0) {
    return (
      <EmptyState title="Ningún evento con estos filtros" compact live headingLevel="h2">
        Prueba con menos filtros.{" "}
        <a className={styles.clear} href={clearHref}>
          Quitar todos los filtros
        </a>
      </EmptyState>
    );
  }
  return (
    <div className={styles.view}>
      <Group
        id="ev-proximos"
        title="Con fechas por delante"
        lede="Fechas tal como las publica la web oficial del organizador."
        rows={upcoming}
      />
      <Group
        id="ev-sin-fechas"
        title="Sin fechas publicadas"
        lede="La web oficial no da fechas todavía. No las suponemos: mira la fuente."
        rows={nodates}
      />
      <Group
        id="ev-pasados"
        title="Ya celebrados"
        lede="Última edición que muestra la web oficial. Sirven para saber qué esperar y cuándo mirar la siguiente."
        rows={past}
      />
    </div>
  );
}
