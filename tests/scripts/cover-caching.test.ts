import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildHeaders } from "../../scripts/builder/template-engine";

let out = "";
/** Path pattern to its lines, as Pages reads _headers. */
let rules: Record<string, string[]> = {};
beforeAll(async () => {
  out = mkdtempSync(join(tmpdir(), "cover-caching-"));
  await buildHeaders(out);
  let current: string[] = [];
  for (const line of readFileSync(join(out, "_headers"), "utf8").split("\n")) {
    if (/^\S/.test(line)) current = rules[line.trim()] = [];
    else if (line.trim()) current.push(line.trim());
  }
});
afterAll(() => rmSync(out, { recursive: true, force: true }));

describe("caching of /covers/", () => {
  test("covers drop the site-wide no-store value and may be kept for a year", () => {
    // Pages joins the values of every matching rule, so the inherited one must be detached first.
    expect(rules["/covers/*"]).toEqual(["! Cache-Control", "Cache-Control: public, max-age=31536000, immutable"]);
  });

  test("every other path keeps the no-caching rule", () => {
    expect(Object.keys(rules).sort()).toEqual(["/*", "/books/*", "/covers/*"]);
    expect(rules["/*"]).toContain("Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
    expect(rules["/books/*"].some((line) => line.includes("Cache-Control"))).toBe(false);
  });

  test("only covers skip Pages Functions", () => {
    expect(JSON.parse(readFileSync(join(out, "_routes.json"), "utf8"))).toEqual({ version: 1, include: ["/*"], exclude: ["/covers/*"] });
  });
});
