import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./env";

/** Server-side client bound to the user's session cookies. Uses the anon key only (RLS applies). */
export async function createClient() {
  const env = getSupabaseEnv();
  if (!env) return null;
  const cookieStore = await cookies();
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(items) {
        try {
          items.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component: proxy refreshes the session instead.
        }
      },
    },
  });
}

/**
 * Request-scoped server client and authenticated user. Wrapped in `React.cache` so multiple
 * Server Components or helpers called within the same render share one `auth.getUser()` call.
 */
export const getServerAuth = cache(async () => {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, user: null };
  const { data } = await supabase.auth.getUser();
  return { supabase, user: data.user };
});
