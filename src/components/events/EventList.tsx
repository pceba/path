import { Icon } from "@/components/icons";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/components/ui/Sources";
import { formatRange } from "@/lib/events/events";
import { FORMAT_LABELS, KIND_LABELS, type CareerEvent, type EventStatus } from "@/lib/events/types";
import { INDUSTRIES } from "../../../content/catalog";
import styles from "./events.module.css";

const INDUSTRY_TITLES = new Map<string, string>(INDUSTRIES.map((i) => [i.slug, i.title]));

const MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sept",
  "oct",
  "nov",
  "dic",
];

/** The day like a calendar leaf. Decorative: the full date is written next to it. */
function DateLeaf({ iso }: { iso: string | null }) {
  const [year, month, day] = iso ? iso.split("-").map(Number) : [];
  return (
    <span className={styles.leaf} data-empty={iso ? undefined : ""} aria-hidden="true">
      {iso ? (
        <>
          <span className={styles.leafMonth}>{MONTHS[month! - 1]}</span>
          <span className={styles.leafDay}>{day}</span>
          <span className={styles.leafYear}>{year}</span>
        </>
      ) : (
        <Icon name="calendar" size={24} />
      )}
    </span>
  );
}

function Row({ e, status }: { e: CareerEvent; status: EventStatus }) {
  const topics =
    e.industries.length === 0
      ? "Todas las industrias"
      : e.industries.map((s) => INDUSTRY_TITLES.get(s) ?? s).join(", ");
  // Where and how, only what the official page states.
  const where = [e.city, e.format ? FORMAT_LABELS[e.format] : null].filter(Boolean).join(", ");
  return (
    <li className={styles.card} data-status={status}>
      <div className={styles.head}>
        <DateLeaf iso={e.starts} />
        <div className={styles.headText}>
          <p className={styles.kind}>{KIND_LABELS[e.kind]}</p>
          <h3 className={styles.name}>{e.name}</h3>
          <p className={styles.when}>
            {e.starts ? (
              <>
                {status === "past" ? "Última edición: " : ""}
                <time dateTime={e.starts}>{formatRange(e.starts, e.ends)}</time>
              </>
            ) : (
              "Fechas en la web oficial"
            )}
          </p>
        </div>
      </div>
      <p className={styles.note}>
        {e.note}
        {status === "past" ? " Para la próxima edición, mira la web oficial." : ""}
      </p>
      <dl className={styles.facts}>
        <div>
          <dt>Edición</dt>
          <dd>{e.edition}</dd>
        </div>
        <div>
          <dt>Dónde</dt>
          <dd>{where || "En la web oficial"}</dd>
        </div>
        <div>
          <dt>Industrias</dt>
          <dd>{topics}</dd>
        </div>
        <div>
          <dt>Organiza</dt>
          <dd>{e.organiser}</dd>
        </div>
      </dl>
      <div className={styles.foot}>
        <div className={styles.actions}>
          <a className={styles.link} href={e.source_url} target="_blank" rel="noopener noreferrer">
            Web oficial
            <span className="sr-only"> de {e.name} (se abre en una pestaña nueva)</span>
          </a>
          {status === "upcoming" ? (
            <a className={styles.link} href={`/eventos/ics/${e.id}`} download={`${e.id}.ics`}>
              Añadir al calendario
              <span className="sr-only"> ({e.name})</span>
            </a>
          ) : null}
        </div>
        <p className={styles.checked}>
          Comprobado el <time dateTime={e.reviewed_at}>{formatDate(e.reviewed_at)}</time>; próxima
          revisión <time dateTime={e.next_review}>{formatDate(e.next_review)}</time>.
        </p>
      </div>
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
    <section aria-labelledby={id} className={styles.group}>
      <div className={styles.groupHead}>
        <h2 id={id} className={styles.h2}>
          {title}
        </h2>
        <p className={styles.lede}>{lede}</p>
      </div>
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
  onClear,
}: {
  events: CareerEvent[];
  statusOf: (e: CareerEvent) => EventStatus;
  /** Link that removes every filter, shown when nothing matches. */
  clearHref: string;
  /** Optional client-side clear handler to reset filters without a server navigation. */
  onClear?: () => void;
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
        <a
          className={styles.clear}
          href={clearHref}
          onClick={
            onClear
              ? (e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onClear();
                }
              : undefined
          }
        >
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
