/**
 * functions/lib/quiz-scores.ts
 *
 * The saved quiz scores of a reader (D1 table quiz_scores). The latest and the
 * best score each keep their own total, because the number of questions of a
 * chapter can change between two attempts.
 */

import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";

export interface SavedScore {
  latest_score: number;
  total: number;
  best_score: number;
  best_total: number;
}

export interface QuizScoreRow extends SavedScore {
  book_slug: string;
  chapter_path: string;
  updated_at: string;
}

/**
 * The total that belongs to best_score. The code of before migration 0011 does
 * not write best_total, so it can be NULL, or too small for a best that code
 * raised (between the migration and the deploy, or after a rollback).
 */
export const BEST_TOTAL =
  "CASE WHEN quiz_scores.best_total >= quiz_scores.best_score THEN quiz_scores.best_total ELSE quiz_scores.total END";

const SAVED = `latest_score, total, best_score, ${BEST_TOTAL} AS best_total`;

export async function getChapterScore(
  db: D1Database,
  userId: string,
  bookSlug: string,
  chapterPath: string,
): Promise<SavedScore | null> {
  return await db
    .prepare(`SELECT ${SAVED} FROM quiz_scores WHERE user_id = ?1 AND book_slug = ?2 AND chapter_path = ?3`)
    .bind(userId, bookSlug, chapterPath)
    .first<SavedScore>();
}

export async function listScores(db: D1Database, userId: string, bookSlug: string | null): Promise<QuizScoreRow[]> {
  const select = `SELECT book_slug, chapter_path, ${SAVED}, updated_at FROM quiz_scores WHERE user_id = ?1`;
  const statement = bookSlug
    ? db.prepare(`${select} AND book_slug = ?2 ORDER BY chapter_path`).bind(userId, bookSlug)
    : db.prepare(`${select} ORDER BY book_slug, chapter_path`).bind(userId);
  return (await statement.all<QuizScoreRow>()).results ?? [];
}

export interface Attempt {
  userId: string;
  bookSlug: string;
  chapterPath: string;
  score: number;
  total: number;
  now: string;
}

/**
 * Saves an attempt and returns the row. The best is the higher share of right
 * answers, compared by cross-multiplying so it stays in integers; on a tie the
 * newer question set wins.
 */
export function saveAttempt(db: D1Database, attempt: Attempt): D1PreparedStatement {
  const isBest = `excluded.best_score * (${BEST_TOTAL}) >= quiz_scores.best_score * excluded.best_total`;
  return db
    .prepare(
      `INSERT INTO quiz_scores (user_id, book_slug, chapter_path, latest_score, total, best_score, best_total, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?4, ?5, ?6)
       ON CONFLICT(user_id, book_slug, chapter_path) DO UPDATE SET
         latest_score = excluded.latest_score,
         total = excluded.total,
         best_score = CASE WHEN ${isBest} THEN excluded.best_score ELSE quiz_scores.best_score END,
         best_total = CASE WHEN ${isBest} THEN excluded.best_total ELSE ${BEST_TOTAL} END,
         updated_at = excluded.updated_at
       RETURNING ${SAVED}`,
    )
    .bind(attempt.userId, attempt.bookSlug, attempt.chapterPath, attempt.score, attempt.total, attempt.now);
}
