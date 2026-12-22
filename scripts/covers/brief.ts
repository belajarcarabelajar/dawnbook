/** The cover brief, books/<slug>/front-cover.json: what a front cover shows and why (docs/rules/covers.md). */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { COVER_FONTS } from "./fonts";

export const BRIEF_FILE = "front-cover.json";

export const COVER_TYPES = ["scene", "object-metaphor", "typographic", "geometric", "texture", "comic", "diagram", "handwritten"] as const;
export type CoverType = (typeof COVER_TYPES)[number];

export interface CoverBrief {
  type: CoverType;
  subtitle: string;
  /** One or two sentences: the idea of the cover and why it fits the book. */
  concept: string;
  palette: string[];
  fonts: string[];
  /** Where each drawn motif comes from, so the drawing stays grounded in the book. */
  motifs: { what: string; chapter: string }[];
}

const filled = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const listOf = (v: unknown, ok: (item: unknown) => boolean) => Array.isArray(v) && v.length > 0 && v.every(ok);

const FIELDS: Record<keyof CoverBrief, [expected: string, ok: (v: unknown) => boolean]> = {
  type: ["one of " + COVER_TYPES.join(", "), (v) => COVER_TYPES.includes(v as CoverType)],
  subtitle: ["one phrase without a colon or an em dash", (v) => filled(v) && !/[:\u2014]/.test(v)],
  concept: ["a sentence", filled],
  palette: ["a list of #rrggbb colours", (v) => listOf(v, (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c))],
  fonts: ["a list of ids from scripts/covers/fonts.ts", (v) => listOf(v, (f) => COVER_FONTS.includes(f as string))],
  motifs: [
    'a list of { "what", "chapter" }',
    (v) => listOf(v, (m) => filled((m as { what?: unknown } | null)?.what) && filled((m as { chapter?: unknown } | null)?.chapter)),
  ],
};

export function briefProblems(raw: unknown): string[] {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return ["the brief must be a JSON object"];
  const brief = raw as Record<string, unknown>;
  const problems: string[] = [];
  for (const [key, [expected, ok]] of Object.entries(FIELDS)) {
    if (!ok(brief[key])) problems.push('"' + key + '" must be ' + expected);
  }
  for (const key of Object.keys(brief)) {
    if (!(key in FIELDS)) problems.push('unknown field "' + key + '"');
  }
  return problems;
}

export async function readBrief(bookDir: string): Promise<CoverBrief> {
  const file = path.join(bookDir, BRIEF_FILE);
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    throw new Error(file + ": " + (e as Error).message);
  }
  const problems = briefProblems(raw);
  if (problems.length > 0) throw new Error(file + ": " + problems.join("; "));
  return raw as CoverBrief;
}
