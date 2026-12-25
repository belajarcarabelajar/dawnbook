/**
 * functions/api/admin/readers.ts
 *
 * GET /api/admin/readers[?from=YYYY-MM-DD&to=YYYY-MM-DD]
 *
 * The most active readers, admin only: the answer holds names and email
 * addresses. Both dates are inclusive days in Jakarta time.
 */

import type { PagesFunction } from "../../lib/pages-function";
import { type Env, verifySession } from "../../lib/auth";
import { errorResponse, jsonResponse } from "../../lib/json-response";
import { activeReaders, jakartaPeriod } from "../../lib/points";

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  try {
    if (request.method !== "GET") return errorResponse("Method not allowed", 405);
    const session = await verifySession(request, env);
    if (!session) return errorResponse("Unauthorized", 401);
    if (session.role !== "admin") return errorResponse("Forbidden", 403);

    const params = new URL(request.url).searchParams;
    const period = jakartaPeriod(params.get("from"), params.get("to"));
    if (!period) return errorResponse("Invalid period", 400);
    return jsonResponse({ readers: await activeReaders(env.DB, period) });
  } catch (err) {
    console.error("API error:", err);
    return errorResponse("Internal server error", 500);
  }
};
