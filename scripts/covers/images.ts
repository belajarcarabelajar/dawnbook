/** Turns front covers into the WebP files the homepage shows (docs/rules/covers.md). */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { outlineSlots } from "./slots";

export const FRONT_COVER_FILE = "front-cover.svg";
export const COVER_WIDTHS = [320, 640];
const RASTER_WIDTH = 1000;
const WEBP_QUALITY = 82;

export interface CoverImage {
  /** Site-relative path of the 320 px file. */
  small: string;
  /** Site-relative path of the 640 px file. */
  large: string;
}
export type CoverManifest = Record<string, CoverImage>;

/** RGBA pixels and PNG of an SVG that no longer holds text, drawn without system fonts. */
export function rasterize(svg: string, width: number) {
  return new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: false } }).render();
}

export const frontCoverPng = (svg: string, width: number): Buffer => rasterize(outlineSlots(svg).svg, width).asPng();

const toWebp = (png: Uint8Array, width: number): Promise<Uint8Array> => new Bun.Image(png).resize(width).webp({ quality: WEBP_QUALITY }).bytes();

export const renderFrontCover = (svg: string, width: number): Promise<Uint8Array> => toWebp(frontCoverPng(svg, RASTER_WIDTH), width);

/**
 * Writes both sizes of every cover to output/covers/, which is emptied first. The names carry a hash
 * of the image bytes, because browsers keep this folder for a year.
 */
export async function writeCoverImages(rootDir: string, outputDir: string, slugs: string[]): Promise<CoverManifest> {
  await rm(path.join(outputDir, "covers"), { recursive: true, force: true });
  await mkdir(path.join(outputDir, "covers"), { recursive: true });
  const manifest: CoverManifest = {};
  for (const slug of slugs) {
    let files: Uint8Array[];
    try {
      const png = frontCoverPng(await readFile(path.join(rootDir, "books", slug, FRONT_COVER_FILE), "utf8"), RASTER_WIDTH);
      files = await Promise.all(COVER_WIDTHS.map((width) => toWebp(png, width)));
    } catch (e) {
      throw new Error("books/" + slug + "/" + FRONT_COVER_FILE + ": " + (e as Error).message);
    }
    const hash = createHash("sha256");
    for (const bytes of files) hash.update(bytes);
    const id = hash.digest("hex").slice(0, 10);
    const [small, large] = COVER_WIDTHS.map((width) => "/covers/" + slug + "-" + id + "-" + width + ".webp");
    await writeFile(path.join(outputDir, small), files[0]);
    await writeFile(path.join(outputDir, large), files[1]);
    manifest[slug] = { small, large };
  }
  return manifest;
}
