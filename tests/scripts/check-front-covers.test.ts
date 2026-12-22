import { afterAll, describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkFrontCovers, violationFile } from "../../scripts/check-front-covers";

const ROOT = path.resolve(import.meta.dir, "../..");
const SCRATCH = fs.mkdtempSync(path.join(os.tmpdir(), "check-front-covers-"));
afterAll(() => fs.rmSync(SCRATCH, { recursive: true, force: true }));

interface Look {
  paper: string;
  ink: string;
}
const LIGHT: Look = { paper: "#ffffff", ink: "#111111" };
const DARK: Look = { paper: "#14163a", ink: "#ffffff" };

const slot = (role: string, text: string, y: number, size: number, fill: string, extra = "") =>
  '<text data-slot="' + role + '" data-font="anton-400" x="60" y="' + y + '" font-size="' + size + '" fill="' + fill + '"' + extra + ">" + text + "</text>";

const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1500" width="1000" height="1500">';
const drawing = ({ paper, ink }: Look) =>
  SVG_OPEN +
  '<rect width="1000" height="1500" fill="' + paper + '"/>' +
  slot("title", "Bias", 300, 200, ink) +
  slot("title", "Kognitif", 500, 100, ink) +
  slot("subtitle", "Sebab &amp; akibat", 700, 60, ink) +
  slot("author", "Iwan Kurniawan", 1400, 60, ink) +
  "</svg>";

const BRIEF = {
  type: "typographic",
  subtitle: "Sebab & akibat",
  concept: "Letters lean until they fall.",
  palette: ["#ffffff", "#111111"],
  fonts: ["anton-400"],
  motifs: [{ what: "leaning letters", chapter: "content/01_awal.md" }],
};

type Files = Record<string, string | null>;
const book = (look: Look = LIGHT, changed: Files = {}): Files => ({
  "book.toml": '[book]\ntitle = "Bias Kognitif"\nauthors = ["Iwan Kurniawan"]\n',
  "src/content/01_awal.md": "# Awal\n",
  "front-cover.json": JSON.stringify(BRIEF),
  "front-cover.svg": drawing(look),
  ...changed,
});
const brief = (changed: object) => ({ "front-cover.json": JSON.stringify({ ...BRIEF, ...changed }) });
const redrawn = (change: (svg: string) => string) => ({ "front-cover.svg": change(drawing(LIGHT)) });
/** Artwork placed under the text, or over it. */
const under = (art: string) => redrawn((svg) => svg.replace("<text", art + "<text"));
const over = (art: string) => redrawn((svg) => svg.replace("</svg>", art + "</svg>"));

let counter = 0;
function library(books: Record<string, Files>): string {
  const root = path.join(SCRATCH, "lib-" + counter++);
  for (const [slug, files] of Object.entries(books)) {
    for (const [rel, body] of Object.entries(files)) {
      if (body === null) continue;
      const full = path.join(root, "books", slug, rel);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, body);
    }
  }
  return root;
}
const pair = (changed: Files = {}) => library({ alfa: book(LIGHT, changed), beta: book(DARK) });
const found = (root: string, opts?: Parameters<typeof checkFrontCovers>[1]) => checkFrontCovers(root, opts).map((v) => v.book + " " + v.rule);

test("a canvas with a see-through edge is refused, because the page would show through", () => {
  const narrow = redrawn((svg) => svg.replace('<rect width="1000"', '<rect x="20" width="960"'));
  expect(found(pair(narrow))).toEqual(["alfa background"]);
});

test("a violation names the file to change", () => {
  const named = (rule: string) => violationFile({ book: "alfa", rule, message: "" });
  expect([named("brief"), named("title")]).toEqual(["books/alfa/front-cover.json", "books/alfa/front-cover.svg"]);
});

describe("a valid pair", () => {
  test("two finished books have no violations", () => {
    expect(checkFrontCovers(pair())).toEqual([]);
  });
});

