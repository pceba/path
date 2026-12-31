import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Shell } from "@/components/ui/Shell";
import { ROUTES } from "@/components/ui/site-data";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <Shell>
      <Page narrow>
        <PageHeader
          eyebrow="Error 404"
          title="No encontramos esa página"
          lead="Puede que el enlace esté mal escrito o que la página se haya movido. Pulsa Ctrl+K (⌘K en Mac) para buscar por toda la web, o empieza por una de estas herramientas."
        />
        <p style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}>
          <ButtonLink href={ROUTES.home} variant="accent">
            Ir al inicio
          </ButtonLink>
          <ButtonLink href={ROUTES.industries} variant="secondary">
            Industrias
          </ButtonLink>
          <ButtonLink href={ROUTES.diagnostic} variant="secondary">
            Diagnóstico
          </ButtonLink>
          <ButtonLink href={ROUTES.tracker} variant="secondary">
            Candidaturas
          </ButtonLink>
        </p>
      </Page>
    </Shell>
  );
}
