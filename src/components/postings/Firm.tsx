import Link from "next/link";
import type { CompanyRef } from "@/lib/companies/match";
import styles from "./posting-controls.module.css";

/** The firm behind a posting: its name, linked to its profile when there is one. */
export function Firm({ name, company }: { name: string; company?: CompanyRef }) {
  return company ? (
    <Link href={`/empresas/${company.slug}`} prefetch={false} className={styles.firmLink}>
      {name}
    </Link>
  ) : (
    <span className={styles.firm}>{name}</span>
  );
}
