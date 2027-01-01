import type { Metadata } from "next";
import { requireOnboardedAccountWith } from "../onboarding";
import { FollowedImportBanner } from "@/components/companies/FollowedImportBanner";
import { FollowedList } from "@/components/companies/FollowedList";
import followedStyles from "@/components/companies/followed-list.module.css";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SavedImportBanner } from "@/components/postings/SavedImportBanner";
import { SavedList } from "@/components/postings/SavedList";
import { fetchFollowedCompanies, fetchSavedItems } from "@/lib/saved/query";
import { fetchTrackedRefs } from "@/lib/tracker/query";

export const metadata: Metadata = { title: "Guardados", robots: { index: false } };

/**
 * The employers followed with «Seguir empresa» and the postings saved with «Guardar oferta».
 * Signed-out visitors never reach it (the proxy sends everything under /cuenta to sign-in).
 */
export default async function GuardadosPage() {
  const {
    data: [items, followed, trackedRefs],
  } = await requireOnboardedAccountWith("/cuenta/guardados", ({ supabase }) =>
    Promise.all([
      fetchSavedItems(supabase),
      fetchFollowedCompanies(supabase),
      fetchTrackedRefs(supabase),
    ]),
  );

  return (
    <Page wide>
      <PageHeader
        trail={[{ href: "/cuenta", label: "Mi cuenta" }]}
        title="Guardados"
        lead="Las empresas que sigues y las ofertas que has guardado. Quita las que ya no te interesan o pasa una oferta a tus candidaturas cuando decidas presentarte."
      />

      <FollowedImportBanner />
      <SavedImportBanner />

      <div className={followedStyles.sections}>
        <section aria-labelledby="empresas-seguidas" className={followedStyles.section}>
          <h2 id="empresas-seguidas" className={followedStyles.sectionTitle}>
            Empresas seguidas
          </h2>
          {followed === null ? (
            <Notice tone="alert">
              No hemos podido leer tus empresas seguidas. Recarga la página.
            </Notice>
          ) : followed.length === 0 ? (
            <EmptyState
              headingLevel="h3"
              title="Aún no sigues ninguna empresa"
              action={
                <ButtonLink href="/empresas" variant="secondary">
                  Explorar empresas
                </ButtonLink>
              }
            >
              Pulsa «Seguir empresa» en cualquier ficha para tenerla aquí y recibir avisos cuando
              publique vacantes.
            </EmptyState>
          ) : (
            <FollowedList companies={followed} />
          )}
        </section>

        <section aria-labelledby="ofertas-guardadas" className={followedStyles.section}>
          <h2 id="ofertas-guardadas" className={followedStyles.sectionTitle}>
            Ofertas guardadas
          </h2>
          {items === null ? (
            <Notice tone="alert">
              No hemos podido leer tus ofertas guardadas. Recarga la página.
            </Notice>
          ) : items.length === 0 ? (
            <EmptyState
              headingLevel="h3"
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
        </section>
      </div>
    </Page>
  );
}
