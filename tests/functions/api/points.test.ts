import { afterAll, beforeEach, describe, expect, mock, setSystemTime, test } from "bun:test";

let mockSession: any = null;
const realAuth = { ...(await import("../../../functions/lib/auth")) };
mock.module("../../../functions/lib/auth", () => ({ verifySession: async () => mockSession }));

import { onRequest as onAdminReaders } from "../../../functions/api/admin/readers";
import { onRequest as onProfile } from "../../../functions/api/profile";
import { onRequest as onProgress } from "../../../functions/api/progress";
import { onRequest as onQuiz } from "../../../functions/api/quiz";
import { premiumSlugs } from "../../../functions/lib/premium";
import { mockRequest } from "../../helpers/mocks";
import { assets, sqliteD1 } from "../../helpers/sqlite-d1";

const BOOK = "buku";
const chapter = (n: number, book = BOOK) => `/books/${book}/content/0${n}_bab.html`;
const PREMIUM = premiumSlugs()[0];
const KEY = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1];
/** Answers with the first `right` questions right and the rest wrong. */
const answers = (right: number) => KEY.map((a, i) => (i < right ? a : (a + 1) % 4));

function site() {
  const { sqlite, DB } = sqliteD1();
  sqlite.exec(`INSERT INTO users (id, google_sub, email, name, role) VALUES
    ('ani', 'g1', 'ani@example.com', 'Ani', 'reader'),
    ('budi', 'g2', 'budi@example.com', NULL, 'reader'),
    ('admin', 'g3', 'admin@example.com', 'Admin', 'admin')`);
  const questions = KEY.map((answer_index, i) => ({ question: `S${i}`, options: ["A", "B", "C", "D"], answer_index, explanation: "" }));
  const quiz = { version: "v1", questions };
  const files = {
    "/manifest.json": {
      chapters: { [BOOK]: [1, 2, 3].map((n) => chapter(n)), lain: [chapter(1, "lain")], [PREMIUM]: [chapter(1, PREMIUM)] },
    },
    "/quiz-keys/buku.json": { book: BOOK, chapters: { "content/01_bab.html": quiz, "content/02_bab.html": quiz } },
  };
  return { sqlite, env: { DB, ASSETS: assets(files) } as any };
}

const at = (iso: string) => setSystemTime(new Date(iso));
const as = (user: string, role = "reader") => {
  mockSession = { sub: user, role, email: `${user}@example.com` };
};
const call = async (handler: any, env: any, path: string, body?: unknown) => {
  const init = body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    : { method: "GET" };
  const res = (await handler({ request: mockRequest("https://example.com" + path, init), env })) as Response;
  return { status: res.status, cache: res.headers.get("Cache-Control"), body: (await res.json()) as any };
};
const finish = (env: any, path: string, book = BOOK) =>
  call(onProgress, env, "/api/progress", { bookSlug: book, path, completed_path: path });
const takeQuiz = (env: any, right: number, n = 1) =>
  call(onQuiz, env, "/api/quiz", { bookSlug: BOOK, chapterPath: chapter(n), version: "v1", answers: answers(right) });
const ledger = (sqlite: any) => sqlite.query("SELECT kind, chapter_path, points FROM point_events ORDER BY id").values();

beforeEach(() => {
  as("ani");
  at("2026-12-26T03:00:00Z");
});
afterAll(() => {
  setSystemTime();
  mock.module("../../../functions/lib/auth", () => realAuth);
});

