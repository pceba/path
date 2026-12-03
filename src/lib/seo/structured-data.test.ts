import { describe, expect, it } from "vitest";
import { SITE } from "@/lib/site";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  canonicalUrl,
  organizationJsonLd,
  serializeJsonLd,
  websiteJsonLd,
} from "./structured-data";

describe("canonicalUrl", () => {
  it("normalizes root and empty paths against SITE.url", () => {
    expect(canonicalUrl("")).toBe(`${SITE.url}/`);
    expect(canonicalUrl("/")).toBe(`${SITE.url}/`);
  });

  it("normalizes missing leading slash and trailing slashes", () => {
    expect(canonicalUrl("consejo-editorial")).toBe(`${SITE.url}/consejo-editorial`);
    expect(canonicalUrl("/consejo-editorial/")).toBe(`${SITE.url}/consejo-editorial`);
    expect(canonicalUrl("//industrias//consultoria///")).toBe(`${SITE.url}/industrias/consultoria`);
  });

  it("supports a custom siteUrl and strips its trailing slash", () => {
    expect(canonicalUrl("/industrias/consultoria/", "https://staging.pathcareers.app/")).toBe(
      "https://staging.pathcareers.app/industrias/consultoria",
    );
  });
});

describe("JSON-LD builders", () => {
  it("builds Organization JSON-LD", () => {
    expect(organizationJsonLd("https://pathcareers.app")).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Path",
      url: "https://pathcareers.app/",
      description: SITE.description,
      areaServed: "ES",
    });
  });

  it("builds WebSite JSON-LD", () => {
    expect(websiteJsonLd("https://pathcareers.app")).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Path",
      url: "https://pathcareers.app/",
      inLanguage: "es-ES",
    });
  });

  it("builds BreadcrumbList JSON-LD with 1-based positions", () => {
    const result = breadcrumbJsonLd(
      [
        { name: "Inicio", path: "/" },
        { name: "Industrias", path: "/industrias" },
        { name: "Consultoría", path: "industrias/consultoria/" },
      ],
      "https://pathcareers.app",
    );

    expect(result).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Inicio",
          item: "https://pathcareers.app/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Industrias",
          item: "https://pathcareers.app/industrias",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Consultoría",
          item: "https://pathcareers.app/industrias/consultoria",
        },
      ],
    });
  });

  it("builds Article JSON-LD with canonical mainEntityOfPage and publisher", () => {
    const result = articleJsonLd(
      {
        title: "Cómo funciona la consultoría",
        description: "Tipos de firma y estructura de niveles en España.",
        path: "/industrias/consultoria/como-funciona/",
        dateModified: "2026-11-27",
        sectionName: "Consultoría",
        authorName: "Equipo editorial de Path",
      },
      "https://pathcareers.app",
    );

    expect(result).toEqual({
      "@context": "https://schema.org",
      "@type": "Article",
      inLanguage: "es-ES",
      headline: "Cómo funciona la consultoría",
      description: "Tipos de firma y estructura de niveles en España.",
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": "https://pathcareers.app/industrias/consultoria/como-funciona",
      },
      publisher: {
        "@type": "Organization",
        name: "Path",
        url: "https://pathcareers.app/",
      },
      dateModified: "2026-11-27",
      articleSection: "Consultoría",
      author: {
        "@type": "Person",
        name: "Equipo editorial de Path",
      },
    });
  });
});

describe("serializeJsonLd", () => {
  it("escapes < characters to neutralize closing script tag injection", () => {
    const payload = {
      headline: "</script><script>alert('xss')</script>",
    };
    const serialized = serializeJsonLd(payload);
    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>");
    expect(JSON.parse(serialized)).toEqual(payload);
  });
});
