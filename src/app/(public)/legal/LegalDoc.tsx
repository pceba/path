/**
 * DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE.
 * Shared frame for the legal pages: title, version/date line, prose body.
 */
import type { ReactNode } from "react";
import { hasUnresolvedPlaceholders } from "../../../../content/legal/controller";
import styles from "./legal.module.css";
import { Callout } from "@/components/ui/Callout";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Prose } from "@/components/ui/Typography";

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