describe("points for reading", () => {
  test("a chapter read to the end earns 20 points, once", async () => {
    const { sqlite, env } = site();
    expect((await finish(env, chapter(1))).status).toBe(201);
    at("2026-12-27T03:00:00Z");
    await finish(env, chapter(1));
    expect(ledger(sqlite)).toEqual([["read", chapter(1), 20]]);
  });

  test("opening a chapter earns nothing", async () => {
    const { sqlite, env } = site();
    await call(onProgress, env, "/api/progress", { bookSlug: BOOK, path: chapter(1) });
    expect(ledger(sqlite)).toEqual([]);
  });

  test("a chapter finished within a minute of the last one is saved, and earns its points on a later visit", async () => {
    const { sqlite, env } = site();
    await finish(env, chapter(1));
    at("2026-12-26T03:00:59Z");
    expect((await finish(env, chapter(2))).body.completed_paths).toEqual([chapter(1), chapter(2)]);
    expect(ledger(sqlite)).toHaveLength(1);
    at("2026-12-26T03:01:01Z");
    await finish(env, chapter(2));
    expect(ledger(sqlite)).toEqual([["read", chapter(1), 20], ["read", chapter(2), 20]]);
  });

  test("a chapter that is not in the build, the book root and a premium book earn nothing", async () => {
    const { sqlite, env } = site();
    expect((await finish(env, `/books/${BOOK}/content/99_palsu.html`)).status).toBe(201);
    await finish(env, `/books/${BOOK}/index.html`);
    await finish(env, chapter(1, PREMIUM), PREMIUM);
    expect(ledger(sqlite)).toEqual([]);
  });

  test("another spelling of the same chapter earns nothing more", async () => {
    const { sqlite, env } = site();
    for (const [i, name] of ["%30%31_bab.html", "01_bab.html", "01_%62ab.html"].entries()) {
      at(`2026-12-26T0${3 + i}:00:00Z`);
      await finish(env, `/books/${BOOK}/content/${name}`);
    }
    expect(ledger(sqlite)).toEqual([["read", chapter(1), 20]]);
  });

  test("progress is saved even when the points cannot be", async () => {
    const { sqlite, env } = site();
    sqlite.exec("DROP TABLE point_events");
    const res = await finish(env, chapter(1));
    expect(res.status).toBe(201);
    expect(res.body.completed_paths).toEqual([chapter(1)]);
  });
});

describe("points for a quiz", () => {
  test("the first attempt earns its share of 100, also when it is zero", async () => {
    const { sqlite, env } = site();
    expect((await takeQuiz(env, 8)).body.points_earned).toBe(80);
    expect((await takeQuiz(env, 0, 2)).body.points_earned).toBe(0);
    expect(ledger(sqlite)).toEqual([["quiz", chapter(1), 80], ["quiz", chapter(2), 0]]);
  });

  test("a retake earns half of the improvement over the best score, and nothing without one", async () => {
    const { sqlite, env } = site();
    const earned = [];
    for (const right of [4, 7, 5, 7, 10]) earned.push((await takeQuiz(env, right)).body.points_earned);
    expect(earned).toEqual([40, 15, 0, 0, 15]);
    expect(ledger(sqlite)).toEqual([
      ["quiz", chapter(1), 40],
      ["quiz_retake", chapter(1), 15],
      ["quiz_retake", chapter(1), 15],
    ]);
  });

  test("a best score from a smaller question set counts by its share", async () => {
    const { env, sqlite } = site();
    sqlite.query("INSERT INTO quiz_scores VALUES ('ani', ?1, ?2, 3, 3, 6, '2026-12-01', 6)").run(BOOK, chapter(1));
    expect((await takeQuiz(env, 9)).body.points_earned).toBe(20); // from 50 to 90 percent
  });

  test("a score the old code saved without points counts as the first attempt", async () => {
    const { env, sqlite } = site();
    sqlite.query("INSERT INTO quiz_scores VALUES ('ani', ?1, ?2, 6, 6, 10, '2026-12-25T00:00:00.000Z', NULL)").run(BOOK, chapter(1));
    expect((await takeQuiz(env, 10)).body.points_earned).toBe(20);
    expect(ledger(sqlite)).toEqual([["quiz", chapter(1), 60], ["quiz_retake", chapter(1), 20]]);
  });

  test("the score and its points are saved together or not at all", async () => {
    const { sqlite, env } = site();
    sqlite.exec("DROP TABLE quiz_scores");
    expect((await takeQuiz(env, 8)).status).toBe(500);
    expect(ledger(sqlite)).toEqual([]);
  });
});

