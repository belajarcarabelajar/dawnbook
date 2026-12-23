import { expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const BOOKS = path.resolve(import.meta.dir, "../../books");
const heads = readdirSync(BOOKS).map((slug) => path.join(BOOKS, slug, "theme/head.hbs")).filter((file) => existsSync(file));

test("every book loads the fonts that shared-header.css names", () => {
  const css = readFileSync(path.join(BOOKS, "shared-header.css"), "utf8");
  const fonts = [...css.matchAll(/--font-family-(?:display|body):\s*'([^']+)'/g)].map((m) => m[1]);
  expect(fonts).toEqual(["Syne", "Epilogue"]);
  const template = readFileSync(path.join(BOOKS, "_template/theme/head.hbs"), "utf8");
  const href = template.match(/<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com\/css2[^"]*)">/)?.[1] ?? "";
  for (const font of fonts) expect(href).toContain("family=" + font + ":");
  expect(href).toContain("display=swap");
  const stale = heads.filter((file) => readFileSync(file, "utf8") !== template);
  expect(stale).toEqual([]);
});