describe("each rule", () => {
  const fail: [name: string, rule: string, changed: Files, message: RegExp][] = [
    ["no brief", "missing-brief", { "front-cover.json": null }, /front-cover\.json/],
    ["no cover", "missing-cover", { "front-cover.svg": null }, /front-cover\.svg/],
    ["a brief with an unknown type", "brief", brief({ type: "poster" }), /"type" must be one of/],
    ["a brief that is not JSON", "brief", { "front-cover.json": "{" }, /JSON/],
    ["a motif from a chapter that does not exist", "motif-chapter", brief({ motifs: [{ what: "x", chapter: "content/99_hilang.md" }] }), /content\/99_hilang\.md/],
    ["a motif from a file outside src", "motif-chapter", brief({ motifs: [{ what: "x", chapter: "../book.toml" }] }), /\.\.\/book\.toml/],
    ["a motif that names a folder", "motif-chapter", brief({ motifs: [{ what: "x", chapter: "content" }] }), /content/],
    ["a font in the brief that no slot uses", "brief-fonts", brief({ fonts: ["anton-400", "dm-sans-700"] }), /dm-sans-700/],
    ["title slots out of order", "title", redrawn((s) => s.replace(">Bias<", ">Kognitif<").replace(">Kognitif</text><text data-slot=\"subtitle\"", ">Bias</text><text data-slot=\"subtitle\"")), /"Kognitif Bias".*"Bias Kognitif"/],
    ["another subtitle", "subtitle", redrawn((s) => s.replace("Sebab &amp; akibat", "Sebab saja")), /"Sebab saja".*"Sebab & akibat"/],
    ["no subtitle", "subtitle", redrawn((s) => s.replace(/<text data-slot="subtitle".*?<\/text>/, "")), /subtitle/],
    ["another author", "author", redrawn((s) => s.replace("Iwan Kurniawan", "Orang Lain")), /"Orang Lain".*"Iwan Kurniawan"/],
    ["the author twice", "author", redrawn((s) => s.replace("Iwan Kurniawan</text>", "Iwan</text>" + slot("author", "Kurniawan", 1460, 40, "#111111"))), /one/],
    ["a slot inside a group", "slot", redrawn((s) => s.replace(/(<text data-slot="author".*<\/text>)/, "<g>$1</g>")), /inside a group/],
    ["a largest title slot of 89 units", "title-size", redrawn((s) => s.replace('font-size="200"', 'font-size="89"').replace('font-size="100"', 'font-size="60"')), /89.*90/],
    ["a second title slot of 43 units", "title-size", redrawn((s) => s.replace('font-size="100"', 'font-size="43"')), /43.*44/],
    ["text over the left margin", "bounds", redrawn((s) => s.replace('x="60" y="300"', 'x="10" y="300"')), /"Bias"/],
    ["text over the bottom margin", "bounds", redrawn((s) => s.replace('y="1400"', 'y="1485"')), /"Iwan Kurniawan"/],
    // WCAG on white: #969696 is 2.96:1 and #777777 is 4.48:1.
    ["a title under 3:1", "contrast", redrawn((s) => s.replace('y="300" font-size="200" fill="#111111"', 'y="300" font-size="200" fill="#969696"')), /"Bias".*2\.9.*3/],
    ["a subtitle under 4.5:1", "contrast", redrawn((s) => s.replace('y="700" font-size="60" fill="#111111"', 'y="700" font-size="60" fill="#777777"')), /"Sebab & akibat".*4\.4.*4\.5/],
    ["an author under 4.5:1", "contrast", redrawn((s) => s.replace('y="1400" font-size="60" fill="#111111"', 'y="1400" font-size="60" fill="#777777"')), /"Iwan Kurniawan"/],
    ["a title half on dark artwork", "contrast", under('<rect x="0" y="0" width="150" height="320" fill="#222222"/>'), /"Bias"/],
    ["a stroke too thin to carry the text", "contrast", redrawn((s) => s.replace('font-size="200" fill="#111111"', 'font-size="200" fill="#ffffff" stroke="#111111" stroke-width="6"')), /"Bias"/],
    ["text on an unpainted canvas", "background", redrawn((s) => s.replace(/<rect [^>]*>/, '<rect y="600" width="1000" height="900" fill="#ffffff"/><rect y="310" width="1000" height="290" fill="#ffffff"/>')), /opaque background/],
    ["a title that only its shadow separates from the paper", "contrast", redrawn((s) => s.replace('font-size="200" fill="#111111"', 'font-size="200" fill="#ffffff" data-shadow="2 2 #000000"')), /"Bias"/],
    ["a shadow that leaves the canvas", "bounds", redrawn((s) => s.replace('font-size="200" fill="#111111"', 'font-size="200" fill="#111111" data-shadow="-90 0 #c0392b"')), /"Bias"/],
    ["artwork over the text", "covered", over('<rect x="0" y="0" width="120" height="320" fill="#c0392b"/>'), /"Bias"/],
    ["plain text", "forbidden-element", over("<text>Halo</text>"), /<text>.*data-slot/],
    ["an embedded image", "forbidden-element", over('<image width="5" height="5"/>'), /<image>/],
    ["an external reference", "external-ref", over('<use href="https://example.com/x.svg"/>'), /example\.com/],
    ["an event attribute", "event-attr", over('<rect onload="x()" width="1" height="1"/>'), /onload/],
    ["an emoji", "emoji", over("<!-- 🌅 -->"), /emoji/],
    ["a file over 100 KB", "too-large", over("<!-- " + "x".repeat(100 * 1024) + " -->"), /102400/],
    ["a file resvg cannot render", "render-error", redrawn((s) => s.replace("</svg>", "<rect width=")), /resvg/],
    ["another canvas", "bad-viewbox", redrawn((s) => s.replace('viewBox="0 0 1000 1500"', 'viewBox="0 0 1000 1400"')), /0 0 1000 1500/],
    ["a width and height that do not match the canvas", "bad-viewbox", redrawn((s) => s.replace('height="1500">', 'height="1000">')), /height/],
  ];

  test.each(fail)("reports %s as %s", (_name, rule, changed, message) => {
    const violations = checkFrontCovers(pair(changed));
    expect(violations.map((v) => [v.book, v.rule])).toEqual([["alfa", rule]]);
    expect(violations[0].message).toMatch(message);
  });

  const pass: [name: string, changed: Files][] = [
    // WCAG on white: #949494 is 3.03:1 and #767676 is 4.54:1.
    ["a title just over 3:1", redrawn((s) => s.replace('font-size="200" fill="#111111"', 'font-size="200" fill="#949494"'))],
    ["a subtitle just over 4.5:1", redrawn((s) => s.replace('y="700" font-size="60" fill="#111111"', 'y="700" font-size="60" fill="#767676"'))],
    ["a few dark specks behind a title", under('<rect x="0" y="180" width="1000" height="6" fill="#222222"/>')],
    ["a title held by a stroke of 8 units", redrawn((s) => s.replace('font-size="200" fill="#111111"', 'font-size="200" fill="#ffffff" stroke="#111111" stroke-width="8"'))],
    ["a thin line drawn over the text", over('<rect x="0" y="180" width="1000" height="6" fill="#c0392b"/>')],
  ];
  test.each(pass)("accepts %s", (_name, changed) => {
    expect(checkFrontCovers(pair(changed))).toEqual([]);
  });

  test("lists every problem of a brief", () => {
    expect(found(pair(brief({ type: "poster", concept: "" })))).toEqual(["alfa brief", "alfa brief"]);
  });
});

