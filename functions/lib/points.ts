/**
 * functions/lib/points.ts
 *
 * Reader points (spec 2026-12-26-poin-pembaca-design). point_events is a
 * ledger: rows are only added, a total is their sum.
 */

import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";
import { loadPremiumRegistry } from "./premium";
import { type Attempt, BEST_TOTAL } from "./quiz-scores";
import { type AssetsEnv, readStaticJson } from "./static-assets";

export const READ_POINTS = 20;
/** A chapter quiz is worth this much, whatever its number of questions. */
export const QUIZ_POINTS = 100;
/** The part of an improvement that a retake earns: the answers were already shown. */
const RETAKE_SHARE = 0.5;
/** At most one chapter in this time earns points; nobody reads a chapter faster. */
const READ_INTERVAL_MS = 60_000;

/**
 * Adds the first-attempt event of a score that has none, which only the code of
 * before the ledger could save. Without a saved score it adds nothing.
 */
export function awardSavedScore(db: D1Database, { userId, bookSlug, chapterPath }: Attempt): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO point_events (user_id, kind, book_slug, chapter_path, points, created_at)
       SELECT user_id, 'quiz', book_slug, chapter_path,
              MIN(?4, CAST(ROUND(?4 * 1.0 * best_score / (${BEST_TOTAL})) AS INTEGER)), updated_at
       FROM quiz_scores
       WHERE user_id = ?1 AND book_slug = ?2 AND chapter_path = ?3
       ON CONFLICT DO NOTHING`,
    )
    .bind(userId, bookSlug, chapterPath, QUIZ_POINTS);
}

/**
 * Adds the points of a quiz attempt. It reads the score the reader had before,
 * so it runs in one batch with saveAttempt and ahead of it. Returns no row when
 * a retake did not beat the best score.
 */
export function awardQuiz(db: D1Database, attempt: Attempt): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO point_events (user_id, kind, book_slug, chapter_path, points, created_at)
       SELECT ?1, kind, ?2, ?3, points, ?6 FROM (
         SELECT
           CASE WHEN quiz_scores.user_id IS NULL THEN 'quiz' ELSE 'quiz_retake' END AS kind,
           CAST(ROUND(CASE
             WHEN quiz_scores.user_id IS NULL THEN ?7 * 1.0 * ?4 / ?5
             ELSE ?8 * (1.0 * ?4 / ?5 - 1.0 * quiz_scores.best_score / (${BEST_TOTAL}))
           END) AS INTEGER) AS points
         FROM (SELECT 1) LEFT JOIN quiz_scores
           ON quiz_scores.user_id = ?1 AND quiz_scores.book_slug = ?2 AND quiz_scores.chapter_path = ?3
       )
       WHERE kind = 'quiz' OR points > 0
       ON CONFLICT DO NOTHING
       RETURNING points`,
    )
    .bind(
      attempt.userId,
      attempt.bookSlug,
      attempt.chapterPath,
      attempt.score,
      attempt.total,
      attempt.now,
      QUIZ_POINTS,
      QUIZ_POINTS * RETAKE_SHARE,
    );
}

