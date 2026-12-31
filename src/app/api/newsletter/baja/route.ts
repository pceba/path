import { isValidUuid } from "@/lib/newsletter/validation";
import { getSupabaseEnv, publicRestHeaders } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

function redirectEstado(estado: "baja" | "enlace-no-valido"): Response {
  return new Response(null, {
    status: 303,
    headers: {
      Location: `/semanal?estado=${estado}`,
      ...NO_STORE,
    },
  });
}

async function runUnsubscribe(token: string): Promise<boolean> {
  const env = getSupabaseEnv();
  if (!env) return false;

  try {
    const rpcRes = await fetch(`${env.url}/rest/v1/rpc/unsubscribe_newsletter`, {
      method: "POST",
      headers: {
        ...publicRestHeaders(env.anonKey),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_token: token }),
      cache: "no-store",
    });
    return rpcRes.ok;
  } catch {
    return false;
  }
}

/**
 * One-click unsubscribe via email link (`GET /api/newsletter/baja?token=<uuid>`).
 * Deletes the subscriber row (full GDPR erasure) and redirects to `/semanal?estado=baja`.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!isValidUuid(token)) {
    return redirectEstado("enlace-no-valido");
  }

  const ok = await runUnsubscribe(token);
  return redirectEstado(ok ? "baja" : "enlace-no-valido");
}

/**
 * RFC 8058 one-click unsubscribe (`POST /api/newsletter/baja?token=<uuid>`).
 * Mail clients send `List-Unsubscribe=One-Click` in the body and the token in the query string
 * (or form field). Never leaks whether the token matched a row.
 */
export async function POST(request: Request) {
  let token: unknown = new URL(request.url).searchParams.get("token");
  if (!token) {
    try {
      token = (await request.formData()).get("token");
    } catch {
      // Non-form bodies fall through to the invalid-token 400 response.
    }
  }

  if (!isValidUuid(token)) {
    return new Response("Enlace no válido", { status: 400, headers: NO_STORE });
  }

  const ok = await runUnsubscribe(token);
  if (!ok) {
    return new Response("Inténtalo de nuevo más tarde", { status: 503, headers: NO_STORE });
  }

  return new Response("OK", { status: 200, headers: NO_STORE });
}
