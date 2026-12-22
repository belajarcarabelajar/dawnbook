import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SCRIPT = join(import.meta.dir, "../../scripts/preview-front-covers.ts");
let root = "";
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "cover-preview-"));
  for (const [slug, fill] of [["satu", "#ff0000"], ["dua", "#0000ff"], ["tiga", "#00ff00"]]) {
    mkdirSync(join(root, "books", slug), { recursive: true });
    writeFileSync(
      join(root, "books", slug, "front-cover.svg"),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1500" width="1000" height="1500"><rect width="1000" height="1500" fill="' + fill + '"/></svg>',
    );
  }
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const run = (...args: string[]) => Bun.spawnSync(["bun", SCRIPT, "--root", root, "--out", join(root, "out"), ...args]);
const size = async (name: string) => {
  const { width, height } = await new Bun.Image(readFileSync(join(root, "out", name))).metadata();
  return [width, height];
};

test("writes each cover at full size, a review sheet, and a shelf at phone size", async () => {
  expect(run("satu", "dua", "tiga").exitCode).toBe(0);
  expect(await size("satu.png")).toEqual([1000, 1500]);
  // Three covers in one row of 400 and of 154 px, with 24 px around each.
  expect(await size("sheet.png")).toEqual([3 * 424 + 24, 648]);
  expect(await size("shelf.png")).toEqual([3 * 178 + 24, 279]);
});

test("a books file names the covers, and a missing cover fails by name", () => {
  writeFileSync(join(root, "list.txt"), "satu\nhilang\n");
  const result = run("--books-file", join(root, "list.txt"));
  expect(result.exitCode).toBe(1);
  expect(result.stderr.toString()).toContain("hilang");
});

test("without a book it explains the usage and exits 2", () => {
  expect(run().exitCode).toBe(2);
});
