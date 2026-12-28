import { expect, test, describe } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { premiumSlugs } from "../../functions/lib/premium";
import * as sitemap from "../../scripts/generate-sitemap";

const { generateSitemap, robotsTxt } = sitemap;

describe("Generate Sitemap (scripts/generate-sitemap.ts)", () => {
  const rootDir = process.cwd();
  const outputDir = join(rootDir, "output");
  const booksDir = join(outputDir, "books");
  const testBookDir = join(booksDir, "test-book");

  test("script source formats URLs correctly", () => {
    const scriptPath = join(import.meta.dir, "../../scripts/generate-sitemap.ts");
    const script = readFileSync(scriptPath, "utf-8");

    // Check that it includes the base URL
    expect(script).toContain("https://dawnbook.belajarcarabelajar.com");
    // Check that it includes static hub pages
    expect(script).toContain("${baseUrl}/dmca");
    // Check that it generates urlset XML
    expect(script).toContain("<urlset");
  });

  test("generateSitemap outputs sitemap.xml and robots.txt with HTML URLs", async () => {
    await mkdir(testBookDir, { recursive: true });
    const sampleHtmlPath = join(testBookDir, "chapter1.html");
    const excluded404Path = join(testBookDir, "404.html");
    await Bun.write(sampleHtmlPath, "<html><body>Chapter 1</body></html>");
    await Bun.write(excluded404Path, "<html><body>404</body></html>");

    try {
      await generateSitemap();

      const sitemapPath = join(outputDir, "sitemap.xml");
      const robotsPath = join(outputDir, "robots.txt");

      expect(existsSync(sitemapPath)).toBe(true);
      expect(existsSync(robotsPath)).toBe(true);

      const sitemapContent = await readFile(sitemapPath, "utf-8");
      const robotsContent = await readFile(robotsPath, "utf-8");

      expect(sitemapContent).toContain("<urlset");
      expect(sitemapContent).toContain("https://dawnbook.belajarcarabelajar.com/books/test-book/chapter1");
      // test-book has no git history, so its page carries no lastmod.
      expect(urlBlock(sitemapContent, "https://dawnbook.belajarcarabelajar.com/books/test-book/chapter1")).not.toContain(
        "<lastmod>",
      );
      expect(sitemapContent).not.toContain("404.html");

      expect(robotsContent).toContain("User-agent: *");
      expect(robotsContent).toContain("Sitemap: https://dawnbook.belajarcarabelajar.com/sitemap.xml");
      expect(robotsContent).toBe(robotsTxt("https://dawnbook.belajarcarabelajar.com"));
    } finally {
      await rm(testBookDir, { recursive: true, force: true });
    }
  });
});

const BASE = "https://dawnbook.belajarcarabelajar.com";

/** Rules of the group a crawler obeys: the one naming it, else "*" (RFC 9309, one agent per group here). */
function rulesFor(agent: string): string[] {
  const groups = robotsTxt(BASE)
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").filter((line) => line && !line.startsWith("#")));
  const find = (name: string) =>
    groups.find((lines) => lines[0]?.toLowerCase() === `user-agent: ${name.toLowerCase()}`);
  return (find(agent) ?? find("*") ?? []).slice(1);
}

describe("robotsTxt", () => {
  test.each(["meta-webindexer", "meta-externalagent", "GPTBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot"])(
    "%s may read the site but not the login pages",
    (agent) => {
      expect(rulesFor(agent)).toEqual(["Allow: /", "Disallow: /sign-in", "Disallow: /login/"]);
    },
  );

  // /sign-in carries noindex: a search engine must be able to fetch it to see that.
  test.each(["Googlebot", "Bingbot", "Google-Extended"])("%s keeps full access", (agent) => {
    expect(rulesFor(agent)).toEqual(["Allow: /"]);
  });

  test("never disallows /api/, which the hub needs while Google renders it", () => {
    expect(robotsTxt(BASE)).not.toContain("Disallow: /api");
  });
});

function urlBlock(xml: string, loc: string): string {
  const match = new RegExp(`<url>\\s*<loc>${loc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</loc>[\\s\\S]*?</url>`).exec(xml);
  if (!match) throw new Error(`no <url> block for ${loc}`);
  return match[0];
}

