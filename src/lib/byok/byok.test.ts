import { afterEach, describe, expect, it, vi } from "vitest";
import { buildRequest, explainNetwork, explainStatus, extractDelta, PROVIDERS } from "./providers";
import { clearKey, loadKey, maskKey, saveKey } from "./key-store";
import { createSseParser } from "./sse";
import type { ChatRequest, ProviderId } from "./types";

const KEY = "SECRET-KEY-1234567890";
const base = (provider: ProviderId): ChatRequest => ({
  provider,
  key: KEY,
  model: PROVIDERS[provider].defaultModel,
  system: "Eres un entrevistador.",
  messages: [
    { role: "user", content: "Hola" },
    { role: "assistant", content: "Buenas" },
    { role: "user", content: "Sigamos" },
  ],
});

describe("buildRequest", () => {
  it("sends the key only in a header, never in the URL or the body", () => {
    for (const p of Object.keys(PROVIDERS) as ProviderId[]) {
      const { url, init } = buildRequest(base(p));
      expect(url.startsWith(`https://${PROVIDERS[p].host}/`)).toBe(true);
      expect(url).not.toContain(KEY);
      expect(String(init.body)).not.toContain(KEY);
      expect(JSON.stringify(init.headers)).toContain(KEY);
    }
  });

  it("uses each provider's own auth header and roles", () => {
    const g = buildRequest(base("gemini"));
    expect((g.init.headers as Record<string, string>)["x-goog-api-key"]).toBe(KEY);
    expect(JSON.parse(String(g.init.body)).contents[1].role).toBe("model");

    const a = buildRequest(base("anthropic"));
    const ah = a.init.headers as Record<string, string>;
    expect(ah["anthropic-dangerous-direct-browser-access"]).toBe("true");
    expect(ah["x-api-key"]).toBe(KEY);
    expect(JSON.parse(String(a.init.body)).model).toBe("claude-haiku-5-5");

    const o = buildRequest(base("openai"));
    expect((o.init.headers as Record<string, string>).authorization).toBe(`Bearer ${KEY}`);
    expect(JSON.parse(String(o.init.body)).messages[0].role).toBe("system");
  });
});

describe("streaming", () => {
  it("joins lines split across chunks and ignores non-data lines", () => {
    const got: string[] = [];
    const sse = createSseParser((p) => got.push(p));
    sse.feed('event: x\r\ndata: {"a":');
    sse.feed("1}\n\ndata: [DONE]");
    sse.end();
    expect(got).toEqual(['{"a":1}', "[DONE]"]);
  });

  it("extracts text deltas per provider", () => {
    expect(
      extractDelta(
        "gemini",
        JSON.stringify({ candidates: [{ content: { parts: [{ text: "Hola" }] } }] }),
      ),
    ).toBe("Hola");
    expect(
      extractDelta(
        "anthropic",
        JSON.stringify({ type: "content_block_delta", delta: { text: "Qué" } }),
      ),
    ).toBe("Qué");
    expect(extractDelta("anthropic", JSON.stringify({ type: "message_start" }))).toBe("");
    expect(
      extractDelta("openai", JSON.stringify({ choices: [{ delta: { content: "tal" } }] })),
    ).toBe("tal");
    expect(extractDelta("openai", "[DONE]")).toBe("");
    expect(extractDelta("openai", "not json")).toBe("");
  });

  it("turns an Anthropic stream error into a ByokError", () => {
    expect(() =>
      extractDelta(
        "anthropic",
        JSON.stringify({ type: "error", error: { message: "overloaded" } }),
      ),
    ).toThrow(/overloaded/);
  });
});

describe("error messages", () => {
  it("explains 401, 429, model and network failures without leaking the key", () => {
    expect(explainStatus("openai", 401).kind).toBe("auth");
    expect(explainStatus("gemini", 429).kind).toBe("rate");
    expect(explainStatus("anthropic", 404).kind).toBe("model");
    expect(explainNetwork("anthropic").kind).toBe("network");
    expect(explainNetwork("anthropic").message).toContain("api.anthropic.com");
    for (const s of [401, 403, 404, 429, 500]) {
      expect(explainStatus("openai", s).message).not.toContain(KEY);
    }
  });
});

describe("maskKey", () => {
  it("shows only the ends", () => {
    expect(maskKey(KEY)).toBe("SECR••••7890");
    expect(maskKey("short")).toBe("••••");
  });
});

function createMemoryStorage(overrides?: Partial<Storage>): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
    ...overrides,
  };
}

