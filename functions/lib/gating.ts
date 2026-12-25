/**
 * functions/lib/gating.ts
 *
 * Centralised gating policy for Dawnbook content.
 *
 * Terminology:
 *   "public preview" = pages accessible without authentication
 *   "gated content"  = pages that require an authenticated D1 session
 *
 * Policy:
 *   - Hub pages (/, /about, /contribute) are always public.
 *   - Admin SPA (/admin/*) is always public at the edge (the admin UI gates it via /api/auth/me).
 *   - All static assets (CSS, JS, fonts, images, manifest, _redirects, _headers) are public,
 *     except a book's mdBook search index (/books/<slug>/searchindex*), which is gated.
 *   - Sign-in pages (/sign-in*, /sign-up*) are public.
 *   - API routes (/api/*) are public at the edge (individual handlers enforce their own auth).
 *   - Book index/root (/books/<slug>/ and /books/<slug>/index.html) is public preview.
 *   - The first chapter of each book is public preview.
 *   - All other book pages are gated content.
 *
 * mdBook generates HTML filenames from SUMMARY.md entries. The first chapter
 * listed in SUMMARY.md becomes both the index.html and a numbered HTML file
 * (e.g. "01 - ...html"). We use a prefix-based matcher: any filename under
 * /books/<slug>/ whose decoded basename starts with "01" is public preview.
 */

/**
 * The public-preview boundary. Chapters at or before this prefix are public.
 * mdBook uses zero-padded numeric prefixes ("01 - ...", "02 - ...").
 */
export const PUBLIC_PREVIEW_CHAPTER = "chapter_1";

/** Static asset extensions that are always public. */
const PUBLIC_ASSET_EXTENSIONS = new Set([
  ".css",
  ".js",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".otf",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".svg",
  ".ico",
  ".webp",
  ".avif",
  ".mp4",
  ".webm",
  ".json",
  ".xml",
  ".txt",
  ".map",
]);

/** Exact public paths (case-sensitive). */
const PUBLIC_EXACT_PATHS = new Set([
  "/",
  "/index.html",
  "/about.html",
  "/contribute.html",
  "/manifest.json",
  "/_redirects",
  "/_headers",
  "/sign-in",
  "/sign-in/",
  "/sign-up",
  "/sign-up/",
  "/favicon.ico",
  "/favicon.svg",
  "/.nojekyll",
  "/donate",
  "/donate.html",
  "/appreciation",
  "/appreciation.html",
  "/statistics",
  "/statistics.html",
  "/dmca",
  "/dmca.html",
]);

/** Prefix-based public paths. */
const PUBLIC_PATH_PREFIXES = ["/api/", "/sign-in", "/sign-up"];

/**
 * Canonicalises an already decoded pathname: a backslash becomes "/" and runs
 * of "/" collapse into one. The static layer serves "/books/x//page" as the
 * same file as "/books/x/page", and a backslash may be read as a separator
 * further down, so every rule must see this form or such a path slips past
 * the book rules.
 */
export function canonicalPath(decoded: string): string {
  return decoded.replace(/\\/g, "/").replace(/\/{2,}/g, "/");
}

/**
 * True when a path still holds a percent escape after the one decode
 * ("%2573" became "%73"). No real asset name has one, so callers fail closed
 * instead of decoding again.
 */
export function hasEncodedEscape(decoded: string): boolean {
  return /%[0-9a-f]{2}/i.test(decoded);
}

/**
 * True when a path climbs with "." or ".." once its dots, slashes, backslashes
 * and percent signs are decoded, also when another part of it is malformed.
 * The static layer resolves such a path to another file than the one the rules
 * here see. A browser resolves plain dot segments before it sends a request.
 */
