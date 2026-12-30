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

/** A fake client: `existing` is what the lookup returns; `inserted` collects inserts; `filters` logs eq filters. */
function fakeClient(opts: {
  user: boolean;
  existing?: { id: string }[];
  existingMatch?: (filters: Record<string, unknown>) => { id: string }[];
  insertError?: boolean;
}) {
  const inserted: unknown[] = [];
  const queries: Record<string, unknown>[] = [];
  const client = {
    auth: { getUser: async () => ({ data: { user: opts.user ? { id: "u1" } : null } }) },
    from: (table: string) => {
      expect(table).toBe("applications");
      return {
        select: () => {
          const filters: Record<string, unknown> = {};
          const builder = {
            eq: (col: string, val: unknown) => {
              filters[col] = val;
              return builder;
            },
            limit: async () => {
              queries.push({ ...filters });
              const data = opts.existingMatch ? opts.existingMatch(filters) : (opts.existing ?? []);
              return { data, error: null };
            },
          };
          return builder;
        },
        insert: async (row: unknown) => {
          inserted.push(row);
          return { error: opts.insertError ? { message: "boom" } : null };
        },
      };
    },
  };
  return { client, inserted, queries };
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

  it("matches firm and role alongside url for calendar programmes so shared careers URLs do not collide", async () => {
    const sharedUrl = "https://www.alantra.com/careers/students-graduates/";
    const stored: { id: string; firm: string; role: string; url: string | null }[] = [];
    const { client, inserted, queries } = fakeClient({
      user: true,
      existingMatch: (filters) =>
        stored.filter((row) =>
          Object.entries(filters).every(([k, v]) => row[k as keyof typeof row] === v),
        ),
    });
    createClient.mockResolvedValue(client);

    const internship = {
      firm: "Alantra",
      industry: "investment-banking",
      role: "Prácticas (calendario)",
      stage: "interes",
      url: sharedUrl,
    };
    const graduate = {
      ...internship,
      role: "Graduate (calendario)",
    };

    expect(await addPostingApplication(internship)).toEqual({ error: null });
    stored.push({ id: "c1", firm: "Alantra", role: "Prácticas (calendario)", url: sharedUrl });

    // Second programme at the same firm with the exact same careers URL must still insert.
    expect(await addPostingApplication(graduate)).toEqual({ error: null });
    stored.push({ id: "c2", firm: "Alantra", role: "Graduate (calendario)", url: sharedUrl });

    // Adding the first programme again is detected as a duplicate.
    expect(await addPostingApplication(internship)).toEqual({ error: null, duplicate: true });

    expect(inserted).toHaveLength(2);
    expect(queries[0]).toEqual({
      firm: "Alantra",
      role: "Prácticas (calendario)",
      url: sharedUrl,
    });
    expect(queries[1]).toEqual({
      firm: "Alantra",
      role: "Graduate (calendario)",
      url: sharedUrl,
    });
  });
});
