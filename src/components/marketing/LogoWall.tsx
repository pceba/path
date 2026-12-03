import { INDUSTRIES } from "../../../content/catalog";
import { loadLogos, type FirmLogo } from "./logos";
import styles from "./logo-wall.module.css";

export type IndustryFirmGroup = {
  slug: string;
  title: string;
  firms: FirmLogo[];
};

/**
 * Groups firms from `config/logos.yaml` by industry, following the site's catalogue order so every
 * industry appears under its Spanish title. Unknown slugs, if any, follow in appearance order.
 */
export function groupFirmsByIndustry(firms: readonly FirmLogo[]): IndustryFirmGroup[] {
  const bySlug = new Map<string, FirmLogo[]>();
  for (const firm of firms) {
    const bucket = bySlug.get(firm.industry);
    if (bucket) bucket.push(firm);
    else bySlug.set(firm.industry, [firm]);
  }

  const groups: IndustryFirmGroup[] = [];
  for (const industry of INDUSTRIES) {
    const list = bySlug.get(industry.slug);
    if (list && list.length > 0) {
      groups.push({ slug: industry.slug, title: industry.title, firms: list });
      bySlug.delete(industry.slug);
    }
  }
  for (const [slug, list] of bySlug) {
    groups.push({ slug, title: slug, firms: list });
  }
  return groups;
}

/**
 * Representative firms from every industry, rendered as calm editorial typography grouped by
 * sector (data from `config/logos.yaml`). No images, no SVG brand marks, no links and no motion:
 * each firm appears once as plain text so the wall stays readable at 375 px and quiet under
 * reduced motion. Server component, no state.
 */
export function LogoWall() {
  const groups = groupFirmsByIndustry(loadLogos());

  return (
    <section className={styles.wall} aria-labelledby="empresas-titulo">
      <div className={styles.head}>
        <h2 id="empresas-titulo" className={styles.title}>
          Empresas de cada industria
        </h2>
        <p className={styles.fine}>Path no está afiliado a ninguna de ellas.</p>
      </div>
      <div className={styles.groups}>
        {groups.map((group, idx) => {
          const headingId = `empresas-${group.slug}`;
          return (
            <div key={group.slug} className={styles.group} data-industry={group.slug}>
              <div className={styles.groupHead}>
                <span className={styles.groupIndex} aria-hidden="true">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h3 id={headingId} className={styles.groupTitle}>
                  {group.title}
                </h3>
              </div>
              <ul className={styles.list} aria-labelledby={headingId}>
                {group.firms.map((firm) => (
                  <li key={firm.id} className={styles.item}>
                    {firm.name}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
