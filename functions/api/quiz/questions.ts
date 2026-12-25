/**
 * functions/api/quiz/questions.ts
 *
 * GET /api/quiz/questions?bookSlug=...&chapterPath=...
 *
 * The questions of one chapter for a signed-in reader, with the reader's saved
 * score. The answers and explanations come only from POST /api/quiz.
 */

import type { PagesFunction } from "../../lib/pages-function";
import { type Env, verifySession } from "../../lib/auth";
import { errorResponse, jsonResponse } from "../../lib/json-response";
import { isBookSlug, isChapterPath, loadChapterQuiz } from "../../lib/quiz-bank";
import { getChapterScore } from "../../lib/quiz-scores";
import type { AssetsEnv } from "../../lib/static-assets";

export const onRequest: PagesFunction<Env & AssetsEnv> = async ({ request, env }) => {
  try {
    if (request.method !== "GET") return errorResponse("Method not allowed", 405);

    const session = await verifySession(request, env);
    if (!session || !session.sub) return errorResponse("Unauthorized", 401);

    const params = new URL(request.url).searchParams;
    const bookSlug = params.get("bookSlug");
    const chapterPath = params.get("chapterPath");
    if (!isBookSlug(bookSlug)) return errorResponse("Invalid bookSlug format or length", 400);
    if (!isChapterPath(chapterPath, bookSlug)) return errorResponse("Invalid chapterPath format or length", 400);

    const quiz = await loadChapterQuiz(env, request, bookSlug, chapterPath);
    if (!quiz) return errorResponse("No quiz for this chapter", 404);

    return jsonResponse({
      version: quiz.version,
      questions: quiz.questions.map(({ question, options }) => ({ question, options })),
      saved: await getChapterScore(env.DB, session.sub, bookSlug, chapterPath),
    });
  } catch (err) {
    console.error("API error:", err);
    return errorResponse("Internal server error", 500);
  }
};
