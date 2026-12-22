import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onRequest } from "../../functions/_middleware";
import { buildHeaders } from "../../scripts/builder/template-engine";
import { mockRequest } from "../helpers/mocks";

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

  test("no path skips the middleware, because an encoded ../ under an excluded folder would skip the gate", () => {
    expect(existsSync(join(out, "_routes.json"))).toBe(false);
  });
});

test("a cover file is served without a session lookup and without a cookie", async () => {
  const next = mock(async () => new Response("webp"));
  const ask = (path: string) => onRequest({ request: mockRequest("https://example.com" + path), env: {}, next } as any);
  const res = await ask("/covers/bias-kognitif-0123456789-320.webp");
  expect([res.status, res.headers.get("Set-Cookie"), res.headers.get("X-Content-Type-Options")]).toEqual([200, null, "nosniff"]);
  expect(next).toHaveBeenCalledTimes(1);
});