describe("similar covers", () => {
  const twins = () => library({ alfa: book(LIGHT), beta: book(DARK), gama: book({ ...LIGHT, ink: "#222222" }) });

  test("two covers that look alike name each other and the distance", () => {
    const violations = checkFrontCovers(twins());
    expect(violations.map((v) => v.book + " " + v.rule)).toEqual(["alfa similar", "gama similar"]);
    expect(violations[0].message).toMatch(/gama.*\d+\.\d.*18/);
    expect(violations[1].message).toMatch(/alfa/);
  });

  test("a finely woven paper does not hide that two covers look alike", () => {
    const woven = drawing(LIGHT).replace(
      /<rect [^>]*>/,
      '<pattern id="weave" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#ffffff"/></pattern><rect width="1000" height="1500" fill="url(#weave)"/>',
    );
    expect(found(library({ alfa: book(LIGHT), gama: book(LIGHT, { "front-cover.svg": woven }) }))).toEqual(["alfa similar", "gama similar"]);
  });

  test("a named book is compared with covers outside the list", () => {
    expect(found(twins(), { books: ["gama"] })).toEqual(["gama similar"]);
  });
});

describe("the brief-only run", () => {
  const typed = (types: string[]) =>
    library(Object.fromEntries(types.map((type, i) => ["buku-" + i, book(LIGHT, { "front-cover.svg": null, ...brief({ type }) })])));
  const EIGHT = ["scene", "scene", "comic", "comic", "texture", "texture", "diagram", "geometric"];

  test("covers are not looked at, briefs are", () => {
    const root = library({ alfa: book(LIGHT, { "front-cover.svg": null }), beta: book(DARK, { "front-cover.json": null }) });
    expect(found(root, { briefsOnly: true })).toEqual(["beta missing-brief"]);
  });

  test("a type used by a quarter of the books passes, by more than a quarter fails once", () => {
    expect(found(typed(EIGHT), { briefsOnly: true })).toEqual([]);
    const violations = checkFrontCovers(typed(["scene", "scene", "scene", ...EIGHT.slice(3)]), { briefsOnly: true });
    expect(violations.map((v) => v.rule)).toEqual(["variety"]);
    expect(violations[0].message).toMatch(/3 of 8.*scene.*buku-0, buku-1, buku-2/);
  });

  test("variety is not judged on fewer than 8 books or on part of the set", () => {
    expect(found(typed(Array(7).fill("scene")), { briefsOnly: true })).toEqual([]);
    expect(found(typed(Array(8).fill("scene")), { briefsOnly: true, books: ["buku-0", "buku-1"] })).toEqual([]);
  });
});

