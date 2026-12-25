import { expect, test, describe, beforeEach, mock, afterAll } from "bun:test";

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
import { onRequest as onQuestions } from "../../../functions/api/quiz/questions";
import { premiumSlugs } from "../../../functions/lib/premium";
import { mockRequest } from "../../helpers/mocks";
import { assets, sqliteD1 } from "../../helpers/sqlite-d1";

const READER = { sub: "u_123", role: "reader", email: "alice@example.com" };
const BOOK = "test-book";
const KEY = "content/01_pengantar.html";
const CH1 = `/books/${BOOK}/${KEY}`;
const URL_BASE = "https://example.com/api/quiz";

const question = (n: number, answer: number) => ({
  question: `Soal ${n}?`,
  options: ["A", "B", "C", "D"],
  answer_index: answer,
  explanation: `Penjelasan ${n}.`,
});
const QUESTIONS = [question(1, 0), question(2, 1), question(3, 2), question(4, 3)];
const bank = (book: string) => ({ book, chapters: { [KEY]: { version: "v1", questions: QUESTIONS } } });

function quizEnv() {
  const { sqlite, DB } = sqliteD1();
  const premium = premiumSlugs()[0];
  const files = {
    [`/quiz-keys/${BOOK}.json`]: bank(BOOK),
    [`/quiz-keys/${premium}.json`]: bank(premium),
  };
  return { sqlite, env: { DB, ASSETS: assets(files) } as any };
}

const valid = (overrides: Record<string, unknown> = {}) => ({
  bookSlug: BOOK,
  chapterPath: CH1,
  version: "v1",
  answers: [0, 1, 2, 0],
  ...overrides,
});

