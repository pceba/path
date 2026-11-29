/** Site-wide constants. The site name is Path (chosen 2026-11-27); domain pathcareers.app. */
export const SITE = {
  name: "Path",
  locale: "es",
  description: "La guía abierta y gratuita para empezar tu carrera profesional en España.",
  minAge: 16,
  /** Canonical origin, no trailing slash. NEXT_PUBLIC_SITE_URL overrides it (e.g. a staging host). */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://pathcareers.app").replace(/\/$/, ""),
} as const;

/**
 * Origin for links that leave the site and come back (the magic-link callback). Requests on the
 * production domain or its `www` alias always use the canonical origin: Supabase only accepts
 * redirect URLs on its allowlist, and the PKCE cookie must live on the host the link returns to.
 * Previews and localhost keep their own origin so sign-in works there too.
 */
export function authOrigin(requestOrigin: string): string {
  try {
    const { hostname } = new URL(requestOrigin);
    const canonical = new URL(SITE.url).hostname;
    if (hostname === canonical || hostname === `www.${canonical}`) return SITE.url;
    return new URL(requestOrigin).origin;
  } catch {
    return SITE.url;
  }
}
