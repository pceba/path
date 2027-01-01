import type { Metadata } from "next";
import { requireOnboardedAccountWith } from "../onboarding";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SavedImportBanner } from "@/components/postings/SavedImportBanner";
import { SavedList } from "@/components/postings/SavedList";
import { fetchSavedItems } from "@/lib/saved/query";
import { fetchTrackedRefs } from "@/lib/tracker/query";

export const metadata: Metadata = { title: "Ofertas guardadas", robots: { index: false } };

/**
 * The postings the visitor saved with «Guardar oferta». They keep the link to the original
 * posting, its title and its company, nothing else; from here they can be removed or moved to
 * the application tracker. Signed-out visitors never reach it (the proxy sends everything under
 * /cuenta to sign-in).
 */
export default async function GuardadosPage() {
  const {
    data: [items, trackedRefs],
  } = await requireOnboardedAccountWith("/cuenta/guardados", ({ supabase }) =>
    Promise.all([fetchSavedItems(supabase), fetchTrackedRefs(supabase)]),
  );

  return (
    <Page wide>
      <PageHeader
        trail={[{ href: "/cuenta", label: "Mi cuenta" }]}
        title="Ofertas guardadas"
        lead="Las ofertas que has guardado, con el enlace al anuncio original. Quita las que ya no te interesan o pasa una a tus candidaturas cuando decidas presentarte."
      />

      <SavedImportBanner />

      {items === null ? (
        <Notice tone="alert">No hemos podido leer tus ofertas guardadas. Recarga la página.</Notice>
      ) : items.length === 0 ? (
        <EmptyState
          headingLevel="h2"
          title="Aún no has guardado ninguna oferta"
          action={
            <ButtonLink href="/ofertas" variant="primary">
              Ver ofertas
            </ButtonLink>
          }
        >
          Pulsa «Guardar oferta» en cualquier oferta y la verás aquí.
        </EmptyState>
      ) : (
        <SavedList items={items} trackedRefs={trackedRefs} />
      )}
    </Page>
  );
}
