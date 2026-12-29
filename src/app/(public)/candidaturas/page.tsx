import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { Page, PageActionSlot, PageHeader } from "@/components/ui";
import { LocalTracker } from "@/components/tracker/LocalTracker";
import { RemoteTracker } from "@/components/tracker/RemoteTracker";
import { COMPANY_REFS } from "@/lib/companies/data";
import { createClient } from "@/lib/supabase/server";
import type { Application } from "@/lib/tracker/types";

export const metadata: Metadata = {
  title: "Mis candidaturas",
  description:
    "Apunta a qué empresas te presentas, en qué fase está cada una y cuál es tu próximo paso. Funciona sin cuenta.",
};

/** Signed-in users get their rows from Supabase (RLS applies); everyone else stays in the browser. */
async function loadRemote(): Promise<Application[] | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await supabase
    .from("applications")
    .select(
      "id, firm, industry, role, stage, applied_on, next_step, next_step_on, url, notes, created_at, updated_at",
    )
    .order("created_at");
  return error ? null : (data as Application[]);
}

export default async function CandidaturasPage() {
  const remote = await loadRemote();
  return (
    <>
      <Page wide>
        <PageHeader
          aside={<Scene kind="tracker" />}
          size="tool"
          eyebrow="Herramienta"
          title="Mis candidaturas"
          lead="Un tablero sencillo para no perder el hilo de lo que has enviado y lo que toca hacer."
        />
        {remote ? (
          <RemoteTracker initial={remote} companies={COMPANY_REFS} />
        ) : (
          <LocalTracker companies={COMPANY_REFS} />
        )}
      </Page>
      {/* Phones: "Añadir candidatura" sticks above the bottom bar (registered by the tracker). */}
      <PageActionSlot name="primary" label="Candidaturas" />
    </>
  );
}