export function hasDotSegment(pathname: string): boolean {
  let path = pathname;
  let before: string;
  do {
    before = path;
    path = path.replace(/%(2e|2f|5c|25)/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  } while (path !== before);
  return canonicalPath(path).split("/").some((segment) => segment === "." || segment === "..");
}

/**
 * True for the quiz answer keys (scripts/quiz/quiz-keys.ts), which no visitor
 * may open, signed in or not. Every escape is decoded and case is ignored, so
 * another spelling of the folder is refused as well.
 */
export function isQuizKeyPath(pathname: string): boolean {
  let path = pathname;
  let before: string;
  do {
    before = path;
    path = path.replace(/%([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  } while (path !== before);
  return /^\/quiz-keys(\/|$)/i.test(canonicalPath(path));
}

/**
 * Determines whether a pathname is public (no auth required at edge).
 *
 * All content pages, book chapters, static assets, and public routes are public at the edge
 * so search engines (Googlebot, Bingbot, etc.) can crawl and index 100% of book content without 302 redirects.
 * Only /admin/* routes require authentication.
 *
 * @param pathname - The URL pathname, e.g. "/books/piaget/02%20-%20Konsep.html"
 * @returns true if the path should be served without edge-level auth redirection
 */
export function isPublicPath(pathname: string): boolean {
  const decoded = canonicalPath(decodeURIComponent(pathname));
  if (hasEncodedEscape(decoded)) return false;
  // A decoded "%2F..%2F" climbs out of a free chapter into a gated one while
  // the prefix rules below still see "01".
  if (decoded.split("/").some((segment) => segment === "." || segment === "..")) {
    return false;
  }

  // 1. Admin SPA routes are gated
  if (decoded === "/admin" || decoded.startsWith("/admin/")) {
    return false;
  }

  // 2. Exact public paths
  if (PUBLIC_EXACT_PATHS.has(decoded)) {
    return true;
  }

  // 3. Prefix-based public paths
  for (const prefix of PUBLIC_PATH_PREFIXES) {
    if (decoded.startsWith(prefix)) return true;
  }

  // 4. The mdBook search index holds the full text of every chapter, so it
  // must be checked before the extension rule would make it a public .js/.json.
  if (/^\/books\/[^\/]+\/searchindex/i.test(decoded)) {
    return false;
  }

  // 5. Static assets (by extension)
  const dotIdx = decoded.lastIndexOf(".");
  if (dotIdx !== -1) {
    const ext = decoded.slice(dotIdx).toLowerCase();
    if (PUBLIC_ASSET_EXTENSIONS.has(ext)) {
      return true;
    }
  }

  // 6. Book routes (/books/<slug>/...)
  const bookMatch = decoded.match(/^\/books\/([^\/]+)\/(.*)$/);
  if (bookMatch) {
    let page = bookMatch[2];
    if (page.startsWith("content/")) {
      page = page.slice("content/".length);
    }
    // Book root, index.html, or toc.html are public preview
    if (page === "" || page === "index.html" || page === "toc.html") {
      return true;
    }
    // Chapter 1 is the public preview: "01" or "chapter_1" with no digit after
    // it, so chapter_10 and 010_x stay gated.
    if (/^(01|chapter_1)(?!\d)/.test(page)) {
      return true;
    }
    // All other chapters require authentication at edge
    return false;
  }

  return true;
}

/**
 * AI training and answer crawlers. A verified one still gets no bypass on
 * gated chapters: being a real OpenAI or Anthropic IP proves who is asking,
 * not that the book may leave the paywall.
 */
const AI_CRAWLER_PATTERN =
  /GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-Web|Claude-User|anthropic-ai|PerplexityBot|Perplexity-User|CCBot|Bytespider|Applebot-Extended|meta-externalagent|Amazonbot/i;

export function isAiCrawler(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return AI_CRAWLER_PATTERN.test(userAgent);
}

/**
 * Detects whether a request originates from a known Search Engine Crawler or AI Bot.
 */
export function isSearchEngineBot(userAgent: string | null): boolean {
  if (!userAgent) return false;
  const botPattern =
    /Googlebot|Google-InspectionTool|Google-Extended|Storebot-Google|Bingbot|BingPreview|msnbot|YandexBot|Baiduspider|DuckDuckBot|GPTBot|ChatGPT-User|PerplexityBot|ClaudeBot|Claude-Web|Anthropic|Bytespider|CCBot|Amazonbot|Applebot|facebookexternalhit|Twitterbot|LinkedInBot/i;
  return botPattern.test(userAgent);
}
