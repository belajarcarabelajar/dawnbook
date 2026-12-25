import { afterEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { injectQuizBlock, loadQuizData, quizBlockHtml } from "../../scripts/quiz/inject-quiz";
import { writeQuizKeys } from "../../scripts/quiz/quiz-keys";

const BLOCK = 'class="dawnbook-kuis"';
const CARD = 'class="dawnbook-sumber-google"';
const count = (haystack: string, needle: string): number => haystack.split(needle).length - 1;

const question = (n: number) => ({
  question: `Pertanyaan ${n} dengan <b> dan </script> di dalamnya?`,
  options: ["A", "B", "C", "D"],
  answer_index: n % 4,
  explanation: `Penjelasan ${n}.`,
  evidence_quote: `Kutipan bukti ${n}`,
  difficulty: "sedang",
});

const kuisKey = (html: string) => html.match(/data-kuis-key="([^"]*)"/)?.[1];
const kuisCount = (html: string) => html.match(/data-kuis-jumlah="([^"]*)"/)?.[1];

describe("quizBlockHtml", () => {
  test("an empty section with the key, book and number of questions", () => {
    expect(quizBlockHtml("buku", "content/01_a.html", 10)).toBe(
      '<section class="dawnbook-kuis" data-kuis-key="content/01_a.html" data-kuis-book="buku" data-kuis-jumlah="10" aria-label="Kuis bab"></section>',
    );
  });

  test("attribute values are escaped", () => {
    const odd = quizBlockHtml('bu"ku', 'content/01_a"<b>.html', 1);
    expect(odd).toContain('data-kuis-key="content/01_a&quot;&lt;b&gt;.html"');
    expect(odd).toContain('data-kuis-book="bu&quot;ku"');
  });
});

describe("writeQuizKeys", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });
  function write(chapters: Record<string, ReturnType<typeof question>[]>, dir = mkdtempSync(join(tmpdir(), "quiz-keys-"))) {
    dirs.push(dir);
    writeQuizKeys(dir, new Map([["buku", { book: "buku", chapters }]]));
    return { dir, bank: JSON.parse(readFileSync(join(dir, "quiz-keys/buku.json"), "utf8")) };
  }

  test("holds the four public fields and the answer of each question, without quote or difficulty", () => {
    const { bank } = write({ "content/01_a.html": [question(1), question(2)] });
    expect(bank.book).toBe("buku");
    expect(bank.chapters["content/01_a.html"].questions).toEqual(
      [1, 2].map((n) => ({
        question: `Pertanyaan ${n} dengan <b> dan </script> di dalamnya?`,
        options: ["A", "B", "C", "D"],
        answer_index: n % 4,
        explanation: `Penjelasan ${n}.`,
      })),
    );
  });

  test("the version of a chapter changes only when its questions change", () => {
    const one = write({ "content/01_a.html": [question(1)], "content/02_b.html": [question(3)] }).bank.chapters;
    const two = write({ "content/01_a.html": [question(1)], "content/02_b.html": [question(3), question(4)] }).bank.chapters;
    expect(one["content/01_a.html"].version).toMatch(/^[0-9a-f]{12}$/);
    expect(two["content/01_a.html"].version).toBe(one["content/01_a.html"].version);
    expect(two["content/02_b.html"].version).not.toBe(one["content/02_b.html"].version);
  });

  test("a book that lost its quiz leaves no old key file behind", () => {
    const { dir } = write({ "content/01_a.html": [question(1)] });
    writeQuizKeys(dir, new Map());
    expect(existsSync(join(dir, "quiz-keys/buku.json"))).toBe(false);
  });
});

describe("injectQuizBlock", () => {
  const block = quizBlockHtml("buku", "content/01_a.html", 1);
  const card = `<div ${CARD}><p>kartu</p></div>`;

  test("goes right before the preferred-source card when the page has one", () => {
    const out = injectQuizBlock(`<main><p>isi</p>${card}\n</main>`, block);
    expect(count(out, BLOCK)).toBe(1);
    expect(out.indexOf(BLOCK)).toBeGreaterThan(out.indexOf("<p>isi</p>"));
    expect(out.indexOf(BLOCK)).toBeLessThan(out.indexOf(CARD));
    expect(out).toContain(`</section>${card}`);
  });

  test("goes right before </main> when there is no card", () => {
    const out = injectQuizBlock("<main><p>isi</p></main><nav></nav>", block);
    expect(out).toContain(`<p>isi</p>${block}`);
    expect(out.indexOf(BLOCK)).toBeLessThan(out.indexOf("</main>"));
  });

  test("leaves a page that already has a block unchanged", () => {
    const once = injectQuizBlock(`<main><p>isi</p>${card}</main>`, block);
    expect(injectQuizBlock(once, block)).toBe(once);
  });
});

