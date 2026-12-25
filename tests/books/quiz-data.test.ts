import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Quiz data of the pilot books (spec docs/code-plan/specs/2026-12-09-dawnbook-quiz-design.md).
// Every question must point at a real chapter and quote that chapter, so an edit to a
// chapter that removes the quoted text fails here until the question is checked again.

const ROOT = join(import.meta.dir, "../..");
const QUIZ_DIR = process.env.DAWNBOOK_QUIZ_DIR ?? join(ROOT, "data/quiz");

// Owner, 2026-12-26: ten questions per chapter. A chapter whose text cannot carry ten honest
// questions is listed here with the number it has, never padded.
const QUESTIONS_PER_CHAPTER = 10;
const SHORT_CHAPTERS: Record<string, number> = {
  // A list of 11 works with one or two sentences each.
  "relief-karmawibhangga-dan-hukum-sebab-akibat/content/13_referensi.html": 7,
};

interface Question {
  question: string;
  options: string[];
  answer_index: number;
  explanation: string;
  evidence_quote: string;
  difficulty: string;
}

interface QuizFile {
  book: string;
  chapters: Record<string, Question[]>;
}

/** Same normalisation as the batch check: drop Markdown emphasis and code marks, straighten quotes, fold whitespace and case. */
export function normaliseQuote(text: string): string {
  return text
    .replace(/[*_`]/g, "")
    .replace(/\u2019/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const files = readdirSync(QUIZ_DIR).filter((name) => name.endsWith(".json")).sort();

describe("pilot quiz data", () => {
  test("there is at least one quiz file", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const name of files) {
    const data = JSON.parse(readFileSync(join(QUIZ_DIR, name), "utf8")) as QuizFile;
    const slug = name.slice(0, -".json".length);

    test(`${slug}: every question names a chapter, has four options and quotes its chapter`, () => {
      expect(data.book).toBe(slug);
      const problems: string[] = [];
      for (const [key, questions] of Object.entries(data.chapters)) {
        const match = /^content\/([^/]+)\.html$/.exec(key);
        if (!match) {
          problems.push(`${key}: not a quiz key`);
          continue;
        }
        if (questions.length === 0) {
          problems.push(`${key}: no questions`);
          continue;
        }
        const source = join(ROOT, "books", slug, "src/content", `${match[1]}.md`);
        if (!existsSync(source)) {
          problems.push(`${key}: chapter file missing`);
          continue;
        }
        const chapter = normaliseQuote(readFileSync(source, "utf8"));
        questions.forEach((q, i) => {
          const where = `${key} #${i + 1}`;
          if (!q.question?.trim()) problems.push(`${where}: empty question`);
          if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some((o) => !o?.trim())) problems.push(`${where}: needs four options`);
          if (!Number.isInteger(q.answer_index) || q.answer_index < 0 || q.answer_index > 3) problems.push(`${where}: answer_index out of range`);
          if (!q.explanation?.trim()) problems.push(`${where}: empty explanation`);
          if (!q.evidence_quote?.trim() || !chapter.includes(normaliseQuote(q.evidence_quote))) problems.push(`${where}: quote not found in the chapter`);
        });
      }
      expect(problems).toEqual([]);
    });

    test(`${slug}: every chapter has ${QUESTIONS_PER_CHAPTER} questions, none asked twice`, () => {
      const problems: string[] = [];
      for (const [key, questions] of Object.entries(data.chapters)) {
        const expected = SHORT_CHAPTERS[`${slug}/${key}`] ?? QUESTIONS_PER_CHAPTER;
        if (questions.length !== expected) problems.push(`${key}: ${questions.length} questions, expected ${expected}`);
        const distinct = new Set(questions.map((q) => normaliseQuote(q.question)));
        if (distinct.size !== questions.length) problems.push(`${key}: a question is repeated`);
      }
      expect(problems).toEqual([]);
    });
  }
});
