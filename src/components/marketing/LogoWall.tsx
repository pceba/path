import type { CSSProperties } from "react";
import { loadLogos, rotate, type FirmLogo } from "./logos";
import styles from "./logo-wall.module.css";

/** Rows on the wall and how far each starts along the list (all 16 firms in every row). */
const ROWS = 4;

/**
 * The firms the guides analyse, as four slow rows of logos: rows 1 and 3 move left, rows 2 and 4
 * right. Every row carries all the firms, each starting at a different place in the list, so no
 * row looks sparse and neighbouring rows never line up.
 *
 * Logos are the firms' own SVGs (sources in `config/logos.yaml`), painted in one ink colour through
 * a CSS mask so no brand colour reaches the page. They are not links (per-company pages will come
 * later), so nothing on the wall takes focus. Each row holds its list twice for a seamless loop;
 * the copy is `aria-hidden`. Only the first row is read by assistive tech (the others repeat it).
 * The motion pauses on hover and is replaced by one static wrapped list under reduced motion.
 * Server component, no state.
 */
export function LogoWall() {
  const logos = loadLogos();
  const step = Math.floor(logos.length / ROWS);
  const rows = Array.from({ length: ROWS }, (_, i) => rotate(logos, i * step));

  return (
    <section className={styles.wall} aria-labelledby="empresas-titulo">
      <div className={styles.head}>
        <h2 id="empresas-titulo" className={styles.title}>
          Empresas que analizan las guías
        </h2>
        <p className={styles.fine}>Path no está afiliado a ninguna de ellas.</p>
      </div>
      <div className={styles.rows}>
        {rows.map((row, i) => (
          <div
            key={i}
            className={styles.row}
            data-reverse={i % 2 === 1 || undefined}
            data-extra={i > 0 || undefined}
            aria-hidden={i > 0 || undefined}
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
                  <Logo key={l.id} logo={l} />
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Logo({ logo }: { logo: FirmLogo }) {
  const mark = {
    "--logo": `url(${logo.src})`,
    width: `${logo.width}rem`,
    height: `${logo.height}rem`,
  } as CSSProperties;
  return (
    <li className={styles.item}>
      <span className={styles.srOnly}>{logo.name}</span>
      <span className={styles.mark} style={mark} aria-hidden="true" />
    </li>
  );
}
