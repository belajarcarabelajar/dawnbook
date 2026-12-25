import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { extractLinkTargets } from "../../scripts/check-book-structure";

// Links from one free book to another (plan 2026-12-26-tautan-antarbuku): the target is the root of a
// listed book, which is public and the canonical of its first chapter; later chapters need a sign-in.
const ROOT = path.resolve(import.meta.dir, "../..");
const BOOKS_DIR = path.join(ROOT, "books");
const premium = Object.keys(JSON.parse(readFileSync(path.join(ROOT, "data/premium-books.json"), "utf8")).books);

const slugs = readdirSync(BOOKS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("_") && existsSync(path.join(BOOKS_DIR, d.name, "book.toml")))
  .map((d) => d.name)
  .filter((slug) => !premium.includes(slug))
  .sort();

interface CrossLink {
  from: string;
  file: string;
  target: string;
}

const links: CrossLink[] = slugs.flatMap((from) => {
  const dir = path.join(BOOKS_DIR, from, "src", "content");
  return readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .flatMap((file) =>
      extractLinkTargets(readFileSync(path.join(dir, file), "utf8"))
        .filter((target) => /^(https?:\/\/dawnbook\.belajarcarabelajar\.com)?\/books\//.test(target))
        .map((target) => ({ from, file, target })),
    );
});

const slugOf = (target: string) => /^\/books\/([a-z0-9-]+)\/$/.exec(target)?.[1];

describe("cross-book links", () => {
  test("point at the root of a listed free book, never at the book they stand in", () => {
    const wrong = links.filter(({ from, target }) => {
      const slug = slugOf(target);
      return !slug || slug === from || !slugs.includes(slug);
    });
    expect(wrong).toEqual([]);
  });

  test("connect at least 50 books to at least 40 others", () => {
    expect(new Set(links.map((l) => l.from)).size).toBeGreaterThanOrEqual(50);
    expect(new Set(links.map((l) => slugOf(l.target))).size).toBeGreaterThanOrEqual(40);
  });
});
