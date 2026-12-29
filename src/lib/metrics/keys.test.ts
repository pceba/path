import { afterEach, describe, expect, it, vi } from "vitest";
import { INDUSTRIES, PREP_GUIDES, SECTION_SLUGS } from "../../../content/catalog";
import { bumpMetric } from "./bump";
import { CAMPAIGNS, campaignTarget } from "./campaigns";
import { metricKeyForPath, SAFE_METRIC_KEY_RE } from "./keys";

describe("metricKeyForPath", () => {
  it("maps the home page and all static public pages", () => {
    const expected: [string, string][] = [
      ["/", "page:/"],
      ["/empezar", "page:/empezar"],
      ["/industrias", "page:/industrias"],
      ["/preparacion", "page:/preparacion"],
      ["/ofertas", "page:/ofertas"],
      ["/eventos", "page:/eventos"],
      ["/semanal", "page:/semanal"],
      ["/calendario", "page:/calendario"],
      ["/recursos", "page:/recursos"],
      ["/contribuir", "page:/contribuir"],
      ["/empresas", "page:/empresas"],
      ["/empresas/bcg", "page:/empresas/ficha"],
      ["/para-empresas", "page:/para-empresas"],
      ["/consejo-editorial", "page:/consejo-editorial"],
      ["/comunidad", "page:/comunidad"],
      ["/comunidad/asociaciones", "page:/comunidad/asociaciones"],
      ["/comunidad/universidades", "page:/comunidad/universidades"],
      ["/comunidad/preguntas", "page:/comunidad/preguntas"],
      ["/comunidad/practica-en-pareja", "page:/comunidad/practica-en-pareja"],
    ];

    for (const [pathname, key] of expected) {
      expect(metricKeyForPath(pathname), pathname).toBe(key);
      expect(key).toMatch(SAFE_METRIC_KEY_RE);
    }
  });

  it("maps every tool path to its tool key", () => {
    const tools: [string, string][] = [
      ["/diagnostico", "tool:diagnostico"],
      ["/encaje", "tool:encaje"],
      ["/preparacion/practica-ia", "tool:practica-ia"],
      ["/preparacion/cv/revisar", "tool:revisar-cv"],
      ["/preparacion/cv", "tool:cv"],
      ["/preparacion/preguntas", "tool:preguntas"],
      ["/preparacion/ejercicios", "tool:ejercicios"],
      ["/candidaturas", "tool:candidaturas"],
      ["/alertas", "tool:alertas"],
    ];

    for (const [pathname, key] of tools) {
      expect(metricKeyForPath(pathname), pathname).toBe(key);
      expect(key).toMatch(SAFE_METRIC_KEY_RE);
    }
  });

  it("maps every industry hub and every section from the catalog", () => {
    for (const industry of INDUSTRIES) {
      const hubKey = metricKeyForPath(`/industrias/${industry.slug}`);
      expect(hubKey).toBe(`page:/industrias/${industry.slug}`);
      expect(hubKey).toMatch(SAFE_METRIC_KEY_RE);

      for (const section of SECTION_SLUGS) {
        const sectionKey = metricKeyForPath(`/industrias/${industry.slug}/${section}`);
        expect(sectionKey).toBe(`page:/industrias/${industry.slug}/${section}`);
        expect(sectionKey).toMatch(SAFE_METRIC_KEY_RE);
      }
    }
  });

  it("maps preparation guide routes", () => {
    for (const guide of PREP_GUIDES) {
      const key = metricKeyForPath(`/preparacion/guias/${guide.slug}`);
      expect(key).toBe(`page:/preparacion/guias/${guide.slug}`);
      expect(key).toMatch(SAFE_METRIC_KEY_RE);
    }
  });

  it("strips trailing slashes and ignores query strings and hashes", () => {
    expect(metricKeyForPath("/industrias/consultoria/")).toBe("page:/industrias/consultoria");
    expect(metricKeyForPath("/industrias/consultoria/proceso/?utm_source=x")).toBe(
      "page:/industrias/consultoria/proceso",
    );
    expect(metricKeyForPath("/encaje/?industria=consultoria#top")).toBe("tool:encaje");
    expect(metricKeyForPath("/?ref=demo")).toBe("page:/");
  });

  it("returns null for private, auth, API, legal, dev, asset, and unknown routes", () => {
    const ignored = [
      "",
      "industrias/consultoria",
      "//",
      "/cuenta",
      "/cuenta/perfil",
      "/cuenta/exportar",
      "/entrar",
      "/auth/callback",
      "/api/health",
      "/dev/ui",
      "/_next/static/chunks/main.js",
      "/legal/privacidad",
      "/alertas/baja",
      "/c/consultoria",
      "/no-existe",
      "/industrias/inventada",
      "/industrias/consultoria/no-existe",
      "/industrias/big-law/inventada",
      "/industrias/consultoria/estrategia",
      "/industrias/consultoria/proceso/extra",
      "/industrias/consultoria/Proceso",
      "/industrias/consultoria/" + "a".repeat(80),
      "/preparacion/guias/no-existe",
      "/preparacion/guias/Mayuscula",
      "/preparacion/guias/a/b",
      "/robots.txt",
      "/sitemap.xml",
      "/favicon.ico",
      "/industrias/consultoria.json",
      "/images/hero.png",
    ];

    for (const pathname of ignored) {
      expect(metricKeyForPath(pathname), pathname).toBeNull();
    }
  });
});

describe("campaigns", () => {
  it("maps valid campaign slugs and produces database-safe campaign keys", () => {
    for (const [slug, target] of Object.entries(CAMPAIGNS)) {
      expect(campaignTarget(slug)).toBe(target);
      expect(target.startsWith("/")).toBe(true);
      expect(`campaign:${slug}`).toMatch(SAFE_METRIC_KEY_RE);
    }

    expect(campaignTarget("no-existe")).toBeNull();
    expect(campaignTarget("__proto__")).toBeNull();
    expect(campaignTarget("constructor")).toBeNull();
  });
});

describe("bumpMetric", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
    vi.unstubAllGlobals();
  });

  it("does nothing when Supabase and E2E URLs are unset", async () => {
    delete process.env.E2E_POSTGREST_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await bumpMetric("page:/industrias/consultoria");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores invalid keys without calling fetch", async () => {
    process.env.E2E_POSTGREST_URL = "http://127.0.0.1:3259";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await bumpMetric("user:1234");
    await bumpMetric("page:/Upper");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts p_key to /rest/v1/rpc/bump_metric with no personal headers and swallows errors", async () => {
    process.env.E2E_POSTGREST_URL = "http://127.0.0.1:3259/";
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const fetchMock = vi.fn().mockRejectedValueOnce(new Error("network down"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(bumpMetric("tool:encaje")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:3259/rest/v1/rpc/bump_metric");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ p_key: "tool:encaje" }));
    expect(init.headers).toEqual({
      "content-type": "application/json",
      apikey: "e2e-mock",
      authorization: "Bearer e2e-mock",
    });
  });
});
