/**
 * DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE.
 * Shared frame for the legal pages: title, version/date line, prose body.
 */
import type { ReactNode } from "react";
import { hasUnresolvedPlaceholders } from "../../../../content/legal/controller";
import styles from "./legal.module.css";
import { Callout, Page, PageHeader, Prose } from "@/components/ui";

export function LegalDoc({
  kicker,
  title,
  version,
  date,
  children,
}: {
  kicker: string;
  title: string;
  version: string;
  date: string;
  children: ReactNode;
}) {
  return (
    <Page wide>
      <PageHeader
        size="page"
        eyebrow={kicker}
        title={title}
        lead={`Versión ${version}. Última actualización: ${date}`}
      />
      <div className={styles.doc}>
        {hasUnresolvedPlaceholders() && (
          <Callout tone="warning" title="Borrador">
            Este texto está en revisión. Los datos del responsable aparecen entre llaves hasta que
            se completen.
          </Callout>
        )}
        <Prose>{children}</Prose>
      </div>
    </Page>
  );
}
