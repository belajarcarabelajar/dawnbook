/**
 * functions/api/quiz.ts
 *
 * Chapter quizzes of a signed-in reader:
 *   GET  /api/quiz[?bookSlug=...]: list the reader's scores, optionally for one book
 *   POST /api/quiz: grade the answers of one chapter, save the score and its points, return the key
 *
 * The browser sends the picked options, never a score, so a score cannot be made up.
 */

import type { PagesFunction } from "../lib/pages-function";
import { type Env, verifySession } from "../lib/auth";
import { isJsonRequest } from "../lib/json-request";
import { errorResponse, jsonResponse } from "../lib/json-response";
import { isBookSlug, isChapterPath, loadChapterQuiz, type QuizBankQuestion } from "../lib/quiz-bank";
import { awardQuiz, awardSavedScore } from "../lib/points";
import { listScores, saveAttempt, type SavedScore } from "../lib/quiz-scores";
import { enforceRateLimit } from "../lib/rate-limit";
import type { AssetsEnv } from "../lib/static-assets";

type QuizEnv = Env & AssetsEnv;

interface QuizPayload {
  bookSlug?: unknown;
  chapterPath?: unknown;
  version?: unknown;
  answers?: unknown;
}

/** One picked option per question, null for a question left open; at least one is picked. */
function areAnswers(value: unknown, questions: QuizBankQuestion[]): value is (number | null)[] {
  return (
    Array.isArray(value) &&
    value.length === questions.length &&
    value.some((answer) => answer !== null) &&
    value.every(
      (answer, i) =>
        answer === null || (Number.isInteger(answer) && answer >= 0 && answer < questions[i].options.length),
    )
  );
}

async function handleGetQuiz(env: QuizEnv, request: Request): Promise<Response> {
  const session = await verifySession(request, env);
  if (!session || !session.sub) return errorResponse("Unauthorized", 401);

  const bookSlug = new URL(request.url).searchParams.get("bookSlug");
  return jsonResponse({ scores: await listScores(env.DB, session.sub, bookSlug) });
}

async function handlePostQuiz(env: QuizEnv, request: Request): Promise<Response> {
  const session = await verifySession(request, env);
  if (!session || !session.sub) return errorResponse("Unauthorized", 401);

  const rateLimited = await enforceRateLimit(env, request, {
    route: "quiz",
    limit: 120,
    windowSeconds: 600,
    userKey: session.sub,
  });
  if (rateLimited) return rateLimited;

  if (!isJsonRequest(request)) return errorResponse("Content-Type must be application/json", 415);

  let payload: QuizPayload;
  try {
    payload = (await request.json()) as QuizPayload;
  } catch {
    return errorResponse("Invalid JSON body", 400);
  }
  if (!payload || typeof payload !== "object") return errorResponse("Invalid JSON body", 400);

  const { bookSlug, chapterPath, version, answers } = payload;
  if (!isBookSlug(bookSlug)) return errorResponse("Invalid bookSlug format or length", 400);
  if (!isChapterPath(chapterPath, bookSlug)) return errorResponse("Invalid chapterPath format or length", 400);
  if (typeof version !== "string") return errorResponse("Invalid version", 400);

  const quiz = await loadChapterQuiz(env, request, bookSlug, chapterPath);
  if (!quiz) return errorResponse("No quiz for this chapter", 404);
  if (version !== quiz.version) return errorResponse("The questions have changed", 409);
  if (!areAnswers(answers, quiz.questions)) return errorResponse("Invalid answers", 400);

  const results = quiz.questions.map(({ answer_index, explanation }, i) => ({
    correct: answers[i] === answer_index,
    answer_index,
    explanation,
  }));
  const score = results.filter((r) => r.correct).length;
  const total = results.length;

  const attempt = {
    userId: session.sub,
    bookSlug,
    chapterPath,
    score,
    total,
    now: new Date().toISOString(),
  };
  // One transaction, in this order: the award compares with the score saved before.
  const [, award, save] = await env.DB.batch<SavedScore | { points: number }>([
    awardSavedScore(env.DB, attempt),
    awardQuiz(env.DB, attempt),
    saveAttempt(env.DB, attempt),
  ]);
  const saved = save.results[0] as SavedScore | undefined;
  if (!saved) {
    console.error("DB write failed for quiz_scores");
    return errorResponse("Database write failed", 500);
  }
  const points_earned = (award.results[0] as { points: number } | undefined)?.points ?? 0;

  return jsonResponse({ score, total, results, saved, points_earned });
}

export const onRequest: PagesFunction<QuizEnv> = async ({ request, env }) => {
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
