import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { COMPANIES_HREF, companyByLogo, companyHref } from "@/lib/companies/data";
import { loadLogos, splitRows, type FirmLogo } from "./logos";
import styles from "./logo-wall.module.css";

/** Rows on the wall; the firms are dealt among them, none shown twice. */
const ROWS = 4;

/**
 * Firms from every industry, as four slow rows of logos: rows 1 and 3 move left, rows 2 and 4
 * right. Each firm is in exactly one row and each row mixes industries (`splitRows`), so no logo
 * repeats on the wall and the count can grow with the industries.
 *
 * Logos are the firms' own SVGs (sources in `config/logos.yaml`), painted in one ink colour through
 * a CSS mask so no brand colour reaches the page. Each one links to the firm's profile, out of the
 * tab order: they move, so a focused one could be off screen, and 38 stops would stand between the
 * keyboard and the page. "Ver todas las empresas" is the keyboard's way to the same profiles. Each row holds its list twice for a seamless loop;
 * the copy is `aria-hidden`. Each firm is read once by assistive tech (rows differ; the loop copies are hidden).
 * The motion pauses on hover and is replaced by one static wrapped list under reduced motion.
 * Server component, no state.
 */
export function LogoWall() {
  const logos = loadLogos();
  const rows = splitRows(logos, ROWS);

  return (
    <section className={styles.wall} aria-labelledby="empresas-titulo">
      <div className={styles.head}>
        <h2 id="empresas-titulo" className={styles.title}>
          Empresas que analizan las guías
        </h2>
        <p className={styles.fine}>Path no está afiliado a ninguna de ellas.</p>
        <Link href={COMPANIES_HREF} className={styles.all}>
          Ver todas las empresas
          <Icon name="arrow-right" size={16} />
        </Link>
      </div>
      <div className={styles.rows}>
        {rows.map((row, i) => (
          <div
            key={i}
            className={styles.row}
            data-reverse={i % 2 === 1 || undefined}
            data-extra={i > 0 || undefined}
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
  const company = companyByLogo(logo.id);
  const content = (
    <>
      <span className={styles.srOnly}>{logo.name}</span>
      <span className={styles.mark} style={mark} aria-hidden="true" />
    </>
  );
  return (
    <li>
      {company ? (
        <Link
          href={companyHref(company.slug)}
          prefetch={false}
          tabIndex={-1}
          className={styles.item}
        >
          {content}
        </Link>
      ) : (
        <span className={styles.item}>{content}</span>
      )}
    </li>
  );
}
