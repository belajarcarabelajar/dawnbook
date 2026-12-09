import { expect, test, describe } from "bun:test";
import { Database } from "bun:sqlite";
import { readFileSync } from "fs";
import { join } from "path";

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
});
