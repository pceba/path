import { createClient } from "@/lib/supabase/server";
import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validateQuestionInput } from "@/lib/community/validation";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export async function GET(request: Request) {
  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "community_questions");
  if (!enabled || !supabase) {
    return Response.json(
      { ok: false, error: "Las preguntas de comunidad todavía no están activadas." },
      { status: 503, headers: NO_STORE },
    );
  }

  const url = new URL(request.url);
  const industry = url.searchParams.get("industry");

  let query = supabase
    .from("community_questions")
    .select("id, industry_slug, title, body, created_at")
    .eq("status", "visible")
    .order("created_at", { ascending: false })
    .limit(50);

  if (industry) {
    query = query.eq("industry_slug", industry);
  }

  const { data, error } = await query;
  if (error) {
    return Response.json(
      { ok: false, error: "No pudimos cargar las preguntas ahora mismo." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, questions: data ?? [] }, { status: 200, headers: NO_STORE });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "community_questions");
  if (!enabled || !supabase) {
    return Response.json(
      { ok: false, error: "Las preguntas de comunidad todavía no están activadas." },
      { status: 503, headers: NO_STORE },
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return Response.json(
      { ok: false, error: "Inicia sesión para publicar una pregunta (solo mayores de 18)." },
      { status: 401, headers: NO_STORE },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Formato JSON no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (!body || typeof body !== "object") {
    return Response.json(
      { ok: false, error: "Solicitud no válida." },
      { status: 400, headers: NO_STORE },
    );
  }

  const validation = validateQuestionInput(body as Record<string, unknown>);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400, headers: NO_STORE },
    );
  }

  const { data, error } = await supabase
    .from("community_questions")
    .insert({
      author_id: userData.user.id,
      industry_slug: validation.value.industrySlug,
      title: validation.value.title,
      body: validation.value.body,
    })
    .select("id, industry_slug, title, created_at")
    .single();

  if (error) {
    if (error.code === "42501") {
      return Response.json(
        {
          ok: false,
          error: "Publicar en comunidad requiere tener 18 años y haberlo declarado en tu cuenta.",
        },
        { status: 403, headers: NO_STORE },
      );
    }
    return Response.json(
      { ok: false, error: "No pudimos guardar tu pregunta ahora mismo." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, question: data }, { status: 201, headers: NO_STORE });
}
