import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Posting } from "@/lib/postings/types";
import { parseProgrammes } from "@/lib/calendar/parse";
import { addProgrammeToTracker, programmeToApplication } from "@/lib/calendar/tracker";
import type { Programme } from "@/lib/calendar/types";
import { addPostingToTracker, matchPostingToApplication } from "@/components/match/tracker";
import { STORAGE_KEY } from "./store";
import type { Application } from "./types";
import { validateDraft } from "./validate";

const addPostingApplication = vi.fn();
vi.mock("./actions", () => ({
  addPostingApplication: (input: unknown) => addPostingApplication(input),
}));

import { addApplicationToTracker, safeTrackerUrl } from "./add";

function installBrowser(opts: { cookie?: string; blockStorage?: boolean } = {}) {
  const store = new Map<string, string>();
  const localStorage = {
    getItem: (k: string) => {
      if (opts.blockStorage) throw new Error("SecurityError");
      return store.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (opts.blockStorage) throw new Error("SecurityError");
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
  vi.stubGlobal("window", { localStorage });
  vi.stubGlobal("document", { cookie: opts.cookie ?? "" });
  return { store };
}

const sampleApp: Application = {
  id: "app-1",
  firm: "Alantra",
  industry: "investment-banking",
  role: "Analyst Intern",
  stage: "interes",
  applied_on: null,
  next_step: null,
  next_step_on: null,
  checklist: [],
  url: "https://example.test/jobs/alantra-1",
  notes: null,
  contact_name: null,
  contact_role: null,
  contact_url_or_email: null,
  created_at: "2026-12-30T10:00:00.000Z",
  updated_at: "2026-12-30T10:00:00.000Z",
};

const samplePosting: Posting = {
  id: "p-1",
  source: "remotive",
  external_id: "ext-1",
  title: "Junior Data Analyst",
  company: "Acme Analytics",
  location: "Madrid",
  city: "Madrid",
  remote: false,
  industry: "data-science",
  level: "junior",
  source_url: "https://example.test/postings/1",
  posted_at: "2026-12-29T00:00:00.000Z",
  first_seen_at: "2026-12-29T00:00:00.000Z",
};

const sampleProgramme: Programme = {
  firm: "Alantra",
  industry: "banca-de-inversion",
  programme: "internship",
  opens: "2026-09-01",
  closes: "2026-11-15",
  status_note: "Abierto en otoño.",
  source_url: "https://www.alantra.com/careers/students-graduates/",
  checked_at: "2026-12-01",
};

describe("addApplicationToTracker", () => {
  beforeEach(() => {
    addPostingApplication.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("persists to Supabase when signedIn is true and returns remote added", async () => {
    const { store } = installBrowser();
    addPostingApplication.mockResolvedValue({ error: null });

    const result = await addApplicationToTracker(sampleApp, {
      signedIn: true,
      isLocalDuplicate: (a) => a.url === sampleApp.url,
    });

    expect(result).toEqual({ status: "added", storage: "remote" });
    expect(addPostingApplication).toHaveBeenCalledWith(sampleApp);
    expect(store.size).toBe(0);
  });

  it("returns remote exists when addPostingApplication detects a duplicate", async () => {
    installBrowser();
    addPostingApplication.mockResolvedValue({ error: null, duplicate: true });

    const result = await addApplicationToTracker(sampleApp, {
      signedIn: true,
      isLocalDuplicate: () => false,
    });

    expect(result).toEqual({ status: "exists", storage: "remote" });
  });

  it("falls back to localStorage when the server reports a lapsed session (signedOut: true)", async () => {
    const { store } = installBrowser({ cookie: "sb-proj-auth-token=stale" });
    addPostingApplication.mockResolvedValue({
      error: "Inicia sesión para guardar en tu cuenta.",
      signedOut: true,
    });

    const result = await addApplicationToTracker(sampleApp, {
      signedIn: true,
      isLocalDuplicate: (a) => a.url === sampleApp.url,
    });

    expect(result).toEqual({ status: "added", storage: "local" });
    expect(store.get(STORAGE_KEY)).toContain('"firm":"Alantra"');
  });

  it("detects local duplicate during lapsed-session fallback without duplicating", async () => {
    installBrowser();
    addPostingApplication.mockResolvedValue({ error: "expired", signedOut: true });

    const first = await addApplicationToTracker(sampleApp, {
      signedIn: true,
      isLocalDuplicate: (a) => a.url === sampleApp.url,
    });
    const second = await addApplicationToTracker(sampleApp, {
      signedIn: true,
      isLocalDuplicate: (a) => a.url === sampleApp.url,
    });

    expect(first).toEqual({ status: "added", storage: "local" });
    expect(second).toEqual({ status: "exists", storage: "local" });
  });

  it("writes only to localStorage when signedIn is false even if a session cookie exists", async () => {
    const { store } = installBrowser({ cookie: "sb-proj-auth-token=abc" });

    const result = await addApplicationToTracker(sampleApp, {
      signedIn: false,
      isLocalDuplicate: (a) => a.url === sampleApp.url,
    });

    expect(result).toEqual({ status: "added", storage: "local" });
    expect(addPostingApplication).not.toHaveBeenCalled();
    expect(store.get(STORAGE_KEY)).toContain('"firm":"Alantra"');
  });

  it("infers signed-in state from document.cookie when signedIn is omitted", async () => {
    installBrowser({ cookie: "other=1; sb-path-auth-token.0=eyJhbGciOi..." });
    addPostingApplication.mockResolvedValue({ error: null });

    const result = await addApplicationToTracker(sampleApp, {
      isLocalDuplicate: () => false,
    });

    expect(result).toEqual({ status: "added", storage: "remote" });
    expect(addPostingApplication).toHaveBeenCalledTimes(1);
  });

  it("treats PKCE verifier cookie as signed out when signedIn is omitted", async () => {
    const { store } = installBrowser({ cookie: "sb-path-auth-token-code-verifier=abc" });

    const result = await addApplicationToTracker(sampleApp, {
      isLocalDuplicate: (a) => a.url === sampleApp.url,
    });

    expect(result).toEqual({ status: "added", storage: "local" });
    expect(addPostingApplication).not.toHaveBeenCalled();
    expect(store.get(STORAGE_KEY)).toContain('"firm":"Alantra"');
  });

  it("returns the server error message when addPostingApplication fails", async () => {
    installBrowser();
    addPostingApplication.mockResolvedValue({
      error: "No hemos podido guardar los cambios. Inténtalo de nuevo.",
    });

    const result = await addApplicationToTracker(sampleApp, {
      signedIn: true,
      isLocalDuplicate: () => false,
    });

    expect(result).toEqual({
      status: "error",
      message: "No hemos podido guardar los cambios. Inténtalo de nuevo.",
    });
  });

  it("returns a Spanish retry error when addPostingApplication throws a network error", async () => {
    installBrowser();
    addPostingApplication.mockRejectedValue(new Error("Network failure"));

    const result = await addApplicationToTracker(sampleApp, {
      signedIn: true,
      isLocalDuplicate: () => false,
    });

    expect(result).toEqual({
      status: "error",
      message: "No hemos podido guardarla en tu cuenta. Inténtalo de nuevo.",
    });
  });

  it("returns a Spanish warning when browser localStorage is blocked", async () => {
    installBrowser({ blockStorage: true });

    const result = await addApplicationToTracker(sampleApp, {
      signedIn: false,
      isLocalDuplicate: () => false,
    });

    expect(result).toEqual({
      status: "error",
      message:
        "No la hemos añadido: tu navegador no deja guardar datos. Prueba en una ventana normal, no privada.",
    });
  });
});

describe("tracker payload builders and wrappers", () => {
  beforeEach(() => {
    addPostingApplication.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("normalizes invalid or over-long URLs to null", () => {
    expect(safeTrackerUrl("https://example.test/ok")).toBe("https://example.test/ok");
    expect(safeTrackerUrl("http://example.test/insecure")).toBeNull();
    expect(safeTrackerUrl(`https://example.test/${"a".repeat(500)}`)).toBeNull();
    expect(safeTrackerUrl("not a url")).toBeNull();
  });

  it("builds validateDraft-compliant payloads from match postings", () => {
    const app = matchPostingToApplication({
      ...samplePosting,
      company: `  ${"A".repeat(140)}  `,
      title: "B".repeat(140),
      industry: "unknown-sector" as Posting["industry"],
      source_url: `https://example.test/${"x".repeat(510)}`,
    });
    const checked = validateDraft(app);
    expect(checked.ok).toBe(true);
    if (checked.ok) {
      expect(checked.value.firm).toHaveLength(120);
      expect(checked.value.role).toHaveLength(120);
      expect(checked.value.industry).toBeNull();
      expect(checked.value.url).toBeNull();
    }
  });

  it("builds validateDraft-compliant payloads for every programme in programas.yaml", () => {
    const data = parseProgrammes(
      readFileSync(path.join(process.cwd(), "content/calendario/programas.yaml"), "utf8"),
    );
    for (const programme of data.programmes) {
      const checked = validateDraft(programmeToApplication(programme));
      expect(checked.ok).toBe(true);
    }
  });

  it("routes addPostingToTracker and addProgrammeToTracker through the shared helper", async () => {
    installBrowser({ cookie: "sb-path-auth-token=live" });
    addPostingApplication.mockResolvedValue({ error: null });

    const matchRes = await addPostingToTracker(samplePosting, true);
    const calRes = await addProgrammeToTracker(sampleProgramme);

    expect(matchRes).toEqual({ status: "added", storage: "remote" });
    expect(calRes).toEqual({ status: "added", storage: "remote" });
    expect(addPostingApplication).toHaveBeenCalledTimes(2);
  });
});