function send(env: any, body: unknown, contentType: string | null = "application/json") {
  const headers: Record<string, string> = {};
  if (contentType) headers["Content-Type"] = contentType;
  const request = mockRequest(URL_BASE, {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return onRequest({ request, env } as any) as Promise<Response>;
}
const list = (env: any, query = "") =>
  onRequest({ request: mockRequest(URL_BASE + query, { method: "GET" }), env } as any) as Promise<Response>;
const questions = (env: any, query = `?bookSlug=${BOOK}&chapterPath=${encodeURIComponent(CH1)}`, method = "GET") =>
  onQuestions({ request: mockRequest(`${URL_BASE}/questions${query}`, { method }), env } as any) as Promise<Response>;
const rows = (sqlite: any) =>
  sqlite.query("SELECT user_id, chapter_path, latest_score, total, best_score, best_total FROM quiz_scores").all();

beforeEach(() => {
  mockSession = null;
});
afterAll(() => {
  mock.module("../../../functions/lib/auth", () => realAuth);
});

describe("GET /api/quiz/questions", () => {
  test("answers 401 without a session and sends no question", async () => {
    const res = await questions(quizEnv().env);
    expect(res.status).toBe(401);
    expect(await res.text()).not.toContain("Soal");
  });

  test("gives a signed-in reader the questions without answers or explanations", async () => {
    mockSession = READER;
    const res = await questions(quizEnv().env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({
      version: "v1",
      questions: QUESTIONS.map(({ question, options }) => ({ question, options })),
      saved: null,
    });
  });

  test("carries the saved score of this chapter for this reader only", async () => {
    mockSession = READER;
    const { sqlite, env } = quizEnv();
    const insert = sqlite.query("INSERT INTO quiz_scores VALUES (?1, ?2, ?3, ?4, ?5, ?6, '2026-12-20', ?7)");
    insert.run("u_123", BOOK, CH1, 3, 6, 4, 6);
    insert.run("u_999", BOOK, CH1, 1, 1, 4, 4);
    expect((await (await questions(env)).json()).saved).toEqual({ latest_score: 3, total: 4, best_score: 6, best_total: 6 });
  });

  test("answers 404 for a chapter without a quiz, a book without quizzes and a premium book", async () => {
    mockSession = READER;
    const { env } = quizEnv();
    const ask = (book: string, file: string) =>
      questions(env, `?bookSlug=${book}&chapterPath=${encodeURIComponent(`/books/${book}/content/${file}`)}`);
    expect((await ask(BOOK, "02_lain.html")).status).toBe(404);
    expect((await ask("buku-lain", "01_pengantar.html")).status).toBe(404);
    expect((await ask(premiumSlugs()[0], "01_pengantar.html")).status).toBe(404);
  });

  test("answers 400 for a malformed book or chapter and 405 for POST", async () => {
    mockSession = READER;
    const { env } = quizEnv();
    expect((await questions(env, "")).status).toBe(400);
    expect((await questions(env, `?bookSlug=${BOOK}&chapterPath=/books/${BOOK}/content/../x.html`)).status).toBe(400);
    expect((await questions(env, undefined, "POST")).status).toBe(405);
  });
});

describe("POST /api/quiz access and content type", () => {
  test("answers 401 without a session and writes nothing", async () => {
    const { sqlite, env } = quizEnv();
    expect((await send(env, valid())).status).toBe(401);
    expect(rows(sqlite)).toEqual([]);
  });

  for (const contentType of [null, "text/plain;charset=UTF-8"]) {
    test(`answers 415 for content type ${contentType} and writes nothing`, async () => {
      mockSession = READER;
      const { sqlite, env } = quizEnv();
      expect((await send(env, valid(), contentType)).status).toBe(415);
      expect(rows(sqlite)).toEqual([]);
    });
  }

  test("counts the rate limit per reader and answers 429 above it", async () => {
    mockSession = READER;
    const { sqlite, env } = quizEnv();
    await send(env, valid());
    expect(sqlite.query("SELECT key, count FROM rate_limits").all()).toEqual([{ key: "quiz:u:u_123", count: 1 }]);
    sqlite.exec("UPDATE rate_limits SET count = 10000");
    expect((await send(env, valid())).status).toBe(429);
  });

  test("answers 405 for another method and 500 when the database throws", async () => {
    mockSession = READER;
    const { env } = quizEnv();
    const request = mockRequest(URL_BASE, { method: "DELETE" });
    expect(((await onRequest({ request, env } as any)) as Response).status).toBe(405);
    const broken = { DB: { prepare: () => { throw new Error("Fatal DB Error"); } } };
    expect((await list(broken)).status).toBe(500);
  });
});

describe("POST /api/quiz validation", () => {
  const rejected: [string, unknown][] = [
    ["malformed JSON", "not-json"],
    ["a null body", "null"],
    ["missing bookSlug", valid({ bookSlug: undefined })],
    ["non-string bookSlug", valid({ bookSlug: 123 })],
    ["upper-case bookSlug", valid({ bookSlug: "Test-Book", chapterPath: "/books/Test-Book/content/01.html" })],
    ["bookSlug of 101 characters", valid({ bookSlug: "a".repeat(101), chapterPath: `/books/${"a".repeat(101)}/content/01.html` })],
    ["missing chapterPath", valid({ chapterPath: undefined })],
    ["non-string chapterPath", valid({ chapterPath: 42 })],
    ["chapterPath of 1001 characters", valid({ chapterPath: `/books/${BOOK}/content/${"x".repeat(1001 - 29)}.html` })],
    ["chapterPath of another book", valid({ chapterPath: "/books/other-book/content/01_a.html" })],
    ["chapterPath of a slug sharing the prefix", valid({ chapterPath: `/books/${BOOK}-2/content/01_a.html` })],
    ["chapterPath without .html", valid({ chapterPath: `/books/${BOOK}/content/01_pengantar` })],
    ["chapterPath that climbs out with ..", valid({ chapterPath: `/books/${BOOK}/content/../../x/content/01_a.html` })],
    ["chapterPath in a nested folder", valid({ chapterPath: `/books/${BOOK}/content/sub/01_a.html` })],
    ["a score instead of answers", { bookSlug: BOOK, chapterPath: CH1, score: 4, total: 4 }],
    ["missing answers", valid({ answers: undefined })],
    ["too few answers", valid({ answers: [0, 1, 2] })],
    ["too many answers", valid({ answers: [0, 1, 2, 3, 0] })],
    ["an answer that is not an option", valid({ answers: [0, 1, 2, 4] })],
    ["a negative answer", valid({ answers: [0, 1, 2, -1] })],
    ["a fractional answer", valid({ answers: [0, 1, 2, 0.5] })],
    ["a string answer", valid({ answers: [0, 1, 2, "3"] })],
    ["no answer at all", valid({ answers: [null, null, null, null] })],
  ];
  for (const [label, body] of rejected) {
    test(`answers 400 for ${label} and writes nothing`, async () => {
      mockSession = READER;
      const { sqlite, env } = quizEnv();
      const res = await send(env, body);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBeString();
      expect(rows(sqlite)).toEqual([]);
    });
  }

  test("answers 404 for a chapter without a quiz", async () => {
    mockSession = READER;
    const { sqlite, env } = quizEnv();
    expect((await send(env, valid({ chapterPath: `/books/${BOOK}/content/09_x.html` }))).status).toBe(404);
    expect(rows(sqlite)).toEqual([]);
  });

  test("answers 409 when the questions changed since the page asked for them", async () => {
    mockSession = READER;
    const { sqlite, env } = quizEnv();
    expect((await send(env, valid({ version: "v0" }))).status).toBe(409);
    expect(rows(sqlite)).toEqual([]);
  });
});

describe("POST /api/quiz grading", () => {
  test("grades on the server and returns the key and explanations", async () => {
    mockSession = READER;
    const { sqlite, env } = quizEnv();
    const res = await send(env, valid({ answers: [0, 0, 2, null], score: 4 }));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toMatchObject({
      score: 2,
      total: 4,
      results: [
        { correct: true, answer_index: 0, explanation: "Penjelasan 1." },
        { correct: false, answer_index: 1, explanation: "Penjelasan 2." },
        { correct: true, answer_index: 2, explanation: "Penjelasan 3." },
        { correct: false, answer_index: 3, explanation: "Penjelasan 4." },
      ],
      saved: { latest_score: 2, total: 4, best_score: 2, best_total: 4 },
    });
    expect(rows(sqlite)).toEqual([
      { user_id: "u_123", chapter_path: CH1, latest_score: 2, total: 4, best_score: 2, best_total: 4 },
    ]);
  });

  test("a lower retake updates the latest score and keeps the best", async () => {
    mockSession = READER;
    const { sqlite, env } = quizEnv();
    await send(env, valid({ answers: [0, 1, 2, 0] }));
    const lower = await (await send(env, valid({ answers: [0, 0, 0, 0] }))).json();
    expect(lower.saved).toEqual({ latest_score: 1, total: 4, best_score: 3, best_total: 4 });
    const higher = await (await send(env, valid({ answers: [0, 1, 2, 3] }))).json();
    expect(higher.saved).toEqual({ latest_score: 4, total: 4, best_score: 4, best_total: 4 });
    expect(rows(sqlite)).toHaveLength(1);
  });

  // The best is compared as a share, because the number of questions of a chapter can change.
  const carried: [string, number, number | null, (number | null)[], object][] = [
    ["6/6 stays above 3/4", 6, 6, [0, 1, 2, 0], { latest_score: 3, total: 4, best_score: 6, best_total: 6 }],
    ["4/6 gives way to 3/4", 4, 6, [0, 1, 2, 0], { latest_score: 3, total: 4, best_score: 3, best_total: 4 }],
    ["6/6 gives way to an equal 4/4", 6, 6, [0, 1, 2, 3], { latest_score: 4, total: 4, best_score: 4, best_total: 4 }],
    ["a best the old code raised past its total counts by the row's total", 5, 4, [0, 1, 2, 3], { latest_score: 4, total: 4, best_score: 4, best_total: 4 }],
    ["a row without best_total falls back to its total", 6, null, [0, 1, 2, 0], { latest_score: 3, total: 4, best_score: 6, best_total: 6 }],
  ];
  for (const [label, best, bestTotal, answers, saved] of carried) {
    test(`an old best of ${label}`, async () => {
      mockSession = READER;
      const { sqlite, env } = quizEnv();
      sqlite
        .query("INSERT INTO quiz_scores VALUES ('u_123', ?1, ?2, 2, ?3, 6, '2026-12-20', ?4)")
        .run(BOOK, CH1, best, bestTotal);
      expect((await (await send(env, valid({ answers }))).json()).saved).toEqual(saved);
    });
  }
});

describe("GET /api/quiz", () => {
  test("answers 401 without a session", async () => {
    expect((await list(quizEnv().env)).status).toBe(401);
  });

  test("lists only the reader's rows, for one book when asked, each best with its own total", async () => {
    mockSession = READER;
    const { sqlite, env } = quizEnv();
    const insert = sqlite.query("INSERT INTO quiz_scores VALUES (?1, ?2, ?3, 2, 5, ?4, '2026-12-20', ?5)");
    insert.run("u_123", BOOK, CH1, 10, 5);
    insert.run("u_123", "other-book", "/books/other-book/content/01_a.html", 6, null);
    insert.run("u_999", BOOK, CH1, 10, 10);
    const all = await (await list(env)).json();
    expect(all.scores.map((s: any) => [s.book_slug, s.best_total])).toEqual([["other-book", 6], [BOOK, 5]]);
    const one = await (await list(env, `?bookSlug=${BOOK}`)).json();
    expect(one).toEqual({
      scores: [{ book_slug: BOOK, chapter_path: CH1, latest_score: 2, best_score: 5, total: 10, best_total: 5, updated_at: "2026-12-20" }],
    });
  });
});
