import { expect, test, describe, beforeEach, mock, afterAll } from "bun:test";
import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// bun's mock.module is process-global: snapshot the real module first and
// restore it in afterAll so later files (lib/auth.test.ts) see real code.
let mockSession: any = null;
const realAuth = { ...(await import("../../../functions/lib/auth")) };
mock.module("../../../functions/lib/auth", () => {
  return {
    verifySession: async () => mockSession,
  };
});

import { onRequest } from "../../../functions/api/quiz";
import { createMockEnv, mockRequest, setQueryHandler } from "../../helpers/mocks";

const READER = { sub: "u_123", role: "reader", email: "alice@example.com" };
const CH1 = "/books/test-book/content/01_pengantar.html";
const URL_BASE = "https://example.com/api/quiz";

beforeEach(() => {
  mockSession = null;
});

type Call = { sql: string; params: unknown[]; method: string };

// Records every statement the handler runs. upsertRow is what the quiz
// upsert hands back; listRows is what a quiz_scores SELECT returns.
function recordingEnv(opts: { upsertRow?: unknown; listRows?: unknown[] } = {}) {
  const calls: Call[] = [];
  const env = createMockEnv();
  env.DB = {
    prepare: mock((sql: string) => {
      let params: unknown[] = [];
      const api: any = {
        bind: (...p: unknown[]) => {
          params = p;
          return api;
        },
        first: async () => {
          calls.push({ sql, params, method: "first" });
          if (sql.includes("INSERT INTO quiz_scores")) return opts.upsertRow ?? null;
          return null;
        },
        all: async () => {
          calls.push({ sql, params, method: "all" });
          if (sql.includes("FROM quiz_scores")) return { results: opts.listRows ?? [], success: true, meta: {} };
          return { results: [], success: true, meta: {} };
        },
        run: async () => {
          calls.push({ sql, params, method: "run" });
          return { success: true };
        },
      };
      return api;
    }),
  } as any;
  const quizWrites = () => calls.filter((c) => c.sql.includes("INSERT INTO quiz_scores"));
  return { env, calls, quizWrites };
}

