import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COVER_FONTS, loadCoverFont } from "../../scripts/covers/fonts";
import { briefProblems, readBrief } from "../../scripts/covers/brief";
import { outlineSlots, parseSlots } from "../../scripts/covers/slots";
import { COVER_WIDTHS } from "../../scripts/covers/files";
import { renderFrontCover, writeCoverImages } from "../../scripts/covers/images";

const cover = (body: string) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1500" width="1000" height="1500">' +
  '<rect width="1000" height="1500" fill="#14163a"/>' + body + "</svg>";
const slot = (role: string, text: string, y: number, extra = "") =>
  '<text data-slot="' + role + '" data-font="anton-400" x="60" y="' + y + '" font-size="120" fill="#ffffff"' + extra + ">" + text + "</text>";
const sample = cover(slot("title", "Bias", 300) + slot("title", "Kognitif", 450) + slot("subtitle", "Sebab &amp; akibat", 700) + slot("author", "Iwan Kurniawan", 1400));

const brief = {
  type: "typographic",
  subtitle: "Sebab dan akibat",
  concept: "Letters lean until they fall.",
  palette: ["#14163a", "#ffffff"],
  fonts: ["anton-400"],
  motifs: [{ what: "leaning letters", chapter: "content/01_a.md" }],
};

const webpWidth = (bytes: Uint8Array) => new Bun.Image(bytes).metadata().then((m) => [m.width, m.height]);

describe("cover fonts", () => {
  test("every listed font file parses and draws the letters of an Indonesian title", () => {
    expect(COVER_FONTS.length).toBeGreaterThan(17);
    for (const id of COVER_FONTS) {
      const font = loadCoverFont(id);
      for (const ch of "Sebab-Akibat, Kenapa?") expect([id, ch, font.charToGlyph(ch).index > 0]).toEqual([id, ch, true]);
    }
  });

  test("a font outside the list is refused by name", () => {
    expect(() => loadCoverFont("comic-sans-400")).toThrow(/comic-sans-400/);
    expect(() => loadCoverFont("anton-900")).toThrow(/anton-900/);
  });
});

describe("text slots", () => {
  test("slots are read in document order with their entities decoded", () => {
    expect(parseSlots(sample).map((s) => [s.role, s.text])).toEqual([
      ["title", "Bias"],
      ["title", "Kognitif"],
      ["subtitle", "Sebab & akibat"],
      ["author", "Iwan Kurniawan"],
    ]);
  });

  test("a slot inside a comment does not count", () => {
    expect(parseSlots(cover("<!-- " + slot("title", "Lama", 100) + " -->" + slot("title", "Baru", 200))).map((s) => s.text)).toEqual(["Baru"]);
  });

  test("outlining leaves no text element and keeps the drawing", () => {
    const { svg, slots } = outlineSlots(sample);
    expect(svg).not.toContain("<text");
    expect(svg).toContain('<rect width="1000" height="1500" fill="#14163a"/>');
    expect(slots.length).toBe(4);
    expect(slots[0].box.left).toBeGreaterThanOrEqual(55);
    expect(slots[0].box.top).toBeGreaterThan(150);
    expect(slots[0].box.bottom).toBeLessThan(310);
  });

  test("text-anchor end puts the right edge at x", () => {
    const end = outlineSlots(cover(slot("title", "Bias", 300, ' text-anchor="end"').replace('x="60"', 'x="900"'))).slots[0];
    expect(end.box.right).toBeGreaterThan(880);
    expect(end.box.right).toBeLessThanOrEqual(901);
  });

  test("a rotated slot reports its rotated box", () => {
    const turned = outlineSlots(cover(slot("title", "Bias", 300, ' transform="rotate(90 60 300)"'))).slots[0];
    expect(turned.box.bottom - turned.box.top).toBeGreaterThan(turned.box.right - turned.box.left);
  });

  test("data-case upper draws capitals and keeps the written text", () => {
    const upper = outlineSlots(cover(slot("title", "bias", 300, ' data-case="upper"'))).slots[0];
    const typed = outlineSlots(cover(slot("title", "BIAS", 300))).slots[0];
    expect(upper.text).toBe("bias");
    expect(upper.box).toEqual(typed.box);
  });

  test("data-shadow draws a second, shifted copy below the letters and counts once as text", () => {
    const { svg, slots } = outlineSlots(cover(slot("title", "Bias", 300, ' data-shadow="4 5 #e4dcc6"')));
    const paths = [...svg.matchAll(/<path [^>]*fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]);
    expect(paths).toEqual(["#e4dcc6", "#ffffff"]);
    expect(slots.length).toBe(1);
    expect(slots[0].path).not.toContain("#e4dcc6");
  });

  test.each([
    ["a shadow without a colour", slot("title", "Bias", 300, ' data-shadow="4 5"'), /data-shadow/],
    ["a character the font cannot draw", slot("title", "語", 300), /語/],
    ["a role that does not exist", slot("heading", "Bias", 300), /heading/],
    ["an attribute the renderer would ignore", slot("title", "Bias", 300, ' font-family="Arial"'), /font-family/],
    ["a transform other than rotate", slot("title", "Bias", 300, ' transform="skewX(10)"'), /skewX/],
    ["nested text elements", slot("title", "<tspan>Bias</tspan>", 300), /plain text/],
    ["a slot inside a group", "<g>" + slot("title", "Bias", 300) + "</g>", /group/],
    ["a fill that is not a hex colour", slot("title", "Bias", 300).replace("#ffffff", "url(#g)"), /fill/],
  ])("refuses %s", (_name, body, message) => {
    expect(() => outlineSlots(cover(body))).toThrow(message);
  });
});

