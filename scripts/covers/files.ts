/** Names of the cover files in output/covers/, shared by their writer and the scripts that link to them. */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

export const COVER_WIDTHS = [320, 640];

export const coverPath = (slug: string, hash: string, width: number): string => `/covers/${slug}-${hash}-${width}.webp`;

// The whole name is matched, so slug "a" never picks up the cover of slug "a-b".
const LARGE_COVER = /^(.+)-[0-9a-f]{10}-640\.webp$/;

/** Site-relative path of each book's 640 px cover, by slug; empty when no covers were written. */
export function largeCovers(outputDir: string): Map<string, string> {
  const dir = path.join(outputDir, "covers");
  const covers = new Map<string, string>();
  for (const name of existsSync(dir) ? readdirSync(dir) : []) {
    const slug = LARGE_COVER.exec(name)?.[1];
    if (slug) covers.set(slug, `/covers/${name}`);
  }
  return covers;
}
