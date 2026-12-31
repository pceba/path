import type { Metadata } from "next";
import { connection } from "next/server";
import { Scene } from "@/components/art/Scene";
import { Encaje } from "@/components/match/Encaje";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { resolveAllLinks } from "@/lib/match/links";
import { fetchPostings } from "@/lib/postings/query";
import { createClient } from "@/lib/supabase/server";
import { fetchTrackedRefs } from "@/lib/tracker/query";
import type { TrackedRef } from "@/lib/tracker/tracked-refs";

export const metadata: Metadata = {
  title: "Tu encaje",
  description:
    "Sube tu CV, lo leemos en tu navegador y te ordenamos las ofertas. Sin cuenta y sin subir nada.",
};

/** Whether a session exists and which applications are already tracked. Never blocks the page. */
async function accountState(): Promise<{ signedIn: boolean; trackedRefs: TrackedRef[] }> {
  const supabase = await createClient();
  if (!supabase) return { signedIn: false, trackedRefs: [] };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { signedIn: false, trackedRefs: [] };
  const trackedRefs = await fetchTrackedRefs(supabase);
  return { signedIn: true, trackedRefs };
}

export default async function EncajePage() {
  // Request-time, as in production (where the session check reads cookies). Without Supabase env
  // the build would otherwise bake an empty list into static HTML, hiding the data path from CI.
  await connection();
  const [postingsResult, account] = await Promise.all([fetchPostings({}), accountState()]);
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="fit" />}
        eyebrow="Oportunidades"
        title="Tu encaje"
        lead="Sube tu CV, revisa lo que detectamos y mira qué ofertas te conviene revisar primero. No necesitas cuenta."
      />
      <Encaje
        postings={postingsResult.postings}
        loadError={postingsResult.status === "error"}
        signedIn={account.signedIn}
        trackedRefs={account.trackedRefs}
        gapLinks={resolveAllLinks()}
      />
    </Page>
  );
}
