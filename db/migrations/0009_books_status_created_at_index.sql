-- 0009_books_status_created_at_index.sql
-- Composite index for the public book listing (functions/lib/db.ts getBooks):
--   WHERE status = ?1 AND slug NOT IN (...) ORDER BY created_at DESC
-- Measured on production 2026-12-19: the slowest query in the account
-- (1455 runs in 7 days, 15 ms average, 195 rows read per run), planned as
-- idx_books_status plus "USE TEMP B-TREE FOR ORDER BY". With this index the
-- rows come out of the index already sorted, so the temp sort goes away.
-- The /api/stats monthly query (status = ?1 AND created_at >= ?2) also gets
-- a range search on it.
-- Owner decision 2026-12-19: approved the D1 index recommendation.
-- Cost: one extra index over 66 rows; every books insert or update of status
-- or created_at writes one more index row.
-- Revert: DROP INDEX IF EXISTS idx_books_status_created_at;

CREATE INDEX IF NOT EXISTS idx_books_status_created_at ON books(status, created_at DESC);