describe("loadQuizData", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  test("maps each slug to its data file", () => {
    const dir = mkdtempSync(join(tmpdir(), "quiz-data-"));
    dirs.push(dir);
    const data = { book: "buku", chapters: { "content/01_a.html": [question(1)] } };
    writeFileSync(join(dir, "buku.json"), JSON.stringify(data));
    const map = loadQuizData(dir);
    expect([...map.keys()]).toEqual(["buku"]);
    expect(map.get("buku")).toEqual(data);
  });

  test("a missing directory gives an empty map", () => {
    expect(loadQuizData(join(tmpdir(), "tidak-ada-kuis-xyz")).size).toBe(0);
  });
});

describe("inject-gating.ts adds the quiz block to book pages", () => {
  const script = join(import.meta.dir, "../../scripts/inject-gating.ts");
  const html = "<html><head><title>Bab - Buku</title></head><body><main><p>Kalimat pembuka bab ini cukup panjang untuk deskripsi.</p></main><nav class=\"nav-wrapper\"></nav></body></html>";
  const tempDirs: string[] = [];
  afterEach(() => {
    for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });
  function touch(file: string, content = "x") {
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, content);
  }
  function site(): string {
    const cwd = mkdtempSync(join(tmpdir(), "inject-quiz-"));
    tempDirs.push(cwd);
    touch(
      join(cwd, "output/manifest.json"),
      JSON.stringify({ chapters: { buku: ["/books/buku/content/01_a.html", "/books/buku/content/02_b.html", "/books/buku/content/03_c.html"] } }),
    );
    for (const page of ["index", "content/01_a", "content/02_b", "content/03_c"]) {
      touch(join(cwd, `output/books/buku/${page}.html`), html);
      touch(join(cwd, `output/og/buku/${page}.png`));
    }
    for (const page of ["toc", "404", "print"]) touch(join(cwd, `output/books/buku/${page}.html`), html);
    // Keys listed out of SUMMARY order: the root must still get chapter 1.
    const chapters = { "content/02_b.html": [question(3)], "content/01_a.html": [question(1), question(2)] };
    touch(join(cwd, "data/quiz/buku.json"), JSON.stringify({ book: "buku", chapters }));
    return cwd;
  }
  function run(cwd: string) {
    const result = Bun.spawnSync(["bun", "run", script], { cwd, stdout: "pipe", stderr: "pipe" });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
  }
  const read = (cwd: string, rel: string) => readFileSync(join(cwd, "output/books/buku", rel), "utf8");

  test("a chapter with questions gets one block with its own key", () => {
    const cwd = site();
    run(cwd);
    const two = read(cwd, "content/02_b.html");
    expect(count(two, BLOCK)).toBe(1);
    expect(kuisKey(two)).toBe("content/02_b.html");
    expect(kuisCount(two)).toBe("1");
    expect(kuisKey(read(cwd, "content/01_a.html"))).toBe("content/01_a.html");
  });

  test("the book root gets chapter 1's questions under chapter 1's key", () => {
    const cwd = site();
    run(cwd);
    const root = read(cwd, "index.html");
    expect(count(root, BLOCK)).toBe(1);
    expect(kuisKey(root)).toBe("content/01_a.html");
    expect(kuisCount(root)).toBe("2");
  });

  test("toc, 404, print and a chapter without questions get no block", () => {
    const cwd = site();
    run(cwd);
    for (const rel of ["toc.html", "404.html", "print.html", "content/03_c.html"]) {
      expect(count(read(cwd, rel), "dawnbook-kuis")).toBe(0);
    }
  });

  test("no question, answer or explanation reaches any page; they are in the key file", () => {
    const cwd = site();
    run(cwd);
    for (const rel of ["index.html", "content/01_a.html", "content/02_b.html"]) {
      const page = read(cwd, rel);
      for (const secret of ["Pertanyaan", "answer_index", "Penjelasan", "Kutipan bukti"]) expect(page).not.toContain(secret);
    }
    const bank = JSON.parse(readFileSync(join(cwd, "output/quiz-keys/buku.json"), "utf8"));
    expect(Object.keys(bank.chapters)).toEqual(["content/02_b.html", "content/01_a.html"]);
  });

  test("the preferred-source card stays after the block, and a second pass adds nothing", () => {
    const cwd = site();
    run(cwd);
    run(cwd);
    for (const rel of ["index.html", "content/01_a.html", "content/02_b.html"]) {
      const page = read(cwd, rel);
      expect(count(page, BLOCK)).toBe(1);
      expect(count(page, CARD)).toBe(1);
      expect(page.indexOf(BLOCK)).toBeLessThan(page.indexOf(CARD));
      expect(page.indexOf(CARD)).toBeLessThan(page.indexOf("</main>"));
    }
  });
});
