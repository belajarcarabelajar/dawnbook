/**
 * Gate for front covers (docs/rules/covers.md): the brief books/<slug>/front-cover.json
 * and the 1000x1500 drawing books/<slug>/front-cover.svg of every listed book.
 * Premium books are skipped, whether or not their folders are present.
 *
 *   bun run check:front-covers [--book <slug>] [--books-file <file>] [--briefs-only] [--root <dir>]
 *
 * Exit 0 without violations, 1 with violations, 2 for wrong usage or an unknown slug.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { premiumSlugs } from "../functions/lib/premium";
import { svgSafetyRules, type CoverViolation } from "./check-covers";
import { BRIEF_FILE, briefProblems, type CoverBrief } from "./covers/brief";
import { FRONT_COVER_FILE, rasterize } from "./covers/images";
import { outlineSlots, type OutlinedSlot, type SlotRole } from "./covers/slots";
import { listBooks } from "./diagrams/books";

const WIDTH = 1000;
const HEIGHT = 1500;
const VIEWBOX = "0 0 " + WIDTH + " " + HEIGHT;
const MAX_FRONT_COVER_BYTES = 100 * 1024;
const MARGIN = 30;
const MIN_MAIN_TITLE_SIZE = 90;
const MIN_TITLE_SIZE = 44;
const MIN_CONTRAST: Record<SlotRole, number> = { title: 3, subtitle: 4.5, author: 4.5 };
const MIN_CARRYING_STROKE = 8;
const MAX_COVERED_SHARE = 0.1;
/** Lab distance up to which a pixel still counts as the slot's fill, so faint grain over the text is fine. */
const MAX_FILL_SHIFT = 10;
export const MIN_COVER_DISTANCE = 18;
const THUMBNAIL_WIDTH = 16;
/** Fine patterns vanish in a tiny drawing, so a thumbnail is averaged from a larger one. */
const THUMBNAIL_RENDER_WIDTH = 320;
const MAX_TYPE_SHARE = 0.25;
const MIN_BOOKS_FOR_VARIETY = 8;

/** Rules about the brief; the command prints every other rule with the drawing's path. */
const BRIEF_RULES = new Set(["missing-brief", "brief", "motif-chapter", "variety"]);

type Finding = [rule: string, message: string];
type Rgb = [r: number, g: number, b: number];

const quoted = (s: string) => '"' + s + '"';

const linear = (channel: number) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]: Rgb) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

