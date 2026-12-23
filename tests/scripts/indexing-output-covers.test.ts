import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { checkIndexingOutput } from "../../scripts/check-indexing-output";

const dirs: string[] = [];
afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const BLOCK = '<main><section class="dawnbook-buku"></section></main>';
const HOME = '<meta property="og:image" content="https://dawnbook.belajarcarabelajar.com/og/home.png">';

function problems(files: Record<string, string>): string[] {
  const dir = mkdtempSync(path.join(tmpdir(), "indexing-covers-"));
  dirs.push(dir);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    writeFileSync(path.join(dir, name), text);
  }
  return checkIndexingOutput(dir).filter((problem) => /cover|share image/.test(problem));
}

describe("covers in the finished build", () => {
  test("a book with a cover file needs the cover block on its main page", () => {
    const cover = { "covers/buku-uji-0123456789-640.webp": "x" };
    expect(problems({ ...cover, "books/buku-uji/index.html": BLOCK })).toEqual([]);
    expect(problems({ ...cover, "books/buku-uji/index.html": "<main></main>" })).toEqual(["books/buku-uji/index.html: no cover block"]);
    expect(problems(cover)).toEqual(["books/buku-uji/index.html: no cover block"]);
  });

  test("a book without a cover file needs none", () => {
    expect(problems({ "books/premium/index.html": "<main></main>" })).toEqual([]);
  });

  test("the share image named by the homepage must exist", () => {
    expect(problems({ "index.html": HOME, "og/home.png": "x" })).toEqual([]);
    expect(problems({ "index.html": HOME })).toEqual(["index.html: share image /og/home.png is missing"]);
    expect(problems({ "index.html": "<title>x</title>" })).toEqual(["index.html: no share image"]);
  });
});
