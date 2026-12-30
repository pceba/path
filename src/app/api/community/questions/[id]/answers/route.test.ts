import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireCommunityAccessMock } = vi.hoisted(() => ({
  requireCommunityAccessMock: vi.fn(),
}));

vi.mock("@/lib/community/flags", () => ({
  requireCommunityAccess: requireCommunityAccessMock,
}));

import { GET, POST } from "./route";

describe("/api/community/questions/[id]/answers UUID validation order", () => {
  beforeEach(() => {
    requireCommunityAccessMock.mockReset();
  });

  it("rejects invalid question UUID with 400 before calling requireCommunityAccess in GET", async () => {
    const res = await GET(
      new Request("http://localhost/api/community/questions/not-a-uuid/answers"),
      {
        params: Promise.resolve({ id: "not-a-uuid" }),
      },
    );

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      ok: false,
      error: "Identificador de pregunta no válido.",
    });
    expect(requireCommunityAccessMock).not.toHaveBeenCalled();
  });

  it("rejects invalid question UUID with 400 before calling requireCommunityAccess in POST", async () => {
    const res = await POST(
      new Request("http://localhost/api/community/questions/not-a-uuid/answers", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost",
          "sec-fetch-site": "same-origin",
        },
        body: JSON.stringify({ body: "Respuesta de prueba" }),
      }),
      {
        params: Promise.resolve({ id: "not-a-uuid" }),
      },
    );

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      ok: false,
      error: "Identificador de pregunta no válido.",
    });
    expect(requireCommunityAccessMock).not.toHaveBeenCalled();
  });
});
