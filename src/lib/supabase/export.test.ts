import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * GDPR guard (articles 17 and 20): every table that holds a user's rows must be (a) deleted when
 * the auth user is, and (b) included in the /cuenta/exportar download. Read from the migrations,
 * so a new user table cannot ship without both.
 */
const root = path.resolve(__dirname, "../../..");
const migrations = path.join(root, "supabase/migrations");

/**
 * Internal admin/moderation/anonymised-thread tables whose actor/author columns reference
 * auth.users with `on delete cascade` or `on delete set null` (preserving replies/audit trails
 * without blocking account erasure) and are not part of the personal workspace export.
 */
const NON_WORKSPACE_USER_REF_TABLES = new Set([
  "admin_roles",
  "audit_log",
  "community_answers",
  "community_questions",
  "community_reports",
  "feature_flags",
  "moderation_actions",
  "submissions",
]);

/** Tables created in public.* whose definition references auth.users. */
function tablesReferencingUsers(): { table: string; definition: string }[] {
  const out: { table: string; definition: string }[] = [];
  for (const file of readdirSync(migrations).filter((f) => f.endsWith(".sql"))) {
    const sql = readFileSync(path.join(migrations, file), "utf8");
    // A `create table` statement ends at the first `);` at the start of a line.
    for (const m of sql.matchAll(/create table public\.(\w+) \(([\s\S]*?)\n\);/g)) {
      const [, table = "", definition = ""] = m;
      if (/references auth\.users/.test(definition)) out.push({ table, definition });
    }
  }
  return out;
}

describe("user data tables", () => {
  const all = tablesReferencingUsers();
  const tables = all.filter((t) => !NON_WORKSPACE_USER_REF_TABLES.has(t.table));
  const nonWorkspaceTables = all.filter((t) => NON_WORKSPACE_USER_REF_TABLES.has(t.table));

  it("finds the tables of the current migrations", () => {
    expect(tables.map((t) => t.table).sort()).toEqual([
      "alert_subscriptions",
      "applications",
      "consents",
      "interview_debriefs",
      "practice_profiles",
      "practice_requests",
      "profiles",
      "saved_items",
    ]);
  });

  it("keeps internal admin and anonymised community tables non-blocking on user deletion", () => {
    expect(nonWorkspaceTables.map((t) => t.table).sort()).toEqual(
      [...NON_WORKSPACE_USER_REF_TABLES].sort(),
    );
    for (const { definition } of nonWorkspaceTables) {
      expect(definition).toMatch(/references auth\.users \(id\) on delete (cascade|set null)/);
    }
  });

  it.each(tables)("$table is deleted with the auth user (on delete cascade)", ({ definition }) => {
    expect(definition).toMatch(/references auth\.users \(id\) on delete cascade/);
  });

  const route = readFileSync(path.join(root, "src/app/(account)/cuenta/exportar/route.ts"), "utf8");
  it.each(tables)("$table is included in the data export", ({ table }) => {
    expect(route).toContain(`from("${table}")`);
  });
});
