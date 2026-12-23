import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { largeCovers } from "../../scripts/covers/files";
import { writeCoverImages } from "../../scripts/covers/images";

const dir = mkdtempSync(path.join(tmpdir(), "cover-files-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

test("the finder returns the paths the writer made", async () => {
  const slugs = ["bias-kognitif", "filosofi-stoikisme"];
  const manifest = await writeCoverImages(path.resolve(import.meta.dir, "../.."), dir, slugs);
  expect(Object.fromEntries(largeCovers(dir))).toEqual({
    "bias-kognitif": manifest["bias-kognitif"].large,
    "filosofi-stoikisme": manifest["filosofi-stoikisme"].large,
  });
});
