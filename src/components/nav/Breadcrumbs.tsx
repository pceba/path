import Link from "next/link";
import styles from "./nav.module.css";

export type Crumb = { href: string; label: string };

/**
 * "Industrias / Consultoría": the pages above this one, all of them links. Neither the home (the
 * logo goes there) nor the page itself (its title is right below) is repeated. `PageHeader` shows
 * it through `trail`; use it directly only where the title has its own header (guide chapters).
 */
export function Breadcrumbs({ items }: { items: readonly Crumb[] }) {
  return (
    <nav aria-label="Migas de pan" className={styles.crumbs}>
      <ol>
        {items.map((c) => (
          <li key={c.href}>
            <Link href={c.href}>{c.label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
