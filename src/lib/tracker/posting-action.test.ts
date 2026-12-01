import { beforeEach, describe, expect, it, vi } from "vitest";

const createClient = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { addPostingApplication } from "./actions";

const draft = {
  firm: "Banco Ficticio",
  industry: "investment-banking",
  role: "Analyst intern",
  stage: "interes",
  url: "https://example.test/jobs/1",
};

/** A fake client: `existing` is what the url lookup returns; `inserted` collects the inserts. */
function fakeClient(opts: { user: boolean; existing?: { id: string }[]; insertError?: boolean }) {
  const inserted: unknown[] = [];
  const client = {
    auth: { getUser: async () => ({ data: { user: opts.user ? { id: "u1" } : null } }) },
    from: (table: string) => {
      expect(table).toBe("applications");
      return {
        select: () => ({
          eq: () => ({ limit: async () => ({ data: opts.existing ?? [], error: null }) }),
        }),
        insert: async (row: unknown) => {
          inserted.push(row);
          return { error: opts.insertError ? { message: "boom" } : null };
        },
      };
    },
  };
  return { client, inserted };
}

describe("addPostingApplication", () => {
  beforeEach(() => createClient.mockReset());

  it("tells the caller to fall back to the local board when nobody is signed in", async () => {
    createClient.mockResolvedValue(fakeClient({ user: false }).client);
    expect(await addPostingApplication(draft)).toMatchObject({ signedOut: true });
  });

  it("falls back too when Supabase is not configured", async () => {
    createClient.mockResolvedValue(null);
    expect(await addPostingApplication(draft)).toMatchObject({ signedOut: true });
  });

  it("saves a new posting to the account", async () => {
    const { client, inserted } = fakeClient({ user: true });
    createClient.mockResolvedValue(client);
    expect(await addPostingApplication(draft)).toEqual({ error: null });
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).toMatchObject({
      firm: "Banco Ficticio",
      url: "https://example.test/jobs/1",
    });
  });

  it("does nothing the second time: the posting link is its identity", async () => {
    const { client, inserted } = fakeClient({ user: true, existing: [{ id: "a1" }] });
    createClient.mockResolvedValue(client);
    expect(await addPostingApplication(draft)).toEqual({ error: null, duplicate: true });
    expect(inserted).toHaveLength(0);
  });

  it("rejects an invalid entry and reports a failed insert", async () => {
    createClient.mockResolvedValue(fakeClient({ user: true }).client);
    expect((await addPostingApplication({ firm: "" })).error).toBeTruthy();
    createClient.mockResolvedValue(fakeClient({ user: true, insertError: true }).client);
    const failed = await addPostingApplication(draft);
    expect(failed.error).toBeTruthy();
    expect(failed.signedOut).toBeUndefined();
  });
});
