import { expect, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";

const css = readFileSync(join(import.meta.dir, "../../books/shared-header.css"), "utf-8");

function declarationsFor(selector: string): string[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const found: string[] = [];
  for (const match of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = match[1].split(",").map((s) => s.trim());
    if (selectors.includes(selector)) found.push(match[2]);
  }
  return found;
}

test("the quiz result paragraph shows a keyboard focus outline drawn in a theme variable", () => {
  const outlines = declarationsFor(".dawnbook-kuis-hasil:focus-visible")
    .flatMap((body) => body.split(";"))
    .map((decl) => decl.trim())
    .filter((decl) => /^outline\s*:/.test(decl));
  expect(outlines.length).toBe(1);
  expect(outlines[0]).toMatch(/var\(--[a-z-]+\)/);
  expect(outlines[0]).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  expect(outlines[0]).not.toMatch(/:\s*none/);
});

test("a hidden quiz part stays hidden although its class sets a display", () => {
  expect(declarationsFor(".dawnbook-kuis [hidden]").join()).toContain("display: none");
});
