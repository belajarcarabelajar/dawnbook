import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { markedPremiumSlug, premiumMarker, setPremiumRegistryForTest } from "../../functions/lib/premium";
import { markPremiumPages, unmarkedPremiumPages } from "../../scripts/premium/mark-pages";

const HTML = '<!DOCTYPE HTML>\n<html lang="id"><head></head><body>Isi</body></html>';

describe("marking the paid pages of a build", () => {
  let out: string;
  const put = (path: string, text: string) => {
    mkdirSync(dirname(join(out, path)), { recursive: true });
    writeFileSync(join(out, path), text);
  };
  const read = (path: string) => readFileSync(join(out, path), "utf8");

  beforeEach(() => {
    setPremiumRegistryForTest({ berbayar: { products: ["P"], productUrl: "https://belajarcarabelajar.com/product/x" } });
    out = mkdtempSync(join(tmpdir(), "mark-pages-"));
    for (const page of ["index.html", "404.html", "toc.html", "print.html", "content/01_awal.html", "content/02_lanjut.html"]) put("books/berbayar/" + page, HTML);
    put("books/berbayar/searchindex-1a.js", "window.search = {}");
    put("books/berbayar/book-1a.js", "var a");
    put("books/berbayar/.nojekyll", "");
    put("books/gratis/content/02_lanjut.html", HTML);
  });
  afterEach(() => {
    setPremiumRegistryForTest(null);
    rmSync(out, { recursive: true, force: true });
  });

  test("marks every gated page and the search index, and leaves the free pages alone", () => {
    expect(unmarkedPremiumPages(out, ["berbayar"])).toEqual([
      "books/berbayar/content/02_lanjut.html",
      "books/berbayar/print.html",
      "books/berbayar/searchindex-1a.js",
    ]);
    expect(markPremiumPages(out, ["berbayar"])).toBe(3);
    expect(unmarkedPremiumPages(out, ["berbayar"])).toEqual([]);
    expect(read("books/berbayar/content/02_lanjut.html")).toBe(HTML.replace("<!DOCTYPE HTML>", "<!DOCTYPE HTML><!--" + premiumMarker("berbayar") + "-->"));
    expect(read("books/berbayar/searchindex-1a.js")).toBe("/*" + premiumMarker("berbayar") + "*/window.search = {}");
    for (const page of ["index.html", "404.html", "toc.html", "content/01_awal.html"]) expect(read("books/berbayar/" + page)).toBe(HTML);
    expect(read("books/gratis/content/02_lanjut.html")).toBe(HTML);
  });

  test("marking twice changes nothing", () => {
    markPremiumPages(out, ["berbayar"]);
    const once = read("books/berbayar/content/02_lanjut.html");
    expect(markPremiumPages(out, ["berbayar"])).toBe(0);
    expect(read("books/berbayar/content/02_lanjut.html")).toBe(once);
  });

  test("a gated file of a kind that cannot carry the marker is reported, not ignored", () => {
    put("books/berbayar/content/lampiran.pdf", "%PDF");
    markPremiumPages(out, ["berbayar"]);
    expect(unmarkedPremiumPages(out, ["berbayar"])).toEqual(["books/berbayar/content/lampiran.pdf"]);
  });

  test("a page without a doctype is reported", () => {
    put("books/berbayar/content/03_aneh.html", "<p>Isi</p>");
    markPremiumPages(out, ["berbayar"]);
    expect(unmarkedPremiumPages(out, ["berbayar"])).toEqual(["books/berbayar/content/03_aneh.html"]);
  });

  test("the marker is read only near the start of a file", () => {
    expect(markedPremiumSlug(HTML)).toBeNull();
    expect(markedPremiumSlug("<!DOCTYPE HTML><!--" + premiumMarker("berbayar") + "-->")).toBe("berbayar");
  });
});
