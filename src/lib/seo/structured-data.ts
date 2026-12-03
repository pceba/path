import { SITE } from "@/lib/site";

export type BreadcrumbItem = {
  name: string;
  path: string;
};

export type ArticleJsonLdInput = {
  title: string;
  description: string;
  path: string;
  dateModified?: string;
  sectionName?: string;
  authorName?: string;
};

export type OrganizationJsonLd = {
  "@context": "https://schema.org";
  "@type": "Organization";
  name: string;
  url: string;
  description: string;
  areaServed: "ES";
};

export type WebSiteJsonLd = {
  "@context": "https://schema.org";
  "@type": "WebSite";
  name: string;
  url: string;
  inLanguage: "es-ES";
};

export type BreadcrumbListJsonLd = {
  "@context": "https://schema.org";
  "@type": "BreadcrumbList";
  itemListElement: Array<{
    "@type": "ListItem";
    position: number;
    name: string;
    item: string;
  }>;
};

export type ArticleJsonLd = {
  "@context": "https://schema.org";
  "@type": "Article";
  inLanguage: "es-ES";
  headline: string;
  description: string;
  mainEntityOfPage: {
    "@type": "WebPage";
    "@id": string;
  };
  publisher: {
    "@type": "Organization";
    name: string;
    url: string;
  };
  dateModified?: string;
  articleSection?: string;
  author?: {
    "@type": "Person";
    name: string;
  };
};

/**
 * Normalizes a route path against the canonical site origin, ensuring a single leading slash
 * and removing trailing slashes from non-root paths.
 */
export function canonicalUrl(path: string, siteUrl?: string): string {
  const base = (siteUrl ?? SITE.url).trim().replace(/\/+$/, "");
  const trimmed = path.trim();
  const withLeading = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const collapsed = withLeading.replace(/\/{2,}/g, "/");
  const normalized = collapsed === "/" ? "/" : collapsed.replace(/\/+$/, "") || "/";
  return normalized === "/" ? `${base}/` : `${base}${normalized}`;
}

/** Builds Schema.org Organization JSON-LD for Path. */
export function organizationJsonLd(siteUrl?: string): OrganizationJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: canonicalUrl("/", siteUrl),
    description: SITE.description,
    areaServed: "ES",
  };
}

/** Builds Schema.org WebSite JSON-LD for Path in Spanish (es-ES). */
export function websiteJsonLd(siteUrl?: string): WebSiteJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: canonicalUrl("/", siteUrl),
    inLanguage: "es-ES",
  };
}

/** Builds Schema.org BreadcrumbList JSON-LD with 1-based item positions. */
export function breadcrumbJsonLd(
  items: readonly BreadcrumbItem[],
  siteUrl?: string,
): BreadcrumbListJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.path, siteUrl),
    })),
  };
}

/** Builds Schema.org Article JSON-LD for a guide chapter or editorial page. */
export function articleJsonLd(input: ArticleJsonLdInput, siteUrl?: string): ArticleJsonLd {
  const pageUrl = canonicalUrl(input.path, siteUrl);
  const rootUrl = canonicalUrl("/", siteUrl);

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    inLanguage: "es-ES",
    headline: input.title,
    description: input.description,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      url: rootUrl,
    },
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    ...(input.sectionName ? { articleSection: input.sectionName } : {}),
    ...(input.authorName ? { author: { "@type": "Person", name: input.authorName } } : {}),
  };
}

/**
 * Serializes JSON-LD safely for inline `<script>` rendering by escaping `<` characters
 * to prevent closing-tag XSS injection.
 */
export function serializeJsonLd(data: unknown): string {
  return (JSON.stringify(data) ?? "null").replace(/</g, "\\u003c");
}
