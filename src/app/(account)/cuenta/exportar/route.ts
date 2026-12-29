import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** GDPR portability: everything we hold about the signed-in user, as a JSON download. */
export async function GET() {
  const supabase = await createClient();
  const { data } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
  if (!supabase || !data.user) return new NextResponse("No autorizado", { status: 401 });

  // One entry per table that holds user data; src/lib/supabase/export.test.ts fails if a new
  // user table is added to the migrations and not exported here (GDPR art. 20).
  const [
    profile,
    consents,
    savedItems,
    applications,
    alertSubscription,
    practiceProfile,
    practiceRequests,
    interviewDebriefs,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle(),
    supabase.from("consents").select("*").order("accepted_at"),
    supabase.from("saved_items").select("*").order("created_at"),
    supabase.from("applications").select("*").order("created_at"),
    // RLS leaves at most the caller's own row (user_id is unique).
    supabase.from("alert_subscriptions").select("*").maybeSingle(),
    supabase.from("practice_profiles").select("*").eq("user_id", data.user.id).maybeSingle(),
    supabase.from("practice_requests").select("*").order("created_at"),
    supabase.from("interview_debriefs").select("*").order("created_at"),
  ]);

  const body = {
    exported_at: new Date().toISOString(),
    account: { id: data.user.id, email: data.user.email, created_at: data.user.created_at },
    profile: profile.data,
    consents: consents.data ?? [],
    saved_items: savedItems.data ?? [],
    applications: applications.data ?? [],
    alert_subscription: alertSubscription.data,
    practice_profile: practiceProfile.data,
    practice_requests: practiceRequests.data ?? [],
    interview_debriefs: interviewDebriefs.data ?? [],
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mis-datos.json"',
      "Cache-Control": "no-store",
    },
  });
}
