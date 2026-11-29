import createMDX from "@next/mdx";

// MDX lets guides mix Markdown with React components (case simulators, calendars).
// remark/rehype plugins are added later by WS-B (content), not here.
const withMDX = createMDX({});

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
 * Trade-off: Next's inline flight scripts and the theme script need `'unsafe-inline'` in
 * script-src, so this CSP does not stop injected inline scripts. It does stop everything else
 * that matters here: any key or form data going to a host that is not listed (connect-src,
 * form-action), framing (frame-ancestors), plugins and <base> hijacking.
 * `wasm` is on only where the Rust engine can be instantiated: /encaje, /cv (reads the CV after a
 * file is chosen), and the home, whose "Prueba Encaje aquí" imports the engine after a click
 * (never on load; see e2e/home-tour.spec.ts).
 */
function csp({ wasm }) {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${wasm || isDev ? " 'wasm-unsafe-eval'" : ""}${isDev ? " 'unsafe-eval'" : ""}`,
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

/** `referrer` is `no-referrer` only on /alertas/baja, whose URL carries the unsubscribe token. */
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

/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  reactStrictMode: true,
  async redirects() {
    // Encaje is public; the old account URL must not hit the sign-in wall first.
    return [{ source: "/cuenta/encaje", destination: "/encaje", permanent: true }];
  },
  async headers() {
    // Disjoint sources so each response carries exactly one CSP (two would be intersected,
    // and the stricter one would block the WASM engine).
    return [
      {
        source: "/((?!encaje(?:/|$)|cv(?:/|$)|alertas/baja(?:/|$)).+)",
        headers: [
          ...commonHeaders(),
          { key: "Content-Security-Policy", value: csp({ wasm: false }) },
        ],
      },
      {
        source: "/alertas/baja",
        headers: [
          ...commonHeaders("no-referrer"),
          { key: "Content-Security-Policy", value: csp({ wasm: false }) },
        ],
      },
      {
        source: "/",
        headers: [
          ...commonHeaders(),
          { key: "Content-Security-Policy", value: csp({ wasm: true }) },
        ],
      },
      {
        // /cv reads the CV with the same WASM engine (after a file is chosen, never on load).
        source: "/cv",
        headers: [
          ...commonHeaders(),
          { key: "Content-Security-Policy", value: csp({ wasm: true }) },
        ],
      },
      {
        source: "/encaje/:path*",
        headers: [
          ...commonHeaders(),
          { key: "Content-Security-Policy", value: csp({ wasm: true }) },
        ],
      },
    ];
  },
};

export default withMDX(nextConfig);
