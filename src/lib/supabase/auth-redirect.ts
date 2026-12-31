export const DEFAULT_AUTH_REDIRECT = "/cuenta";

const ALLOWED_REDIRECT_PREFIXES = ["/cuenta", "/admin"] as const;

function isAllowedPathname(pathname: string): boolean {
  return ALLOWED_REDIRECT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Validates a post-authentication redirect target. Only `/cuenta`, `/cuenta/*`, `/admin`, and
 * `/admin/*` are permitted; any invalid, lookalike, or external value falls back to `/cuenta`.
 */
export function sanitizeAuthRedirect(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return DEFAULT_AUTH_REDIRECT;
  }
  if (/[\u0000-\u001f\u007f]/.test(next)) {
    return DEFAULT_AUTH_REDIRECT;
  }
  try {
    const parsed = new URL(next, "https://path.local");
    if (parsed.origin !== "https://path.local" || !isAllowedPathname(parsed.pathname)) {
      return DEFAULT_AUTH_REDIRECT;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return DEFAULT_AUTH_REDIRECT;
  }
}

export type EntrarHrefOptions = {
  mode?: "entrar" | "crear";
  enviado?: boolean;
  error?: string;
  next?: string | null;
};

/** Builds a `/entrar` URL with a sanitized `next` parameter (omitted when it is `/cuenta`). */
export function buildEntrarHref(options: EntrarHrefOptions = {}): string {
  const params = new URLSearchParams();
  if (options.mode === "crear") params.set("modo", "crear");
  if (options.enviado) params.set("enviado", "1");
  if (options.error) params.set("error", options.error);
  const safeNext = sanitizeAuthRedirect(options.next);
  if (safeNext !== DEFAULT_AUTH_REDIRECT) params.set("next", safeNext);
  const query = params.toString();
  return query ? `/entrar?${query}` : "/entrar";
}
