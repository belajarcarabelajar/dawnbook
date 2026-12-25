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

describe("0011 gives the best quiz score its own total", () => {
  const CH = "/books/fungsi-manajemen-poac/content/01_pendahuluan-memahami-esensi-manajemen-dan-poac.html"; // 6 questions before the change
  function migrated(rows: [user: string, latest: number, best: number, total: number, path?: string][]) {
    const db = new Database(":memory:");
    const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
    for (const f of files.filter((f) => f < "0011")) db.exec(readFileSync(join(MIGRATIONS_DIR, f), "utf-8"));
    const insert = db.query(
      "INSERT INTO quiz_scores (user_id, book_slug, chapter_path, latest_score, best_score, total, updated_at) VALUES (?1, 'b', ?2, ?3, ?4, ?5, '2026-12-20T00:00:00.000Z')",
    );
    for (const [user, latest, best, total, path = CH] of rows) insert.run(user, path, latest, best, total);
    db.exec(readFileSync(join(MIGRATIONS_DIR, "0011_quiz_best_total.sql"), "utf-8"));
    return db.query("SELECT user_id, latest_score, best_score, total, best_total FROM quiz_scores ORDER BY user_id").all();
  }

  test("run before the larger sets are live, every row keeps its scores and its own total", () => {
    expect(migrated([["a", 4, 6, 6], ["b", 2, 2, 5]])).toEqual([
      { user_id: "a", latest_score: 4, best_score: 6, total: 6, best_total: 6 },
      { user_id: "b", latest_score: 2, best_score: 2, total: 5, best_total: 5 },
    ]);
  });

  test("run after they are live, an old best above the latest score gets its old total back", () => {
    expect(migrated([["a", 5, 6, 10]])).toEqual([
      { user_id: "a", latest_score: 5, best_score: 6, total: 10, best_total: 6 },
    ]);
  });

  test("the one chapter that grew to 7 questions is recovered too", () => {
    const referensi = "/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/13_referensi.html"; // 2 questions before
    expect(migrated([["a", 1, 2, 7, referensi]])).toEqual([
      { user_id: "a", latest_score: 1, best_score: 2, total: 7, best_total: 2 },
    ]);
  });

  test("a best that only the larger set can hold keeps 10", () => {
    expect(migrated([["a", 5, 9, 10], ["b", 7, 7, 10], ["c", 3, 5, 10, "/books/lain/content/01_a.html"]])).toEqual([
      { user_id: "a", latest_score: 5, best_score: 9, total: 10, best_total: 10 },
      { user_id: "b", latest_score: 7, best_score: 7, total: 10, best_total: 10 },
      { user_id: "c", latest_score: 3, best_score: 5, total: 10, best_total: 10 },
    ]);
  });
});

describe("0012 carries reading progress and quiz scores over into points", () => {
  function carriedOver(fill: (db: Database) => void) {
    const db = new Database(":memory:");
    const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
    for (const f of files.filter((f) => f < "0012")) db.exec(readFileSync(join(MIGRATIONS_DIR, f), "utf-8"));
    db.exec("INSERT INTO users (id, google_sub, email) VALUES ('ani', 'g1', 'ani@example.com')");
    fill(db);
    db.exec(readFileSync(join(MIGRATIONS_DIR, "0012_point_events.sql"), "utf-8"));
    return db.query("SELECT user_id, kind, chapter_path, points, carried_over, created_at FROM point_events ORDER BY kind, chapter_path").values();
  }
  const progress = (db: Database, user: string, book: string, paths: unknown) =>
    db
      .query("INSERT INTO reading_progress (user_id, book_slug, last_read_path, updated_at, completed_paths) VALUES (?1, ?2, 'x', '2026-11-01T00:00:00.000Z', ?3)")
      .run(user, book, typeof paths === "string" ? paths : JSON.stringify(paths));

  test("each finished chapter gives 20 points once, with or without .html", () => {
    const rows = carriedOver((db) =>
      progress(db, "ani", "a", ["/books/a/content/01_x.html", "/books/a/content/01_x", "/books/a/content/02_y.html"]),
    );
    expect(rows).toEqual([
      ["ani", "read", "/books/a/content/01_x.html", 20, 1, "2026-11-01T00:00:00.000Z"],
      ["ani", "read", "/books/a/content/02_y.html", 20, 1, "2026-11-01T00:00:00.000Z"],
    ]);
  });

  test("a book root, another book's path, a premium book, a broken list, an encoded path and an unknown user give nothing", () => {
    const rows = carriedOver((db) => {
      progress(db, "ani", "a", ["/books/a/index.html", "/books/b/content/01_x.html", 7, null]);
      progress(db, "ani", "lancar-nugas", ["/books/lancar-nugas/content/01_x.html"]);
      progress(db, "ani", "c", "not json");
      progress(db, "ani", "d", ["/books/d/content/%30%31_x.html"]);
      progress(db, "user_clerk", "a", ["/books/a/content/01_x.html"]);
    });
    expect(rows).toEqual([]);
  });

  test("a saved quiz gives its best share of 100 points", () => {
    const rows = carriedOver((db) => {
      const insert = db.query("INSERT INTO quiz_scores VALUES (?1, 'a', ?2, 1, ?3, 10, '2026-12-20T00:00:00.000Z', ?4)");
      insert.run("ani", "/books/a/content/01_x.html", 6, 6);
      insert.run("ani", "/books/a/content/02_y.html", 3, 7);
      insert.run("ani", "/books/a/content/03_z.html", 50, 1); // the old API took any score
      insert.run("user_clerk", "/books/a/content/01_x.html", 6, 6);
    });
    expect(rows.map((r) => [r[1], r[2], r[3]])).toEqual([
      ["quiz", "/books/a/content/01_x.html", 100],
      ["quiz", "/books/a/content/02_y.html", 43],
      ["quiz", "/books/a/content/03_z.html", 100],
    ]);
  });
});
