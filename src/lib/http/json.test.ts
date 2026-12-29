import { describe, expect, it } from "vitest";
import { failure, readJsonObject, success } from "./json";

const post = (body: string) => new Request("http://localhost/api", { method: "POST", body });

describe("API JSON answers", () => {
  it("never lets an answer be cached or leak its URL", async () => {
    for (const res of [success({ id: "1" }, 201), failure(403, "No.")]) {
      expect(res.headers.get("cache-control")).toBe("no-store");
      expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    }
    expect(success({}).status).toBe(200);
    expect(await success({ id: "1" }, 201).json()).toEqual({ ok: true, id: "1" });
  });

  it("carries the error and any extra field", async () => {
    const res = failure(400, "Revisa el formulario.", { fieldErrors: { title: "Falta" } });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      ok: false,
      error: "Revisa el formulario.",
      fieldErrors: { title: "Falta" },
    });
  });

  it("reads an object and answers 400 to anything else", async () => {
    expect(await readJsonObject(post('{"a":1}'))).toEqual({ ok: true, body: { a: 1 } });
    for (const bad of ["{", "null", '"texto"', "7", ""]) {
      const read = await readJsonObject(post(bad));
      expect(read.ok, bad).toBe(false);
      if (!read.ok) expect(read.response.status, bad).toBe(400);
    }
  });
});
