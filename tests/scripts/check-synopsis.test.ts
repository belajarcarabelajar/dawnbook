import { afterAll, describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkSynopses, synopsisProblems } from "../../scripts/check-synopsis";
import { headHeight, synopsisFit } from "../../scripts/builder/synopsis-fit";

const SCRATCH = fs.mkdtempSync(path.join(os.tmpdir(), "check-synopsis-"));
afterAll(() => fs.rmSync(SCRATCH, { recursive: true, force: true }));

const TITLE = "Tes, Tes, Satu Dua, Aku Suka Kamu";
const SUBTITLE = "Kisah HoneyWorks, dari satu lagu ke semesta cerita";
const SENTENCE = "Kamu mengikuti dua murid yang belajar jujur tentang perasaannya. ";
const text = (length: number) => SENTENCE.repeat(20).slice(0, length - 1).trimEnd() + ".";
const FULL = text(550);

function library(synopsis: string | null, slug = "buku-uji"): string {
  const root = fs.mkdtempSync(path.join(SCRATCH, "lib-"));
  const dir = path.join(root, "books", slug);
  fs.mkdirSync(path.join(dir, "src", "content"), { recursive: true });
  fs.writeFileSync(path.join(dir, "book.toml"), '[book]\ntitle = "' + TITLE + '"\n[preprocessor.dawnbook]\n' + (synopsis === null ? "" : 'synopsis = "' + synopsis + '"\n'));
  fs.writeFileSync(path.join(dir, "front-cover.json"), JSON.stringify({ subtitle: SUBTITLE }));
  fs.writeFileSync(path.join(dir, "src", "SUMMARY.md"), "# Summary\n");
  return root;
}

describe("synopsisFit", () => {
  // Measured in Chromium at 1440 px with the site's fonts, 2026-12-24.
  test.each([
    ["Metakognisi", 124, "Sadar kapan kamu paham dan kapan cuma merasa paham"],
  ])("the title block of %s is close to its measured height", (title, height, subtitle) => {
    expect(Math.abs(headHeight(title, subtitle) - height)).toBeLessThan(1.5);
  });

  test("a 160 character description leaves most of the space empty", () => {
    const fit = synopsisFit(TITLE, SUBTITLE, text(160));
    expect(fit.ok).toBe(false);
    expect(fit.gap).toBeGreaterThan(100);
  });

  test("a synopsis of eleven lines fills the height of the cover", () => {
    expect(synopsisFit(TITLE, SUBTITLE, FULL)).toMatchObject({ lines: 11, wanted: 11, ok: true });
  });

  test("a synopsis that runs well past the cover does not fit", () => {
    expect(synopsisFit(TITLE, SUBTITLE, text(900)).ok).toBe(false);
  });
});

describe("checkSynopses", () => {
  test("a listed book with a full synopsis passes", () => {
    expect(checkSynopses(library(FULL))).toEqual([]);
  });

  test("a book without a synopsis fails", () => {
    expect(checkSynopses(library(null))).toEqual([expect.stringContaining("books/buku-uji/book.toml: synopsis missing")]);
  });

  test("a short synopsis fails and says how many lines are wanted", () => {
    const [problem] = checkSynopses(library(text(200)));
    expect(problem).toContain("empty");
    expect(problem).toContain("11 lines");
  });

  test("a long synopsis fails", () => {
    expect(checkSynopses(library(text(900)))[0]).toContain("past the cover");
  });

  test("a double quote inside the synopsis fails, and the whole text is measured", () => {
    const problems = checkSynopses(library(FULL + ' Lagu \\"Kokuhaku\\" jadi awalnya, ' + text(300))).join("\n");
    expect(problems).toContain("double quote");
    expect(problems).toContain("past the cover");
  });

  test("a root without books fails instead of passing", () => {
    expect(checkSynopses(fs.mkdtempSync(path.join(SCRATCH, "none-")))).toEqual(["no listed books found"]);
  });
});

describe("synopsisProblems", () => {
  test.each([
    ["em dash", FULL.replace(" yang", " \u2014 yang"), "em dash"],
    ["emoji", FULL.replace("dua", "\u{1F3A4}"), "emoji"],
    ["Anda", FULL.replace("Kamu", "Anda"), "Anda"],
    ["contrast framing", FULL.replace("yang belajar", "bukan diam tetapi"), "contrast"],
    ["colon", FULL.replace("murid", "murid:"), "colon"],
    ["link", FULL.replace("murid", "https://x.id"), "link"],
    ["double quote", FULL.replace("murid", '"murid"'), "double quote"],
  ])("refuses %s", (_, synopsis, word) => {
    expect(synopsisProblems(synopsis).join(" ")).toContain(word);
  });

  test("accepts plain prose", () => {
    expect(synopsisProblems(FULL)).toEqual([]);
  });
});

test("every listed book of the library fills the space beside its cover", () => {
  expect(checkSynopses(path.resolve(import.meta.dir, "../.."))).toEqual([]);
});
