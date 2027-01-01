import { redirect } from "next/navigation";
import { getServerAuth } from "@/lib/supabase/server";

const ACCOUNT_ROOT = "/cuenta";
const ONBOARDING_PATH = "/cuenta/bienvenida";
const PLACEHOLDER_ORIGIN = "https://example.invalid";

/**
 * Validates a return-redirect target for the account area.
 * Allows only single-slash internal paths under `/cuenta`, rejects protocol prefixes, double
 * slashes, backslashes, control characters, path traversal escaping `/cuenta`, and
 * `/cuenta/bienvenida` itself. Falls back to `/cuenta`.
 */
export function sanitizeAccountNext(value: unknown): string {
  if (typeof value !== "string") return ACCOUNT_ROOT;
  if (
    value.length === 0 ||
    value !== value.trim() ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return ACCOUNT_ROOT;
  }

  try {
    const parsed = new URL(value, PLACEHOLDER_ORIGIN);
    if (parsed.origin !== PLACEHOLDER_ORIGIN) return ACCOUNT_ROOT;

    const { pathname, search } = parsed;
    if (pathname !== ACCOUNT_ROOT && !pathname.startsWith(`${ACCOUNT_ROOT}/`)) {
      return ACCOUNT_ROOT;
    }

    const lowerPath = pathname.toLowerCase();
    if (lowerPath === ONBOARDING_PATH || lowerPath.startsWith(`${ONBOARDING_PATH}/`)) {
      return ACCOUNT_ROOT;
    }

    return `${pathname}${search}`;
  } catch {
    return ACCOUNT_ROOT;
  }
}

/**
 * Builds the `/cuenta/bienvenida` redirect URL with a sanitized `next` parameter and optional
 * validation/save `error` code.
 */
export function onboardingRedirectUrl(next?: unknown, error?: string): string {
  const safeNext = sanitizeAccountNext(next);
  const params = new URLSearchParams();

  if (error) {
    params.set("error", error);
    if (safeNext !== ACCOUNT_ROOT) {
      params.set("next", safeNext);
    }
    return `${ONBOARDING_PATH}?${params.toString()}`;
  }

  params.set("next", safeNext);
  return `${ONBOARDING_PATH}?${params.toString()}`;
}

/**
 * Authenticates the current visitor using the request-scoped `getServerAuth()` helper.
 * Redirects to `/entrar?error=config` if Supabase is not configured, or `/entrar` (preserving a
 * validated `next` subroute when provided) if the visitor is signed out.
 */
export async function requireAccountAuth(nextPath?: string) {
  const { supabase, user } = await getServerAuth();
  if (!supabase) redirect("/entrar?error=config");
  if (!user) {
    const safeNext = sanitizeAccountNext(nextPath);
    const encodedNext = safeNext.includes("?") ? encodeURIComponent(safeNext) : safeNext;
    redirect(safeNext === ACCOUNT_ROOT ? "/entrar" : `/entrar?next=${encodedNext}`);
  }
  return { supabase, user };
}

/**
 * Enforces that a loaded profile row has completed onboarding; otherwise redirects to
 * `/cuenta/bienvenida` with the sanitized return path.
 */
export function assertOnboarded<T extends { onboarded_at?: string | null }>(
  profile: T | null | undefined,
  nextPath: string,
): asserts profile is T & { onboarded_at: string } {
  if (!profile?.onboarded_at) {
    redirect(onboardingRedirectUrl(nextPath));
  }
}

type AccountAuth = Awaited<ReturnType<typeof requireAccountAuth>>;

/**
 * Authenticates the user once via `requireAccountAuth`, runs `profiles.select("onboarded_at")`
 * concurrently with caller-supplied queries via `Promise.all`, and enforces `assertOnboarded`
 * before returning the resolved data alongside `{ supabase, user }`.
 */
export async function requireOnboardedAccountWith<T>(
  nextPath: string,
  load: (auth: AccountAuth) => PromiseLike<T>,
): Promise<AccountAuth & { data: T }> {
  const auth = await requireAccountAuth(nextPath);
  const [profileRes, data] = await Promise.all([
    auth.supabase.from("profiles").select("onboarded_at").eq("id", auth.user.id).maybeSingle(),
    load(auth),
  ]);
  assertOnboarded(profileRes.data, nextPath);
  return { ...auth, data };
}

/**
 * Shared server-side guard for account routes that do not already query `profiles` in a custom
 * parallel batch. Authenticates the user and enforces `profiles.onboarded_at`.
 */
export async function requireOnboardedAccount(nextPath: string) {
  const { supabase, user } = await requireAccountAuth(nextPath);
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", user.id)
    .maybeSingle();
  assertOnboarded(profile, nextPath);
  return { supabase, user };
}
