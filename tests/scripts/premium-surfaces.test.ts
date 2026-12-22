import { afterEach, describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { setPremiumRegistryForTest } from "../../functions/lib/premium";
import { runMigration } from "../../scripts/migrate-to-d1";
import { generateSitePages } from "../../scripts/builder/template-engine";
import { generateSitemap } from "../../scripts/generate-sitemap";
import type { BuiltBook } from "../../scripts/builder/metadata";

const ROOT = join(import.meta.dir, "../..");
const FIXTURE_BOOKS = join(import.meta.dir, "../fixtures/premium-surfaces/books");
const BASE = "https://dawnbook.belajarcarabelajar.com";

const chaptersOf = (slug: string) => [
  `/books/${slug}/content/01_bab-satu.html`,
  `/books/${slug}/content/02_bab-dua.html`,
];

function premiumOnly(slug: string) {
  setPremiumRegistryForTest({
    [slug]: { products: ["prod-uji"], productUrl: "https://example.com/produk" },
  });
}

function book(slug: string): BuiltBook {
  return {
    slug,
    title: `Judul ${slug}`,
    author: "Penulis Uji",
    chapterCount: 2,
    emoji: "📖",
    chapters: chaptersOf(slug),
    mtimeMs: 1,
    formattedDate: "",
  };
}

const temps: string[] = [];
async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "dawnbook-premium-surfaces-"));
  temps.push(dir);
  return dir;
}

afterEach(async () => {
  setPremiumRegistryForTest(null);
  await Promise.all(temps.splice(0).map((d) => rm(d, { recursive: true, force: true })));
});

describe("seeder (scripts/migrate-to-d1.ts)", () => {
  test("writes an empty content_md for a premium book and the text for a free one", async () => {
    premiumOnly("buku-premium");
    const root = await tempDir();
    const executed: string[] = [];
    await runMigration({
      rootDir: root,
      booksDir: FIXTURE_BOOKS,
      executeCommand: async (sql) => {
        executed.push(sql);
      },
    });

    const seed = await readFile(join(root, "db", "seed.sql"), "utf8");
    const all = seed + "\n" + executed.join("\n");
    expect(all).not.toContain("PREMIUM-BAB-SATU-TEKS");
    expect(all).not.toContain("PREMIUM-BAB-DUA-TEKS");
    expect(all).toContain("GRATIS-BAB-DUA-TEKS");

    const premiumStmt = seed.split("\n\n").find((s) => s.includes("'buku-premium'"));
    expect(premiumStmt).toBeDefined();
    expect(premiumStmt).toContain("'Buku Premium Uji'");
    expect(premiumStmt).toMatch(/'Uji',\n  '',\n/);
  });
});

describe("hub (scripts/builder/template-engine.ts)", () => {
  async function renderHub(): Promise<{ index: string; manifest: Record<string, unknown> }> {
    premiumOnly("buku-premium");
    const out = await tempDir();
    const covers = { "buku-gratis": { small: "/covers/buku-gratis-320.webp", large: "/covers/buku-gratis-640.webp" } };
    await generateSitePages(ROOT, out, [book("buku-premium"), book("buku-gratis")], covers, {});
    return {
      index: await readFile(join(out, "index.html"), "utf8"),
      manifest: JSON.parse(await readFile(join(out, "manifest.json"), "utf8")),
    };
  }

  function card(index: string, slug: string): string {
    const start = index.indexOf(`data-slug="${slug}"`);
    expect(start).toBeGreaterThan(-1);
    return index.slice(start, index.indexOf("</a>", start));
  }

  test("manifest lists only the built premium slugs and keeps the existing keys", async () => {
    const { manifest } = await renderHub();
    expect(manifest.premium).toEqual(["buku-premium"]);
    expect(manifest.books).toEqual(["buku-premium", "buku-gratis"]);
    expect((manifest.chapters as Record<string, string[]>)["buku-gratis"]).toEqual(chaptersOf("buku-gratis"));
  });

  test("a premium book is hidden from the hub and a free card stays listed", async () => {
    const { index } = await renderHub();
    expect(index).not.toContain(`data-slug="buku-premium"`);
    expect(index).not.toContain("/books/buku-premium/");
    expect(index).not.toContain("data-premium");
    expect(card(index, "buku-gratis")).not.toContain("Premium");
    expect(card(index, "buku-gratis")).toContain("Judul buku-gratis");
  });
});

describe("sitemap (scripts/generate-sitemap.ts)", () => {
  test("a premium book is hidden from the sitemap, root included, and a free one lists every chapter but the first", async () => {
    premiumOnly("buku-premium");
    const out = await tempDir();
    for (const slug of ["buku-premium", "buku-gratis"]) {
      await mkdir(join(out, "books", slug, "content"), { recursive: true });
      await writeFile(join(out, "books", slug, "index.html"), "<html></html>");
      for (const ch of chaptersOf(slug)) await writeFile(join(out, ch), "<html></html>");
    }
    await writeFile(
      join(out, "manifest.json"),
      JSON.stringify({
        books: ["buku-premium", "buku-gratis"],
        chapters: { "buku-premium": chaptersOf("buku-premium"), "buku-gratis": chaptersOf("buku-gratis") },
      }),
    );

    await generateSitemap({ outputDir: out });
    const xml = await readFile(join(out, "sitemap.xml"), "utf8");

    expect(xml).not.toContain("buku-premium");
    expect(xml).toContain(`<loc>${BASE}/books/buku-gratis/</loc>`);
    expect(xml).not.toContain("buku-gratis/content/01_bab-satu");
    expect(xml).toContain(`<loc>${BASE}/books/buku-gratis/content/02_bab-dua</loc>`);
  });
});

