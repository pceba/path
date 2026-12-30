import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const { createClientMock, isCommunityFlagEnabledMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  isCommunityFlagEnabledMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/community/flags", () => ({
  isCommunityFlagEnabled: isCommunityFlagEnabledMock,
}));

import { GET as practiceGet, PUT as practicePut } from "./practice/route";
import {
  GET as practiceRequestsGet,
  POST as practiceRequestsPost,
} from "./practice/requests/route";
import { GET as questionsGet, POST as questionsPost } from "./questions/route";
import { GET as answersGet, POST as answersPost } from "./questions/[id]/answers/route";
import { GET as debriefsGet, POST as debriefsPost } from "./debriefs/route";
import { POST as reportsPost } from "./reports/route";

const QUESTION_ID = "00000000-0000-4000-8000-000000000010";

function makeRequest(path: string, method: "GET" | "POST" | "PUT" = "GET") {
  const headers: Record<string, string> = {};
  if (method !== "GET") {
    headers["content-type"] = "application/json";
    headers.origin = "http://localhost";
    headers["sec-fetch-site"] = "same-origin";
  }
  return new Request(`http://localhost${path}`, {
    method,
    headers,
    body: method === "GET" ? undefined : JSON.stringify({}),
  });
}

function createAuthSpyClient(user: { id: string } | null = null) {
  const getUser = vi.fn().mockResolvedValue({ data: { user } });
  const from = vi.fn();
  const rpc = vi.fn();
  return {
    supabase: { auth: { getUser }, from, rpc } as unknown as SupabaseClient,
    getUser,
    from,
    rpc,
  };
}

interface AuthenticatedCase {
  name: string;
  flagKey: string;
  expected503: string;
  expected401: string;
  invoke: () => Promise<Response>;
}

const AUTHENTICATED_HANDLERS: AuthenticatedCase[] = [
  {
    name: "GET /api/community/practice",
    flagKey: "peer_practice",
    expected503: "La práctica en pareja (18+) todavía no está activada.",
    expected401: "Inicia sesión para ver perfiles de práctica en pareja (18+).",
    invoke: () => practiceGet(makeRequest("/api/community/practice", "GET")),
  },
  {
    name: "PUT /api/community/practice",
    flagKey: "peer_practice",
    expected503: "La práctica en pareja (18+) todavía no está activada.",
    expected401: "Inicia sesión para crear tu perfil de práctica (18+).",
    invoke: () => practicePut(makeRequest("/api/community/practice", "PUT")),
  },
  {
    name: "GET /api/community/practice/requests",
    flagKey: "peer_practice",
    expected503: "La práctica en pareja (18+) todavía no está activada.",
    expected401: "Inicia sesión para consultar tus solicitudes de práctica.",
    invoke: () => practiceRequestsGet(),
  },
  {
    name: "POST /api/community/practice/requests",
    flagKey: "peer_practice",
    expected503: "La práctica en pareja (18+) todavía no está activada.",
    expected401: "Inicia sesión para enviar una solicitud de práctica (18+).",
    invoke: () => practiceRequestsPost(makeRequest("/api/community/practice/requests", "POST")),
  },
  {
    name: "POST /api/community/questions",
    flagKey: "community_questions",
    expected503: "Las preguntas de comunidad todavía no están activadas.",
    expected401: "Inicia sesión para publicar una pregunta (solo mayores de 18).",
    invoke: () => questionsPost(makeRequest("/api/community/questions", "POST")),
  },
  {
    name: "POST /api/community/questions/[id]/answers",
    flagKey: "community_questions",
    expected503: "Las respuestas de comunidad todavía no están activadas.",
    expected401: "Inicia sesión para responder (solo mayores de 18).",
    invoke: () =>
      answersPost(makeRequest(`/api/community/questions/${QUESTION_ID}/answers`, "POST"), {
        params: Promise.resolve({ id: QUESTION_ID }),
      }),
  },
  {
    name: "POST /api/community/debriefs",
    flagKey: "interview_debriefs",
    expected503: "Los informes de entrevistas todavía no están activados.",
    expected401: "Inicia sesión para compartir tu experiencia (solo mayores de 18).",
    invoke: () => debriefsPost(makeRequest("/api/community/debriefs", "POST")),
  },
  {
    name: "POST /api/community/reports",
    flagKey: "community_questions",
    expected503: "Los avisos de comunidad todavía no están activados.",
    expected401: "Inicia sesión para enviar un aviso de moderación.",
    invoke: () => reportsPost(makeRequest("/api/community/reports", "POST")),
  },
];

