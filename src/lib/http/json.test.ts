import { afterEach, describe, expect, it, vi } from "vitest";
import { SITE } from "@/lib/site";
import { failure, readJsonObject, success, validateJsonRequest } from "./json";

const post = (body: string, headers: Record<string, string> = {}, url = "http://localhost/api") =>
  new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: new URL(url).origin,
      ...headers,
    },
    body,
  });

afterEach(() => {
  vi.unstubAllEnvs();
});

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
    for (const bad of ["{", "null", '"texto"', "7", "[]", ""]) {
      const read = await readJsonObject(post(bad));
      expect(read.ok, bad).toBe(false);
      if (!read.ok) expect(read.response.status, bad).toBe(400);
    }
  });

  it("validates bodyless JSON requests via validateJsonRequest", () => {
    const validEmpty = new Request("http://localhost:3000/api/admin/mfa/enroll", {
      method: "POST",
      headers: {
        origin: "http://localhost:3000",
        "sec-fetch-site": "same-origin",
        "content-type": "application/json",
      },
    });
    expect(validateJsonRequest(validEmpty)).toBeNull();

    const crossOrigin = new Request("http://localhost:3000/api/admin/mfa/enroll", {
      method: "POST",
      headers: {
        origin: "https://untrusted.example",
        "sec-fetch-site": "cross-site",
        "content-type": "application/json",
      },
    });
    const crossOriginRes = validateJsonRequest(crossOrigin);
    expect(crossOriginRes?.status).toBe(403);
    expect(crossOriginRes?.headers.get("referrer-policy")).toBe("no-referrer");

    const plainText = new Request("http://localhost:3000/api/admin/mfa/enroll", {
      method: "POST",
      headers: {
        origin: "http://localhost:3000",
        "content-type": "text/plain",
      },
    });
    const plainTextRes = validateJsonRequest(plainText);
    expect(plainTextRes?.status).toBe(415);
    expect(plainTextRes?.headers.get("cache-control")).toBe("no-store");
    expect(plainTextRes?.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("accepts application/json with charset parameters and rejects other Content-Type values with 415", async () => {
    expect(
      await readJsonObject(post('{"a":1}', { "content-type": "application/json; charset=utf-8" })),
    ).toEqual({ ok: true, body: { a: 1 } });
    expect(
      await readJsonObject(post('{"a":1}', { "content-type": "Application/JSON; Charset=UTF-8" })),
    ).toEqual({ ok: true, body: { a: 1 } });

    for (const contentType of [
      "text/plain",
      "text/plain; charset=utf-8",
      "application/x-www-form-urlencoded",
      "multipart/form-data",
      "application/json+ld",
      "",
    ]) {
      const req = new Request("http://localhost/api", {
        method: "POST",
        headers: {
          origin: "http://localhost",
          ...(contentType ? { "content-type": contentType } : {}),
        },
        body: '{"a":1}',
      });
      const read = await readJsonObject(req);
      expect(read.ok, contentType || "<missing>").toBe(false);
      if (!read.ok) {
        expect(read.response.status, contentType || "<missing>").toBe(415);
        expect(read.response.headers.get("cache-control")).toBe("no-store");
        expect(read.response.headers.get("referrer-policy")).toBe("no-referrer");
      }
    }
  });

  it("rejects non-same-origin Sec-Fetch-Site headers with 403", async () => {
    expect(await readJsonObject(post('{"a":1}', { "sec-fetch-site": "same-origin" }))).toEqual({
      ok: true,
      body: { a: 1 },
    });

    for (const site of ["cross-site", "same-site", "none", ""]) {
      const read = await readJsonObject(post('{"a":1}', { "sec-fetch-site": site }));
      expect(read.ok, site || "<empty>").toBe(false);
      if (!read.ok) {
        expect(read.response.status, site || "<empty>").toBe(403);
        expect(read.response.headers.get("cache-control")).toBe("no-store");
        expect(read.response.headers.get("referrer-policy")).toBe("no-referrer");
      }
    }
  });

  it("validates Origin against SITE.url, Host, X-Forwarded-Host, localhost, and VERCEL_URL", async () => {
    // Canonical SITE.url
    expect(
      await readJsonObject(
        post('{"a":1}', { origin: SITE.url }, `${SITE.url}/api/admin/moderation`),
      ),
    ).toEqual({ ok: true, body: { a: 1 } });

    // Localhost with port
    expect(
      await readJsonObject(
        post('{"a":1}', { origin: "http://127.0.0.1:3000" }, "http://127.0.0.1:3000/api/test"),
      ),
    ).toEqual({ ok: true, body: { a: 1 } });

    // X-Forwarded-Host + X-Forwarded-Proto (Vercel preview)
    expect(
      await readJsonObject(
        new Request("http://127.0.0.1:3000/api/test", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-host": "path-git-main-team.vercel.app",
            "x-forwarded-proto": "https",
            origin: "https://path-git-main-team.vercel.app",
          },
          body: '{"a":1}',
        }),
      ),
    ).toEqual({ ok: true, body: { a: 1 } });

    // VERCEL_URL fallback
    vi.stubEnv("VERCEL_URL", "path-preview-123.vercel.app");
    expect(
      await readJsonObject(
        post(
          '{"a":1}',
          { origin: "https://path-preview-123.vercel.app" },
          "http://localhost:3000/api",
        ),
      ),
    ).toEqual({ ok: true, body: { a: 1 } });

    // Untrusted, sibling-subdomain, wrong scheme, wrong port, null, and malformed origins
    const badOrigins = [
      "https://untrusted.example",
      "https://sub.pathcareers.app",
      "http://pathcareers.app",
      "https://pathcareers.app.evil.example",
      "http://localhost:3001",
      "null",
      "not-a-url",
      `${SITE.url}/with-path`,
    ];
    for (const origin of badOrigins) {
      const read = await readJsonObject(post('{"a":1}', { origin }, "http://localhost:3000/api"));
      expect(read.ok, origin).toBe(false);
      if (!read.ok) {
        expect(read.response.status, origin).toBe(403);
        expect(read.response.headers.get("cache-control")).toBe("no-store");
        expect(read.response.headers.get("referrer-policy")).toBe("no-referrer");
      }
    }
  });

  it("falls back to Referer when Origin is absent and rejects missing or cross-origin Referer", async () => {
    const validRefererReq = new Request("http://localhost:3000/api/admin/moderation", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        referer: "http://localhost:3000/admin",
      },
      body: '{"a":1}',
    });
    expect(await readJsonObject(validRefererReq)).toEqual({ ok: true, body: { a: 1 } });

    for (const referer of [
      "https://untrusted.example/page",
      "https://sub.pathcareers.app/x",
      "bad",
    ]) {
      const req = new Request("http://localhost:3000/api/admin/moderation", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          referer,
        },
        body: '{"a":1}',
      });
      const read = await readJsonObject(req);
      expect(read.ok, referer).toBe(false);
      if (!read.ok) expect(read.response.status, referer).toBe(403);
    }

    // Missing both Origin and Referer fails closed by default
    const noOriginReq = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"a":1}',
    });
    const rejected = await readJsonObject(noOriginReq);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.response.status).toBe(403);

    // Explicit opt-out allows non-browser callers without Origin while still checking Content-Type
    const optedOutReq = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"a":1}',
    });
    expect(await readJsonObject(optedOutReq, { requireOrigin: false })).toEqual({
      ok: true,
      body: { a: 1 },
    });
  });
});
