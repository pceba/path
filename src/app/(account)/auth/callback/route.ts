import { NextResponse, type NextRequest } from "next/server";
import { sanitizeAuthRedirect } from "@/lib/supabase/redirect";
import { createClient } from "@/lib/supabase/server";

/** Exchanges the magic-link code for a session cookie, then goes to the allowed target area. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const target = sanitizeAuthRedirect(searchParams.get("next"));

  const supabase = await createClient();
  if (supabase && code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${target}`);
  }
  return NextResponse.redirect(`${origin}/entrar?error=servicio`);
}