describe("Authenticated community handlers: parallel flag + auth and 503-before-401", () => {
  beforeEach(() => {
    createClientMock.mockReset();
    isCommunityFlagEnabledMock.mockReset();
  });

  for (const handler of AUTHENTICATED_HANDLERS) {
    it(`${handler.name} runs flag check and auth.getUser() concurrently and returns 503 before 401`, async () => {
      const { supabase, getUser, from } = createAuthSpyClient(null);
      createClientMock.mockResolvedValue(supabase);

      let resolveFlag!: (value: boolean) => void;
      isCommunityFlagEnabledMock.mockImplementation(
        () =>
          new Promise<boolean>((resolve) => {
            resolveFlag = resolve;
          }),
      );

      const responsePromise = handler.invoke();
      // Allow createClient() to resolve so Promise.all starts both calls.
      await Promise.resolve();
      await Promise.resolve();

      // auth.getUser() must already have been called before the flag promise resolves.
      expect(isCommunityFlagEnabledMock).toHaveBeenCalledWith(handler.flagKey);
      expect(getUser).toHaveBeenCalledTimes(1);

      resolveFlag(false);
      const res = await responsePromise;
      expect(res.status).toBe(503);
      const body = (await res.json()) as { ok: boolean; error: string };
      expect(body).toEqual({ ok: false, error: handler.expected503 });
      expect(from).not.toHaveBeenCalled();
    });

    it(`${handler.name} returns 401 when flag is enabled and user is unauthenticated`, async () => {
      const { supabase, getUser, from } = createAuthSpyClient(null);
      createClientMock.mockResolvedValue(supabase);
      isCommunityFlagEnabledMock.mockResolvedValue(true);

      const res = await handler.invoke();
      expect(res.status).toBe(401);
      const body = (await res.json()) as { ok: boolean; error: string };
      expect(body).toEqual({ ok: false, error: handler.expected401 });
      expect(getUser).toHaveBeenCalledTimes(1);
      expect(from).not.toHaveBeenCalled();
    });

    it(`${handler.name} returns 503 immediately when Supabase client is null`, async () => {
      createClientMock.mockResolvedValue(null);

      const res = await handler.invoke();
      expect(res.status).toBe(503);
      const body = (await res.json()) as { ok: boolean; error: string };
      expect(body).toEqual({ ok: false, error: handler.expected503 });
      expect(isCommunityFlagEnabledMock).not.toHaveBeenCalled();
    });
  }
});

describe("Public GET community handlers: single Supabase query on cache hit", () => {
  beforeEach(() => {
    createClientMock.mockReset();
    isCommunityFlagEnabledMock.mockReset();
  });

  it("GET /api/community/questions executes 1 Supabase query when flag is enabled", async () => {
    const queryResult = { data: [{ id: "q1", title: "Pregunta" }], error: null };
    const limit = vi.fn().mockResolvedValue(queryResult);
    const order = vi.fn(() => ({ limit }));
    const eq = vi.fn(() => ({ order }));
    const select = vi.fn(() => ({ eq }));
    const from = vi.fn(() => ({ select }));

    createClientMock.mockResolvedValue({ from } as unknown as SupabaseClient);
    isCommunityFlagEnabledMock.mockResolvedValue(true);

    const res = await questionsGet(makeRequest("/api/community/questions", "GET"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, questions: queryResult.data });
    expect(isCommunityFlagEnabledMock).toHaveBeenCalledWith("community_questions");
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith("community_questions");
  });

  it("GET /api/community/questions/[id]/answers executes 1 Supabase query when flag is enabled", async () => {
    const queryResult = { data: [{ id: "a1", body: "Respuesta" }], error: null };
    const limit = vi.fn().mockResolvedValue(queryResult);
    const order = vi.fn(() => ({ limit }));
    const eqStatus = vi.fn(() => ({ order }));
    const eqQuestion = vi.fn(() => ({ eq: eqStatus }));
    const select = vi.fn(() => ({ eq: eqQuestion }));
    const from = vi.fn(() => ({ select }));

    createClientMock.mockResolvedValue({ from } as unknown as SupabaseClient);
    isCommunityFlagEnabledMock.mockResolvedValue(true);

    const res = await answersGet(
      makeRequest(`/api/community/questions/${QUESTION_ID}/answers`, "GET"),
      { params: Promise.resolve({ id: QUESTION_ID }) },
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, answers: queryResult.data });
    expect(isCommunityFlagEnabledMock).toHaveBeenCalledWith("community_questions");
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith("community_answers");
  });

  it("GET /api/community/debriefs executes 1 Supabase RPC when flag is enabled", async () => {
    const rpcResult = { data: [{ firm_slug: "mckinsey", rounds_count: 3 }], error: null };
    const rpc = vi.fn().mockResolvedValue(rpcResult);
    const from = vi.fn();

    createClientMock.mockResolvedValue({ from, rpc } as unknown as SupabaseClient);
    isCommunityFlagEnabledMock.mockResolvedValue(true);

    const res = await debriefsGet(makeRequest("/api/community/debriefs", "GET"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, debriefs: rpcResult.data });
    expect(isCommunityFlagEnabledMock).toHaveBeenCalledWith("interview_debriefs");
    expect(from).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("published_interview_debriefs", { p_industry_slug: null });
  });

  it("public GET handlers return 503 without querying Supabase when flag is disabled", async () => {
    const from = vi.fn();
    const rpc = vi.fn();
    createClientMock.mockResolvedValue({ from, rpc } as unknown as SupabaseClient);
    isCommunityFlagEnabledMock.mockResolvedValue(false);

    const qRes = await questionsGet(makeRequest("/api/community/questions", "GET"));
    expect(qRes.status).toBe(503);

    const aRes = await answersGet(
      makeRequest(`/api/community/questions/${QUESTION_ID}/answers`, "GET"),
      { params: Promise.resolve({ id: QUESTION_ID }) },
    );
    expect(aRes.status).toBe(503);

    const dRes = await debriefsGet(makeRequest("/api/community/debriefs", "GET"));
    expect(dRes.status).toBe(503);

    expect(from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
});
