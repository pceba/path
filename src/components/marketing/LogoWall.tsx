import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { COMPANIES_HREF, companyByLogo, companyHref } from "@/lib/companies/data";
import { loadLogos, splitRows, type FirmLogo } from "./logos";
import { LogoWallMarquee } from "./LogoWallMarquee";
import styles from "./logo-wall.module.css";

/** Rows on the wall; the firms are dealt among them, none shown twice. */
const ROWS = 4;

/**
 * Firms from every industry, as four slow rows of logos: rows 1 and 3 move left, rows 2 and 4
 * right. Each firm is in exactly one row and each row mixes industries (`splitRows`), so no logo
 * repeats on the wall and the count can grow with the industries.
 *
 * Logos are the firms' own SVGs (sources in `config/logos.yaml`), painted in one ink colour through
 * a CSS mask so no brand colour reaches the page. Primary logos link to the firm's profile in the
 * normal tab order; each row holds its list twice for a seamless loop, and the duplicate copy is
 * `aria-hidden` with `tabIndex={-1}` so assistive tech and keyboard users reach each firm once.
 * The motion pauses on hover, on keyboard focus inside the wall, or via the pause toggle button,
 * and is replaced by one static wrapped list under reduced motion.
 */
export function LogoWall() {
  const logos = loadLogos();
  const rows = splitRows(logos, ROWS);

  return (
    <section className={styles.wall} aria-labelledby="empresas-titulo">
      <LogoWallMarquee
        header={
          <>
            <h2 id="empresas-titulo" className={styles.title}>
              Empresas que analizan las guías
            </h2>
            <p className={styles.fine}>Path no está afiliado a ninguna de ellas.</p>
          </>
        }
        allLink={
          <Link href={COMPANIES_HREF} className={styles.all}>
            Ver todas las empresas
            <Icon name="arrow-right" size={16} />
          </Link>
        }
      >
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
                  <Logo key={l.id} logo={l} copy />
                ))}
              </ul>
            </div>
          </div>
        ))}
      </LogoWallMarquee>
    </section>
  );
}

function Logo({ logo, copy = false }: { logo: FirmLogo; copy?: boolean }) {
  const mark = {
    "--logo": `url(${logo.src})`,
    width: `${logo.width}rem`,
    height: `${logo.height}rem`,
  } as CSSProperties;
  const company = companyByLogo(logo.id);
  const content = (
    <>
      <span className="sr-only">{logo.name}</span>
      <span className={styles.mark} style={mark} aria-hidden="true" />
    </>
  );
  return (
    <li>
      {company ? (
        <Link
          href={companyHref(company.slug)}
          prefetch={false}
          tabIndex={copy ? -1 : undefined}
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
