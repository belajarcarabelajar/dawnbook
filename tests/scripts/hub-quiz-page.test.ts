import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { generateSitePages } from "../../scripts/builder/template-engine";
import { premiumSlugs } from "../../functions/lib/premium";

const ROOT = join(import.meta.dir, "../..");
const SCRATCH = join(homedir(), ".cache/tmp/dawnbook-scratch/hub-quiz-page-test");
const PREMIUM = premiumSlugs()[0];

const BOOKS = [
  {
    slug: "human-capital-theory",
    title: "Teori Modal Manusia",
    author: "Tester",
    chapterCount: 2,
    emoji: "x",
    chapters: ["/books/human-capital-theory/content/01_a.html"],
    mtimeMs: 0,
    formattedDate: "",
  },
  { slug: "judul-aneh", title: "A </script> B", author: "T", chapterCount: 1, emoji: "x", chapters: [], mtimeMs: 0, formattedDate: "" },
  ...(PREMIUM
    ? [{ slug: PREMIUM, title: "Judul Premium Rahasia", author: "T", chapterCount: 1, emoji: "x", chapters: [], mtimeMs: 0, formattedDate: "" }]
    : []),
];

let outDir = "";
const pages: Record<string, string> = {};

beforeAll(async () => {
  mkdirSync(SCRATCH, { recursive: true });
  outDir = mkdtempSync(join(SCRATCH, "run-"));
  const covers = Object.fromEntries(BOOKS.map((b) => [b.slug, { small: `/covers/${b.slug}-320.webp`, large: `/covers/${b.slug}-640.webp` }]));
  await generateSitePages(ROOT, outDir, BOOKS as any, covers, {});
  for (const name of readdirSync(outDir)) {
    if (name.endsWith(".html")) pages[name] = readFileSync(join(outDir, name), "utf8");
  }
});

afterAll(() => {
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

function inlineScripts(html: string): string[] {
  const found: string[] = [];
  for (const m of html.matchAll(/<script\b([^>]*)>/gi)) {
    if (/\ssrc\s*=/i.test(m[1])) continue;
    const type = /\stype\s*=\s*"([^"]*)"/i.exec(m[1])?.[1]?.toLowerCase();
    if (type === "application/ld+json" || type === "application/json") continue;
    found.push(m[0]);
  }
  return found;
}

function titleBlock(html: string): Record<string, string> {
  const m = /<script type="application\/json" id="kuis-book-titles">([\s\S]*?)<\/script>/.exec(html);
  expect(m).not.toBeNull();
  return JSON.parse(m![1]);
}

describe("the /kuis hub page", () => {
  test("is rendered with noindex and no canonical", () => {
    const html = pages["kuis.html"];
    expect(html).toBeDefined();
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toContain('rel="canonical"');
    expect(html).toContain("<title>Skor Kuis | Dawnbook Platform</title>");
  });

  test("has no inline script and loads quiz-scores.js from /hub-scripts/", () => {
    const html = pages["kuis.html"];
    expect(inlineScripts(html)).toEqual([]);
    expect(html).toContain('<script src="/hub-scripts/quiz-scores.js"></script>');
    expect(html).toContain('id="kuis-list"');
    const file = join(outDir, "hub-scripts/quiz-scores.js");
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file, "utf8").length).toBeGreaterThan(0);
  });

  test("carries the hub book titles as a JSON block, premium books left out", () => {
    const titles = titleBlock(pages["kuis.html"]);
    expect(titles["human-capital-theory"]).toBe("Teori Modal Manusia");
    expect(titles["judul-aneh"]).toBe("A </script> B");
    if (PREMIUM) expect(titles[PREMIUM]).toBeUndefined();
  });

  test("every hub page has a Kuis side-nav link, marked current only on /kuis", () => {
    const link = /<a href="\/kuis"([^>]*)>Kuis<\/a>/;
    for (const name of ["index.html", "about.html", "statistics.html", "sign-in.html", "kuis.html"]) {
      const m = link.exec(pages[name]);
      expect([name, m !== null]).toEqual([name, true]);
      expect([name, m![1].includes('data-i18n="hub.kuis"')]).toEqual([name, true]);
      expect([name, m![1].includes('aria-current="page"')]).toEqual([name, name === "kuis.html"]);
    }
  });

  test("both catalogs carry the page and nav strings", () => {
    const id = JSON.parse(readFileSync(join(ROOT, "i18n/id.json"), "utf8"));
    const en = JSON.parse(readFileSync(join(ROOT, "i18n/en.json"), "utf8"));
    expect(id["hub.kuis"]).toBe("Kuis");
    expect(id["kuis.title"]).toBe("Skor Kuis");
    expect(id["kuis.empty"]).toBe("Kamu belum mengerjakan kuis.");
    expect(Object.keys(en).sort()).toEqual(Object.keys(id).sort());
    for (const v of Object.values(id) as string[]) expect(v).not.toContain("\u2014");
  });
});