describe("sitemap chapter 1", () => {
  async function demoSite(manifest: unknown): Promise<string> {
    const outputDir = await mkdtemp(join(tmpdir(), "sitemap-chapter-one-"));
    await mkdir(join(outputDir, "books", "demo", "content"), { recursive: true });
    await Bun.write(join(outputDir, "books", "demo", "index.html"), "<html></html>");
    await Bun.write(join(outputDir, "books", "demo", "content", "01_a b.html"), "<html></html>");
    await Bun.write(join(outputDir, "books", "demo", "content", "02_b.html"), "<html></html>");
    if (manifest !== undefined) await Bun.write(join(outputDir, "manifest.json"), JSON.stringify(manifest));
    return outputDir;
  }

  test("skips the first chapter in manifest.json, its canonical being the book root", async () => {
    const outputDir = await demoSite({
      chapters: { demo: ["/books/demo/content/01_a%20b.html", "/books/demo/content/02_b.html"] },
    });
    try {
      await generateSitemap({ outputDir, lastmods: new Map() });
      const xml = await readFile(join(outputDir, "sitemap.xml"), "utf-8");
      expect(xml).toContain(`<loc>${BASE}/books/demo/</loc>`);
      expect(xml).toContain(`<loc>${BASE}/books/demo/content/02_b</loc>`);
      expect(xml).not.toContain("01_a");
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  });

  test("without a manifest no free page is skipped", async () => {
    const outputDir = await demoSite(undefined);
    try {
      await generateSitemap({ outputDir, lastmods: new Map() });
      const xml = await readFile(join(outputDir, "sitemap.xml"), "utf-8");
      expect(xml).toContain(`<loc>${BASE}/books/demo/content/01_a b</loc>`);
      expect(xml).toContain(`<loc>${BASE}/books/demo/content/02_b</loc>`);
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  });
});

describe("sitemap cover images", () => {
  const SITEMAP = "http://www.sitemaps.org/schemas/sitemap/0.9";
  const IMAGE = "http://www.google.com/schemas/sitemap-image/1.1";
  const PREMIUM = "lancar-nugas";

  // A real XML parser: it fails on malformed XML and on an undeclared namespace prefix.
  const PARSE = [
    "import json, sys, xml.etree.ElementTree as ET",
    "root = ET.fromstring(sys.stdin.buffer.read())",
    "tree = lambda e: [e.tag, (e.text or '').strip(), [tree(c) for c in e]]",
    "print(json.dumps([tree(u) for u in root]))",
  ].join("\n");

  type XmlNode = [tag: string, text: string, children: XmlNode[]];

  function parseEntries(xml: string): Map<string, XmlNode[]> {
    const run = Bun.spawnSync(["python3", "-I", "-c", PARSE], { stdin: Buffer.from(xml) });
    if (run.exitCode !== 0) throw new Error(run.stderr.toString());
    const urls: XmlNode[] = JSON.parse(run.stdout.toString());
    return new Map(urls.map(([, , children]) => [children[0][1], children]));
  }

  const image = (url: string): XmlNode => [`{${IMAGE}}image`, "", [[`{${IMAGE}}loc`, url, []]]];

  async function entriesFor(slugs: string[], covers: string[] | undefined): Promise<Map<string, XmlNode[]>> {
    const outputDir = await mkdtemp(join(tmpdir(), "sitemap-covers-"));
    try {
      for (const slug of slugs) {
        await Bun.write(join(outputDir, "books", slug, "index.html"), "<html></html>");
        await Bun.write(join(outputDir, "books", slug, "content", "02_b.html"), "<html></html>");
      }
      for (const name of covers ?? []) await Bun.write(join(outputDir, "covers", name), "webp");
      const lastmods = new Map(slugs.map((slug) => [`books/${slug}/book.toml`, "2026-04-20"]));
      await generateSitemap({ outputDir, lastmods });
      return parseEntries(await readFile(join(outputDir, "sitemap.xml"), "utf-8"));
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  }

  const withImage = (entries: Map<string, XmlNode[]>) =>
    [...entries].filter(([, children]) => children.some(([tag]) => tag.startsWith(`{${IMAGE}}`))).map(([loc]) => loc);

  test("the book root alone carries its 640 px cover, after lastmod", async () => {
    const entries = await entriesFor(["test-book"], ["test-book-0a1b2c3d4e-320.webp", "test-book-0a1b2c3d4e-640.webp"]);
    expect(entries.get(`${BASE}/books/test-book/`)).toEqual([
      [`{${SITEMAP}}loc`, `${BASE}/books/test-book/`, []],
      [`{${SITEMAP}}lastmod`, "2026-04-20", []],
      image(`${BASE}/covers/test-book-0a1b2c3d4e-640.webp`),
    ]);
    expect(entries.has(`${BASE}/books/test-book/content/02_b`)).toBe(true);
    expect(withImage(entries)).toEqual([`${BASE}/books/test-book/`]);
  });

  test("slugs that share a prefix each get their own cover, or none", async () => {
    const entries = await entriesFor(
      ["test", "test-book", "test-book-dua"],
      ["test-book-dua-1111111111-640.webp", "test-book-2222222222-640.webp"],
    );
    expect(entries.get(`${BASE}/books/test-book/`)).toContainEqual(image(`${BASE}/covers/test-book-2222222222-640.webp`));
    expect(entries.get(`${BASE}/books/test-book-dua/`)).toContainEqual(
      image(`${BASE}/covers/test-book-dua-1111111111-640.webp`),
    );
    expect(withImage(entries).sort()).toEqual([`${BASE}/books/test-book-dua/`, `${BASE}/books/test-book/`]);
  });

  test("a premium book with a cover file still has no entry", async () => {
    expect(premiumSlugs()).toContain(PREMIUM);
    const entries = await entriesFor(
      ["test-book", PREMIUM],
      ["test-book-0a1b2c3d4e-640.webp", `${PREMIUM}-0a1b2c3d4e-640.webp`],
    );
    expect(withImage(entries)).toEqual([`${BASE}/books/test-book/`]);
    expect(JSON.stringify([...entries])).not.toContain(PREMIUM);
  });

  test("without a covers folder the book is listed with no image", async () => {
    const entries = await entriesFor(["test-book"], undefined);
    expect(entries.has(`${BASE}/books/test-book/`)).toBe(true);
    expect(withImage(entries)).toEqual([]);
  });
});

describe("sitemap git lastmod", () => {
  async function buildFixture(): Promise<string> {
    const outputDir = await mkdtemp(join(tmpdir(), "sitemap-git-lastmod-"));
    await mkdir(join(outputDir, "books", "alpha", "content"), { recursive: true });
    await mkdir(join(outputDir, "books", "beta", "content"), { recursive: true });
    await Bun.write(join(outputDir, "books", "alpha", "index.html"), "<html></html>");
    await Bun.write(join(outputDir, "books", "alpha", "content", "01_pembuka.html"), "<html></html>");
    await Bun.write(join(outputDir, "books", "alpha", "content", "02_lanjut.html"), "<html></html>");
    await Bun.write(join(outputDir, "books", "beta", "index.html"), "<html></html>");
    await Bun.write(join(outputDir, "books", "beta", "content", "01_spasi jalan.html"), "<html></html>");
    await Bun.write(join(outputDir, "books", "beta", "content", "02_tanpa.html"), "<html></html>");
    return outputDir;
  }

  const lastmods = new Map([
    ["books/alpha/src/content/01_pembuka.md", "2026-02-10"],
    ["books/alpha/src/content/02_lanjut.md", "2026-01-05"],
    ["books/alpha/book.toml", "2026-04-20"],
    ["books/beta/src/content/01_spasi jalan.md", "2026-05-15"],
  ]);

  test("git lastmod: injected map sets chapter, book root and hub root dates", async () => {
    const outputDir = await buildFixture();
    try {
      await generateSitemap({ outputDir, lastmods });
      const xml = await readFile(join(outputDir, "sitemap.xml"), "utf-8");
      expect(urlBlock(xml, `${BASE}/books/alpha/content/01_pembuka`)).toContain("<lastmod>2026-02-10</lastmod>");
      expect(urlBlock(xml, `${BASE}/books/alpha/content/02_lanjut`)).toContain("<lastmod>2026-01-05</lastmod>");
      expect(urlBlock(xml, `${BASE}/books/alpha/`)).toContain("<lastmod>2026-04-20</lastmod>");
      expect(urlBlock(xml, `${BASE}/books/beta/`)).toContain("<lastmod>2026-05-15</lastmod>");
      expect(urlBlock(xml, `${BASE}/`)).toContain("<lastmod>2026-05-15</lastmod>");
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  });

  test("git lastmod: chapter file name with a space maps to its source file", async () => {
    const outputDir = await buildFixture();
    try {
      await generateSitemap({ outputDir, lastmods });
      const xml = await readFile(join(outputDir, "sitemap.xml"), "utf-8");
      const block = xml.split("<url>").find((b) => b.includes("01_spasi"));
      expect(block).toBeDefined();
      expect(block).toContain("<lastmod>2026-05-15</lastmod>");
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  });

  test("git lastmod: pages without a key carry no lastmod", async () => {
    const outputDir = await buildFixture();
    try {
      await generateSitemap({ outputDir, lastmods });
      const xml = await readFile(join(outputDir, "sitemap.xml"), "utf-8");
      expect(urlBlock(xml, `${BASE}/books/beta/content/02_tanpa`)).not.toContain("<lastmod>");
      expect(urlBlock(xml, `${BASE}/about`)).not.toContain("<lastmod>");
      expect(urlBlock(xml, `${BASE}/dmca`)).not.toContain("<lastmod>");
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  });

  test("git lastmod: empty map gives no lastmod anywhere", async () => {
    const outputDir = await buildFixture();
    try {
      await generateSitemap({ outputDir, lastmods: new Map() });
      const xml = await readFile(join(outputDir, "sitemap.xml"), "utf-8");
      expect(xml).toContain(`<loc>${BASE}/</loc>`);
      expect(xml).not.toContain("<lastmod>");
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  });

  test("git lastmod: output has no changefreq and no priority", async () => {
    const outputDir = await buildFixture();
    try {
      await generateSitemap({ outputDir, lastmods });
      const xml = await readFile(join(outputDir, "sitemap.xml"), "utf-8");
      expect(xml).not.toContain("<changefreq>");
      expect(xml).not.toContain("<priority>");
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  });

  test("git lastmod: gitLastmods maps each path to its newest commit date", async () => {
    const repo = await mkdtemp(join(tmpdir(), "sitemap-git-repo-"));
    const git = (args: string[], date?: string) => {
      const env: Record<string, string> = { ...process.env } as Record<string, string>;
      if (date) {
        env.GIT_AUTHOR_DATE = date;
        env.GIT_COMMITTER_DATE = date;
      }
      const r = Bun.spawnSync(["git", "-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], {
        cwd: repo,
        env,
      });
      if (r.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.toString()}`);
    };
    try {
      git(["init", "-q"]);
      await mkdir(join(repo, "books", "alpha", "src", "content"), { recursive: true });
      await Bun.write(join(repo, "books", "alpha", "src", "content", "01_a.md"), "one\n");
      await Bun.write(join(repo, "books", "alpha", "src", "content", "02_b.md"), "two\n");
      await Bun.write(join(repo, "README.md"), "outside books\n");
      git(["add", "-A"]);
      git(["commit", "-q", "--no-verify", "-m", "first"], "2026-01-02T10:00:00");
      await Bun.write(join(repo, "books", "alpha", "src", "content", "01_a.md"), "one changed\n");
      git(["add", "-A"]);
      git(["commit", "-q", "--no-verify", "-m", "second"], "2026-03-04T10:00:00");

      const map = sitemap.gitLastmods(repo);
      expect(map.get("books/alpha/src/content/01_a.md")).toBe("2026-03-04");
      expect(map.get("books/alpha/src/content/02_b.md")).toBe("2026-01-02");
      expect(map.has("README.md")).toBe(false);
    } finally {
      await rm(repo, { recursive: true, force: true });
    }
  });

  test("git lastmod: gitLastmods returns an empty map outside a git repository", async () => {
    const dir = await mkdtemp(join(tmpdir(), "sitemap-no-git-"));
    try {
      const map = sitemap.gitLastmods(dir);
      expect(map.size).toBe(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("git lastmod: gitLastmods returns an empty map in a shallow clone", async () => {
    const base = await mkdtemp(join(tmpdir(), "sitemap-git-shallow-"));
    const repo = join(base, "repo");
    const clone = join(base, "clone");
    const git = (cwd: string, args: string[], date?: string) => {
      const env: Record<string, string> = { ...process.env } as Record<string, string>;
      if (date) {
        env.GIT_AUTHOR_DATE = date;
        env.GIT_COMMITTER_DATE = date;
      }
      const r = Bun.spawnSync(["git", "-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], {
        cwd,
        env,
      });
      if (r.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.toString()}`);
    };
    const file = join(repo, "books", "a", "src", "content", "x.md");
    const originalWarn = console.warn;
    const warnings: string[] = [];
    try {
      await mkdir(join(repo, "books", "a", "src", "content"), { recursive: true });
      git(repo, ["init", "-q"]);
      await Bun.write(file, "one\n");
      git(repo, ["add", "-A"]);
      git(repo, ["commit", "-q", "--no-verify", "-m", "first"], "2026-01-02T10:00:00");
      await Bun.write(file, "two\n");
      git(repo, ["add", "-A"]);
      git(repo, ["commit", "-q", "--no-verify", "-m", "second"], "2026-03-04T10:00:00");
      git(base, ["clone", "-q", "--depth", "1", `file://${repo}`, clone]);

      expect(sitemap.gitLastmods(repo).get("books/a/src/content/x.md")).toBe("2026-03-04");

      console.warn = (...args: unknown[]) => {
        warnings.push(args.join(" "));
      };
      const shallow = sitemap.gitLastmods(clone);
      console.warn = originalWarn;
      expect(shallow.size).toBe(0);
      expect(warnings.length).toBe(1);
      expect(warnings[0]).toContain("shallow");
    } finally {
      console.warn = originalWarn;
      await rm(base, { recursive: true, force: true });
    }
  });
});
