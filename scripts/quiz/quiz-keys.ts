// The questions with their answers, for the functions only (functions/lib/quiz-bank.ts).
// The middleware answers 404 for /quiz-keys/ (isQuizKeyPath in functions/lib/gating.ts).
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { QuizBank } from "../../functions/lib/quiz-bank";
import type { QuizData } from "./inject-quiz";

function versionOf(questions: unknown): string {
  return createHash("sha256").update(JSON.stringify(questions)).digest("hex").slice(0, 12);
}

/** Rewrites <outputDir>/quiz-keys/ with one <slug>.json per book that has a quiz. */
export function writeQuizKeys(outputDir: string, quizData: Map<string, QuizData>): void {
  const dir = join(outputDir, "quiz-keys");
  rmSync(dir, { recursive: true, force: true });
  if (quizData.size === 0) return;
  mkdirSync(dir, { recursive: true });
  for (const [slug, data] of quizData) {
    const bank: QuizBank = { book: slug, chapters: {} };
    for (const [key, chapterQuestions] of Object.entries(data.chapters)) {
      // evidence_quote and difficulty are for the quote test only.
      const questions = chapterQuestions.map(({ question, options, answer_index, explanation }) => ({
        question,
        options,
        answer_index,
        explanation,
      }));
      bank.chapters[key] = { version: versionOf(questions), questions };
    }
    writeFileSync(join(dir, `${slug}.json`), JSON.stringify(bank));
  }
}
