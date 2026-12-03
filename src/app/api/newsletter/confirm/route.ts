import { isValidUuid } from "@/lib/newsletter/validation";
import { getSupabaseEnv, publicRestHeaders } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

function redirectEstado(estado: "confirmado" | "enlace-no-valido"): Response {
  return new Response(null, {
    status: 303,
    headers: {
      Location: `/semanal?estado=${estado}`,
      ...NO_STORE,
    },
  });
}

/**
 * Confirms a Path Semanal double opt-in token and redirects to `/semanal?estado=...`
 * without exposing the token in Referer headers or browser history of the destination.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!isValidUuid(token)) {
    return redirectEstado("enlace-no-valido");
  }

  const env = getSupabaseEnv();
  if (!env) {
    return redirectEstado("enlace-no-valido");
  }

  try {
    const rpcRes = await fetch(`${env.url}/rest/v1/rpc/confirm_newsletter`, {
      method: "POST",
      headers: {
        ...publicRestHeaders(env.anonKey),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_token: token }),
      cache: "no-store",
    });

    if (!rpcRes.ok) {
      return redirectEstado("enlace-no-valido");
    }

    const confirmed = (await rpcRes.json()) === true;
    return redirectEstado(confirmed ? "confirmado" : "enlace-no-valido");
  } catch {
    return redirectEstado("enlace-no-valido");
  }
}