function createThrowingStorage(): Storage {
  const fail = (): never => {
    throw new DOMException("Storage blocked", "SecurityError");
  };
  return {
    get length() {
      return fail();
    },
    clear: fail,
    getItem: fail,
    key: fail,
    removeItem: fail,
    setItem: fail,
  };
}

describe("key-store", () => {
  afterEach(() => {
    for (const p of Object.keys(PROVIDERS) as ProviderId[]) {
      clearKey(p);
    }
    vi.unstubAllGlobals();
  });

  it("falls back to in-memory storage when sessionStorage and localStorage throw", () => {
    vi.stubGlobal("sessionStorage", createThrowingStorage());
    vi.stubGlobal("localStorage", createThrowingStorage());

    expect(saveKey("gemini", KEY, false)).toBe(false);
    expect(loadKey("gemini")).toEqual({ key: KEY, storage: "memory" });

    clearKey("gemini");
    expect(loadKey("gemini")).toBeNull();
  });

  it("falls back to in-memory storage when remember is true and storage throws", () => {
    vi.stubGlobal("sessionStorage", createThrowingStorage());
    vi.stubGlobal("localStorage", createThrowingStorage());

    expect(saveKey("anthropic", KEY, true)).toBe(false);
    expect(loadKey("anthropic")).toEqual({ key: KEY, storage: "memory" });
  });

  it("clears the in-memory entry when Web Storage recovers later", () => {
    vi.stubGlobal("sessionStorage", createThrowingStorage());
    vi.stubGlobal("localStorage", createThrowingStorage());

    expect(saveKey("gemini", "sk-TESTKEY-mem-1", false)).toBe(false);
    expect(loadKey("gemini")).toEqual({ key: "sk-TESTKEY-mem-1", storage: "memory" });

    const session = createMemoryStorage();
    const local = createMemoryStorage();
    vi.stubGlobal("sessionStorage", session);
    vi.stubGlobal("localStorage", local);

    expect(saveKey("gemini", KEY, true)).toBe(true);
    expect(loadKey("gemini")).toEqual({ key: KEY, storage: "local" });

    // Removing the persisted entry must not resurrect the stale in-memory key.
    local.clear();
    expect(loadKey("gemini")).toBeNull();
  });

  it("prefers Web Storage over a stale in-memory key in loadKey", () => {
    vi.stubGlobal("sessionStorage", createThrowingStorage());
    vi.stubGlobal("localStorage", createThrowingStorage());
    saveKey("openai", "sk-TESTKEY-stale-1", false);

    const session = createMemoryStorage();
    session.setItem("path.byok.key.openai", KEY);
    vi.stubGlobal("sessionStorage", session);
    vi.stubGlobal("localStorage", createMemoryStorage());

    expect(loadKey("openai")).toEqual({ key: KEY, storage: "session" });
  });

  it("does not trigger a false fallback when only the secondary removeItem throws", () => {
    const session = createMemoryStorage();
    const throwingLocal = createThrowingStorage();
    vi.stubGlobal("sessionStorage", session);
    vi.stubGlobal("localStorage", throwingLocal);

    expect(saveKey("gemini", KEY, false)).toBe(true);
    expect(loadKey("gemini")).toEqual({ key: KEY, storage: "session" });
  });

  it("stores and clears multiple providers independently in memory", () => {
    vi.stubGlobal("sessionStorage", createThrowingStorage());
    vi.stubGlobal("localStorage", createThrowingStorage());

    expect(saveKey("gemini", "AIzaTESTKEY-gemini-1", false)).toBe(false);
    expect(saveKey("anthropic", "sk-ant-TESTKEY-claude-1", true)).toBe(false);
    expect(saveKey("openai", "sk-TESTKEY-openai-1", false)).toBe(false);

    expect(loadKey("gemini")).toEqual({ key: "AIzaTESTKEY-gemini-1", storage: "memory" });
    expect(loadKey("anthropic")).toEqual({ key: "sk-ant-TESTKEY-claude-1", storage: "memory" });
    expect(loadKey("openai")).toEqual({ key: "sk-TESTKEY-openai-1", storage: "memory" });

    clearKey("anthropic");
    expect(loadKey("anthropic")).toBeNull();
    expect(loadKey("gemini")).toEqual({ key: "AIzaTESTKEY-gemini-1", storage: "memory" });
    expect(loadKey("openai")).toEqual({ key: "sk-TESTKEY-openai-1", storage: "memory" });
  });
});
