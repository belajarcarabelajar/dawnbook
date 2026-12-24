/**
 * Does the synopsis fill the space beside the cover on a book's main page (docs/rules/covers.md)?
 * Counts the lines as the browser wraps them, with the site's own fonts, so the gate needs no browser.
 * The numbers mirror the .dawnbook-buku rules in books/shared-header.css at the desktop width.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const COLUMN_WIDTH = 458;
const COVER_HEIGHT = 390;
const LINE = 24;
const TEXT_GAP = 16;
/** Pixels the text may end above or below the foot of the cover: three quarters of a line. */
export const MAX_GAP = 18;

const FONT_DIR = path.resolve(import.meta.dir, "..", "..", "node_modules", "@fontsource");
const SUBSETS = ["latin", "latin-ext"];
const cache = new Map<string, opentype.Font[]>();

function fonts(family: "syne" | "epilogue", weight: number): opentype.Font[] {
  const key = family + "-" + weight;
  let list = cache.get(key);
  if (!list) {
    list = SUBSETS.map((subset) => {
      const buf = readFileSync(path.join(FONT_DIR, family, "files", family + "-" + subset + "-" + weight + "-normal.woff"));
      return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    });
    cache.set(key, list);
  }
  return list;
}

/** Width of one word with kerning, as the browser sets it. */
function measureWith(list: opentype.Font[], text: string, size: number): number {
  const font = list.find((f) => [...text].every((ch) => f.charToGlyph(ch).index !== 0));
  if (font) return font.getAdvanceWidth(text, size);
  return [...text].reduce((sum, ch) => sum + (list.find((f) => f.charToGlyph(ch).index !== 0) ?? list[0]).getAdvanceWidth(ch, size), 0);
}
const measureTitle = (text: string, size: number) => measureWith(fonts("syne", 700), text, size);
const measureBody = (text: string, size: number) => measureWith(fonts("epilogue", 400), text, size);

function countLines(text: string, size: number, measure: (text: string, size: number) => number): number {
  const space = measure(" ", size);
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    // A line may also break after a hyphen.
    word.split(/(?<=-)/).forEach((piece, i) => {
      const width = measure(piece, size);
      const gap = used === 0 || i > 0 ? 0 : space;
      if (used + gap + width <= COLUMN_WIDTH) used += gap + width;
      else {
        lines++;
        used = width;
      }
    });
  }
  return lines;
}

/** The size class of the title, shared with renderBookInfo. */
export const titleClass = (title: string) => (title.length <= 22 ? "pendek" : title.length <= 44 ? "sedang" : "panjang");
const TITLE_SIZE = { pendek: 36.8, sedang: 27.2, panjang: 20.8 };

export function headHeight(title: string, subtitle: string): number {
  const size = TITLE_SIZE[titleClass(title)];
  const titleHeight = size * 1.15 * countLines(title, size, measureTitle) - size * 0.1;
  const subtitleHeight = 7.92 + 24.64 * countLines(subtitle, 17.6, measureBody);
  return titleHeight + subtitleHeight + 28;
}

export interface SynopsisFit {
  lines: number;
  /** How many lines fill the space exactly enough. */
  wanted: number;
  /** Pixels left empty above the foot of the cover; negative when the text runs past it. */
  gap: number;
  ok: boolean;
}

export function synopsisFit(title: string, subtitle: string, synopsis: string): SynopsisFit {
  const room = COVER_HEIGHT - headHeight(title, subtitle) - TEXT_GAP;
  const lines = synopsis.trim() ? countLines(synopsis, 16, measureBody) : 0;
  const gap = Math.round(room - lines * LINE);
  return { lines, wanted: Math.floor((room + 16) / LINE), gap, ok: Math.abs(gap) <= MAX_GAP };
}
