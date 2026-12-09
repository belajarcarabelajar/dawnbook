-- 0008_quiz_scores.sql
-- Chapter quiz scores per user. One row per (user, book, chapter page);
-- chapter_path is the full page path with .html, as in reading_progress.
-- best_score only rises: functions/api/quiz.ts upserts it with MAX().

CREATE TABLE IF NOT EXISTS quiz_scores (
  user_id      TEXT    NOT NULL,
  book_slug    TEXT    NOT NULL,
  chapter_path TEXT    NOT NULL,
  latest_score INTEGER NOT NULL,
  best_score   INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  updated_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, book_slug, chapter_path)
);
