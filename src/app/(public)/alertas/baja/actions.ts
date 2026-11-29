"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isToken } from "@/lib/alerts/validate";

/**
 * The only place that switches alerts off. It runs on a POST from the confirm page (Next checks the
 * Origin header of server actions, so a cross-site form cannot trigger it) and never on a plain GET,
 * so a mail scanner that pre-fetches the link cannot unsubscribe anyone. The answer is the same
 * whether the token matched, was already used or never existed; only a server failure differs. The
 * token is never logged.
 */
export async function unsubscribe(formData: FormData) {
  const token = formData.get("token");
  if (!isToken(token)) redirect("/alertas/baja");

  const supabase = await createClient();
  const { error } = supabase
    ? await supabase.rpc("unsubscribe_alerts", { token })
    : { error: true };
  // Done state carries no token, so it can be refreshed, bookmarked or shared without side effects.
  if (error) redirect(`/alertas/baja?token=${encodeURIComponent(token)}&error=1`);
  redirect("/alertas/baja?listo=1");
}
