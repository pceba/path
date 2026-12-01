import Link from "next/link";
import { ROUTES } from "@/components/ui";
import styles from "./route.module.css";

type Stop = { title: string; text: string; href: string; link: string };

/** Five stops, in order; each links to the page that does that step. */
export const ROUTE_STOPS: readonly Stop[] = [
  {
    title: "Encuentra tu industria",
    text: "Qué se hace en cada una, quién contrata en España y cómo se sube.",
    href: ROUTES.industries,
    link: "Ver las industrias",
  },
  {
    title: "Prepárate para los procesos",
    text: "Guías y casos para entrevistas, pruebas técnicas y assessment centres.",
    href: ROUTES.prep,
    link: "Abrir las guías",
  },
  {
    title: "Eventos y networking",
    text: "Ferias de empleo y open days, con su fecha y la web oficial de quien los organiza.",
    href: ROUTES.events,
    link: "Ver los eventos",
  },
  {
    title: "Aplica y sigue tus candidaturas",
    text: "Un tablero para cada solicitud, con sus fechas y tus notas.",
    href: ROUTES.tracker,
    link: "Abrir Candidaturas",
  },
  {
    title: "Recibe tu oferta",
    text: "Tu cuenta guarda tus candidaturas, tus avisos y tus notas, para que decidas con todo delante.",
    href: ROUTES.account,
    link: "Ir a mi cuenta",
  },
];

/*
 * The wide route: one wave through five points, in a 1200 x 112 box stretched to the list's width
 * (`preserveAspectRatio="none"` with non-scaling strokes). Columns have no gap, so stop i sits at
 * x = 240 i + 18, the centre of a 36 px marker at the start of its column; the y values (32, 80)
 * match the marker offsets in route.module.css (2 rem and 5 rem in a 7 rem band).
 */
const WAVE =
  "M0 32H18C138 32 138 80 258 80S378 32 498 32 618 80 738 80 858 32 978 32H1200";

/**
 * "Desde el primer paso hasta la oferta": a drawn route with five stops. Under 72 rem it is
 * a vertical list with a rail; from 72 rem a horizontal wave. The solid line draws itself as the
 * route scrolls into view (`animation-timeline: view()`); without support, or with reduced
 * motion, it is simply drawn. The dotted line under it is the route still ahead.
 */
export function RouteSection({ titleId = "ruta-titulo" }: { titleId?: string }) {
  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <header className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          Desde el primer paso hasta la oferta
        </h2>
        <p className={styles.lead}>
          Cinco paradas, en el orden que te venga bien. Cada una te lleva a la página que la
          resuelve.
        </p>
      </header>
      <div className={styles.route}>
        <svg
          className={styles.wave}
          viewBox="0 0 1200 112"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path className={styles.ahead} d={WAVE} vectorEffect="non-scaling-stroke" />
          <path className={styles.drawn} d={WAVE} vectorEffect="non-scaling-stroke" />
        </svg>
        <ol className={styles.stops}>
          {ROUTE_STOPS.map((s, i) => (
            <li key={s.title} className={styles.stop}>
              <span className={styles.marker} aria-hidden="true">
                {i + 1}
              </span>
              <h3 className={styles.stopTitle}>{s.title}</h3>
              <p className={styles.stopText}>{s.text}</p>
              <Link href={s.href} className={styles.link}>
                {s.link} <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
