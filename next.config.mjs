import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import createMDX from "@next/mdx";

// MDX lets guides mix Markdown with React components (case simulators, calendars).
// One local plugin turns their sections and lists into blocks. Turbopack needs it as a string, and
// @next/mdx resolves it from the MDX file's folder, hence the absolute path.
const guideBlocks = fileURLToPath(new URL("./config/mdx/guide-blocks.mjs", import.meta.url));
// The build cache keys on these options, not on the plugin's code: its hash makes an edit to the
// plugin recompile the guides instead of serving the old ones.
const guideBlocksHash = createHash("sha256").update(readFileSync(guideBlocks)).digest("hex");

const withMDX = createMDX({
  options: {
    rehypePlugins: [[guideBlocks, { hash: guideBlocksHash }]],
  },
});

const isDev = process.env.NODE_ENV === "development";

/**
 * Hosts the browser may call directly: the three BYOK providers of src/lib/byok/providers.ts
 * (the user's own key goes there and nowhere else). e2e/security.spec.ts fails if this list and
 * PROVIDERS drift apart. Supabase is deliberately absent: the site only talks to it from the
 * server (src/lib/supabase), so the browser never needs it. Add `NEXT_PUBLIC_SUPABASE_URL` here
 * the day a browser-side client appears.
 */
const BYOK_HOSTS = [
  "https://generativelanguage.googleapis.com",
  "https://api.anthropic.com",
  "https://api.openai.com",
];

/**
 * Static CSP, no nonce. A nonce makes every page dynamic (no CDN cache, one function call per
 * view), which breaks the zero-cost rule for a content site; see docs/audit/security.md.
 * Trade-off: Next's inline flight scripts need `'unsafe-inline'` in
 * script-src, so this CSP does not stop injected inline scripts. It does stop everything else
 * that matters here: any key or form data going to a host that is not listed (connect-src,
 * form-action), framing (frame-ancestors), plugins and <base> hijacking.
 * `'wasm-unsafe-eval'` is on every page. It only lets the browser compile WebAssembly (the Rust
 * engine behind /encaje and /cv); it does not allow `eval()` of strings. It cannot be scoped to
 * those two routes: a client-side navigation (a `<Link>`, the palette, a router push) keeps the
 * CSP of the document it started from, so arriving at /encaje from any other page left the engine
 * blocked until a reload (UX audit A2, finding F1).
 */
function csp() {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' ${BYOK_HOSTS.join(" ")}${isDev ? " ws://localhost:* http://localhost:*" : ""}`,
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  // Browsers ignore HSTS and treat localhost as secure, but upgrading subresources on an http
  // test server would break them, so this only ships where the site is served over https.
  if (process.env.VERCEL) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

/** `referrer` is `no-referrer` on token-bearing alert and newsletter routes. */
const commonHeaders = (referrer = "strict-origin-when-cross-origin") => [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: referrer },
  // Microphone stays off until the voice mode (F4) is built and reviewed.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // Two years, subdomains included. No `preload`: that is a one-way door to decide on later.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/**
 * Guide slugs that used to live at `/preparacion/<slug>` and now live at
 * `/preparacion/guias/<slug>`. Keep in step with `PREP_GUIDES` in content/catalog.ts (a redirect
 * assertion per slug in e2e/preparacion-library.spec.ts fails on drift). `cv-y-carta` became the
 * CV block and is redirected separately.
 */
const GUIDE_SLUGS = [
  "entrevistas-de-caso",
  "entrevistas-tecnicas",
  "pruebas-de-modelizacion",
  "assessment-centres",
  "fit-y-comportamiento",
  "networking",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  reactStrictMode: true,
  experimental: {
    // Cost-based graph chunking (Turbopack-only) splits route-specific CSS modules out of shared
    // chunks without enabling inlineCss or changing root error/not-found boundaries.
    cssChunking: {
      type: "graph",
      requestCost: 16000,
      weightDistribution: 0.5,
    },
  },
  async redirects() {
    // `permanent: true` is a 308: method and query string survive the move.
    return [
      // Encaje is public; the old account URL must not hit the sign-in wall first.
      { source: "/cuenta/encaje", destination: "/encaje", permanent: true },
      // Nav Phase 1: the AI tools live under Preparación.
      { source: "/cv", destination: "/preparacion/cv/revisar", permanent: true },
      { source: "/practica", destination: "/preparacion/practica-ia", permanent: true },
      // Mi semana is gone; /empezar is the entry point now.
      { source: "/semana", destination: "/empezar", permanent: true },
      { source: "/preparacion/cv-y-carta", destination: "/preparacion/cv", permanent: true },
      ...GUIDE_SLUGS.map((slug) => ({
        source: `/preparacion/${slug}`,
        destination: `/preparacion/guias/${slug}`,
        permanent: true,
      })),
    ];
  },
  async headers() {
    // Disjoint sources so each response carries exactly one CSP (two would be intersected).
    return [
      {
        // `.*` (not `.+`) so the home `/` gets these headers too.
        source: "/((?!alertas/baja(?:/|$)|api/newsletter(?:/|$)).*)",
        headers: [...commonHeaders(), { key: "Content-Security-Policy", value: csp() }],
      },
      {
        source: "/alertas/baja/:path*",
        headers: [
          ...commonHeaders("no-referrer"),
          { key: "Content-Security-Policy", value: csp() },
        ],
      },
      {
        source: "/api/newsletter/:path*",
        headers: [
          ...commonHeaders("no-referrer"),
          { key: "Content-Security-Policy", value: csp() },
        ],
      },
    ];
  },
};

export default withMDX(nextConfig);