describe("cover images", () => {
  test("a cover renders to WebP at the asked width, with the same bytes each time", async () => {
    const first = await renderFrontCover(sample, 320);
    const second = await renderFrontCover(sample, 320);
    expect(await webpWidth(first)).toEqual([320, 480]);
    expect(Buffer.compare(Buffer.from(first), Buffer.from(second))).toBe(0);
  });

  describe("written files", () => {
    let root = "";
    beforeAll(async () => {
      root = await mkdtemp(join(tmpdir(), "front-cover-"));
      await mkdir(join(root, "books", "uji"), { recursive: true });
    });
    afterAll(() => rm(root, { recursive: true, force: true }));

    test("both sizes are written under /covers/, and a changed drawing changes the names", async () => {
      const file = join(root, "books", "uji", "front-cover.svg");
      await writeFile(file, sample);
      const before = (await writeCoverImages(root, join(root, "out"), ["uji"])).uji;
      await writeFile(file, sample.replace("#14163a", "#202020"));
      const after = (await writeCoverImages(root, join(root, "out"), ["uji"])).uji;

      expect(COVER_WIDTHS).toEqual([320, 640]);
      expect(before.small).toMatch(/^\/covers\/uji-[0-9a-f]{10}-320\.webp$/);
      expect(before.large).toMatch(/^\/covers\/uji-[0-9a-f]{10}-640\.webp$/);
      expect(after.small).not.toBe(before.small);
      expect(await webpWidth(await readFile(join(root, "out", after.large)))).toEqual([640, 960]);
      // Covers of an earlier run are gone, so a book taken off the homepage leaves no file behind.
      expect((await readdir(join(root, "out", "covers"))).length).toBe(2);
    });

    test("a book without a front cover stops the run by name", async () => {
      await mkdir(join(root, "books", "kosong"), { recursive: true });
      await expect(writeCoverImages(root, join(root, "out"), ["kosong"])).rejects.toThrow(/kosong/);
    });
  });
});

describe("cover brief", () => {
  test("a complete brief has no problems", () => {
    expect(briefProblems(brief)).toEqual([]);
  });

  test.each([
    ["type", "poster"],
    ["type", undefined],
    ["subtitle", " "],
    ["subtitle", "Bias: sebab dan akibat"],
    ["subtitle", "Bias \u2014 sebab dan akibat"],
    ["concept", ""],
    ["palette", ["blue"]],
    ["palette", []],
    ["fonts", ["comic-sans-400"]],
    ["motifs", []],
    ["motifs", [{ what: "x" }]],
  ])("reports a bad %s", (key, value) => {
    const problems = briefProblems({ ...brief, [key]: value });
    expect(problems.length).toBe(1);
    expect(problems[0]).toContain(key);
  });

  test("an unknown field is reported, so a typo is not ignored", () => {
    expect(briefProblems({ ...brief, sutitle: "x" })[0]).toContain("sutitle");
  });

  test("readBrief names the file when the JSON is broken", async () => {
    const dir = await mkdtemp(join(tmpdir(), "brief-"));
    try {
      await writeFile(join(dir, "front-cover.json"), "{");
      await expect(readBrief(dir)).rejects.toThrow(/front-cover\.json/);
      await writeFile(join(dir, "front-cover.json"), JSON.stringify(brief));
      expect((await readBrief(dir)).subtitle).toBe("Sebab dan akibat");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
