import type { Metadata } from "next";
import { Encaje } from "@/components/match/Encaje";
import { Page, PageHeader } from "@/components/ui";
import { fetchPostings } from "@/lib/postings/query";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Tu encaje",
  description:
    "Sube tu CV, lo leemos en tu navegador y te ordenamos las ofertas. Sin cuenta y sin subir nada.",
};

/** Whether a session exists. Never blocks the page: Encaje works for everyone. */
async function isSignedIn(): Promise<boolean> {
  const supabase = await createClient();
  if (!supabase) return false;
  const { data } = await supabase.auth.getUser();
  return Boolean(data.user);
}

export default async function EncajePage() {
  const [postings, signedIn] = await Promise.all([fetchPostings({}), isSignedIn()]);
  return (
    <Page narrow>
      <PageHeader
        size="tool"
        eyebrow="Herramienta"
        title="Tu encaje"
        lead="Sube tu CV, revisa lo que detectamos y mira qué ofertas te convienen mirar primero. No necesitas cuenta."
      />
      <Encaje postings={postings} signedIn={signedIn} />
    </Page>
  );
}
