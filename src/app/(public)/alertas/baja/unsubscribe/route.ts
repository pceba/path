import { createClient } from "@/lib/supabase/server";
import { isToken } from "@/lib/alerts/validate";

/**
 * RFC 8058 one-click unsubscribe. Mail clients POST `List-Unsubscribe=One-Click` to the URL in the
 * `List-Unsubscribe` header, so the token rides in that URL's query; a form field `token` is
 * accepted too. Same semantics as the confirm page's action (`../actions.ts`): the answer does not
 * tell whether the token matched, was already used or never existed, and the token is never logged.
 * There is deliberately no GET handler: a link pre-fetcher must not unsubscribe anyone.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

export async function POST(request: Request) {
  let token: unknown = new URL(request.url).searchParams.get("token");
  if (!token) {
    try {
      token = (await request.formData()).get("token");
    } catch {
      // Not a form body: fall through to the invalid-token answer.
    }
  }
  if (!isToken(token)) return new Response("Enlace no válido", { status: 400, headers: NO_STORE });

  const supabase = await createClient();
  const { error } = supabase
    ? await supabase.rpc("unsubscribe_alerts", { token })
    : { error: true };
  if (error)
    return new Response("Inténtalo de nuevo más tarde", { status: 503, headers: NO_STORE });
  return new Response("OK", { status: 200, headers: NO_STORE });
}