function post(body: unknown, contentType: string | null = "application/json") {
  const headers: Record<string, string> = {};
  if (contentType) headers["Content-Type"] = contentType;
  return mockRequest(URL_BASE, {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const valid = (overrides: Record<string, unknown> = {}) => ({
  bookSlug: "test-book",
  chapterPath: CH1,
  score: 3,
  total: 5,
  ...overrides,
});

// Real in-memory SQLite with the production migrations, so the upsert and
// its MAX() run as they would in D1.
const MIGRATIONS = join(import.meta.dir, "../../../db/migrations");
function sqliteEnv() {
  const sqlite = new Database(":memory:");
  for (const f of ["0007_rate_limit.sql", "0008_quiz_scores.sql"]) {
    sqlite.exec(readFileSync(join(MIGRATIONS, f), "utf8"));
  }
  const prepare = (sql: string) => {
    let params: unknown[] = [];
    const stmt = {
      bind(...p: unknown[]) {
        params = p;
        return stmt;
      },
      async first<T>() {
        return (sqlite.query(sql).get(...(params as any[])) as T) ?? null;
      },
      async all<T>() {
        return { results: sqlite.query(sql).all(...(params as any[])) as T[], success: true, meta: {} };
      },
      async run() {
        const res = sqlite.query(sql).run(...(params as any[]));
        return { success: true, meta: { changes: res.changes } };
      },
    };
    return stmt;
  };
  return { sqlite, env: { DB: { prepare } } as any };
}

describe("API: /api/quiz auth and content type", () => {
  test("GET answers 401 without a session", async () => {
    const { env, calls } = recordingEnv();
    const res = await onRequest({ request: mockRequest(URL_BASE, { method: "GET" }), env } as any);
    expect(res.status).toBe(401);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(calls.filter((c) => c.sql.includes("quiz_scores"))).toEqual([]);
  });

  test("POST answers 401 without a session and writes nothing", async () => {
    const { env, quizWrites } = recordingEnv();
    const res = await onRequest({ request: post(valid()), env } as any);
    expect(res.status).toBe(401);
    expect(quizWrites()).toEqual([]);
  });

  for (const [label, contentType] of [
    ["no", null],
    ["a text/plain", "text/plain;charset=UTF-8"],
  ] as const) {
    test(`POST answers 415 for ${label} content type and writes nothing`, async () => {
      mockSession = READER;
      const { env, quizWrites } = recordingEnv();
      const res = await onRequest({ request: post(valid(), contentType), env } as any);
      expect(res.status).toBe(415);
      expect(quizWrites()).toEqual([]);
    });
  }

  test("POST answers 429 when the rate limit is exceeded", async () => {
    mockSession = READER;
    const env = createMockEnv();
    const now = Math.floor(Date.now() / 1000);
    setQueryHandler(env, "INSERT INTO rate_limits", () => [{ count: 10_000, window_start: now, expires_at: now + 600 }]);
    const res = await onRequest({ request: post(valid()), env } as any);
    expect(res.status).toBe(429);
  });

  test("POST counts the rate limit under the quiz route for the session user", async () => {
    mockSession = READER;
    const { env, calls } = recordingEnv({ upsertRow: { latest_score: 3, best_score: 3, total: 5 } });
    await onRequest({ request: post(valid()), env } as any);
    const rl = calls.find((c) => c.sql.startsWith("INSERT INTO rate_limits"));
    expect(rl?.params[0]).toBe("quiz:u:u_123");
  });

  test("answers 405 for an unsupported method", async () => {
    const { env } = recordingEnv();
    const res = await onRequest({ request: mockRequest(URL_BASE, { method: "DELETE" }), env } as any);
    expect(res.status).toBe(405);
  });

  test("answers 500 when the database throws", async () => {
    mockSession = READER;
    const env = createMockEnv();
    env.DB.prepare = mock(() => {
      throw new Error("Fatal DB Error");
    });
    const res = await onRequest({ request: mockRequest(URL_BASE, { method: "GET" }), env } as any);
    expect(res.status).toBe(500);
  });
});

describe("API: /api/quiz POST validation", () => {
  const inBook = (n: number) => "/books/test-book/content/" + "x".repeat(n - 8) + ".html";

  const rejected: [string, unknown][] = [
    ["malformed JSON", "not-json"],
    ["missing bookSlug", valid({ bookSlug: undefined })],
    ["non-string bookSlug", valid({ bookSlug: 123 })],
    ["upper-case bookSlug", valid({ bookSlug: "Test-Book", chapterPath: "/books/Test-Book/content/01.html" })],
    ["bookSlug with an underscore", valid({ bookSlug: "test_book", chapterPath: "/books/test_book/content/01.html" })],
    ["empty bookSlug", valid({ bookSlug: "", chapterPath: "/books//content/01.html" })],
    ["bookSlug of 101 characters", valid({ bookSlug: "a".repeat(101), chapterPath: `/books/${"a".repeat(101)}/01.html` })],
    ["missing chapterPath", valid({ chapterPath: undefined })],
    ["non-string chapterPath", valid({ chapterPath: 42 })],
    ["chapterPath of 1001 characters", valid({ chapterPath: inBook(979) })],
    ["chapterPath of another book", valid({ chapterPath: "/books/other-book/content/01_a.html" })],
    ["chapterPath of a slug sharing the prefix", valid({ chapterPath: "/books/test-book-2/content/01_a.html" })],
    ["chapterPath that is the book root", valid({ chapterPath: "/books/test-book" })],
    ["chapterPath without .html", valid({ chapterPath: "/books/test-book/content/01_pengantar" })],
    ["chapterPath that climbs out with ..", valid({ chapterPath: "/books/test-book/content/../../other-book/content/01_a.html" })],
    ["chapterPath outside content/", valid({ chapterPath: "/books/test-book/print.html" })],
    ["chapterPath in a nested folder", valid({ chapterPath: "/books/test-book/content/sub/01_a.html" })],
    ["missing total", valid({ total: undefined })],
    ["total 0", valid({ total: 0, score: 0 })],
    ["total 51", valid({ total: 51, score: 1 })],
    ["fractional total", valid({ total: 4.5, score: 1 })],
    ["string total", valid({ total: "5" })],
    ["missing score", valid({ score: undefined })],
    ["negative score", valid({ score: -1 })],
    ["score above total", valid({ score: 6, total: 5 })],
    ["fractional score", valid({ score: 1.5 })],
    ["string score", valid({ score: "3" })],
  ];

  for (const [label, body] of rejected) {
    test(`answers 400 for ${label} and writes nothing`, async () => {
      mockSession = READER;
      const { env, quizWrites } = recordingEnv();
      const res = await onRequest({ request: post(body), env } as any);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBeString();
      expect(quizWrites()).toEqual([]);
    });
  }

  const accepted: [string, Record<string, unknown>][] = [
    ["bookSlug of 100 characters", valid({ bookSlug: "a".repeat(100), chapterPath: `/books/${"a".repeat(100)}/content/01.html` })],
    ["chapterPath of 1000 characters", valid({ chapterPath: inBook(978) })],
    ["total 1 and score 0", valid({ total: 1, score: 0 })],
    ["total 50 and score 50", valid({ total: 50, score: 50 })],
  ];

  for (const [label, body] of accepted) {
    test(`accepts ${label}`, async () => {
      mockSession = READER;
      const { env, quizWrites } = recordingEnv({
        upsertRow: { latest_score: body.score, best_score: body.score, total: body.total },
      });
      const res = await onRequest({ request: post(body), env } as any);
      expect(res.status).toBe(200);
      expect(quizWrites()).toHaveLength(1);
    });
  }
});

describe("API: /api/quiz POST upsert", () => {
  test("binds the session user, slug, path, score and total into an upsert that keeps the higher best", async () => {
    mockSession = READER;
    const { env, quizWrites } = recordingEnv({ upsertRow: { latest_score: 2, best_score: 5, total: 5 } });
    const res = await onRequest({ request: post(valid({ score: 2 })), env } as any);

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({ latest_score: 2, best_score: 5, total: 5 });

    const [write] = quizWrites();
    expect(write.sql).toContain("ON CONFLICT(user_id, book_slug, chapter_path) DO UPDATE SET");
    expect(write.sql).toContain("latest_score = excluded.latest_score");
    expect(write.sql).toContain("best_score = MAX(quiz_scores.best_score, excluded.best_score)");
    expect(write.sql).toContain("total = excluded.total");
    expect(write.sql).toContain("updated_at = excluded.updated_at");
    expect(write.params.slice(0, 5)).toEqual(["u_123", "test-book", CH1, 2, 5]);
    expect(typeof write.params[5]).toBe("string");
  });

  test("answers 500 when the upsert returns no row", async () => {
    mockSession = READER;
    const { env } = recordingEnv({ upsertRow: null });
    const res = await onRequest({ request: post(valid()), env } as any);
    expect(res.status).toBe(500);
  });

  test("against the migration schema, a lower score updates latest and keeps best", async () => {
    mockSession = READER;
    const { sqlite, env } = sqliteEnv();

    const first = await onRequest({ request: post(valid({ score: 4 })), env } as any);
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ latest_score: 4, best_score: 4, total: 5 });

    const lower = await onRequest({ request: post(valid({ score: 1 })), env } as any);
    expect(lower.status).toBe(200);
    expect(await lower.json()).toEqual({ latest_score: 1, best_score: 4, total: 5 });

    const higher = await onRequest({ request: post(valid({ score: 5 })), env } as any);
    expect(await higher.json()).toEqual({ latest_score: 5, best_score: 5, total: 5 });

    expect(sqlite.query("SELECT COUNT(*) AS n FROM quiz_scores").get()).toEqual({ n: 1 });
  });
});

describe("API: /api/quiz GET", () => {
  const ROW = {
    book_slug: "test-book",
    chapter_path: CH1,
    latest_score: 2,
    best_score: 5,
    total: 5,
    updated_at: "2026-12-09T00:00:00.000Z",
  };

  test("without bookSlug lists every score of the session user", async () => {
    mockSession = READER;
    const { env, calls } = recordingEnv({ listRows: [ROW] });
    const res = await onRequest({ request: mockRequest(URL_BASE, { method: "GET" }), env } as any);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({ scores: [ROW] });
    const q = calls.find((c) => c.sql.includes("FROM quiz_scores"));
    expect(q?.sql).toContain("WHERE user_id = ?1");
    expect(q?.sql).not.toContain("book_slug = ?2");
    expect(q?.params).toEqual(["u_123"]);
  });

  test("with bookSlug filters to that book", async () => {
    mockSession = READER;
    const { env, calls } = recordingEnv({ listRows: [ROW] });
    const res = await onRequest({ request: mockRequest(`${URL_BASE}?bookSlug=test-book`, { method: "GET" }), env } as any);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ scores: [ROW] });
    const q = calls.find((c) => c.sql.includes("FROM quiz_scores"));
    expect(q?.sql).toContain("WHERE user_id = ?1 AND book_slug = ?2");
    expect(q?.params).toEqual(["u_123", "test-book"]);
  });

  test("against the migration schema, returns only the session user's rows of the asked book", async () => {
    const { sqlite, env } = sqliteEnv();
    const insert = sqlite.query(
      "INSERT INTO quiz_scores (user_id, book_slug, chapter_path, latest_score, best_score, total, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
    );
    insert.run("u_123", "test-book", CH1, 2, 5, 5, "2026-12-09T00:00:00.000Z");
    insert.run("u_123", "other-book", "/books/other-book/content/01_a.html", 1, 1, 3, "2026-12-09T00:00:00.000Z");
    insert.run("u_999", "test-book", CH1, 4, 4, 5, "2026-12-09T00:00:00.000Z");

    mockSession = READER;
    const all = await (await onRequest({ request: mockRequest(URL_BASE, { method: "GET" }), env } as any)).json();
    expect(all.scores.map((s: any) => s.book_slug).sort()).toEqual(["other-book", "test-book"]);

    const one = await (
      await onRequest({ request: mockRequest(`${URL_BASE}?bookSlug=test-book`, { method: "GET" }), env } as any)
    ).json();
    expect(one).toEqual({ scores: [ROW] });
  });
});

afterAll(() => {
  mock.module("../../../functions/lib/auth", () => realAuth);
});
