import { expect, test, describe } from "bun:test";
import { Database } from "bun:sqlite";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { getBooks } from "../../functions/lib/db";

const MIGRATIONS_DIR = join(import.meta.dir, "../../db/migrations");

function migratedDb(): Database {
  const db = new Database(":memory:");
  for (const f of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort()) {
    db.exec(readFileSync(join(MIGRATIONS_DIR, f), "utf-8"));
  }
  return db;
}

// The public listing query as D1 Insights recorded it on 2026-12-19 (slowest
// query in the account), with the three premium slugs excluded.
const PUBLIC_LISTING_SQL =
  "SELECT id, slug, title, status, created_at, updated_at, subject_label, view_count FROM books WHERE status = ?1 AND slug NOT IN (?2, ?3, ?4) ORDER BY created_at DESC";

describe("Database Migrations", () => {
  test("schema definition includes required constraints", () => {
    const sqlPath = join(import.meta.dir, "../../db/migrations/0001_init.sql");
    const sql = readFileSync(sqlPath, "utf-8");
    
    // Books table constraints
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS books");
    expect(sql).toContain("UNIQUE NOT NULL");
    expect(sql).toContain("DEFAULT 'draft'");
  });

  test("0008 creates quiz_scores with the contract columns and key, and can run twice", () => {
    const sql = readFileSync(join(import.meta.dir, "../../db/migrations/0008_quiz_scores.sql"), "utf-8");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS quiz_scores");

    const db = new Database(":memory:");
    db.exec(sql);
    db.exec(sql);
    const cols = db.query("PRAGMA table_info(quiz_scores)").all() as {
      name: string;
      type: string;
      notnull: number;
      dflt_value: string | null;
      pk: number;
    }[];
    expect(cols.map((c) => [c.name, c.type, c.notnull, c.pk])).toEqual([
      ["user_id", "TEXT", 1, 1],
      ["book_slug", "TEXT", 1, 2],
      ["chapter_path", "TEXT", 1, 3],
      ["latest_score", "INTEGER", 1, 0],
      ["best_score", "INTEGER", 1, 0],
      ["total", "INTEGER", 1, 0],
      ["updated_at", "TEXT", 1, 0],
    ]);
    expect(cols.find((c) => c.name === "updated_at")?.dflt_value).toBe("datetime('now')");
    db.close();
  });

  test("public book listing reads idx_books_status_created_at_slug in order, without a temp sort", async () => {
    const sqlite = migratedDb();
    const seen: string[] = [];
    const prepare = (sql: string) => {
      seen.push(sql);
      let params: unknown[] = [];
      const stmt = {
        bind(...p: unknown[]) {
          params = p;
          return stmt;
        },
        async all<T>() {
          return { results: sqlite.query(sql).all(...(params as any[])) as T[], success: true, meta: {} };
        },
      };
      return stmt;
    };

    await getBooks({ prepare } as any, {});
    expect(seen).toEqual([PUBLIC_LISTING_SQL]);

    const plan = (sqlite.query("EXPLAIN QUERY PLAN " + seen[0]).all() as { detail: string }[]).map((r) => r.detail);
    expect(plan).toEqual(["SEARCH books USING INDEX idx_books_status_created_at_slug (status=?)"]);
    sqlite.close();
  });

  // /api/stats queries as D1 Insights recorded them on 2026-12-20. With slug in
  // the index they never read the books row, so they skip the content_md pages.
  test("0010: /api/stats release-range and monthly queries are answered from the covering index", () => {
    const sqlite = migratedDb();
    const plan = (sql: string) =>
      (sqlite.query("EXPLAIN QUERY PLAN " + sql).all() as { detail: string }[]).map((r) => r.detail);
    expect(
      plan("SELECT MIN(created_at) AS first_release, MAX(created_at) AS last_release FROM books WHERE status = ?1 AND slug NOT IN (?2, ?3, ?4)"),
    ).toEqual(["SEARCH books USING COVERING INDEX idx_books_status_created_at_slug (status=?)"]);
    expect(
      plan("SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS count FROM books WHERE status = ?1 AND created_at >= ?2 AND slug NOT IN (?3, ?4, ?5) GROUP BY month ORDER BY month ASC"),
    ).toEqual([
      "SEARCH books USING COVERING INDEX idx_books_status_created_at_slug (status=? AND created_at>?)",
      "USE TEMP B-TREE FOR GROUP BY",
    ]);
    sqlite.close();
  });

  test("0010 drops the two indexes the new one makes redundant, and can run twice", () => {
    const sqlite = migratedDb();
    sqlite.exec(readFileSync(join(MIGRATIONS_DIR, "0010_books_covering_index.sql"), "utf-8"));
    const names = (sqlite.query("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'books' AND sql IS NOT NULL ORDER BY name").all() as { name: string }[]).map((r) => r.name);
    expect(names).toEqual(["idx_books_status_created_at_slug", "idx_books_subject_label", "idx_books_view_count"]);
    sqlite.close();
  });
});
