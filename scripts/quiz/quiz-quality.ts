// Quality rules for one chapter quiz, shared by tests/books/quiz-quality.test.ts and the authoring loop.
// They catch tells and house-style slips; whether a question teaches is judged by a blind second reader.
import type { QuizQuestion } from "./inject-quiz";

export type RatedQuestion = QuizQuestion & { difficulty: string };

const QUESTIONS_PER_CHAPTER = 10;
const MAX_LONGEST_CORRECT = 4;
const MAX_PER_DIFFICULTY: Record<string, number> = { mudah: 2, sedang: QUESTIONS_PER_CHAPTER, sulit: 3 };

/** Checked against the question, the options and the explanation. */
const BANNED_TEXT: [RegExp, string][] = [
  [/[$`\\]|\*\*|<\/?[a-z]/i, "markup or math source"],
  [/\bAnda\b/, "says Anda"],
  [/\u2014/, "em dash"],
  [/\p{Extended_Pictographic}/u, "emoji"],
  [/\bbukan\b[^.!?]*\b(tetapi|tapi|melainkan|namun)\b|,\s+bukan\b(?!\s*\?)/i, "contrast framing"],
];
const CATCH_ALL = /\b(semua|kedua|ketiga|tidak ada|bukan salah satu)\b.*\b(jawaban|pilihan|opsi|benar|salah|di atas)\b/i;

const fold = (text: string): string => text.replace(/\s+/g, " ").trim().toLowerCase();

/** A chapter file that only lists references, so it carries no quiz. */
export function isReferenceChapter(fileName: string): boolean {
  return /^\d+_(referensi|daftar-pustaka)\b/.test(fileName);
}

/** Every broken rule of one chapter quiz, in words; an empty list means it passes. */
export function chapterProblems(questions: RatedQuestion[]): string[] {
  const problems: string[] = [];
  if (questions.length !== QUESTIONS_PER_CHAPTER) problems.push(`${questions.length} questions, expected ${QUESTIONS_PER_CHAPTER}`);

  const positions = [0, 0, 0, 0];
  const difficulties = new Map<string, number>();
  const seen = new Set<string>();
  let longestCorrect = 0;

  questions.forEach((q, i) => {
    const report = (problem: string) => problems.push(`#${i + 1}: ${problem}`);
    const wrongLengths = q.options.filter((_, j) => j !== q.answer_index).map((o) => o.length);
    const correctLength = q.options[q.answer_index]?.length ?? 0;
    const longestWrong = Math.max(...wrongLengths);

    positions[q.answer_index]++;
    difficulties.set(q.difficulty, (difficulties.get(q.difficulty) ?? 0) + 1);
    if (correctLength > longestWrong) longestCorrect++;

    if (seen.has(fold(q.question))) report("repeats an earlier question");
    seen.add(fold(q.question));
    if (new Set(q.options.map(fold)).size !== q.options.length) report("repeats an option");
    if (correctLength > longestWrong * 1.3 + 4) report("correct option is much longer than the others");
    if (q.options.some((o) => CATCH_ALL.test(o))) report("catch-all option");
    // The quiz script adds its own full stop after the answer text.
    if (q.options.some((o) => /\.\s*$/.test(o))) report("option ends with a full stop");
    if (q.options.some((o) => o.length > 130)) report("option longer than 130 characters");
    if (q.question.length > 320) report(`question has ${q.question.length} characters, at most 320`);
    if (q.explanation.length < 60 || q.explanation.length > 420) report(`explanation has ${q.explanation.length} characters, expected 60 to 420`);
    if (!(q.difficulty in MAX_PER_DIFFICULTY)) report(`unknown difficulty ${q.difficulty}`);

    const text = [q.question, ...q.options, q.explanation].join("\n");
    for (const [pattern, label] of BANNED_TEXT) if (pattern.test(text)) report(label);
  });

  positions.forEach((count, position) => {
    if (count === 0 || count > 4) problems.push(`answer position ${position} is used ${count} times`);
  });
  if (longestCorrect > MAX_LONGEST_CORRECT) problems.push(`correct option is the longest in ${longestCorrect} questions, at most ${MAX_LONGEST_CORRECT}`);
  for (const [difficulty, count] of difficulties) {
    const max = MAX_PER_DIFFICULTY[difficulty];
    if (max !== undefined && count > max) problems.push(`${count} questions are ${difficulty}, at most ${max}`);
  }
  return problems;
}
