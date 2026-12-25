-- 0012_point_events.sql
-- Ledger of the points a reader earns (spec 2026-12-26-poin-pembaca-design).
-- Rows are only added: a total is SUM(points), a period is a created_at range.
--   read         a chapter read to the end, once per reader and chapter
--   quiz         the first attempt at a chapter quiz, once per reader and chapter
--   quiz_retake  a retake that beat the best score
-- carried_over = 1 marks a row this migration made from older data. Its date is
-- the last one known, not the day of the chapter, so a period leaves it out.
-- Revert: DROP TABLE point_events;

CREATE TABLE IF NOT EXISTS point_events (
  id           INTEGER PRIMARY KEY,
  user_id      TEXT    NOT NULL,
  kind         TEXT    NOT NULL CHECK (kind IN ('read', 'quiz', 'quiz_retake')),
  book_slug    TEXT    NOT NULL,
  chapter_path TEXT    NOT NULL,
  points       INTEGER NOT NULL CHECK (points >= 0),
  carried_over INTEGER NOT NULL DEFAULT 0 CHECK (carried_over IN (0, 1)),
  created_at   TEXT    NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_point_events_once
  ON point_events (user_id, chapter_path, kind) WHERE kind IN ('read', 'quiz');
CREATE INDEX IF NOT EXISTS idx_point_events_user ON point_events (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_point_events_created_at ON point_events (created_at);

-- Every chapter already finished: 20 points. Rows of accounts from before the
-- Google sign-in (0006) have no user and stay out, as do the premium books
-- (data/premium-books.json), the book root and percent-encoded paths, which are
-- a second spelling. A path saved without .html is the same chapter as the one
-- with it.
INSERT OR IGNORE INTO point_events (user_id, kind, book_slug, chapter_path, points, carried_over, created_at)
SELECT p.user_id, 'read', p.book_slug,
       done.value || CASE WHEN substr(done.value, -5) = '.html' THEN '' ELSE '.html' END,
       20, 1, p.updated_at
FROM reading_progress AS p
JOIN users AS u ON u.id = p.user_id
JOIN json_each(CASE WHEN json_valid(p.completed_paths) THEN p.completed_paths ELSE '[]' END) AS done
WHERE done.type = 'text'
  AND instr(done.value, '/books/' || p.book_slug || '/content/') = 1
  AND instr(done.value, '%') = 0
  AND p.book_slug NOT IN ('belajar-cara-belajar', '100-study-hacks', 'lancar-nugas');

-- Every saved quiz: the best score so far, at most 100 points. The cap matters:
-- the old API took any score and total, so a row can hold 50 of 1.
INSERT OR IGNORE INTO point_events (user_id, kind, book_slug, chapter_path, points, carried_over, created_at)
SELECT q.user_id, 'quiz', q.book_slug, q.chapter_path,
       MIN(100, CAST(ROUND(100.0 * q.best_score / COALESCE(q.best_total, q.total)) AS INTEGER)), 1, q.updated_at
FROM quiz_scores AS q
JOIN users AS u ON u.id = q.user_id;
