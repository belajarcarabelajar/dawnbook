// Quiz block for chapter pages (plan docs/code-plan/plans/2026-12-09-dawnbook-quiz.md, Contracts).
// The block lives in the chapter HTML so it is gated exactly like the chapter.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface QuizQuestion {
  question: string;
  options: string[];
  answer_index: number;
  explanation: string;
  evidence_quote?: string;
  difficulty?: string;
}

export interface QuizData {
  book: string;
  chapters: Record<string, QuizQuestion[]>;
}

const BLOCK_MARKER = 'class="dawnbook-kuis"';
const CARD_MARKER = 'class="dawnbook-sumber-google"';

/** data/quiz/<slug>.json files keyed by slug; a missing directory means no quizzes. */
export function loadQuizData(dir = "data/quiz"): Map<string, QuizData> {
  const map = new Map<string, QuizData>();
  if (!existsSync(dir)) return map;
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith(".json")) continue;
    const slug = name.slice(0, -".json".length);
    const data = JSON.parse(readFileSync(join(dir, name), "utf-8")) as QuizData;
    if (data.book !== slug) throw new Error(`${join(dir, name)}: "book" is "${data.book}", expected "${slug}"`);
    map.set(slug, data);
  }
  return map;
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function quizBlockHtml(book: string, key: string, questions: QuizQuestion[]): string {
  // evidence_quote and difficulty are for the quote test only; readers get the four fields below.
  const data = {
    book,
    key,
    questions: questions.map(({ question, options, answer_index, explanation }) => ({ question, options, answer_index, explanation })),
  };
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    `<section ${BLOCK_MARKER} data-kuis-key="${escapeAttr(key)}" data-kuis-book="${escapeAttr(book)}" aria-label="Kuis bab"></section>` +
    `<script type="application/json" class="dawnbook-kuis-data">${json}</script>`
  );
}

/** Inserts the block before the preferred-source card, else before </main>; a page that has one is returned unchanged. */
export function injectQuizBlock(html: string, block: string): string {
  if (html.includes(BLOCK_MARKER)) return html;
  const cardAt = html.indexOf(CARD_MARKER);
  if (cardAt !== -1) {
    const tagStart = html.lastIndexOf("<", cardAt);
    return html.slice(0, tagStart) + block + html.slice(tagStart);
  }
  const mainEnd = html.indexOf("</main>");
  if (mainEnd === -1) throw new Error("expected </main> for the quiz block");
  return html.slice(0, mainEnd) + block + html.slice(mainEnd);
}
