import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateSitePages } from "../../scripts/builder/template-engine";
import type { BuiltBook } from "../../scripts/builder/metadata";

const ROOT = join(import.meta.dir, "../..");
const BASE = "https://dawnbook.belajarcarabelajar.com";

const INDEXABLE: Record<string, string> = {
  "index.html": `${BASE}/`,
  "about.html": `${BASE}/about`,
  "contribute.html": `${BASE}/contribute`,
  "donate.html": `${BASE}/donate`,
  "appreciation.html": `${BASE}/appreciation`,
  "statistics.html": `${BASE}/statistics`,
  "dmca.html": `${BASE}/dmca`,
};
const NOINDEX = ["sign-in.html", "sign-up.html", "kuis.html"];
const ALL = [...Object.keys(INDEXABLE), ...NOINDEX];

const builtBooks: BuiltBook[] = [
  {
    slug: "seo-fixture",
    title: "SEO Fixture",
    author: "Tester",
    chapterCount: 1,
    emoji: "x",
    chapters: ["content/01_x.md"],
    mtimeMs: 0,
    formattedDate: "",
  },
];

let outDir = "";
const pages: Record<string, string> = {};

beforeAll(async () => {
  outDir = mkdtempSync(join(tmpdir(), "dawnbook-hub-seo-"));
  try {
    await generateSitePages(ROOT, outDir, builtBooks, { "seo-fixture": { small: "/covers/seo-fixture-320.webp", large: "/covers/seo-fixture-640.webp" } }, {});
    for (const name of ALL) pages[name] = readFileSync(join(outDir, name), "utf8");
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

afterAll(() => {
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

function head(page: string): string {
  const m = /<head>([\s\S]*?)<\/head>/.exec(page);
  if (!m) throw new Error("no <head> in page");
  return m[1];
}

function canonicals(page: string): string[] {
  return [...page.matchAll(/<link rel="canonical" href="([^"]*)">/g)].map((m) => m[1]);
}

function description(page: string): string {
  const all = [...head(page).matchAll(/<meta name="description" content="([^"]*)">/g)];
  if (all.length !== 1) throw new Error(`expected one description, got ${all.length}`);
  return all[0][1];
}

function robots(page: string): string[] {
  return page.match(/<meta[^>]*\bname="robots"[^>]*>/g) ?? [];
}

function shareTags(page: string): Record<string, string> {
  const tags = [...head(page).matchAll(/<meta (?:property|name)="((?:og|twitter):[^"]*)" content="([^"]*)">/g)];
  const byName = Object.fromEntries(tags.map((m) => [m[1], m[2]]));
  if (Object.keys(byName).length !== tags.length) throw new Error("duplicate share tag");
  return byName;
}

const NOINDEX_META = '<meta name="robots" content="noindex">';
const INDEXABLE_META = '<meta name="robots" content="max-image-preview:large">';
const HOME_TITLE = "Dawnbook | Buku Belajar Gratis Berbahasa Indonesia";
const HOME_DESCRIPTION =
  "Kumpulan buku belajar gratis berbahasa Indonesia tentang psikologi, filsafat, ekonomi, sains, dan teknologi. Baca langsung di browser, bab demi bab.";

describe("hub canonical links", () => {
  for (const [name, href] of Object.entries(INDEXABLE)) {
    test(`${name} has exactly one canonical, in <head>, pointing at ${href}`, () => {
      expect(canonicals(pages[name])).toEqual([href]);
      expect(canonicals(head(pages[name]))).toEqual([href]);
    });
  }
  for (const name of NOINDEX) {
    test(`${name} has no canonical`, () => {
      expect(canonicals(pages[name])).toEqual([]);
    });
  }
});

describe("hub robots meta", () => {
  for (const name of NOINDEX) {
    test(`${name} carries only noindex, in <head>`, () => {
      expect(robots(pages[name])).toEqual([NOINDEX_META]);
      expect(robots(head(pages[name]))).toEqual([NOINDEX_META]);
    });
  }
  for (const name of Object.keys(INDEXABLE)) {
    test(`${name} allows large image previews and is not noindex`, () => {
      expect(robots(pages[name])).toEqual([INDEXABLE_META]);
      expect(robots(head(pages[name]))).toEqual([INDEXABLE_META]);
    });
  }
  test("public/offline.html carries noindex in <head>", () => {
    const offline = readFileSync(join(ROOT, "public/offline.html"), "utf8");
    expect(head(offline)).toContain(NOINDEX_META);
  });
});

describe("hub pages declare Indonesian", () => {
  const htmlLang = (page: string) => [...page.matchAll(/<html\b[^>]*\blang="([^"]*)"/g)].map((m) => m[1]);
  for (const name of ALL) {
    test(`${name} has <html lang="id">`, () => {
      expect(htmlLang(pages[name])).toEqual(["id"]);
    });
  }
  for (const rel of ["public/offline.html", "scripts/public/offline.html", "public/404.html"]) {
    test(`${rel} has <html lang="id">`, () => {
      expect(htmlLang(readFileSync(join(ROOT, rel), "utf8"))).toEqual(["id"]);
    });
  }
});

describe("hub titles", () => {
  const titles = (page: string) => [...head(page).matchAll(/<title>([^<]*)<\/title>/g)].map((m) => m[1]);
  test("the home has its own title", () => {
    expect(titles(pages["index.html"])).toEqual([HOME_TITLE]);
  });
  test("the other pages keep the platform suffix", () => {
    expect(ALL.filter((n) => n !== "index.html").map((n) => titles(pages[n]))).toEqual([
      ["About | Dawnbook Platform"],
      ["Contribute | Dawnbook Platform"],
      ["Donate | Dawnbook Platform"],
      ["Appreciation | Dawnbook Platform"],
      ["Statistics | Dawnbook Platform"],
      ["DMCA Notice | Dawnbook Platform"],
      ["Sign In | Dawnbook Platform"],
      ["Sign Up | Dawnbook Platform"],
      ["Skor Kuis | Dawnbook Platform"],
    ]);
  });
});

describe("hub share tags", () => {
  test("the home carries the full Open Graph and Twitter set", () => {
    expect(shareTags(pages["index.html"])).toEqual({
      "og:title": HOME_TITLE,
      "og:description": HOME_DESCRIPTION,
      "og:type": "website",
      "og:url": `${BASE}/`,
      "og:image": `${BASE}/og/home.png`,
      "og:image:width": "1200",
      "og:image:height": "630",
      "og:image:alt": "Lima sampul buku Dawnbook",
      "og:locale": "id_ID",
      "og:site_name": "Dawnbook",
      "twitter:card": "summary_large_image",
      "twitter:title": HOME_TITLE,
      "twitter:description": HOME_DESCRIPTION,
      "twitter:image": `${BASE}/og/home.png`,
    });
  });
  for (const name of ALL.filter((n) => n !== "index.html")) {
    test(`${name} has no share tags`, () => {
      expect(shareTags(pages[name])).toEqual({});
    });
  }
});

describe("hub meta descriptions", () => {
  test("the home describes the book collection in Indonesian", () => {
    expect(description(pages["index.html"])).toBe(HOME_DESCRIPTION);
  });
  test("the indexable pages have pairwise distinct descriptions", () => {
    const descs = Object.keys(INDEXABLE).map((n) => description(pages[n]));
    expect(new Set(descs).size).toBe(descs.length);
  });
  for (const name of Object.keys(INDEXABLE)) {
    test(`${name} description is non-empty, under 160 characters, with no em dash`, () => {
      const d = description(pages[name]);
      expect(d.length).toBeGreaterThan(0);
      expect(d.length).toBeLessThan(160);
      expect(d).not.toContain("—");
    });
  }
});

describe("hub links point at extensionless URLs", () => {
  for (const name of ALL) {
    test(`${name} has no root-relative .html link`, () => {
      expect(pages[name].match(/href="\/[a-z-]+\.html/g) ?? []).toEqual([]);
      expect(pages[name].match(/redirect_url=\/[a-z-]+\.html/g) ?? []).toEqual([]);
    });
  }
  test("the nav links every hub page by its extensionless path", () => {
    for (const p of ["/about", "/statistics", "/contribute", "/donate", "/dmca"]) {
      expect(pages["index.html"]).toContain(`href="${p}"`);
    }
  });
  test("book card links are left alone", () => {
    expect(pages["index.html"]).toContain('href="/books/seo-fixture/"');
  });
});
