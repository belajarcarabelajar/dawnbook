import { describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile, mkdir, readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Resvg } from "@resvg/resvg-js";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  TITLE_WIDTH,
  cardPages,
  measureTitle,
  missingGlyphs,
  summaryPages,
  renderArt,
  renderCard,
  renderHomeCard,
  titleSize,
} from "../../scripts/og/cards";
import { HOME_COVER_SLUGS, renderBookCards, renderHomeCardFile, renderOgCards } from "../../scripts/render-og-cards";
import { HOME_CARD_PATH, ogImagePath } from "../../scripts/og/paths";

const ART_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 630 630" width="630" height="630">' +
  '<rect width="630" height="630" fill="#203040"/><circle cx="315" cy="315" r="160" fill="#e0a040"/></svg>';

const FRONT_COVER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1500" width="1000" height="1500">' +
  '<rect width="1000" height="1500" fill="#c03040"/>' +
  '<text data-slot="title" data-font="bricolage-grotesque-800" x="80" y="260" font-size="150" fill="#ffffff">Buku Uji</text>' +
  '<text data-slot="author" data-font="bricolage-grotesque-600" x="80" y="1400" font-size="50" fill="#ffffff">Iwan Kurniawan</text></svg>';

/** Reads the pixel colour at x, y of a card PNG as #rrggbb. */
function pixelReader(png: Buffer): (x: number, y: number) => string {
  const { width, height } = pngSize(png);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><image width="${width}" height="${height}" href="data:image/png;base64,${png.toString("base64")}"/></svg>`;
  const pixels = new Resvg(svg, { font: { loadSystemFonts: false } }).render().pixels;
  return (x, y) => "#" + pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 3).toString("hex");
}

function pngSize(png: Buffer): { width: number; height: number } {
  expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

describe("summaryPages", () => {
  test("names pages like mdBook: no ./ or .md, README and index become index, drafts skipped", () => {
    const summary = [
      "# Summary",
      "",
      "- [Pengantar](./README.md)",
      "- [Bab Satu](content/01_satu.md)",
      "    - [Sub Bab](./content/01a_sub.md)",
      "- [Draf]()",
      "- [Indeks](index.md)",
      "- [Bagian](content/README.md)",
    ].join("\n");
    expect(summaryPages(summary)).toEqual([
      { name: "Pengantar", page: "index" },
      { name: "Bab Satu", page: "content/01_satu" },
      { name: "Sub Bab", page: "content/01a_sub" },
      { name: "Indeks", page: "index" },
      { name: "Bagian", page: "content/index" },
    ]);
  });

  test("accepts * and + bullets and decodes URL escapes", () => {
    expect(summaryPages("* [Satu](content/01_satu.md)\n+ [Dua](content/02%20dua.md)\n")).toEqual([
      { name: "Satu", page: "content/01_satu" },
      { name: "Dua", page: "content/02 dua" },
    ]);
  });

  test("skips targets that would leave the book or are not Markdown", () => {
    const summary = "- [a](../../../x.md)\n- [b](/etc/x.md)\n- [c](https://e.com/y.md)\n- [d](notes.txt)\n";
    expect(summaryPages(summary)).toEqual([]);
  });
});

describe("resvg font scan", () => {
  test("every Resvg in the card code turns the system font scan off", () => {
    for (const file of ["scripts/og/cards.ts", "scripts/check-covers.ts"]) {
      const source = readFileSync(join(import.meta.dir, "../..", file), "utf8");
      const calls = source.match(/new Resvg\([^;]*\)/g) ?? [];
      expect(calls.length).toBeGreaterThan(0);
      for (const call of calls) expect(call).toMatch(/RESVG_FONTS|loadSystemFonts: false/);
    }
  });
});

describe("cardPages", () => {
  test("puts the book card first and one card per chapter after it", () => {
    const pages = cardPages(
      { title: "Buku Uji", author: "Iwan Kurniawan", chapterCount: 2 },
      "- [Pengantar](README.md)\n- [Bab Satu](content/01_satu.md)\n",
    );
    expect(pages).toEqual([
      { page: "index", text: { context: "2 bab", title: "Buku Uji", author: "Iwan Kurniawan" } },
      { page: "content/01_satu", text: { context: "Buku Uji", title: "Bab Satu", author: "Iwan Kurniawan" } },
    ]);
  });
});

describe("titleSize", () => {
  // Every character is half the font size wide, so widths are easy to reason about.
  const half = (text: string, size: number) => text.length * size * 0.5;
  const limit = TITLE_WIDTH * 0.96;

  test("keeps the largest size for a short title", () => {
    expect(titleSize("Bab Pendek", half)).toBe(58);
  });

  test("shrinks until the longest word fits the panel", () => {
    const word = "x".repeat(17); // 17 * 58 * 0.5 = 493 px, too wide at 58
    const size = titleSize(word, half);
    expect(half(word, size)).toBeLessThanOrEqual(limit);
    expect(size).toBeLessThan(58);
  });

  test("counts a hyphen as a line-break point, as satori does", () => {
    const piece = "x".repeat(14); // 14 * 58 * 0.5 = 406 px fits; the hyphenated pair does not
    expect(titleSize(`${piece}-${piece}`, half)).toBe(58);
  });

  test("shrinks until the title wraps into at most four lines", () => {
    const title = Array.from({ length: 10 }, () => "kata").join(" ") + " " + "panjang ".repeat(8).trim();
    const size = titleSize(title, half);
    expect(size).toBeLessThan(58);
  });

  test("with the real font, long Indonesian words fit the panel", () => {
    for (const word of ["Perkembangan", "Neuroplastisitas", "Microteaching"]) {
      expect(measureTitle(word, titleSize(word))).toBeLessThanOrEqual(limit);
    }
  });
});

describe("titleSize on the wider book panel", () => {
  test("the longest real title gets a larger size than on the chapter panel and wraps into four lines", () => {
    const title = "Analisis Ekspresif Novel 9 Summers 10 Autumns Karya Iwan Setyawan";
    const size = titleSize(title, measureTitle, 676); // 1200 - 420 - 56 - 48
    expect(size).toBeGreaterThan(titleSize(title));
    expect(size).toBeGreaterThan(30); // 30 is also the fallback for a title that does not fit
  });
});

describe("missingGlyphs", () => {
  test("the title font draws Greek beta and the minus sign, the body font does not draw beta", () => {
    expect(missingGlyphs("Peluruhan Beta Minus (β−)", "title")).toEqual([]);
    expect(missingGlyphs("Beta (β)", "body")).toEqual(["β"]);
    expect(missingGlyphs("Café", "body")).toEqual([]);
  });

  test("reports characters outside every subset", () => {
    expect(missingGlyphs("Ikigai 生き甲斐", "title")).toEqual(["生", "き", "甲", "斐"]);
  });
});

describe("renderCard", () => {
  test("renders a 1200x630 PNG, the same bytes for the same inputs", async () => {
    const art = renderArt(ART_SVG);
    expect(pngSize(art)).toEqual({ width: 630, height: 630 });
    const text = { context: "Peluruhan Beta (Beta Decay)", title: "Mekanisme Peluruhan Beta Minus (β−)", author: "Iwan Kurniawan" };
    const first = await renderCard(text, art);
    const second = await renderCard(text, art);
    expect(pngSize(first)).toEqual({ width: CARD_WIDTH, height: CARD_HEIGHT });
    expect(first.equals(second)).toBe(true);
  });
});

describe("renderBookCards", () => {
  test("writes one card per page to the paths inject-gating looks up", async () => {
    const root = await mkdtemp(join(tmpdir(), "og-cards-"));
    try {
      const bookDir = join(root, "books", "buku-uji");
      await mkdir(join(bookDir, "src"), { recursive: true });
      await writeFile(join(bookDir, "cover.svg"), ART_SVG);
      await writeFile(join(bookDir, "src", "SUMMARY.md"), "- [Bab Satu](content/01_satu.md)\n- [Bab Dua](content/02_dua.md)\n");
      const out = join(root, "output");
      const book = { slug: "buku-uji", title: "Buku Uji", author: "Iwan Kurniawan", chapterCount: 2 };
      const files = await renderBookCards(root, book, (page) => join(out, ogImagePath(book.slug, page)));
      expect(files).toEqual([
        join(out, "og/buku-uji/index.png"),
        join(out, "og/buku-uji/content/01_satu.png"),
        join(out, "og/buku-uji/content/02_dua.png"),
      ]);
      for (const f of files) {
        expect(existsSync(f)).toBe(true);
        expect(pngSize(await readFile(f))).toEqual({ width: CARD_WIDTH, height: CARD_HEIGHT });
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe("front cover on the book card", () => {
  const TITLE = "Analisis Ekspresif Novel 9 Summers 10 Autumns Karya Iwan Setyawan";
  const PANEL = "#0b0b0b";

  async function renderBook(frontCover: string | null): Promise<{ main: Buffer; chapter: Buffer }> {
    const root = await mkdtemp(join(tmpdir(), "og-cards-front-"));
    try {
      const bookDir = join(root, "books", "buku-uji");
      await mkdir(join(bookDir, "src"), { recursive: true });
      await writeFile(join(bookDir, "cover.svg"), ART_SVG);
      if (frontCover) await writeFile(join(bookDir, "front-cover.svg"), frontCover);
      await writeFile(join(bookDir, "src", "SUMMARY.md"), "- [Bab Satu](content/01_satu.md)\n");
      const book = { slug: "buku-uji", title: TITLE, author: "Iwan Kurniawan", chapterCount: 1 };
      const [main, chapter] = await renderBookCards(root, book, (page) => join(root, "out", `${page}.png`));
      return { main: await readFile(main), chapter: await readFile(chapter) };
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }

  test("the main card shows the 420 x 630 front cover at the right edge", async () => {
    const { main } = await renderBook(FRONT_COVER_SVG);
    expect(pngSize(main)).toEqual({ width: CARD_WIDTH, height: CARD_HEIGHT });
    const at = pixelReader(main);
    for (const y of [2, 315, 627]) {
      expect(at(777, y)).toBe(PANEL);
      expect(at(782, y)).toBe("#c03040");
      expect(at(1197, y)).toBe("#c03040");
    }
  });

  test("the main card's title uses the wider panel and stays inside its padding", async () => {
    const at = pixelReader((await renderBook(FRONT_COVER_SVG)).main);
    let right = 0;
    for (let y = 0; y < CARD_HEIGHT; y++) for (let x = 0; x < 778; x++) if (at(x, y) === "#ffffff") right = Math.max(right, x);
    expect(right).toBeGreaterThan(570);
    expect(right).toBeLessThanOrEqual(732);
  });

  test("without a front cover the main card keeps the square art", async () => {
    const { main } = await renderBook(null);
    const text = { context: "1 bab", title: TITLE, author: "Iwan Kurniawan" };
    expect(main.equals(await renderCard(text, renderArt(ART_SVG)))).toBe(true);
    expect(pixelReader(main)(573, 5)).toBe("#203040");
  });

  test("a chapter card has the same bytes with and without a front cover", async () => {
    const withCover = await renderBook(FRONT_COVER_SVG);
    const without = await renderBook(null);
    expect(withCover.chapter.equals(without.chapter)).toBe(true);
    expect(withCover.main.equals(without.main)).toBe(false);
  });
});

describe("homepage share card", () => {
  const PANEL = "#0b0b0b";
  const COLOURS = ["#c03040", "#30a050", "#3050c0", "#d0b030", "#9040b0"];
  const COVER_LEFTS = [56, 278, 500, 722, 944];
  const coverSvg = (colour: string) => FRONT_COVER_SVG.replace("#c03040", colour);
  const solidCover = (colour: string) =>
    Buffer.from(new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="${colour}"/></svg>`, { font: { loadSystemFonts: false } }).render().asPng());

  function expectCoversInOrder(card: Buffer) {
    const at = pixelReader(card);
    COVER_LEFTS.forEach((left, i) => {
      for (const y of [280, 424, 568]) {
        expect(at(left - 3, y)).toBe(PANEL);
        expect(at(left + 3, y)).toBe(COLOURS[i]);
        expect(at(left + 196, y)).toBe(COLOURS[i]);
        expect(at(left + 202, y)).toBe(PANEL);
      }
      expect(at(left + 100, 271)).toBe(PANEL);
      expect(at(left + 100, 577)).toBe(PANEL);
    });
  }

  async function withCovers(slugs: string[], run: (root: string) => Promise<void>) {
    const root = await mkdtemp(join(tmpdir(), "og-home-"));
    try {
      for (const slug of slugs) {
        await mkdir(join(root, "books", slug), { recursive: true });
        await writeFile(join(root, "books", slug, "front-cover.svg"), coverSvg(COLOURS[HOME_COVER_SLUGS.indexOf(slug)]));
      }
      await run(root);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }

  test("is a 1200x630 PNG with the five covers in order, equal gaps and equal margins", async () => {
    const card = await renderHomeCard(COLOURS.map(solidCover));
    expect(pngSize(card)).toEqual({ width: 1200, height: 630 });
    expectCoversInOrder(card);
  });

  test("the headline stays inside the margins and above the covers", async () => {
    const at = pixelReader(await renderHomeCard(COLOURS.map(solidCover)));
    const xs: number[] = [];
    const ys: number[] = [];
    for (let y = 0; y < 630; y++) for (let x = 0; x < 1200; x++) if (at(x, y) === "#ffffff") xs.push(x), ys.push(y);
    expect(xs.length).toBeGreaterThan(1000);
    expect(xs.reduce((a, b) => Math.min(a, b))).toBeGreaterThanOrEqual(56);
    expect(xs.reduce((a, b) => Math.max(a, b))).toBeLessThanOrEqual(1144);
    expect(ys.reduce((a, b) => Math.max(a, b))).toBeLessThan(254);
  });

  test("gives the same bytes for the same covers", async () => {
    const covers = COLOURS.map(solidCover);
    expect((await renderHomeCard(covers)).equals(await renderHomeCard(covers))).toBe(true);
  });

  test("renderHomeCardFile writes the front covers of the five books to og/home.png", async () => {
    await withCovers(HOME_COVER_SLUGS, async (root) => {
      const file = await renderHomeCardFile(root, join(root, "output"));
      expect(file).toBe(join(root, "output", HOME_CARD_PATH));
      expectCoversInOrder(await readFile(file));
    });
  });

  test("a missing front cover fails with the slug", async () => {
    const present = HOME_COVER_SLUGS.filter((slug) => slug !== "state-of-flow");
    await withCovers(present, async (root) => {
      await expect(renderHomeCardFile(root, join(root, "output"))).rejects.toThrow(/^books\/state-of-flow\/front-cover\.svg/);
      expect(existsSync(join(root, "output", HOME_CARD_PATH))).toBe(false);
    });
  });

  test("the five chosen books have a front cover", () => {
    expect(HOME_COVER_SLUGS).toHaveLength(5);
    for (const slug of HOME_COVER_SLUGS) expect(existsSync(join(import.meta.dir, "../../books", slug, "front-cover.svg"))).toBe(true);
  });
});

