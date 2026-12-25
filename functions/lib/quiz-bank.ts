/**
 * functions/lib/quiz-bank.ts
 *
 * The questions and answer keys of the chapter quizzes. The build writes them
 * to output/quiz-keys/<slug>.json (scripts/quiz/quiz-keys.ts). The middleware
 * refuses that path to every visitor (isQuizKeyPath in lib/gating.ts), so only
 * these functions read it, through the static asset binding.
 */

import { loadPremiumRegistry } from "./premium";
import type { AssetsEnv } from "./static-assets";
import { readStaticJson } from "./static-assets";

export interface QuizBankQuestion {
  question: string;
  options: string[];
  answer_index: number;
  explanation: string;
}

export interface ChapterQuiz {
  /** Changes whenever a question of the chapter changes. */
  version: string;
  questions: QuizBankQuestion[];
}

export interface QuizBank {
  book: string;
  chapters: Record<string, ChapterQuiz>;
}

const SLUG_RE = /^[a-z0-9-]{1,100}$/;
// A quiz key is one chapter file directly under content/ (spec 2026-12-09): no sub-folder, no "..".
const CHAPTER_FILE_RE = /^[A-Za-z0-9_-]+\.html$/;
const MAX_PATH_LENGTH = 1000;

// typeof first: RegExp.test coerces a number like 123 to "123" and passes it.
export function isBookSlug(value: unknown): value is string {
  return typeof value === "string" && SLUG_RE.test(value);
}

export function isChapterPath(value: unknown, bookSlug: string): value is string {
  const prefix = `/books/${bookSlug}/content/`;
  return (
    typeof value === "string" &&
    value.length <= MAX_PATH_LENGTH &&
    value.startsWith(prefix) &&
    CHAPTER_FILE_RE.test(value.slice(prefix.length))
  );
}

/** The quiz of one chapter, or null when it has none. Premium books have no quiz here. */
export async function loadChapterQuiz(
  env: AssetsEnv,
  request: Request,
  bookSlug: string,
  chapterPath: string,
): Promise<ChapterQuiz | null> {
  if (Object.hasOwn(loadPremiumRegistry(), bookSlug)) return null;
  const bank = await readStaticJson<QuizBank>(env, request, `/quiz-keys/${bookSlug}.json`);
  const key = chapterPath.slice(`/books/${bookSlug}/`.length);
  return bank && Object.hasOwn(bank.chapters, key) ? bank.chapters[key] : null;
}
