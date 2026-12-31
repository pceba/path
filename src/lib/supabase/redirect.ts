const ALLOWED_PREFIXES = ["/cuenta", "/admin"] as const;
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

/**
 * Validates a post-login `next` redirect path, allowing only `/cuenta` and `/admin` path prefixes
 * on the same origin. Prevents open redirects such as `//evil.com`, `/admin@evil.com`, or
 * `/admin-other`.
 */
export function sanitizeAuthRedirect(next: string | null | undefined): string {
  if (!next || typeof next !== "string") return "/cuenta";
  const trimmed = next.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    CONTROL_CHARS_RE.test(trimmed)
  ) {
    return "/cuenta";
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, "https://path.local");
  } catch {
    return "/cuenta";
  }

  if (parsed.origin !== "https://path.local") return "/cuenta";

  const isAllowed = ALLOWED_PREFIXES.some(
    (prefix) => parsed.pathname === prefix || parsed.pathname.startsWith(`${prefix}/`),
  );
  if (!isAllowed) return "/cuenta";

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
