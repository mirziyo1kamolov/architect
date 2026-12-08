import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";

// Checks the live database policies that restrict projects/rooms to their owner.
// Skipped when no database connection is configured in the environment.
const hasDb = !!process.env["PGHOST"];
const q = (sql: string) => execFileSync("psql", ["-At", "-F", "|", "-c", sql], { encoding: "utf8" }).trim();

describe.skipIf(!hasDb)("project ownership (database policies)", () => {
  it("row level security is enabled on projects and rooms", () => {
    const out = q("select relname, relrowsecurity from pg_class where relnamespace='public'::regnamespace and relname in ('projects','rooms') order by relname");
    expect(out).toBe("projects|t\nrooms|t");
  });

  it("every project policy is limited to the owner (auth.uid())", () => {
    const rows = q("select cmd, coalesce(qual,'') || ' ' || coalesce(with_check,'') from pg_policies where schemaname='public' and tablename='projects'").split("\n");
    expect(rows.map((r) => r.split("|")[0]).sort()).toEqual(["DELETE", "INSERT", "SELECT", "UPDATE"]);
    for (const r of rows) expect(r).toMatch(/owner_id = auth\.uid\(\)/);
  });

  it("room policy requires owning both the room and its parent project", () => {
    const row = q("select cmd, qual, with_check from pg_policies where schemaname='public' and tablename='rooms'");
    expect(row.startsWith("ALL|")).toBe(true);
    const [, qual, check] = row.split("|");
    for (const expr of [qual, check]) {
      expect(expr).toMatch(/owner_id = auth\.uid\(\)/);
      expect(expr).toMatch(/p\.owner_id = auth\.uid\(\)/);
    }
  });

  it("anonymous visitors have no table privileges on projects or rooms", () => {
    const out = q("select count(*) from information_schema.role_table_grants where grantee='anon' and table_schema='public' and table_name in ('projects','rooms')");
    expect(out).toBe("0");
  });
});
