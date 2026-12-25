import { Database } from "bun:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MIGRATIONS = join(import.meta.dir, "../../db/migrations");

/** In-memory SQLite with every production migration, behind the D1 calls the handlers use. */
export function sqliteD1() {
  const sqlite = new Database(":memory:");
  for (const f of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    sqlite.exec(readFileSync(join(MIGRATIONS, f), "utf8"));
  }
  const prepare = (sql: string) => {
    let params: unknown[] = [];
    const rows = () => sqlite.query(sql).all(...(params as any[]));
    const stmt = {
      bind(...p: unknown[]) {
        params = p;
        return stmt;
      },
      rows,
      async first<T>() {
        return (rows()[0] as T) ?? null;
      },
      async all<T>() {
        return { results: rows() as T[], success: true, meta: {} };
      },
      async run() {
        const res = sqlite.query(sql).run(...(params as any[]));
        return { success: true, meta: { changes: res.changes } };
      },
    };
    return stmt;
  };
  // D1 runs a batch as one transaction and rolls it back when a statement fails.
  const batch = async (stmts: { rows: () => unknown[] }[]) =>
    sqlite.transaction(() => stmts.map((s) => ({ results: s.rows(), success: true, meta: {} })))();
  return { sqlite, DB: { prepare, batch } as any };
}

/** env.ASSETS that serves the given files and answers 404 for every other path. */
export function assets(files: Record<string, unknown>) {
  return {
    async fetch(input: Request | URL | string) {
      const { pathname } = new URL(input instanceof Request ? input.url : input);
      return Object.hasOwn(files, pathname)
        ? new Response(JSON.stringify(files[pathname]), { headers: { "Content-Type": "application/json" } })
        : new Response("Not found", { status: 404 });
    },
  };
}
