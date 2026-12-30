import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface CacheEntry {
  value: unknown;
  expiresAt: number;
  tags: string[];
}

const cacheState = vi.hoisted(() => {
  const store = new Map<string, CacheEntry>();
  const registrations: Array<{
    keyParts?: string[];
    options?: { revalidate?: number | false; tags?: string[] };
  }> = [];

  const unstableCacheMock = vi.fn(
    <T extends (...args: unknown[]) => Promise<unknown>>(
      cb: T,
      keyParts?: string[],
      options?: { revalidate?: number | false; tags?: string[] },
    ): T => {
      registrations.push({ keyParts, options });
      const baseKey = JSON.stringify(keyParts ?? []);
      return (async (...args: unknown[]) => {
        const key = `${baseKey}:${JSON.stringify(args)}`;
        const now = Date.now();
        const existing = store.get(key);
        if (existing && now < existing.expiresAt) {
          return existing.value;
        }
        const value = await cb(...args);
        const ttlMs =
          typeof options?.revalidate === "number"
            ? options.revalidate * 1000
            : Number.POSITIVE_INFINITY;
        store.set(key, {
          value,
          expiresAt: now + ttlMs,
          tags: options?.tags ?? [],
        });
        return value;
      }) as T;
    },
  );

  const revalidateTagMock = vi.fn((tag: string) => {
    for (const [key, entry] of store.entries()) {
      if (entry.tags.includes(tag)) {
        store.delete(key);
      }
    }
  });

  return { store, registrations, unstableCacheMock, revalidateTagMock };
});

vi.mock("next/cache", () => ({
  unstable_cache: cacheState.unstableCacheMock,
  revalidateTag: cacheState.revalidateTagMock,
}));

import { revalidateTag } from "next/cache";
import {
  COMMUNITY_FLAGS_CACHE_TAG,
  COMMUNITY_FLAGS_TTL_SECONDS,
  fetchCommunityFlagsMap,
  isCommunityFlagEnabled,
} from "./flags";

describe("community feature flags cache", () => {
  beforeEach(() => {
    cacheState.store.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-30T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("registers unstable_cache with a 30-60s TTL and shared cache tag", () => {
    expect(COMMUNITY_FLAGS_TTL_SECONDS).toBeGreaterThanOrEqual(30);
    expect(COMMUNITY_FLAGS_TTL_SECONDS).toBeLessThanOrEqual(60);
    expect(cacheState.registrations).toHaveLength(1);
    expect(cacheState.registrations[0]?.options).toEqual({
      revalidate: COMMUNITY_FLAGS_TTL_SECONDS,
      tags: [COMMUNITY_FLAGS_CACHE_TAG],
    });
  });

  it("reuses cached flag state within TTL across keys and refreshes after TTL or tag invalidation", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co/rest/v1/");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { key: "community_questions", enabled: true },
          { key: "peer_practice", enabled: false },
          { key: "interview_debriefs", enabled: true },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { key: "community_questions", enabled: false },
          { key: "peer_practice", enabled: true },
          { key: "interview_debriefs", enabled: true },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [{ key: "community_questions", enabled: true }],
      });
    vi.stubGlobal("fetch", fetchMock);

    // Three different keys within TTL share a single cookie-free PostgREST fetch.
    expect(await isCommunityFlagEnabled("community_questions")).toBe(true);
    expect(await isCommunityFlagEnabled("peer_practice")).toBe(false);
    expect(await isCommunityFlagEnabled("interview_debriefs")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.supabase.co/rest/v1/feature_flags?select=key,enabled",
      expect.objectContaining({
        headers: { apikey: "sb_publishable_test" },
        cache: "no-store",
      }),
    );

    // Immediately invalidating the shared tag forces the next lookup to refetch.
    revalidateTag(COMMUNITY_FLAGS_CACHE_TAG, { expire: 0 });
    expect(await isCommunityFlagEnabled("community_questions")).toBe(false);
    expect(await isCommunityFlagEnabled("peer_practice")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Advancing past the TTL also forces a fresh lookup.
    vi.advanceTimersByTime(COMMUNITY_FLAGS_TTL_SECONDS * 1000 + 1);
    expect(await isCommunityFlagEnabled("community_questions")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("sends legacy JWT anon keys in both apikey and Authorization headers", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "eyJlegacytoken");

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ key: "peer_practice", enabled: true }],
    });

    const map = await fetchCommunityFlagsMap(fetchMock as unknown as typeof fetch);
    expect(map).toEqual({ peer_practice: true });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.supabase.co/rest/v1/feature_flags?select=key,enabled",
      expect.objectContaining({
        headers: { apikey: "eyJlegacytoken", Authorization: "Bearer eyJlegacytoken" },
      }),
    );
  });

  it("fails closed when Supabase env vars are missing without invoking fetch", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(await isCommunityFlagEnabled("community_questions")).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails closed on HTTP errors, invalid payloads, and network errors without caching failures", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ error: "not-an-array" }) })
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [{ key: "community_questions", enabled: true }],
      });
    vi.stubGlobal("fetch", fetchMock);

    expect(await isCommunityFlagEnabled("community_questions")).toBe(false);
    expect(await isCommunityFlagEnabled("community_questions")).toBe(false);
    expect(await isCommunityFlagEnabled("community_questions")).toBe(false);
    // Because failures were not cached, the next successful response is picked up immediately.
    expect(await isCommunityFlagEnabled("community_questions")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("fails closed when a flag row is absent from the returned table", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ key: "other_flag", enabled: true }],
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await isCommunityFlagEnabled("interview_debriefs")).toBe(false);
  });
});