describe("renderOgCards", () => {
  test("writes every card of every book under output/og", async () => {
    const root = await mkdtemp(join(tmpdir(), "og-cards-all-"));
    try {
      const books = [];
      for (const slug of ["buku-a", "buku-b"]) {
        const bookDir = join(root, "books", slug);
        await mkdir(join(bookDir, "src"), { recursive: true });
        await writeFile(join(bookDir, "cover.svg"), ART_SVG);
        await writeFile(join(bookDir, "src", "SUMMARY.md"), "- [Bab Satu](content/01_satu.md)\n");
        books.push({ slug, title: `Judul ${slug}`, author: "Iwan Kurniawan", chapterCount: 1 });
      }
      const out = join(root, "output");
      expect(await renderOgCards(root, out, books)).toBe(4);
      for (const slug of ["buku-a", "buku-b"]) {
        expect(existsSync(join(out, ogImagePath(slug, "index")))).toBe(true);
        expect(existsSync(join(out, ogImagePath(slug, "content/01_satu")))).toBe(true);
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test("fails for a book without a cover", async () => {
    const root = await mkdtemp(join(tmpdir(), "og-cards-fail-"));
    try {
      const book = { slug: "tanpa-cover", title: "Tanpa Cover", author: "Iwan Kurniawan", chapterCount: 1 };
      await expect(renderOgCards(root, join(root, "output"), [book])).rejects.toThrow(/cover\.svg/);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
