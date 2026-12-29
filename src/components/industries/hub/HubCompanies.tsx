import Link from "next/link";
import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { companiesIn, companyHref, companyLogo } from "@/lib/companies/data";
import type { IndustrySlug } from "../../../../content/catalog";
import styles from "./hub.module.css";

/** Band 3 of an industry hub: the firms the guide talks about, each linked to its profile. */
export function HubCompanies({ slug, limit = 10 }: { slug: IndustrySlug; limit?: number }) {
  // A logo is recognised faster than a name: firms with one go first.
  const firms = companiesIn(slug)
    .sort((a, b) => Number(Boolean(b.logo)) - Number(Boolean(a.logo)))
    .slice(0, limit);
  return (
    <ul className={styles.firms}>
      {firms.map((c) => (
        <li key={c.slug}>
          <Link href={companyHref(c.slug)} className={styles.firm}>
            <span className={styles.firmLogo}>
              <CompanyLogo name={c.name} logo={companyLogo(c)} size="fill" />
            </span>
            <span className={styles.firmName}>{c.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
