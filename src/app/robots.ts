import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

const BASE = SITE.url;

/** Mirrors the root metadata: nothing is indexable unless NEXT_PUBLIC_INDEXABLE=true. */
export default function robots(): MetadataRoute.Robots {
  if (process.env.NEXT_PUBLIC_INDEXABLE !== "true") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/cuenta/", "/entrar", "/api/", "/dev/"] },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
