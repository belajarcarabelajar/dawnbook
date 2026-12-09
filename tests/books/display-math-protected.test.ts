import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// Every display formula ($$) in a free book is in the protected form of GEMINI.md section 9:
// a <div> line, $$, the formula, $$, a </div> line, all with the same prefix (list indent or "> "),
// and no blank line inside. Outside that form mdBook strips backslashes and turns underscores into
// <em> before MathJax runs. Premium books (data/premium-books.json) are published verbatim and skipped.
const ROOT = path.resolve(import.meta.dir, "../..");
const premium = new Set(
  Object.keys((JSON.parse(readFileSync(path.join(ROOT, "data/premium-books.json"), "utf8")) as { books: Record<string, unknown> }).books),
);
const books = readdirSync(path.join(ROOT, "books"), { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("_") && !premium.has(d.name))
  .map((d) => d.name)
  .filter((b) => existsSync(path.join(ROOT, "books", b, "src/content")));

function core(line: string): string {
  return line.trim().replace(/^(?:>\s?)+/, "").trim();
}

export function unprotectedBlocks(text: string): number[] {
  const lines = text.split("\n");
  const bad: number[] = [];
  let fence = false;
  for (let i = 0; i < lines.length; i++) {
    const c = core(lines[i]);
    if (c.startsWith("```")) { fence = !fence; continue; }
    if (fence || !lines[i].includes("$$")) continue;
    if (c !== "$$") { bad.push(i + 1); continue; }
    let j = i + 1;
    while (j < lines.length && core(lines[j]) !== "$$") j++;
    if (j >= lines.length) { bad.push(i + 1); break; }
    const opened = i > 0 && /^(?:[-*+]|\d+\.)?\s*<div>$/.test(core(lines[i - 1]));
    const closed = j + 1 < lines.length && core(lines[j + 1]) === "</div>";
    const blank = lines.slice(i + 1, j).some((l) => core(l) === "");
    if (!opened || !closed || blank) bad.push(i + 1);
    i = j;
  }
  return bad;
}

// Inside a protected block the formula is raw HTML, so a "<" that does not start a tag is an HTML
// parse error (mdBook warns "html parse error"); write it as \lt (measured 2026-12-09, siklus ch04).
export function bareLessThan(text: string): number[] {
  const lines = text.split("\n");
  const bad: number[] = [];
  let inBlock = false;
  for (let i = 0; i < lines.length; i++) {
    const c = core(lines[i]);
    if (/^(?:[-*+]|\d+\.)?\s*<div>$/.test(c)) { inBlock = true; continue; }
    if (c === "</div>") { inBlock = false; continue; }
    if (inBlock && /<(?![a-zA-Z/!])/.test(c)) bad.push(i + 1);
  }
  return bad;
}

describe("display formulas are protected", () => {
  test("the checker flags an unwrapped block and passes a wrapped one", () => {
    expect(unprotectedBlocks("Teks.\n\n$$\nx_1 + x_2\n$$\n\nLanjut.")).toEqual([3]);
    expect(unprotectedBlocks("Teks.\n\n<div>\n$$\nx_1 + x_2\n$$\n</div>\n\nLanjut.")).toEqual([]);
    expect(unprotectedBlocks("1. Item:\n\n   <div>\n   $$\n   a\n   $$\n   </div>")).toEqual([]);
    expect(unprotectedBlocks("- $$a = b$$")).toEqual([1]);
    expect(unprotectedBlocks("> Kutipan:\n>\n> <div>\n> $$\n> a\n> $$\n> </div>")).toEqual([]);
    expect(unprotectedBlocks("- <div>\n  $$\n  a\n  $$\n  </div>")).toEqual([]);
    expect(unprotectedBlocks("<div>\n$$\na\n\nb\n$$\n</div>")).toEqual([2]);
  });
  test("the checker flags a bare < inside a protected block and passes \\lt", () => {
    expect(bareLessThan("<div>\n$$\na < b\n$$\n</div>")).toEqual([3]);
    expect(bareLessThan("<div>\n$$\na \\lt b\n$$\n</div>")).toEqual([]);
    expect(bareLessThan("Teks a < b di luar blok.")).toEqual([]);
  });
  for (const book of books) {
    test(`${book}: every $$ block is in a <div> with no blank line inside`, () => {
      const dir = path.join(ROOT, "books", book, "src/content");
      const problems: string[] = [];
      for (const f of readdirSync(dir).filter((n) => n.endsWith(".md")).sort()) {
        const text = readFileSync(path.join(dir, f), "utf8");
        for (const line of unprotectedBlocks(text)) problems.push(`${f}:${line}`);
        for (const line of bareLessThan(text)) problems.push(`${f}:${line} bare <`);
      }
      expect(problems).toEqual([]);
    });
  }
});