function decoded(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/** Adds the points of a finished chapter, once, when the chapter exists in the build. */
export async function awardReading(
  env: AssetsEnv & { DB: D1Database },
  request: Request,
  userId: string,
  bookSlug: string,
  finishedPath: string,
): Promise<void> {
  if (Object.hasOwn(loadPremiumRegistry(), bookSlug)) return;

  // The build's own chapter list: an invented path earns nothing, and its
  // spelling is the one saved, so an encoded path is not a second chapter.
  const manifest = await readStaticJson<{ chapters: Record<string, string[]> }>(env, request, "/manifest.json");
  const chapters = manifest && Object.hasOwn(manifest.chapters, bookSlug) ? manifest.chapters[bookSlug] : [];
  const chapter = chapters.find((path) => decoded(path) === decoded(finishedPath));
  if (!chapter) return;

  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO point_events (user_id, kind, book_slug, chapter_path, points, created_at)
     SELECT ?1, 'read', ?2, ?3, ?4, ?5
     WHERE NOT EXISTS (SELECT 1 FROM point_events WHERE user_id = ?1 AND kind = 'read' AND created_at > ?6)
     ON CONFLICT DO NOTHING`,
  )
    .bind(
      userId,
      bookSlug,
      chapter,
      READ_POINTS,
      new Date(now).toISOString(),
      new Date(now - READ_INTERVAL_MS).toISOString(),
    )
    .run();
}

const TOTALS = `COALESCE(SUM(points), 0) AS points,
  COUNT(CASE WHEN kind = 'read' THEN 1 END) AS chapters_read,
  COUNT(CASE WHEN kind = 'quiz' THEN 1 END) AS quizzes_taken`;

interface Totals {
  points: number;
  chapters_read: number;
  quizzes_taken: number;
}

const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

/** The first instant of the current month in Jakarta. */
function monthStart(now: Date): string {
  const local = new Date(now.getTime() + JAKARTA_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - JAKARTA_OFFSET_MS).toISOString();
}

export async function readerPoints(db: D1Database, userId: string) {
  const [books, month, recent] = await Promise.all([
    db
      .prepare(`SELECT book_slug, ${TOTALS} FROM point_events WHERE user_id = ?1 GROUP BY book_slug ORDER BY points DESC, book_slug`)
      .bind(userId)
      .all<Totals & { book_slug: string }>(),
    db
      .prepare("SELECT COALESCE(SUM(points), 0) AS points FROM point_events WHERE user_id = ?1 AND carried_over = 0 AND created_at >= ?2")
      .bind(userId, monthStart(new Date()))
      .first<{ points: number }>(),
    db
      .prepare("SELECT kind, book_slug, chapter_path, points, created_at FROM point_events WHERE user_id = ?1 ORDER BY created_at DESC, id DESC LIMIT 10")
      .bind(userId)
      .all<{ kind: string; book_slug: string; chapter_path: string; points: number; created_at: string }>(),
  ]);
  const sum = (field: keyof Totals) => books.results.reduce((n, book) => n + book[field], 0);
  return {
    points: sum("points"),
    month_points: month?.points ?? 0,
    chapters_read: sum("chapters_read"),
    quizzes_taken: sum("quizzes_taken"),
    books: books.results,
    recent: recent.results,
  };
}

/**
 * An inclusive range of Jakarta days as [start, end) instants. An open side is
 * null, and the whole range is null when a date is not a real one or the order
 * is wrong.
 */
export function jakartaPeriod(from: string | null, to: string | null): { start: string | null; end: string | null } | null {
  const dayStart = (day: string): number => {
    const utc = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00Z`) : NaN;
    // Some engines roll 30 February over to March instead of refusing it.
    return !Number.isNaN(utc) && new Date(utc).toISOString().startsWith(day) ? utc - JAKARTA_OFFSET_MS : NaN;
  };
  const start = from ? dayStart(from) : null;
  const end = to ? dayStart(to) + 24 * 60 * 60 * 1000 : null;
  if (Number.isNaN(start) || Number.isNaN(end) || (start !== null && end !== null && start >= end)) return null;
  const iso = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString());
  return { start: iso(start), end: iso(end) };
}

const MAX_READERS = 200;

export interface ActiveReader extends Totals {
  name: string | null;
  email: string;
  last_activity: string;
}

/** Readers by points. Points from before the ledger have no exact date, so a period leaves them out. */
export async function activeReaders(
  db: D1Database,
  { start, end }: { start: string | null; end: string | null },
): Promise<ActiveReader[]> {
  const period =
    start === null && end === null ? "" : "AND e.carried_over = 0 AND e.created_at >= ?1 AND e.created_at < ?2";
  const statement = db.prepare(
    `SELECT u.name, u.email, ${TOTALS}, MAX(e.created_at) AS last_activity
     FROM point_events AS e JOIN users AS u ON u.id = e.user_id
     WHERE u.role = 'reader' ${period}
     GROUP BY e.user_id
     ORDER BY points DESC, last_activity
     LIMIT ${MAX_READERS}`,
  );
  const bound = period ? statement.bind(start ?? "", end ?? "9999") : statement;
  return (await bound.all<ActiveReader>()).results;
}
