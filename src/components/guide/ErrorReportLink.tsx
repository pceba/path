import Link from "next/link";
import styles from "./error-report.module.css";

export type ErrorReportLinkProps = {
  pagePath: string;
  pageTitle: string;
  contactEmail?: string;
};

/**
 * Discreet feedback strip allowing readers to report factual errors or outdated information
 * via email when configured, or via `/contribuir` when no public contact address is set.
 */
export function ErrorReportLink({ pagePath, pageTitle, contactEmail }: ErrorReportLinkProps) {
  const resolvedEmail = (contactEmail ?? process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "").trim();
  const mailtoHref = resolvedEmail
    ? `mailto:${resolvedEmail}?subject=${encodeURIComponent(`Error en Path: ${pageTitle}`)}&body=${encodeURIComponent(`Página: ${pagePath}\n\nQué has encontrado:\n`)}`
    : null;

  return (
    <aside className={styles.bar} aria-label="Informar de un error">
      <p className={styles.prompt}>¿Has visto un error o un dato desactualizado?</p>
      {mailtoHref ? (
        <a className={styles.link} href={mailtoHref}>
          Avisar de un error
        </a>
      ) : (
        <Link className={styles.link} href="/contribuir">
          Avisar de un error
        </Link>
      )}
    </aside>
  );
}
