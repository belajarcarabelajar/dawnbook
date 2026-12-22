/**
 * Renders front covers to look at them before they ship (docs/rules/covers.md).
 *
 *   bun run covers:preview <slug>... [--books-file <file>] [--out <dir>] [--root <dir>]
 *
 * Writes <slug>.png (1000 px wide), sheet.png (covers side by side) and
 * shelf.png (the same covers as narrow as on a 360 px phone).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { FRONT_COVER_FILE, frontCoverPng, rasterize } from "./covers/images";

const GAP = 24;

/** PNG with every cover at the given width, columns per row, on a neutral grey. */
function sheet(covers: Uint8Array[], width: number, columns: number): Buffer {
  const height = width * 1.5;
  const totalWidth = Math.min(columns, covers.length) * (width + GAP) + GAP;
  const totalHeight = Math.ceil(covers.length / columns) * (height + GAP) + GAP;
  const images = covers.map((png, i) => {
    const x = GAP + (i % columns) * (width + GAP);
    const y = GAP + Math.floor(i / columns) * (height + GAP);
    return '<image x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" href="data:image/png;base64,' + Buffer.from(png).toString("base64") + '"/>';
  });
  return rasterize(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + totalWidth + '" height="' + totalHeight + '"><rect width="100%" height="100%" fill="#777777"/>' + images.join("") + "</svg>",
    totalWidth,
  ).asPng();
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { "books-file": { type: "string" }, out: { type: "string" }, root: { type: "string" } },
});
const listed = values["books-file"] ? readFileSync(values["books-file"], "utf8").split("\n").map((line) => line.trim()).filter(Boolean) : [];
const slugs = [...listed, ...positionals];
if (slugs.length === 0) {
  console.error("usage: bun run covers:preview <slug>... [--books-file <file>] [--out <dir>] [--root <dir>]");
  process.exit(2);
}

const root = path.resolve(values.root ?? process.cwd());
const out = path.resolve(values.out ?? path.join(tmpdir(), "dawnbook-cover-preview"));
mkdirSync(out, { recursive: true });
const covers = slugs.map((slug) => {
  const file = path.join(root, "books", slug, FRONT_COVER_FILE);
  try {
    const png = frontCoverPng(readFileSync(file, "utf8"), 1000);
    writeFileSync(path.join(out, slug + ".png"), png);
    return png;
  } catch (e) {
    console.error(file + ": " + (e as Error).message);
    process.exit(1);
  }
});
const shrink = (width: number) => Promise.all(covers.map((png) => new Bun.Image(png).resize(width).png().bytes()));
writeFileSync(path.join(out, "sheet.png"), sheet(await shrink(400), 400, 4));
writeFileSync(path.join(out, "shelf.png"), sheet(await shrink(154), 154, 8));
console.log(out);
