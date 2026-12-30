import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient, User } from "@supabase/supabase-js";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { isCommunityFlagEnabled, requireCommunityAccess } from "./flags";

interface MockSupabaseOptions {
  flagResult?: { data: { enabled: boolean } | null; error: { message: string } | null };
  userResult?: { data: { user: User | null }; error: { message: string } | null };
}

function createMockSupabase(options: MockSupabaseOptions = {}) {
  const maybeSingle = vi.fn().mockResolvedValue(
    options.flagResult ?? {
      data: { enabled: true },
      error: null,
    },
  );
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  const getUser = vi.fn().mockResolvedValue(
    options.userResult ?? {
      data: { user: null },
      error: null,
    },
  );

  const supabase = {
    from,
    auth: { getUser },
  } as unknown as SupabaseClient;

  return { supabase, from, select, eq, maybeSingle, getUser };
}

describe("isCommunityFlagEnabled", () => {
  it("returns false when supabase client is null", async () => {
    await expect(isCommunityFlagEnabled(null, "community_questions")).resolves.toBe(false);
  });

  it("returns false when the feature_flags query errors or returns no row", async () => {
    const errored = createMockSupabase({
      flagResult: { data: null, error: { message: "permission denied" } },
    });
    await expect(isCommunityFlagEnabled(errored.supabase, "peer_practice")).resolves.toBe(false);

    const missing = createMockSupabase({
      flagResult: { data: null, error: null },
    });
    await expect(isCommunityFlagEnabled(missing.supabase, "interview_debriefs")).resolves.toBe(
      false,
    );
  });

  it("returns true only when enabled is strictly true", async () => {
    const disabled = createMockSupabase({
      flagResult: { data: { enabled: false }, error: null },
    });
    await expect(isCommunityFlagEnabled(disabled.supabase, "community_questions")).resolves.toBe(
      false,
    );

    const enabled = createMockSupabase({
      flagResult: { data: { enabled: true }, error: null },
    });
    await expect(isCommunityFlagEnabled(enabled.supabase, "community_questions")).resolves.toBe(
      true,
    );
    expect(enabled.from).toHaveBeenCalledWith("feature_flags");
    expect(enabled.select).toHaveBeenCalledWith("enabled");
    expect(enabled.eq).toHaveBeenCalledWith("key", "community_questions");
  });
});

describe("requireCommunityAccess", () => {
  beforeEach(() => {
    createClientMock.mockReset();
  });

  it("fails closed with 503 when createClient returns null", async () => {
    createClientMock.mockResolvedValue(null);

    const access = await requireCommunityAccess({
      flag: "interview_debriefs",
      disabledMessage: "Los informes agregados de entrevistas todavía no están activados.",
    });

    expect(access.ok).toBe(false);
    if (access.ok) return;
    expect(access.response.status).toBe(503);
    expect(access.response.headers.get("cache-control")).toBe("no-store");
    expect(access.response.headers.get("referrer-policy")).toBe("no-referrer");
    await expect(access.response.json()).resolves.toEqual({
      ok: false,
      error: "Los informes agregados de entrevistas todavía no están activados.",
    });
  });

  it("fails closed with 503 when the feature flag is disabled and does not call auth.getUser", async () => {
    const mock = createMockSupabase({
      flagResult: { data: { enabled: false }, error: null },
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const access = await requireCommunityAccess({
      flag: "peer_practice",
      disabledMessage: "La práctica en pareja (18+) todavía no está activada.",
      requireAuth: true,
      unauthenticatedMessage: "Inicia sesión para ver perfiles de práctica en pareja (18+).",
    });

    expect(access.ok).toBe(false);
    if (access.ok) return;
    expect(access.response.status).toBe(503);
    await expect(access.response.json()).resolves.toEqual({
      ok: false,
      error: "La práctica en pareja (18+) todavía no está activada.",
    });
    expect(mock.getUser).not.toHaveBeenCalled();
  });

  it("fails closed with 503 when the feature flag query errors", async () => {
    const mock = createMockSupabase({
      flagResult: { data: null, error: { message: "db error" } },
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const access = await requireCommunityAccess({
      flag: "community_questions",
      disabledMessage: "Las preguntas de comunidad todavía no están activadas.",
    });

    expect(access.ok).toBe(false);
    if (access.ok) return;
    expect(access.response.status).toBe(503);
    await expect(access.response.json()).resolves.toEqual({
      ok: false,
      error: "Las preguntas de comunidad todavía no están activadas.",
    });
  });

  it("returns ok with supabase client for public access when the flag is enabled", async () => {
    const mock = createMockSupabase({
      flagResult: { data: { enabled: true }, error: null },
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const access = await requireCommunityAccess({
      flag: "community_questions",
      disabledMessage: "Las preguntas de comunidad todavía no están activadas.",
    });

    expect(access.ok).toBe(true);
    if (!access.ok) return;
    expect(access.supabase).toBe(mock.supabase);
    expect("user" in access).toBe(false);
    expect(mock.getUser).not.toHaveBeenCalled();
  });

  it("returns 401 when requireAuth is true and no user is authenticated", async () => {
    const mock = createMockSupabase({
      flagResult: { data: { enabled: true }, error: null },
      userResult: { data: { user: null }, error: null },
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const access = await requireCommunityAccess({
      flag: "community_questions",
      disabledMessage: "Las preguntas de comunidad todavía no están activadas.",
      requireAuth: true,
      unauthenticatedMessage: "Inicia sesión para publicar una pregunta (solo mayores de 18).",
    });

    expect(access.ok).toBe(false);
    if (access.ok) return;
    expect(access.response.status).toBe(401);
    expect(access.response.headers.get("cache-control")).toBe("no-store");
    expect(access.response.headers.get("referrer-policy")).toBe("no-referrer");
    await expect(access.response.json()).resolves.toEqual({
      ok: false,
      error: "Inicia sesión para publicar una pregunta (solo mayores de 18).",
    });
    expect(mock.getUser).toHaveBeenCalledTimes(1);
  });

  it("returns ok with supabase client and user when requireAuth is true and user is authenticated", async () => {
    const user = { id: "user-123", email: "user@example.test" } as User;
    const mock = createMockSupabase({
      flagResult: { data: { enabled: true }, error: null },
      userResult: { data: { user }, error: null },
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const access = await requireCommunityAccess({
      flag: "peer_practice",
      disabledMessage: "La práctica en pareja (18+) todavía no está activada.",
      requireAuth: true,
      unauthenticatedMessage: "Inicia sesión para crear tu perfil de práctica (18+).",
    });

    expect(access.ok).toBe(true);
    if (!access.ok) return;
    expect(access.supabase).toBe(mock.supabase);
    expect(access.user).toBe(user);
    expect(access.user.id).toBe("user-123");
    expect(mock.getUser).toHaveBeenCalledTimes(1);
  });
});