// A minimal DOM: enough for createElement, text and attributes. innerHTML
// throws so a script that writes markup from data fails the test.
class FakeNode {
  children: FakeNode[] = [];
  attrs: Record<string, string> = {};
  className = "";
  private own = "";
  constructor(public tagName: string) {}
  get textContent(): string {
    return this.own + this.children.map((c) => c.textContent).join("");
  }
  set textContent(v: string) {
    this.own = String(v);
    this.children = [];
  }
  set innerHTML(_v: string) {
    throw new Error("innerHTML used");
  }
  appendChild(c: FakeNode) {
    this.children.push(c);
    return c;
  }
  setAttribute(n: string, v: string) {
    this.attrs[n] = String(v);
  }
  getAttribute(n: string) {
    return this.attrs[n] ?? null;
  }
}

function all(root: FakeNode, tag: string): FakeNode[] {
  const out: FakeNode[] = [];
  for (const c of root.children) {
    if (c.tagName === tag) out.push(c);
    out.push(...all(c, tag));
  }
  return out;
}

async function run(response: { status: number; body?: unknown }, titles: Record<string, string> = {}) {
  const code = readFileSync(join(outDir, "hub-scripts/quiz-scores.js"), "utf8");
  const list = new FakeNode("div");
  const titleEl = new FakeNode("script");
  titleEl.textContent = JSON.stringify(titles);
  const document = {
    readyState: "complete",
    addEventListener: () => {},
    getElementById: (id: string) => (id === "kuis-list" ? list : id === "kuis-book-titles" ? titleEl : null),
    createElement: (tag: string) => new FakeNode(tag.toUpperCase()),
    createTextNode: (text: string) => {
      const n = new FakeNode("#text");
      n.textContent = text;
      return n;
    },
  };
  const fetch = mock((_url: string, _init?: unknown) =>
    Promise.resolve({
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      json: () => Promise.resolve(response.body),
    }),
  );
  const window = { applyLocale: mock(() => {}) };
  new Function("window", "document", "fetch", code)(window, document, fetch);
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
  return { list, fetch, window };
}

describe("quiz-scores.js", () => {
  test("asks GET /api/quiz with the session cookie", async () => {
    const { fetch } = await run({ status: 200, body: { scores: [] } });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as [string, { credentials?: string; method?: string }];
    expect(url).toBe("/api/quiz");
    expect(init.credentials).toBe("same-origin");
    expect(init.method ?? "GET").toBe("GET");
  });

  test("a 401 shows a sign-in link that returns to /kuis", async () => {
    const { list } = await run({ status: 401, body: { error: "Unauthorized" } });
    const links = all(list, "A");
    expect(links.length).toBe(1);
    expect(links[0].getAttribute("href")).toBe("/sign-in?redirect_url=/kuis");
    expect(links[0].textContent).toContain("Masuk");
  });

  test("no scores shows the empty state", async () => {
    const { list } = await run({ status: 200, body: { scores: [] } });
    expect(list.textContent).toBe("Kamu belum mengerjakan kuis.");
    expect(all(list, "A").length).toBe(0);
  });

  test("scores of two books are grouped per book with chapter links and x/N", async () => {
    const scores = [
      { book_slug: "human-capital-theory", chapter_path: "/books/human-capital-theory/content/03_investasi.html", latest_score: 3, best_score: 6, total: 10, best_total: 6, updated_at: "2026-12-09 10:00:00" },
      { book_slug: "fungsi-manajemen-poac", chapter_path: "/books/fungsi-manajemen-poac/content/01_perencanaan.html", latest_score: 2, best_score: 2, total: 4, best_total: 4, updated_at: "2026-12-09 10:00:00" },
      { book_slug: "human-capital-theory", chapter_path: "/books/human-capital-theory/content/01_pengantar.html", latest_score: 5, best_score: 5, total: 5, best_total: 5, updated_at: "2026-12-09 10:00:00" },
    ];
    const { list } = await run({ status: 200, body: { scores } }, { "human-capital-theory": "Teori <b>Modal</b> Manusia" });

    const headings = all(list, "H3").map((h) => h.textContent);
    expect(headings.sort()).toEqual(["Fungsi Manajemen Poac", "Teori <b>Modal</b> Manusia"]);

    const links = all(list, "A").map((a) => [a.getAttribute("href"), a.textContent]);
    expect(links).toContainEqual(["/books/human-capital-theory/content/01_pengantar", "Bab 01"]);
    expect(links).toContainEqual(["/books/human-capital-theory/content/03_investasi", "Bab 03"]);
    expect(links).toContainEqual(["/books/fungsi-manajemen-poac/content/01_perencanaan", "Bab 01"]);
    expect(links.length).toBe(3);

    const text = list.textContent;
    expect(text).toContain("Terakhir 3/10 Terbaik 6/6");
    expect(text).toContain("2/4");
    // Chapters of one book follow file order.
    const hct = all(list, "SECTION").find((s) => all(s, "H3")[0]?.textContent.startsWith("Teori"));
    expect(all(hct!, "A").map((a) => a.textContent)).toEqual(["Bab 01", "Bab 03"]);
  });

  test("a failed request shows an error line, not the empty state", async () => {
    const { list } = await run({ status: 500, body: {} });
    expect(list.textContent).not.toContain("Kamu belum mengerjakan kuis.");
    expect(list.textContent.length).toBeGreaterThan(0);
  });
});
