/**
 * functions/api/quiz.ts
 *
 * Cloudflare Pages Function handling chapter quiz scores:
 *   GET  /api/quiz[?bookSlug=...]: list the user's scores, optionally for one book
 *   POST /api/quiz: save a score (latest always, best only when higher)
 */

import type { PagesFunction } from "../lib/pages-function";
import { Env, verifySession } from "../lib/auth";
import { enforceRateLimit } from "../lib/rate-limit";
import { isJsonRequest } from "../lib/json-request";

const SLUG_RE = /^[a-z0-9-]{1,100}$/;
// A quiz key is one chapter file directly under content/ (spec 2026-12-09): no sub-folder, no "..".
const CHAPTER_FILE_RE = /^[A-Za-z0-9_-]+\.html$/;
const MAX_PATH_LENGTH = 1000;
const MAX_TOTAL = 50;

interface QuizScoreRow {
  book_slug: string;
  chapter_path: string;
  latest_score: number;
  best_score: number;
  total: number;
  updated_at: string;
}

interface QuizPayload {
  bookSlug?: unknown;
  chapterPath?: unknown;
  score?: unknown;
  total?: unknown;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function errorResponse(message: string, status: number): Response {
  return jsonResponse({ error: message }, status);
}

async function handleGetQuiz(env: Env, request: Request): Promise<Response> {
  const session = await verifySession(request, env);
  if (!session || !session.sub) {
    return errorResponse("Unauthorized", 401);
  }

  const bookSlug = new URL(request.url).searchParams.get("bookSlug");
  const columns = "book_slug, chapter_path, latest_score, best_score, total, updated_at";

  const results = bookSlug
    ? await env.DB.prepare(
        `SELECT ${columns} FROM quiz_scores WHERE user_id = ?1 AND book_slug = ?2 ORDER BY chapter_path`,
      )
        .bind(session.sub, bookSlug)
        .all<QuizScoreRow>()
    : await env.DB.prepare(
        `SELECT ${columns} FROM quiz_scores WHERE user_id = ?1 ORDER BY book_slug, chapter_path`,
      )
        .bind(session.sub)
        .all<QuizScoreRow>();

  return jsonResponse({ scores: results.results ?? [] });
}

async function handlePostQuiz(env: Env, request: Request): Promise<Response> {
  const session = await verifySession(request, env);
  if (!session || !session.sub) {
    return errorResponse("Unauthorized", 401);
  }

  const rateLimited = await enforceRateLimit(env, request, {
    route: "quiz",
    limit: 120,
    windowSeconds: 600,
    userKey: session.sub,
  });
  if (rateLimited) return rateLimited;

  if (!isJsonRequest(request)) {
    return errorResponse("Content-Type must be application/json", 415);
  }

  let payload: QuizPayload;
  try {
    payload = (await request.json()) as QuizPayload;
  } catch {
    return errorResponse("Invalid JSON body", 400);
  }
  if (!payload || typeof payload !== "object") {
    return errorResponse("Invalid JSON body", 400);
  }

  const { bookSlug, chapterPath, score, total } = payload;

  // typeof first: RegExp.test coerces a number like 123 to "123" and passes it.
  if (typeof bookSlug !== "string" || !SLUG_RE.test(bookSlug)) {
    return errorResponse("Invalid bookSlug format or length", 400);
  }

  if (
    typeof chapterPath !== "string" ||
    chapterPath.length > MAX_PATH_LENGTH ||
    !chapterPath.startsWith(`/books/${bookSlug}/content/`) ||
    !CHAPTER_FILE_RE.test(chapterPath.slice(`/books/${bookSlug}/content/`.length))
  ) {
    return errorResponse("Invalid chapterPath format or length", 400);
  }

  if (typeof total !== "number" || !Number.isInteger(total) || total < 1 || total > MAX_TOTAL) {
    return errorResponse("Invalid total", 400);
  }

  if (typeof score !== "number" || !Number.isInteger(score) || score < 0 || score > total) {
    return errorResponse("Invalid score", 400);
  }

  const now = new Date().toISOString();

  const row = await env.DB.prepare(
    `INSERT INTO quiz_scores (user_id, book_slug, chapter_path, latest_score, best_score, total, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?4, ?5, ?6)
     ON CONFLICT(user_id, book_slug, chapter_path) DO UPDATE SET
       latest_score = excluded.latest_score,
       best_score = MAX(quiz_scores.best_score, excluded.best_score),
       total = excluded.total,
       updated_at = excluded.updated_at
     RETURNING latest_score, best_score, total`,
  )
    .bind(session.sub, bookSlug, chapterPath, score, total, now)
    .first<{ latest_score: number; best_score: number; total: number }>();

  if (!row) {
    console.error("DB write failed for quiz_scores");
    return errorResponse("Database write failed", 500);
  }

  return jsonResponse({
    latest_score: row.latest_score,
    best_score: row.best_score,
    total: row.total,
  });
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  try {
    switch (request.method) {
      case "GET":
        return await handleGetQuiz(env, request);
      case "POST":
        return await handlePostQuiz(env, request);

      default:
        return errorResponse("Method not allowed", 405);
    }
  } catch (err) {
    console.error("API error:", err);
    return errorResponse("Internal server error", 500);
  }
};
