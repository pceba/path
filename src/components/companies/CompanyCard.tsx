import Link from "next/link";
import { Icon } from "@/components/icons";
import { CompanyLogo } from "./CompanyLogo";
import { FollowCompanyButton } from "./FollowCompanyButton";
import type { FollowableCompany } from "./useFollowedCompanies";
import styles from "./company-card.module.css";

export type CompanyCardData = {
  slug: string;
  name: string;
  kind: string;
  line: string;
  logo: string | null;
  cities: readonly string[];
  /** A way in for students was checked on the firm's own site. */
  entry: boolean;
};

/** One firm in a grid: logo plate, what it is, where it is. The whole card is one link. */
export function CompanyCard({
  company: c,
  headingLevel: Heading = "h3",
  following,
  followBusy,
  onToggleFollow,
}: {
  company: CompanyCardData;
  headingLevel?: "h2" | "h3";
  following?: boolean;
  followBusy?: boolean;
  onToggleFollow?: (company: FollowableCompany) => void;
}) {
  return (
    <article className={styles.card}>
      <div className={styles.plate}>
        <CompanyLogo name={c.name} logo={c.logo} size="fill" />
      </div>
      <div className={styles.text}>
        <p className={styles.kind}>{c.kind}</p>
        <Heading className={styles.name}>
          <Link href={`/empresas/${c.slug}`}>{c.name}</Link>
        </Heading>
        <p className={styles.line}>{c.line}</p>
      </div>
      <div className={styles.footer}>
        <ul className={styles.meta}>
          {c.cities.length > 0 ? (
            <li>
              <Icon name="pin" size={15} />
              {c.cities.length > 3
                ? `${c.cities.slice(0, 2).join(", ")} y ${c.cities.length - 2} más`
                : c.cities.join(", ")}
            </li>
          ) : null}
          {c.entry ? (
            <li>
              <Icon name="cap" size={15} />
              Con vías de entrada
            </li>
          ) : null}
        </ul>
        <FollowCompanyButton
          company={{ slug: c.slug, name: c.name, kind: c.kind }}
          variant="card"
          following={following}
          busy={followBusy}
          onToggle={onToggleFollow}
        />
      </div>
    </article>
  );
}
