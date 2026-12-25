import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chapterProblems, isReferenceChapter, type RatedQuestion } from "../../scripts/quiz/quiz-quality";

// Quality rules for the quizzes added in batches (plan docs/code-plan/plans/2026-12-26-kuis-60-buku.md).
// The quote check for every quiz file lives in quiz-data.test.ts.

const ROOT = join(import.meta.dir, "../..");
const QUIZ_DIR = process.env.DAWNBOOK_QUIZ_DIR ?? join(ROOT, "data/quiz");

// Written before these rules existed.
const PILOT_BOOKS = new Set([
  "fungsi-manajemen-poac",
  "human-capital-theory",
  "mekanisme-koping-dan-manajemen-stres",
  "relief-karmawibhangga-dan-hukum-sebab-akibat",
]);

const TOPICS = ["awan", "hujan", "sungai", "danau", "laut", "salju", "embun", "kabut", "angin", "badai"];

/** Ten questions that satisfy every rule. */
function goodChapter(): RatedQuestion[] {
  return TOPICS.map((topic, i) => ({
    question: `Apa akibat paling masuk akal ketika ${topic} berubah lebih cepat dari biasanya?`,
    options: ["Air bergerak lebih cepat", "Suhu turun lebih lambat", "Uap naik lebih tinggi", "Tanah kering lebih awal"],
    answer_index: i % 4,
    explanation: `Perubahan pada ${topic} mendorong bagian lain ikut menyesuaikan, dan urutannya dijelaskan di bab ini.`,
    difficulty: "sedang",
  }));
}

function broken(change: (questions: RatedQuestion[]) => void): string {
  const questions = goodChapter();
  change(questions);
  return chapterProblems(questions).join("\n");
}

describe("chapterProblems", () => {
  test("accepts a chapter that follows every rule", () => {
    expect(chapterProblems(goodChapter())).toEqual([]);
  });

  test("asks for ten questions", () => {
    expect(broken((q) => q.pop())).toContain("9 questions, expected 10");
  });

  test("rejects a repeated question and a repeated option", () => {
    expect(broken((q) => { q[1].question = q[0].question; })).toContain("#2: repeats an earlier question");
    expect(broken((q) => { q[0].options[1] = q[0].options[0]; })).toContain("#1: repeats an option");
  });

  test("rejects answers that cluster on one position", () => {
    expect(broken((q) => q.forEach((x) => { x.answer_index = 1; }))).toContain("answer position 1 is used 10 times");
  });

  test("rejects a correct option that stands out by its length", () => {
    expect(broken((q) => { q[0].options[0] = "Air bergerak jauh lebih cepat karena volumenya bertambah besar"; }))
      .toContain("#1: correct option is much longer than the others");
    expect(broken((q) => q.slice(0, 3).forEach((x) => { x.options[x.answer_index] += " lagi"; })))
      .toContain("correct option is the longest in 5 questions");
  });

  test("rejects catch-all options and a full stop at the end of an option", () => {
    expect(broken((q) => { q[0].options[3] = "Semua jawaban benar"; })).toContain("#1: catch-all option");
    expect(broken((q) => { q[0].options[3] = "Tanah kering lebih awal."; })).toContain("#1: option ends with a full stop");
  });

  test("rejects markup, math source and copy the house style bans", () => {
    expect(broken((q) => { q[0].question = "Berapa nilai $C_L$ pada sudut ini menurut bab?"; })).toContain("#1: markup or math source");
    expect(broken((q) => { q[0].explanation = q[0].explanation.replace("bab ini", "**bab ini**"); })).toContain("#1: markup or math source");
    expect(broken((q) => { q[0].explanation += " Anda bisa melihatnya."; })).toContain("#1: says Anda");
    expect(broken((q) => { q[0].explanation += " Hujan \u2014 bukan awan."; })).toContain("#1: em dash");
    expect(broken((q) => { q[0].explanation += " Itu bukan hujan, melainkan embun."; })).toContain("#1: contrast framing");
  });

  test("keeps the chapter at medium difficulty", () => {
    expect(broken((q) => q.slice(0, 3).forEach((x) => { x.difficulty = "mudah"; }))).toContain("3 questions are mudah, at most 2");
    expect(broken((q) => q.slice(0, 4).forEach((x) => { x.difficulty = "sulit"; }))).toContain("4 questions are sulit, at most 3");
    expect(broken((q) => { q[0].difficulty = "gampang"; })).toContain("#1: unknown difficulty");
  });

  test("rejects an explanation too short to teach and text too long for a phone", () => {
    expect(broken((q) => { q[0].explanation = "Karena begitu."; })).toContain("#1: explanation has 14 characters");
    expect(broken((q) => { q[0].options = q[0].options.map((o) => o + " x".repeat(70)); })).toContain("#1: option longer than 130 characters");
  });
});

describe("isReferenceChapter", () => {
  test("only a chapter that is a reference list counts", () => {
    expect(isReferenceChapter("14_referensi.md")).toBe(true);
    expect(isReferenceChapter("12_referensi-dan-daftar-pustaka-akademik.md")).toBe(true);
    expect(isReferenceChapter("15_kesimpulan-saran-dan-referensi-ilmiah.md")).toBe(false);
    expect(isReferenceChapter("11_filosofi-organisasi-analogi-perpustakaan-kota.md")).toBe(false);
  });
});

describe("batch quiz data", () => {
  const slugs = readdirSync(QUIZ_DIR)
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.slice(0, -".json".length))
    .filter((slug) => !PILOT_BOOKS.has(slug))
    .sort();

  test("there is at least one batch book", () => {
    expect(slugs.length).toBeGreaterThan(0);
  });

  for (const slug of slugs) {
    const chapters = JSON.parse(readFileSync(join(QUIZ_DIR, `${slug}.json`), "utf8")).chapters as Record<string, RatedQuestion[]>;

    test(`${slug}: every chapter except the reference list has a quiz`, () => {
      const expected = readdirSync(join(ROOT, "books", slug, "src/content"))
        .filter((name) => name.endsWith(".md") && !isReferenceChapter(name))
        .sort()
        .map((name) => `content/${name.slice(0, -".md".length)}.html`);
      expect(Object.keys(chapters)).toEqual(expected);
    });

    test(`${slug}: every chapter quiz follows the quality rules`, () => {
      const problems = Object.entries(chapters).flatMap(([key, questions]) => chapterProblems(questions).map((p) => `${key} ${p}`));
      expect(problems).toEqual([]);
    });
  }
});
