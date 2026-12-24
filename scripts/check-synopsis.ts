/**
 * Gate for the text beside the cover on a book's main page (docs/rules/covers.md, "Synopsis").
 * Every listed book has a `synopsis` in book.toml whose lines fill the height of the cover, so the
 * page never shows a one-line description next to an empty column (owner, 2026-12-24).
 *
 *   bun run check:synopsis [--book <slug>] [--root <dir>]
 *
 * Exit 0 without problems, 1 with problems, 2 for wrong usage or an unknown slug.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { premiumSlugs } from "../functions/lib/premium";
import { CONTRAST_CAPS } from "./check-voice";
import { BRIEF_FILE } from "./covers/brief";
import { MAX_GAP, synopsisFit } from "./builder/synopsis-fit";
import { listBooks } from "./diagrams/books";

const tomlValue = (toml: string, key: string) => toml.match(new RegExp("^" + key + '\\s*=\\s*"([^"]*)"', "m"))?.[1] ?? "";

const FORBIDDEN: [name: string, pattern: RegExp][] = [
  ["em dash", /\u2014/],
  ["emoji", /\p{Extended_Pictographic}/u],
  ["formal pronoun Anda", /\bAnda\b/],
  ["colon", /:(?!\/\/)/],
  ["link", /https?:\/\//],
  ["Markdown", /[*_`#[\]]/],
];

/** What is wrong with the wording; the same house rules as a chapter (GEMINI.md sections 14, 16, 29). */
export function synopsisProblems(synopsis: string): string[] {
  const found = FORBIDDEN.filter(([, pattern]) => pattern.test(synopsis)).map(([name]) => name + " in the synopsis");
  if (CONTRAST_CAPS.some((cap) => new RegExp(cap.pattern.source, cap.pattern.flags.replace("g", "")).test(synopsis))) {
    found.push("contrast framing in the synopsis");
  }
  return found;
}

const listed = (root: string) => {
  const premium = premiumSlugs();
  return fs.existsSync(path.join(root, "books")) ? listBooks(root).filter((slug) => !premium.includes(slug)) : [];
};

export function checkSynopses(root: string, books = listed(root)): string[] {
  if (books.length === 0) return ["no listed books found"];
  const problems: string[] = [];
  for (const slug of books) {
    const dir = path.join(root, "books", slug);
    const where = "books/" + slug + "/book.toml: ";
    const toml = fs.readFileSync(path.join(dir, "book.toml"), "utf8");
    const synopsis = tomlValue(toml, "synopsis");
    let subtitle = "";
    try {
      subtitle = JSON.parse(fs.readFileSync(path.join(dir, BRIEF_FILE), "utf8")).subtitle ?? "";
    } catch {
      // check-front-covers reports a missing or broken brief.
    }
    if (!synopsis) {
      problems.push(where + "synopsis missing; write the back cover text that fills the space beside the cover (docs/rules/covers.md)");
      continue;
    }
    const fit = synopsisFit(tomlValue(toml, "title"), subtitle, synopsis);
    if (!fit.ok) {
      const side = fit.gap > MAX_GAP ? fit.gap + " px beside the cover stay empty" : "the text runs " + -fit.gap + " px past the cover";
      problems.push(where + "synopsis has " + fit.lines + " lines, " + side + "; aim for " + fit.wanted + " lines, about " + fit.wanted * 50 + " characters");
    }
    for (const problem of synopsisProblems(synopsis)) problems.push(where + problem);
  }
  return problems;
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { book: { type: "string" }, root: { type: "string" } } });
  const root = path.resolve(values.root ?? process.cwd());
  const all = listed(root);
  if (values.book !== undefined && !all.includes(values.book)) {
    console.error("no listed book named " + values.book);
    process.exit(2);
  }
  const problems = checkSynopses(root, values.book === undefined ? all : [values.book]);
  for (const p of problems) console.log(p);
  console.log("TOTAL: " + problems.length + " synopsis problems");
  process.exit(problems.length === 0 ? 0 : 1);
}