function contrast(a: Rgb, b: Rgb): number {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

function lab(rgb: Rgb): [l: number, a: number, b: number] {
  const [r, g, b] = rgb.map(linear);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(luminance(rgb));
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const labDistance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const hexRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const rgbAt = (pixels: Uint8Array, i: number): Rgb => [pixels[i], pixels[i + 1], pixels[i + 2]];

function listedBooks(root: string): string[] {
  const premium = premiumSlugs();
  return listBooks(root).filter((slug) => !premium.includes(slug));
}

function readBriefFile(bookDir: string): { brief: CoverBrief | null; findings: Finding[] } {
  const file = path.join(bookDir, BRIEF_FILE);
  if (!fs.existsSync(file)) return { brief: null, findings: [["missing-brief", "no " + BRIEF_FILE + "; write the brief first (docs/rules/covers.md)"]] };
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    return { brief: null, findings: [["brief", "not valid JSON: " + (error as Error).message]] };
  }
  const problems = briefProblems(raw);
  if (problems.length > 0) return { brief: null, findings: problems.map((problem) => ["brief", problem]) };

  const brief = raw as CoverBrief;
  const src = path.join(bookDir, "src");
  const findings: Finding[] = [];
  for (const { what, chapter } of brief.motifs) {
    const target = path.join(src, chapter);
    if (target.startsWith(src + path.sep) && fs.statSync(target, { throwIfNoEntry: false })?.isFile()) continue;
    findings.push(["motif-chapter", "motif " + quoted(what) + " names " + quoted(chapter) + ", which is not a file under src/; name the chapter the motif comes from"]);
  }
  return { brief, findings };
}

/** Title and author as parseBookMetadata reads them; that function also runs git log for each book, too slow here. */
function bookIdentity(bookDir: string): { title: string; author: string } {
  const toml = fs.readFileSync(path.join(bookDir, "book.toml"), "utf8");
  const authors = toml.replace(/#.*$/gm, "").match(/authors\s*=\s*\[([\s\S]*?)\]/)?.[1] ?? "";
  const names = authors.split(",").map((name) => name.trim().replace(/^['"]|['"]$/g, "").trim()).filter(Boolean);
  return { title: toml.match(/title\s*=\s*"([^"]+)"/)?.[1] ?? "", author: [...new Set(names)].join(", ") || "Iwan Kurniawan" };
}

function textFindings(slots: OutlinedSlot[], bookDir: string, brief: CoverBrief | null): Finding[] {
  const findings: Finding[] = [];
  const book = bookIdentity(bookDir);
  const written = (role: SlotRole) => slots.filter((slot) => slot.role === role).map((slot) => slot.text);

  const title = written("title").join(" ");
  if (title !== book.title) findings.push(["title", "the title slots read " + quoted(title) + ", book.toml says " + quoted(book.title) + "; make the slots match, in document order"]);

  const subtitle = written("subtitle").join(" ");
  if (!subtitle) findings.push(["subtitle", "the cover has no subtitle slot; add the brief's subtitle"]);
  else if (brief && subtitle !== brief.subtitle) findings.push(["subtitle", "the subtitle slots read " + quoted(subtitle) + ", the brief says " + quoted(brief.subtitle) + "; make the slots match the brief"]);

  const authors = written("author");
  if (authors.length !== 1) findings.push(["author", "the cover has " + authors.length + " author slots; use exactly one, with " + quoted(book.author)]);
  else if (authors[0] !== book.author) findings.push(["author", "the author slot reads " + quoted(authors[0]) + ", book.toml says " + quoted(book.author) + "; make the slot match"]);

  if (brief) {
    const used = [...new Set(slots.map((slot) => slot.font))].sort().join(", ");
    const planned = [...new Set(brief.fonts)].sort().join(", ");
    if (used !== planned) findings.push(["brief-fonts", "the slots use " + used + ", the brief lists " + planned + "; make both lists the same"]);
  }

  const titles = slots.filter((slot) => slot.role === "title").sort((a, b) => b.size - a.size);
  titles.forEach((slot, i) => {
    const min = i === 0 ? MIN_MAIN_TITLE_SIZE : MIN_TITLE_SIZE;
    if (slot.size < min) findings.push(["title-size", "title slot " + quoted(slot.text) + " is " + slot.size + " units; " + (i === 0 ? "the largest title slot" : "every other title slot") + " needs at least " + min]);
  });

  for (const { text, box } of slots) {
    if (box.left >= MARGIN && box.top >= MARGIN && box.right <= WIDTH - MARGIN && box.bottom <= HEIGHT - MARGIN) continue;
    const edges = [box.left, box.top, box.right, box.bottom].map(Math.round).join(", ");
    findings.push(["bounds", "text " + quoted(text) + " spans " + edges + " (left, top, right, bottom); keep it " + MARGIN + " units inside the " + WIDTH + "x" + HEIGHT + " canvas"]);
  }
  return findings;
}

/** Byte offsets of the pixels that the slot, drawn alone, fills completely with its fill colour. */
function glyphPixels(slot: OutlinedSlot, fill: Rgb): number[] {
  // Only the text's own box is drawn; on whole units its pixels line up with the full canvas.
  const left = Math.max(0, Math.floor(slot.box.left));
  const top = Math.max(0, Math.floor(slot.box.top));
  const width = Math.min(WIDTH, Math.ceil(slot.box.right)) - left;
  const height = Math.min(HEIGHT, Math.ceil(slot.box.bottom)) - top;
  if (width <= 0 || height <= 0) return [];
  const alone = rasterize('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [left, top, width, height].join(" ") + '" width="' + width + '" height="' + height + '">' + slot.path + "</svg>", width).pixels;
  const offsets: number[] = [];
  for (let i = 0; i < alone.length; i += 4) {
    if (alone[i + 3] !== 255 || alone[i] !== fill[0] || alone[i + 1] !== fill[1] || alone[i + 2] !== fill[2]) continue;
    const pixel = i / 4;
    offsets.push(((top + Math.floor(pixel / width)) * WIDTH + left + (pixel % width)) * 4);
  }
  return offsets;
}

function pixelFindings(svg: string, slots: OutlinedSlot[]): Finding[] {
  const full = rasterize(svg, WIDTH);
  if (full.height !== HEIGHT) return [["bad-viewbox", "the file draws at " + WIDTH + "x" + full.height + "; its width and height must match the canvas, " + WIDTH + " and " + HEIGHT]];
  const shown = full.pixels;
  const artwork = rasterize(slots.reduce((rest, slot) => rest.replace(slot.path, "").replace(slot.shadowPath, ""), svg), WIDTH).pixels;

  // A see-through canvas shows the page behind it, whose colour depends on the theme.
  let clear = 0;
  for (let i = 3; i < artwork.length; i += 4) if (artwork[i] < 255) clear++;
  if (clear > 0) return [["background", clear + " pixels are see-through; fill the whole canvas with an opaque background"]];

  const findings: Finding[] = [];
  for (const slot of slots) {
    const name = slot.role + " " + quoted(slot.text);
    const fill = hexRgb(slot.fill);
    const glyphs = glyphPixels(slot, fill);
    if (glyphs.length === 0) {
      findings.push(["contrast", name + " is too thin or too far off the canvas to measure; use a larger size or a heavier font"]);
      continue;
    }

    const behind = Float64Array.from(glyphs, (i) => contrast(fill, rgbAt(artwork, i))).sort();
    const measured = behind[Math.floor(behind.length / 10)];
    const edge = slot.stroke && slot.strokeWidth >= MIN_CARRYING_STROKE ? contrast(fill, hexRgb(slot.stroke)) : 0;
    const ratio = Math.max(measured, edge);
    const min = MIN_CONTRAST[slot.role];
    if (ratio < min) {
      findings.push(["contrast", name + " has a contrast of " + (Math.floor(ratio * 100) / 100).toFixed(2) + ":1 with the artwork behind it, the minimum is " + min + ":1; change its fill, calm the artwork there, or give it a stroke of " + MIN_CARRYING_STROKE + " units or more"]);
    }

    const fillLab = lab(fill);
    const hidden = glyphs.filter((i) => labDistance(lab(rgbAt(shown, i)), fillLab) > MAX_FILL_SHIFT).length / glyphs.length;
    if (hidden > MAX_COVERED_SHARE) {
      findings.push(["covered", Math.round(hidden * 100) + "% of " + name + " is hidden by artwork drawn over it; move the slot after that artwork in the file"]);
    }
  }
  return findings;
}

const safetyFindings = (svg: string): Finding[] =>
  // Only real text slots are renamed, so any other <text> is still refused; "<slot" keeps the byte count.
  svgSafetyRules(svg.replace(/<text(\s[^>]*\bdata-slot\s*=[^>]*>[^<]*)<\/text\s*>/g, "<slot$1</slot>"), {
    viewBox: VIEWBOX,
    maxBytes: MAX_FRONT_COVER_BYTES,
    drawHint: 'draw with shapes and paths, and write text only as <text data-slot="title|subtitle|author">',
  });

/** A cover that fails here is not measured further, because its rendering cannot be trusted. */
function checkCover(svg: string, bookDir: string, brief: CoverBrief | null): Finding[] {
  const unsafe = safetyFindings(svg);
  if (unsafe.length > 0) return unsafe;
  let outlined: ReturnType<typeof outlineSlots>;
  try {
    outlined = outlineSlots(svg);
  } catch (error) {
    return [["slot", (error as Error).message]];
  }
  return [...textFindings(outlined.slots, bookDir, brief), ...pixelFindings(outlined.svg, outlined.slots)];
}

/** Lab colours of the cover at 16 px wide, or null while the cover cannot be drawn; its own check reports why. */
function thumbnail(svg: string): number[][] | null {
  if (safetyFindings(svg).length > 0) return null;
  try {
    const { pixels } = rasterize(outlineSlots(svg).svg, THUMBNAIL_RENDER_WIDTH);
    const block = THUMBNAIL_RENDER_WIDTH / THUMBNAIL_WIDTH;
    const sums = Array.from({ length: pixels.length / 4 / block ** 2 }, () => [0, 0, 0]);
    for (let i = 0; i < pixels.length; i += 4) {
      const x = (i / 4) % THUMBNAIL_RENDER_WIDTH;
      const y = Math.floor(i / 4 / THUMBNAIL_RENDER_WIDTH);
      const sum = sums[Math.floor(y / block) * THUMBNAIL_WIDTH + Math.floor(x / block)];
      rgbAt(pixels, i).forEach((channel, c) => (sum[c] += channel));
    }
    return sums.map((sum) => lab(sum.map((total) => total / block ** 2) as Rgb));
  } catch {
    return null;
  }
}

function varietyViolations(briefs: Map<string, CoverBrief>, listed: number): CoverViolation[] {
  return [...Map.groupBy(briefs.keys(), (book) => briefs.get(book)!.type)]
    .filter(([, books]) => books.length > listed * MAX_TYPE_SHARE)
    .map(([type, books]) => ({
      book: "*",
      rule: "variety",
      message: books.length + " of " + listed + " books use type " + quoted(type) + ", the limit is " + MAX_TYPE_SHARE * 100 + "%; give some of them another type: " + books.join(", "),
    }));
}

/** The listed books among the named ones; a premium slug is dropped, an unknown slug throws. */
function selectBooks(root: string, listed: string[], named: string[]): string[] {
  const known = [...listed, ...premiumSlugs()];
  const unknown = named.filter((slug) => !known.includes(slug));
  if (unknown.length > 0) throw new Error("no listed book named " + unknown.map(quoted).join(", ") + " under " + path.join(root, "books"));
  return listed.filter((slug) => named.includes(slug));
}

/** The file a violation asks to change, from the repository root. */
export const violationFile = (v: CoverViolation) => "books/" + v.book + "/" + (BRIEF_RULES.has(v.rule) ? BRIEF_FILE : FRONT_COVER_FILE);

/** Violations sorted by book; a rule about the whole set has the book "*". */
export function checkFrontCovers(root: string, opts: { books?: string[]; briefsOnly?: boolean } = {}): CoverViolation[] {
  const listed = listedBooks(root);
  const checked = opts.books ? selectBooks(root, listed, opts.books) : listed;

  const covers = new Map<string, string>();
  const thumbnails = new Map<string, number[][]>();
  if (!opts.briefsOnly) {
    for (const book of listed) {
      const file = path.join(root, "books", book, FRONT_COVER_FILE);
      if (!fs.existsSync(file)) continue;
      const svg = fs.readFileSync(file, "utf8");
      covers.set(book, svg);
      const small = thumbnail(svg);
      if (small) thumbnails.set(book, small);
    }
  }

  const briefs = new Map<string, CoverBrief>();
  const violations: CoverViolation[] = [];
  for (const book of checked) {
    const bookDir = path.join(root, "books", book);
    const { brief, findings } = readBriefFile(bookDir);
    if (brief) briefs.set(book, brief);
    if (!opts.briefsOnly) {
      const svg = covers.get(book);
      if (svg === undefined) findings.push(["missing-cover", "no " + FRONT_COVER_FILE + "; draw one from the brief (docs/rules/covers.md)"]);
      else findings.push(...checkCover(svg, bookDir, brief));

      const own = thumbnails.get(book);
      for (const [other, theirs] of own ? thumbnails : []) {
        if (other === book || theirs.length !== own!.length) continue;
        const distance = own!.reduce((sum, pixel, i) => sum + labDistance(pixel, theirs[i]), 0) / own!.length;
        if (distance < MIN_COVER_DISTANCE) {
          findings.push(["similar", "looks like " + other + " as a thumbnail: distance " + distance.toFixed(1) + ", the minimum is " + MIN_COVER_DISTANCE + "; change the palette or the large shapes"]);
        }
      }
    }
    for (const [rule, message] of findings) violations.push({ book, rule, message });
  }
  const fullSet = checked.length === listed.length && listed.length >= MIN_BOOKS_FOR_VARIETY;
  return fullSet ? [...varietyViolations(briefs, listed.length), ...violations] : violations;
}

if (import.meta.main) {
  const readOptions = () => {
    const { values } = parseArgs({
      options: { book: { type: "string" }, "books-file": { type: "string" }, "briefs-only": { type: "boolean" }, root: { type: "string" } },
    });
    const root = path.resolve(values.root ?? process.cwd());
    const listed = listedBooks(root);
    if (listed.length === 0) throw new Error("no listed books under " + path.join(root, "books"));
    const file = values["books-file"];
    const named = file === undefined ? [] : fs.readFileSync(file, "utf8").split("\n").map((line) => line.trim()).filter(Boolean);
    if (file !== undefined && named.length === 0) throw new Error(file + " names no book");
    if (values.book !== undefined) named.push(values.book);
    selectBooks(root, listed, named);
    return { root, books: named.length > 0 ? named : undefined, briefsOnly: values["briefs-only"] };
  };

  // Only the options are caught: an error inside the check keeps its stack trace and exits 1.
  let options: ReturnType<typeof readOptions>;
  try {
    options = readOptions();
  } catch (error) {
    console.error((error as Error).message);
    console.error("usage: bun run check:front-covers [--book <slug>] [--books-file <file with one slug per line>] [--briefs-only] [--root <dir>]");
    process.exit(2);
  }
  const violations = checkFrontCovers(options.root, options);
  for (const v of violations) console.log(violationFile(v) + " [" + v.rule + "] " + v.message);
  console.log("TOTAL: " + violations.length + " front cover violations");
  process.exit(violations.length === 0 ? 0 : 1);
}
