// Marks the paid files of each premium book in the build, so that functions/_middleware.ts
// recognises a paid page by its content, whatever address it was asked for.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { isPremiumPublicPage, MARKER_WINDOW, markedPremiumSlug, premiumMarker } from "../../functions/lib/premium";

const DOCTYPE = /^\s*<!doctype html>/i;

/** Paths, relative to the output folder, of the files only a buyer may open. */
function paidFiles(outputDir: string, slug: string): string[] {
  const dir = join(outputDir, "books", slug);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name !== ".nojekyll")
    .map((f) => join(f.parentPath, f.name).slice(outputDir.length + 1))
    .filter((path) => !isPremiumPublicPage("/" + path.split("/").map(encodeURIComponent).join("/")))
    .sort();
}

function withMarker(path: string, text: string, slug: string): string {
  const marker = premiumMarker(slug);
  if (extname(path) === ".js") return "/*" + marker + "*/" + text;
  return text.replace(DOCTYPE, (doctype) => doctype + "<!--" + marker + "-->");
}

const isMarked = (text: string, slug: string) => markedPremiumSlug(text.slice(0, MARKER_WINDOW)) === slug;

/** Marks what can carry a marker and returns how many files it changed. */
export function markPremiumPages(outputDir: string, slugs: string[]): number {
  let changed = 0;
  for (const slug of slugs) {
    for (const path of paidFiles(outputDir, slug)) {
      if (![".html", ".js"].includes(extname(path))) continue;
      const text = readFileSync(join(outputDir, path), "utf8");
      if (isMarked(text, slug)) continue;
      const marked = withMarker(path, text, slug);
      if (marked === text) continue;
      writeFileSync(join(outputDir, path), marked);
      changed++;
    }
  }
  return changed;
}

/** Paid files the middleware could not recognise; the build stops on any. */
export function unmarkedPremiumPages(outputDir: string, slugs: string[]): string[] {
  return slugs.flatMap((slug) =>
    paidFiles(outputDir, slug).filter((path) => !isMarked(readFileSync(join(outputDir, path), "utf8"), slug)),
  );
}
