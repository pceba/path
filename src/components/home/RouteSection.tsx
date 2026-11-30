import Link from "next/link";
import { ROUTES } from "@/components/ui";
import styles from "./route.module.css";

type Stop = { title: string; text: string; href: string; link: string };

/** Six stops, in order; each links to the page that does that step. */
export const ROUTE_STOPS: readonly Stop[] = [
  {
    title: "Explora industrias",
    text: "Qué se hace en cada una, quién contrata en España y cómo se sube.",
    href: ROUTES.industries,
    link: "Ver las industrias",
  },
  {
    title: "Prepárate",
    text: "Guías y casos para entrevistas de caso, técnicas, modelización y assessment centres.",
    href: ROUTES.prep,
    link: "Abrir las guías",
  },
  {
    title: "Eventos y networking",
    text: "Los plazos de prácticas y programas de cada firma, con su web oficial.",
    href: ROUTES.calendar,
    link: "Ver el calendario",
  },
  {
    title: "Encaja tu perfil",
    text: "Sube tu CV y mira qué ofertas te encajan. Se lee en tu navegador, no se sube.",
    href: ROUTES.fit,
    link: "Probar Encaje",
  },
  {
    title: "Aplica y sigue tus candidaturas",
    text: "Un tablero para cada solicitud, con sus fechas y tus notas.",
    href: ROUTES.tracker,
    link: "Abrir Candidaturas",
  },
  {
    title: "Entrevistas",
    text: "Ensaya con un entrevistador de IA que usa tu propia clave y te da feedback.",
    href: ROUTES.practice,
    link: "Practicar una entrevista",
  },
];

/*
 * The wide route: one wave through six points, in a 1200 x 112 box stretched to the list's width
 * (`preserveAspectRatio="none"` with non-scaling strokes). Columns have no gap, so stop i sits at
 * x = 200 i + 18, the centre of a 36 px marker at the start of its column; the y values (32, 80)
 * match the marker offsets in route.module.css (2 rem and 5 rem in a 7 rem band).
 */
const WAVE =
  "M0 32H18C118 32 118 80 218 80S318 32 418 32 518 80 618 80 718 32 818 32 918 80 1018 80H1200";

/**
 * "De tu primer paso a tu primera candidatura": a drawn route with six stops. Under 72 rem it is
 * a vertical list with a rail; from 72 rem a horizontal wave. The solid line draws itself as the
 * route scrolls into view (`animation-timeline: view()`); without support, or with reduced
 * motion, it is simply drawn. The dotted line under it is the route still ahead.
 */
export function RouteSection({ titleId = "ruta-titulo" }: { titleId?: string }) {
  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <header className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          De tu primer paso a tu primera candidatura
        </h2>
        <p className={styles.lead}>
          Seis paradas, en el orden que te venga bien. Cada una te lleva a la página que la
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
            <li key={s.href} className={styles.stop}>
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
