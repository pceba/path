/**
 * Is there a session? The shell is static (no cookies read on the server, so pages stay cacheable),
 * so the header and footer ask the browser: Supabase keeps its session in the cookie
 * `sb-<project>-auth-token` (split into `.0`, `.1` when long) and does not make it httpOnly.
 * This is a hint for which button to show (Entrar or Mi cuenta), never an access check: the
 * `/cuenta` pages validate the session on the server and send anonymous visitors to `/entrar`.
 *
 * The PKCE helper cookie `sb-...-auth-token-code-verifier` exists before sign-in completes and
 * must not count: the pattern needs `=` right after `auth-token` (or after `.<n>`).
 */
const SESSION_COOKIE = /(?:^|;\s*)sb-[^=;]+-auth-token(?:\.\d+)?=/;

export const hasSessionCookie = (cookie: string): boolean => SESSION_COOKIE.test(cookie);

/**
 * Runs inline in the HTML, before the header is painted, like the announcement's script: it sets
 * `<html data-session="in" | "out">` so CSS shows the right button and nobody sees Entrar flash
 * into Mi cuenta. `Header` repeats the check after each navigation (signing out is a soft
 * navigation), so the attribute never goes stale.
 */
export const SESSION_SCRIPT = `try{document.documentElement.setAttribute("data-session",${SESSION_COOKIE.toString()}.test(document.cookie)?"in":"out")}catch(e){}`;

/** Updates `<html data-session>` from the current cookies. */
export function syncSessionAttribute(): void {
  document.documentElement.setAttribute(
    "data-session",
    hasSessionCookie(document.cookie) ? "in" : "out",
  );
}