describe("llms.txt (scripts/generate-llmstxt.ts)", () => {
  test("a premium book is hidden from llms.txt, root included, and a free one lists chapters 2 onward", async () => {
    // Imported lazily so a missing export fails this test alone, not the whole file.
    const { buildLlmsTxt } = await import("../../scripts/generate-llmstxt");
    premiumOnly("buku-premium");
    const txt = buildLlmsTxt({
      books: ["buku-premium", "buku-gratis"],
      chapters: { "buku-premium": chaptersOf("buku-premium"), "buku-gratis": chaptersOf("buku-gratis") },
    });

    expect(txt).not.toContain("buku-premium");
    expect(txt).not.toContain("Buku Premium");
    expect(txt).toContain(`(${BASE}/books/buku-gratis/)`);
    expect(txt).not.toContain("buku-gratis/content/01_bab-satu");
    expect(txt).toContain(`(${BASE}/books/buku-gratis/content/02_bab-dua)`);
  });
});

describe("SEO gate sitemap rule (scripts/check-seo.ts)", () => {
  const loc = (p: string) => `<url>\n    <loc>${BASE}${p}</loc>\n  </url>`;
  const chapters = { "buku-premium": chaptersOf("buku-premium"), "buku-gratis": chaptersOf("buku-gratis") };

  test("a premium book hidden from the sitemap passes, root included", async () => {
    const { sitemapCoverageError } = await import("../../scripts/check-seo");
    premiumOnly("buku-premium");
    const xml = loc("/books/buku-gratis/");

    expect(sitemapCoverageError("/books/buku-premium/index.html", xml, chapters)).toBeNull();
    expect(sitemapCoverageError("/books/buku-premium/content/01_bab-satu.html", xml, chapters)).toBeNull();
    expect(sitemapCoverageError("/books/buku-premium/content/02_bab-dua.html", xml, chapters)).toBeNull();
  });

  test("a premium root that is not hidden from the sitemap fails", async () => {
    const { sitemapCoverageError } = await import("../../scripts/check-seo");
    premiumOnly("buku-premium");

    expect(sitemapCoverageError("/books/buku-premium/index.html", loc("/books/buku-premium/"), chapters)).toContain(
      "Premium path /books/buku-premium/index.html must not be in sitemap.xml",
    );
  });

  test("a paid premium chapter listed in the sitemap fails", async () => {
    const { sitemapCoverageError } = await import("../../scripts/check-seo");
    premiumOnly("buku-premium");
    const xml = [loc("/books/buku-premium/"), loc("/books/buku-premium/content/02_bab-dua")].join("\n");

    expect(sitemapCoverageError("/books/buku-premium/content/02_bab-dua.html", xml, chapters)).toContain("must not be in sitemap.xml");
  });

  test("a premium chapter 1 listed in the sitemap fails (its canonical is the book root)", async () => {
    const { sitemapCoverageError } = await import("../../scripts/check-seo");
    premiumOnly("buku-premium");
    const xml = [loc("/books/buku-premium/"), loc("/books/buku-premium/content/01_bab-satu")].join("\n");

    expect(sitemapCoverageError("/books/buku-premium/content/01_bab-satu.html", xml, chapters)).toContain(
      "must not be in sitemap.xml (its canonical is the book root)",
    );
  });

  test("a free book chapter 1 listed in the sitemap fails (its canonical is the book root)", async () => {
    const { sitemapCoverageError } = await import("../../scripts/check-seo");
    premiumOnly("buku-premium");
    const xml = [
      loc("/books/buku-gratis/"),
      loc("/books/buku-gratis/content/01_bab-satu"),
      loc("/books/buku-gratis/content/02_bab-dua"),
    ].join("\n");

    expect(sitemapCoverageError("/books/buku-gratis/content/01_bab-satu.html", xml, chapters)).toContain(
      "must not be in sitemap.xml (its canonical is the book root)",
    );
  });

  test("a free book needs its root and every chapter after the first in the sitemap", async () => {
    const { sitemapCoverageError } = await import("../../scripts/check-seo");
    premiumOnly("buku-premium");
    const xml = loc("/books/buku-gratis/");

    expect(sitemapCoverageError("/books/buku-gratis/index.html", xml, chapters)).toBeNull();
    expect(sitemapCoverageError("/books/buku-gratis/content/01_bab-satu.html", xml, chapters)).toBeNull();
    expect(sitemapCoverageError("/books/buku-gratis/content/02_bab-dua.html", xml, chapters)).toContain("missing from sitemap.xml");
    expect(sitemapCoverageError("/books/buku-gratis/index.html", "", chapters)).toContain("missing from sitemap.xml");
  });
});
