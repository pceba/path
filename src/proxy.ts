import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { bumpMetric } from "@/lib/metrics/bump";
import { metricKeyForPath } from "@/lib/metrics/keys";
import { updateSession } from "@/lib/supabase/session";

function isPrefetch(request: NextRequest): boolean {
  const purpose = request.headers.get("purpose")?.toLowerCase() ?? "";
  const secPurpose = request.headers.get("sec-purpose")?.toLowerCase() ?? "";
  return (
    purpose.includes("prefetch") ||
    secPurpose.includes("prefetch") ||
    request.headers.has("next-router-prefetch")
  );
}

// Next 16 renamed the `middleware` file convention to `proxy` (same behaviour, Node.js runtime).
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  // Account and admin routes keep their exact auth and cookie refresh behaviour.
  if (
    pathname === "/cuenta" ||
    pathname.startsWith("/cuenta/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  ) {
    return updateSession(request);
  }

  if (request.method === "GET" && !isPrefetch(request)) {
    const key = metricKeyForPath(pathname);
    if (key) {
      event.waitUntil(bumpMetric(key));
    }
  }

  return NextResponse.next();
}

// Next 16 strips `next-router-prefetch` from `request.headers` inside `proxy()`, so prefetch
// exclusion must be expressed via `matcher.missing`. Account routes stay in their own matcher
// entry so auth checks always run even on prefetches.
export const config = {
  matcher: [
    "/cuenta/:path*",
    "/admin/:path*",
    {
      source:
        "/((?!cuenta(?:/|$)|admin(?:/|$)|api(?:/|$)|_next/static|_next/image|favicon\\.ico|sitemap\\.xml|robots\\.txt|.*\\.(?:svg|png|jpg|jpeg|webp|ico|css|js|wasm|txt|xml|json|woff2)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
        { type: "header", key: "sec-purpose", value: "prefetch" },
      ],
    },
  ],
};
