import Link from "next/link";
import type { CSSProperties } from "react";
import { loadLogos, type FirmLogo } from "./logos";
import styles from "./logo-wall.module.css";

/**
 * The firms the guides analyse, as two slow rows of logos moving in opposite directions.
 *
 * Logos are the firms' own SVGs (sources in `config/logos.yaml`), painted in one ink colour through
 * a CSS mask so no brand colour reaches the page. Each row holds its list twice for a seamless
 * loop; the copy is `aria-hidden` and out of the tab order. The motion pauses on hover, stops for
 * good with the checkbox, and is replaced by a static wrapped list under reduced motion or while
 * a logo has keyboard focus (so the focused logo is never scrolled out of view). Server component:
 * the only interactive part is a native checkbox, read by CSS.
 */
export function LogoWall() {
  const logos = loadLogos();
  const rows = [1, 2].map((r) => logos.filter((l) => l.row === r));

  return (
    <section className={styles.wall} aria-labelledby="empresas-titulo">
      <div className={styles.head}>
        <h2 id="empresas-titulo" className={styles.title}>
          Empresas que analizan las guías
        </h2>
        <p className={styles.fine}>
          Cada logo lleva a la página de la guía que habla de esa firma. Path no está afiliado a
          ninguna de ellas.
        </p>
        <label className={styles.toggle}>
          <input type="checkbox" className={styles.check} />
          Detener el movimiento
        </label>
      </div>
      <div className={styles.rows}>
        {rows.map((row, i) => (
          <div
            key={i}
            className={styles.row}
            data-reverse={i === 1 || undefined}
            style={{ "--count": row.length } as CSSProperties}
          >
            <div className={styles.track}>
              <ul className={styles.list}>
                {row.map((l) => (
                  <Logo key={l.id} logo={l} />
                ))}
              </ul>
              <ul className={styles.list} data-copy aria-hidden="true">
                {row.map((l) => (
                  <Logo key={l.id} logo={l} copy />
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Logo({ logo, copy = false }: { logo: FirmLogo; copy?: boolean }) {
  const mark = {
    "--logo": `url(${logo.src})`,
    width: `${logo.width}rem`,
    height: `${logo.height}rem`,
  } as CSSProperties;
  return (
    <li className={styles.item}>
      <Link href={logo.href} className={styles.link} tabIndex={copy ? -1 : undefined}>
        <span className={styles.srOnly}>{logo.name}</span>
        <span className={styles.mark} style={mark} aria-hidden="true" />
      </Link>
    </li>
  );
}