describe("GET /api/profile", () => {
  test("answers 401 without a session and 405 for POST", async () => {
    const { env } = site();
    expect((await call(onProfile, env, "/api/profile", {})).status).toBe(405);
    mockSession = null;
    expect((await call(onProfile, env, "/api/profile")).status).toBe(401);
  });

  test("a new reader has zeroes", async () => {
    const { env } = site();
    const { status, cache, body } = await call(onProfile, env, "/api/profile");
    expect([status, cache]).toEqual([200, "no-store"]);
    expect(body).toEqual({
      name: "Ani",
      picture: null,
      points: 0,
      month_points: 0,
      chapters_read: 0,
      quizzes_taken: 0,
      books: [],
      recent: [],
    });
  });

  test("sums the reader's own points, per book and for this month in Jakarta time", async () => {
    const { env } = site();
    at("2026-11-30T16:59:00Z"); // 23.59 WIB on 30 November
    await finish(env, chapter(1));
    at("2026-11-30T17:01:00Z"); // 00.01 WIB on 1 December
    await finish(env, chapter(1, "lain"), "lain");
    at("2026-12-26T03:00:00Z");
    await takeQuiz(env, 4);
    await takeQuiz(env, 10);
    as("budi");
    await takeQuiz(env, 10);
    as("ani");
    const { body } = await call(onProfile, env, "/api/profile");
    expect(body).toMatchObject({ points: 110, month_points: 90, chapters_read: 2, quizzes_taken: 1 });
    expect(body.books).toEqual([
      { book_slug: BOOK, points: 90, chapters_read: 1, quizzes_taken: 1 },
      { book_slug: "lain", points: 20, chapters_read: 1, quizzes_taken: 0 },
    ]);
    expect(body.recent.map((e: any) => [e.kind, e.chapter_path, e.points])).toEqual([
      ["quiz_retake", chapter(1), 30],
      ["quiz", chapter(1), 40],
      ["read", chapter(1, "lain"), 20],
      ["read", chapter(1), 20],
    ]);
  });
});

describe("GET /api/admin/readers", () => {
  const path = "/api/admin/readers";

  test("answers 401 signed out and 403 to a reader, without a name or email", async () => {
    const { env } = site();
    await takeQuiz(env, 5);
    const reader = await call(onAdminReaders, env, path);
    expect(reader.status).toBe(403);
    expect(JSON.stringify(reader.body)).not.toContain("example.com");
    mockSession = null;
    expect((await call(onAdminReaders, env, path)).status).toBe(401);
  });

  test("lists readers by points, leaving out admins and readers without points", async () => {
    const { env } = site();
    await finish(env, chapter(1));
    as("budi");
    await takeQuiz(env, 9);
    as("admin", "admin");
    await takeQuiz(env, 10);
    const { status, cache, body } = await call(onAdminReaders, env, path);
    expect([status, cache]).toEqual([200, "no-store"]);
    expect(body.readers).toEqual([
      { name: null, email: "budi@example.com", points: 90, chapters_read: 0, quizzes_taken: 1, last_activity: "2026-12-26T03:00:00.000Z" },
      { name: "Ani", email: "ani@example.com", points: 20, chapters_read: 1, quizzes_taken: 0, last_activity: "2026-12-26T03:00:00.000Z" },
    ]);
  });

  test("a period covers whole days in Jakarta time and leaves out carried-over points", async () => {
    const { sqlite, env } = site();
    at("2026-12-09T16:59:59Z"); // 9 December, 23.59 WIB
    await finish(env, chapter(1));
    at("2026-12-09T17:00:00Z"); // 10 December, 00.00 WIB
    await takeQuiz(env, 1);
    at("2026-12-10T16:59:59Z"); // 10 December, 23.59 WIB
    await takeQuiz(env, 2, 2);
    at("2026-12-10T17:00:00Z"); // 11 December, 00.00 WIB
    await finish(env, chapter(2));
    sqlite.exec("INSERT INTO point_events (user_id, kind, book_slug, chapter_path, points, carried_over, created_at) VALUES ('ani', 'read', 'z', 'z', 20, 1, '2026-12-10T00:00:00.000Z')");
    as("admin", "admin");
    const points = async (query: string) => (await call(onAdminReaders, env, path + query)).body.readers[0]?.points;
    expect(await points("?from=2026-12-10&to=2026-12-10")).toBe(30);
    expect(await points("?from=2026-12-10")).toBe(50);
    expect(await points("?to=2026-12-09")).toBe(20);
    expect(await points("")).toBe(90);
    expect(await points("?from=2027-01-01")).toBeUndefined();
  });

  test("answers 400 for a date that is not one", async () => {
    const { env } = site();
    as("admin", "admin");
    for (const query of ["?from=kemarin", "?to=2026-13-01", "?from=2026-02-30", "?from=2026-12-10&to=2026-12-09"]) {
      expect([query, (await call(onAdminReaders, env, path + query)).status]).toEqual([query, 400]);
    }
  });
});
