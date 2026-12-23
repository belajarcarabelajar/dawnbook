import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { coverImageUrl, injectSeoAndGating } from "../../scripts/inject-gating";

const SITE = "https://dawnbook.belajarcarabelajar.com";
const LARGE_PREVIEW = '<meta name="robots" content="max-image-preview:large" />';
const NOINDEX = '<meta name="robots" content="noindex" />';
const MDBOOK_NOINDEX = '<meta name="robots" content="noindex">';
const html = "<html><head><title>Bab Satu - Buku Uji</title></head><body><main><p>Kalimat pembuka bab ini cukup panjang untuk menjadi deskripsi halaman.</p></main></body></html>";
const htmlWithRobots = html.replace("</head>", MDBOOK_NOINDEX + "</head>");
const base = {
  pageTitle: "Bab Satu - Buku Uji",
  url: SITE + "/books/buku-uji/content/01_satu",
  isGatedClientSide: false,
};
const robotsMetas = (out: string) => out.match(/<meta[^>]*\brobots\b[^>]*>/gi) ?? [];
function article(out: string) {
  const json = out.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1];
  return JSON.parse(json)["@graph"].find((node: { "@type": string }) => node["@type"] === "Article");
}

const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
function workDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "image-preview-"));
  tempDirs.push(dir);
  return dir;
}
function touch(file: string, content = "x") {
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, content);
}

describe("robots meta", () => {
  test("an indexable page allows large image previews", () => {
    expect(robotsMetas(injectSeoAndGating(html, base))).toEqual([LARGE_PREVIEW]);
  });

  test("a gated chapter allows large image previews", () => {
    expect(robotsMetas(injectSeoAndGating(html, { ...base, isGatedClientSide: true }))).toEqual([LARGE_PREVIEW]);
  });

  test("a noindex page carries noindex alone", () => {
    expect(robotsMetas(injectSeoAndGating(html, { ...base, noindex: true }))).toEqual([NOINDEX]);
  });

  test("a robots meta already on the page stays as it is, with or without the noindex option", () => {
    expect(robotsMetas(injectSeoAndGating(htmlWithRobots, base))).toEqual([MDBOOK_NOINDEX]);
    expect(robotsMetas(injectSeoAndGating(htmlWithRobots, { ...base, noindex: true }))).toEqual([MDBOOK_NOINDEX]);
  });
});

describe("JSON-LD Article image", () => {
  const card = SITE + "/og/buku-uji/index.png";
  const cover = SITE + "/covers/buku-uji-0123456789-640.webp";

  test("lists the share card first, then the cover", () => {
    expect(article(injectSeoAndGating(html, { ...base, ogImage: card, coverImage: cover })).image).toEqual([card, cover]);
  });

  test("lists only the image the page has", () => {
    expect(article(injectSeoAndGating(html, { ...base, ogImage: card })).image).toEqual([card]);
    expect(article(injectSeoAndGating(html, { ...base, coverImage: cover })).image).toEqual([cover]);
  });

  test("is left out when the page has neither, although og:image falls back to the site icon", () => {
    const out = injectSeoAndGating(html, base);
    expect(out).toContain('<meta property="og:image" content="' + SITE + '/icon-512.png" />');
    expect(article(out)).not.toHaveProperty("image");
  });
});

describe("coverImageUrl", () => {
  function output(...names: string[]): string {
    const dir = workDir();
    for (const name of names) touch(join(dir, "covers", name));
    return dir;
  }

  test("finds the 640 px file of the book", () => {
    const dir = output("buku-0123456789-320.webp", "buku-0123456789-640.webp");
    expect(coverImageUrl(dir, "buku")).toBe(SITE + "/covers/buku-0123456789-640.webp");
  });

  test("never takes the cover of a slug that starts or ends with this one", () => {
    const dir = output("buku-dua-abcdef0123-640.webp", "seri-buku-abcdef0123-640.webp");
    expect(coverImageUrl(dir, "buku")).toBeUndefined();
    expect(coverImageUrl(dir, "buku-dua")).toBe(SITE + "/covers/buku-dua-abcdef0123-640.webp");
  });

  test("ignores names without a 10-digit hash or with another ending", () => {
    const dir = output("buku-640.webp", "buku-012345678-640.webp", "buku-0123456789-640.webp.tmp", "buku-0123456789-640.png");
    expect(coverImageUrl(dir, "buku")).toBeUndefined();
  });

  test("returns undefined without a covers folder", () => {
    expect(coverImageUrl(workDir(), "buku")).toBeUndefined();
  });

  test("reads the folder once for all books", () => {
    const dir = output("buku-0123456789-640.webp", "lain-abcdef0123-640.webp");
    coverImageUrl(dir, "buku");
    rmSync(join(dir, "covers"), { recursive: true });
    expect(coverImageUrl(dir, "lain")).toBe(SITE + "/covers/lain-abcdef0123-640.webp");
  });
});

describe("inject-gating.ts over a built book", () => {
  const script = join(import.meta.dir, "../../scripts/inject-gating.ts");
  function build(covers: string[]) {
    const cwd = workDir();
    touch(join(cwd, "output/manifest.json"), JSON.stringify({ chapters: { buku: ["/books/buku/content/01_a.html", "/books/buku/content/02_b.html"] } }));
    for (const page of ["index", "content/01_a", "content/02_b"]) {
      touch(join(cwd, "output/books/buku/" + page + ".html"), html);
      touch(join(cwd, "output/og/buku/" + page + ".png"));
    }
    for (const page of ["toc", "print"]) touch(join(cwd, "output/books/buku/" + page + ".html"), htmlWithRobots);
    touch(join(cwd, "output/books/buku/404.html"), html);
    for (const name of covers) touch(join(cwd, "output/covers", name));
    const result = Bun.spawnSync(["bun", "run", script], { cwd, stdout: "pipe", stderr: "pipe" });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    return (page: string) => readFileSync(join(cwd, "output/books/buku", page), "utf8");
  }

  test("only the book root names the cover, and every page has one robots meta", () => {
    const read = build(["buku-0123456789-320.webp", "buku-0123456789-640.webp", "buku-dua-abcdef0123-640.webp"]);
    expect(article(read("index.html")).image).toEqual([SITE + "/og/buku/index.png", SITE + "/covers/buku-0123456789-640.webp"]);
    expect(article(read("content/01_a.html")).image).toEqual([SITE + "/og/buku/content/01_a.png"]);
    expect(article(read("content/02_b.html")).image).toEqual([SITE + "/og/buku/content/02_b.png"]);
    for (const page of ["index.html", "content/01_a.html", "content/02_b.html"]) {
      expect({ page, robots: robotsMetas(read(page)) }).toEqual({ page, robots: [LARGE_PREVIEW] });
    }
    for (const page of ["toc.html", "print.html"]) {
      expect({ page, robots: robotsMetas(read(page)) }).toEqual({ page, robots: [MDBOOK_NOINDEX] });
      expect(article(read(page))).not.toHaveProperty("image");
    }
    expect(robotsMetas(read("404.html"))).toEqual([NOINDEX]);
  });

  test("a book without a cover file keeps the share card alone", () => {
    expect(article(build([])("index.html")).image).toEqual([SITE + "/og/buku/index.png"]);
  });
});
