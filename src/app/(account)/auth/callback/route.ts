import { NextResponse, type NextRequest } from "next/server";
import { buildEntrarHref, sanitizeAuthRedirect } from "@/lib/supabase/auth-redirect";
import { createClient } from "@/lib/supabase/server";

/** Exchanges the magic-link code for a session cookie, then goes to the requested destination. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const target = sanitizeAuthRedirect(searchParams.get("next"));

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}${buildEntrarHref({ error: "config", next: target })}`);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${target}`);
  }

  return NextResponse.redirect(`${origin}${buildEntrarHref({ error: "enlace", next: target })}`);
}
