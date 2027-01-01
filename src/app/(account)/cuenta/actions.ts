"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { LEGAL_VERSIONS } from "@/lib/supabase/env";
import { onboardingRedirectUrl, sanitizeAccountNext } from "./onboarding";
import { parseProfileForm } from "./profile-form";

async function requireUser() {
  const supabase = await createClient();
  if (!supabase) redirect("/entrar?error=config");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/entrar");
  return { supabase, user: data.user };
}

export async function completeOnboarding(formData: FormData) {
  const { supabase, user } = await requireUser();
  const safeNext = sanitizeAccountNext(formData.get("next"));

  const { data: existingProfile, error: profileError } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) redirect(onboardingRedirectUrl(safeNext, "guardar"));
  if (existingProfile?.onboarded_at) redirect(safeNext);

  if (formData.get("accept_terms") !== "on") {
    redirect(onboardingRedirectUrl(safeNext, "terminos"));
  }
  const parsed = parseProfileForm(formData);
  if (!parsed.ok) redirect(onboardingRedirectUrl(safeNext, parsed.error));

  const [{ error: consentError }, { error }] = await Promise.all([
    supabase.from("consents").insert({
      user_id: user.id,
      privacy_version: LEGAL_VERSIONS.privacy,
      terms_version: LEGAL_VERSIONS.terms,
      marketing_opt_in: formData.get("marketing_opt_in") === "on",
    }),
    supabase
      .from("profiles")
      .update({ ...parsed.data, onboarded_at: new Date().toISOString() })
      .eq("id", user.id),
  ]);
  if (consentError || error) redirect(onboardingRedirectUrl(safeNext, "guardar"));
  redirect(safeNext);
}

export async function updateProfile(formData: FormData) {
  const { supabase, user } = await requireUser();
  const parsed = parseProfileForm(formData);
  if (!parsed.ok) redirect(`/cuenta?error=${parsed.error}`);

  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  if (error) redirect("/cuenta?error=guardar");
  revalidatePath("/cuenta");
  revalidatePath("/cuenta/alertas");
  revalidatePath("/ofertas");
  revalidatePath("/encaje");
  redirect("/cuenta?guardado=1");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  redirect("/");
}

/** GDPR erasure. The DB function deletes the auth user; every table cascades. */
export async function deleteAccount(formData: FormData) {
  const { supabase } = await requireUser();
  if (
    String(formData.get("confirm") ?? "")
      .trim()
      .toUpperCase() !== "ELIMINAR"
  ) {
    redirect("/cuenta?error=confirmar");
  }
  const { error } = await supabase.rpc("delete_my_account");
  if (error) redirect("/cuenta?error=eliminar");
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  redirect("/?cuenta=eliminada");
}
