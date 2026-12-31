import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Exchanges the magic-link code for a session cookie, then goes to the account area. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/cuenta";
  const target = next.startsWith("/cuenta") ? next : "/cuenta";

  const fail = (error: "config" | "enlace") => {
    const q = new URLSearchParams({ error });
    if (target !== "/cuenta") q.set("next", target);
    return `${origin}/entrar?${q.toString()}`;
  };

  const supabase = await createClient();
  if (!supabase) return NextResponse.redirect(fail("config"));
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${target}`);
  }
  return NextResponse.redirect(fail("enlace"));
}
