import { expect, test, describe } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const repoRoot = join(import.meta.dir, "../..");
const notFoundPath = join(repoRoot, "public/404.html");
const redirectsPath = join(repoRoot, "public/_redirects");

const readText = (path: string): string => (existsSync(path) ? readFileSync(path, "utf-8") : "");

/** The source file behind a book root or a chapter URL (with or without .html), else null. */
const pageFileFor = (urlPath: string): string | null => {
  const root = /^\/books\/([^/]+)\/$/.exec(urlPath);
  if (root) return join(repoRoot, "books", root[1], "src/SUMMARY.md");
  return chapterFileFor(urlPath.replace(/\.html$/, ""));
};

const chapterFileFor = (urlPath: string): string | null => {
  const match = /^\/books\/([^/]+)\/content\/([^/]+)$/.exec(urlPath);
  if (!match) return null;
  return join(repoRoot, "books", match[1], "src/content", `${match[2]}.md`);
};

const redirectRules = (): string[] =>
  readText(redirectsPath)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));

describe("Root 404 page (public/404.html)", () => {
  test("exists", () => {
    expect(existsSync(notFoundPath)).toBe(true);
  });

  test("is an Indonesian page titled Halaman tidak ditemukan", () => {
    const html = readText(notFoundPath);
    expect(html).toContain('<html lang="id">');
    expect(html).toMatch(/<title>[^<]*Halaman tidak ditemukan[^<]*<\/title>/);
  });

  test("links back to the home page and loads the hub stylesheets", () => {
    const html = readText(notFoundPath);
    expect(html).toContain('<a href="/">');
    expect(html).toContain('href="/typography.css"');
    expect(html).toContain('href="/HubLayout.css"');
  });

  test("has no scripts and no canonical link", () => {
    const html = readText(notFoundPath);
    expect(html).not.toBe("");
    expect(html).not.toContain("<script");
    expect(html).not.toContain('rel="canonical"');
  });

  test("has no em dash, no emoji and no Anda", () => {
    const html = readText(notFoundPath);
    expect(html).not.toBe("");
    expect(html).not.toContain("—");
    expect(html).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(html).not.toMatch(/\bAnda\b/);
  });
});

describe("Redirect rules (public/_redirects)", () => {
  test("exists and holds at least one rule", () => {
    expect(existsSync(redirectsPath)).toBe(true);
    expect(redirectRules().length).toBeGreaterThan(0);
  });

  test("every rule is 'source destination 301'", () => {
    for (const line of redirectRules()) {
      expect(line).toMatch(/^(\S+) (\S+) 301$/);
    }
  });

  test("has no duplicate source and at most 2000 rules", () => {
    const sources = redirectRules().map((line) => line.split(" ")[0]);
    expect(new Set(sources).size).toBe(sources.length);
    expect(sources.length).toBeLessThanOrEqual(2000);
  });

  test("every destination is an existing extensionless chapter or a book root, and no source is an existing page", () => {
    for (const line of redirectRules()) {
      const [source, destination] = line.split(" ");
      expect(destination).not.toEndWith(".html");
      const destinationFile = pageFileFor(destination);
      expect(destinationFile).not.toBeNull();
      expect(existsSync(destinationFile as string)).toBe(true);
      const sourceFile = pageFileFor(source);
      if (sourceFile) expect(existsSync(sourceFile)).toBe(false);
    }
  });

  test("every old URL is covered with and without .html, to the same page", () => {
    const targets = new Map(redirectRules().map((line) => line.split(" ").slice(0, 2) as [string, string]));
    for (const [source, destination] of targets) {
      const twin = source.endsWith(".html") ? source.slice(0, -".html".length) : `${source}.html`;
      expect({ source, twin: targets.get(twin) }).toEqual({ source, twin: destination });
    }
  });

  test("every source is written the way a browser sends it, because Pages compares the exact path", () => {
    for (const line of redirectRules()) {
      const source = line.split(" ")[0];
      expect(new URL(source, "https://dawnbook.belajarcarabelajar.com").pathname).toBe(source);
    }
  });

  test("covers the chapters renamed in June 2026", () => {
    const rules = redirectRules();
    expect(rules).toContain("/books/metakognisi/content/part10.html /books/metakognisi/content/11_studi-kasus-dan-aplikasi-nyata-metakognisi-dalam-aksi 301");
    expect(rules).toContain("/books/piaget/Kritik%20Terhadap%20Teori%20Piaget /books/piaget/content/11_kritik-terhadap-teori-piaget 301");
    expect(rules).toContain("/books/filosofi-stoikisme/introduction /books/filosofi-stoikisme/ 301");
  });

  test("contains the two moved chapter URLs with search impressions", () => {
    const rules = redirectRules();
    expect(rules).toContain(
      "/books/filosofi-stoikisme/content/09_amor-fati-menerima-takdir-tanpa-protes /books/filosofi-stoikisme/content/09_amor-fati-mencintai-takdir 301",
    );
    expect(rules).toContain(
      "/books/matriks-keputusan-decision-matrix/content/06_langkah-3-pembagian-bobot-pada-kriteria /books/matriks-keputusan-decision-matrix/content/06_langkah-3-pemberian-bobot-pada-kriteria 301",
    );
  });
});
