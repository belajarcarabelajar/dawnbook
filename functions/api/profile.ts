/**
 * functions/api/profile.ts
 *
 * GET /api/profile: the signed-in reader's points, reading and quizzes.
 */

import type { PagesFunction } from "../lib/pages-function";
import { type Env, verifySession } from "../lib/auth";
import { getUserById } from "../lib/db";
import { errorResponse, jsonResponse } from "../lib/json-response";
import { readerPoints } from "../lib/points";

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  try {
    if (request.method !== "GET") return errorResponse("Method not allowed", 405);
    const session = await verifySession(request, env);
    if (!session || !session.sub) return errorResponse("Unauthorized", 401);

    const [user, points] = await Promise.all([getUserById(env.DB, session.sub), readerPoints(env.DB, session.sub)]);
    return jsonResponse({ name: user?.name ?? null, picture: user?.picture ?? null, ...points });
  } catch (err) {
    console.error("API error:", err);
    return errorResponse("Internal server error", 500);
  }
};
