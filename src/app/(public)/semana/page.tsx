import type { Metadata } from "next";
import { Page, PageHeader } from "@/components/ui";
import { WeekView } from "@/components/week/WeekView";
import { loadProgrammes } from "@/lib/calendar/programmes";
import { createClient } from "@/lib/supabase/server";
import { datedProgrammes } from "@/lib/week/programmes";
import type { WeekApplication } from "@/lib/week/types";

export const metadata: Metadata = {
  title: "Mi semana",
  description:
    "Hasta cinco cosas para esta semana, ordenadas, a partir de tus candidaturas, el calendario y tu camino en Path. Se calcula en tu navegador.",
};

/** Signed-in users: the rows RLS lets them read. Everyone else is computed from this browser. */
async function loadRemote(): Promise<WeekApplication[] | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await supabase
    .from("applications")
    .select("id, firm, industry, role, stage, next_step, next_step_on, updated_at");
  return error ? null : (data as WeekApplication[]);
}

export default async function SemanaPage() {
  const remote = await loadRemote();
  const programmes = datedProgrammes(loadProgrammes().programmes);
  return (
    <Page narrow>
      <PageHeader
        size="tool"
        eyebrow="Herramienta"
        title="Mi semana"
        lead="Hasta cinco cosas para esta semana, la más útil primero. Sale de tus candidaturas, del calendario y de tu camino en Path, y se calcula en tu navegador."
      />
      <WeekView programmes={programmes} remote={remote} />
    </Page>
  );
}
