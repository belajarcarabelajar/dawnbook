-- 0010_books_covering_index.sql
-- Covering index for the /api/stats queries on books (functions/api/stats.ts):
--   MIN/MAX(created_at) ... WHERE status = ?1 AND slug NOT IN (...)
--   strftime('%Y-%m', created_at) ... WHERE status = ?1 AND created_at >= ?2
--     AND slug NOT IN (...) GROUP BY month
-- Measured on production 2026-12-20 (66 books): the monthly query read 195 rows
-- in 11.3 ms and MIN/MAX read 132 rows in 3.8 ms, planned on
-- idx_books_status_created_at and idx_books_status plus a read of each books
-- row. In books, content_md (about 84 KB per row) sits between status and
-- created_at, so reading created_at or slug from the row walks the chapter
-- text. With slug in the index both queries never touch the row. The public
-- listing (getBooks) still reads the index in created_at order without a temp
-- sort (SQLite scans it backwards for ORDER BY created_at DESC).
-- The new index starts with the columns of idx_books_status_created_at (0009)
-- and idx_books_status (0001), so both are dropped.
-- Owner decision 2026-12-20: approved the D1 recommendation and dropping both
-- old indexes.
-- Revert:
--   DROP INDEX IF EXISTS idx_books_status_created_at_slug;
--   CREATE INDEX IF NOT EXISTS idx_books_status ON books(status);
--   CREATE INDEX IF NOT EXISTS idx_books_status_created_at ON books(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_books_status_created_at_slug ON books(status, created_at, slug);
DROP INDEX IF EXISTS idx_books_status_created_at;
DROP INDEX IF EXISTS idx_books_status;