describe("which books count", () => {
  test("premium books, templates and folders without book.toml are left out", () => {
    const root = library({
      alfa: book(LIGHT),
      beta: book(DARK),
      "lancar-nugas": book(LIGHT),
      "100-study-hacks": book(LIGHT, { "front-cover.json": null, "front-cover.svg": null }),
      _template: book(LIGHT, { "front-cover.json": null }),
      draf: { "catatan.md": "x" },
    });
    expect(checkFrontCovers(root)).toEqual([]);
    expect(checkFrontCovers(root, { books: ["lancar-nugas", "100-study-hacks", "belajar-cara-belajar"] })).toEqual([]);
  });

  test("an unknown slug throws by name", () => {
    expect(() => checkFrontCovers(pair(), { books: ["alfa", "tidak-ada"] })).toThrow(/tidak-ada/);
  });
});

describe("the command", () => {
  const run = (...args: string[]) => {
    const p = Bun.spawnSync(["bun", "run", "scripts/check-front-covers.ts", ...args], { cwd: ROOT });
    return { code: p.exitCode, out: p.stdout.toString(), err: p.stderr.toString() };
  };
  const broken = () => library({ alfa: book(LIGHT, { "front-cover.json": null }), beta: book(DARK, { "front-cover.svg": null }) });

  test("a clean run prints the total and exits 0", () => {
    const { code, out } = run("--root", pair());
    expect([code, out]).toEqual([0, "TOTAL: 0 front cover violations\n"]);
  });

  test("violations print path, rule and fix, then the total, and exit 1", () => {
    const { code, out } = run("--root", broken());
    const lines = out.trim().split("\n");
    expect(code).toBe(1);
    expect(lines[0]).toStartWith("books/alfa/front-cover.json [missing-brief] ");
    expect(lines[1]).toStartWith("books/beta/front-cover.svg [missing-cover] ");
    expect(lines[2]).toBe("TOTAL: 2 front cover violations");
  });

  test("--book, --books-file and --briefs-only narrow the run", () => {
    const root = broken();
    const list = path.join(root, "batch.txt");
    fs.writeFileSync(list, "beta\n\n");
    expect(run("--root", root, "--book", "alfa").out).toContain("TOTAL: 1 ");
    expect(run("--root", root, "--books-file", list).out).toMatch(/^books\/beta\/front-cover\.svg.*\nTOTAL: 1 /);
    expect(run("--root", root, "--books-file", list, "--briefs-only").code).toBe(0);
  });

  test("wrong usage and unknown slugs exit 2 without a total", () => {
    const root = pair();
    const empty = path.join(root, "kosong.txt");
    fs.writeFileSync(empty, "\n");
    for (const args of [["--bogus"], ["--book"], ["alfa"], ["--book", "tidak-ada"], ["--books-file", path.join(root, "hilang.txt")], ["--books-file", empty], ["--root", SCRATCH]]) {
      const { code, out, err } = run("--root", root, ...args);
      expect([args.join(" "), code, out]).toEqual([args.join(" "), 2, ""]);
      expect(err.trim()).not.toBe("");
    }
  });
});
