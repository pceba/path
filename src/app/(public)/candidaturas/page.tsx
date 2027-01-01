import type { Metadata } from "next";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { Page } from "@/components/ui/Page";
import { PageActionSlot } from "@/components/ui/PageAction";
import { PageHeader } from "@/components/ui/PageHeader";
import { LocalTracker } from "@/components/tracker/LocalTracker";
import { RemoteTracker } from "@/components/tracker/RemoteTracker";
import { TrackerLoadError } from "@/components/tracker/TrackerLoadError";
import { COMPANY_REFS } from "@/lib/companies/data";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { createClient } from "@/lib/supabase/server";
import type { Application } from "@/lib/tracker/types";

export const metadata: Metadata = {
  title: "Mis candidaturas",
  description:
    "Apunta a qué empresas te presentas, en qué fase está cada una y cuál es tu próximo paso. Funciona sin cuenta.",
};

type RemoteLoadResult =
  { status: "local" } | { status: "remote"; items: Application[] } | { status: "error" };

/** Signed-in users get their rows from Supabase (RLS applies); everyone else stays in the browser. */
async function loadRemote(): Promise<RemoteLoadResult> {
  const supabase = await createClient();
  if (!supabase) return { status: "local" };
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return { status: "local" };
  try {
    const { data, error } = await supabase
      .from("applications")
      .select(
        "id, firm, industry, role, stage, applied_on, next_step, next_step_on, checklist, url, notes, contact_name, contact_role, contact_url_or_email, created_at, updated_at",
      )
      .order("created_at");
    if (error) {
      console.error("applications fetch failed", { code: error.code });
      return { status: "error" };
    }
    return { status: "remote", items: (data ?? []) as Application[] };
  } catch (err) {
    console.error("applications fetch errored", {
      name: err instanceof Error ? err.name : "unknown",
    });
    return { status: "error" };
  }
}

export default async function CandidaturasPage({
  searchParams,
}: {
  searchParams: Promise<{ editar?: string | string[] }>;
}) {
  const [{ editar }, remote] = await Promise.all([searchParams, loadRemote()]);
  const initialEditId =
    typeof editar === "string" && editar.trim() !== "" ? editar.trim() : undefined;
  return (
    <>
      <Page wide>
        <PageHeader
          eyebrow="Oportunidades"
          title="Mis candidaturas"
          lead="Un tablero sencillo para no perder el hilo de lo que has enviado y lo que toca hacer."
        />
        {remote.status === "remote" ? (
          <RemoteTracker
            initial={remote.items}
            companies={COMPANY_REFS}
            initialEditId={initialEditId}
          />
        ) : remote.status === "error" ? (
          <TrackerLoadError />
        ) : (
          <LocalTracker companies={COMPANY_REFS} initialEditId={initialEditId} />
        )}
      </Page>
      {/* Phones: "Añadir candidatura" sticks above the bottom bar (registered by the tracker). */}
      <PageActionSlot name="primary" label="Candidaturas" />
      <NextStepBand actions={[NEXT_STEP_ACTIONS.calendar, NEXT_STEP_ACTIONS.prep]} />
    </>
  );
}
