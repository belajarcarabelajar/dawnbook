import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { generateSitePages, minifyCss } from "../../scripts/builder/template-engine";
import { premiumSlugs } from "../../functions/lib/premium";

const ROOT = join(import.meta.dir, "../..");
const SCRATCH = join(homedir(), ".cache/tmp/dawnbook-scratch/hub-reader-pages-test");
const PREMIUM = premiumSlugs()[0];
const book = (slug: string, title: string, chapters: number) => ({
  slug,
  title,
  author: "T",
  chapterCount: chapters,
  emoji: "x",
  chapters: Array.from({ length: chapters }, (_, i) => `/books/${slug}/content/0${i + 1}_bab.html`),
  mtimeMs: 0,
  formattedDate: "",
});
const BOOKS = [book("poac", "Fungsi </script> POAC", 4), book(PREMIUM, "Judul Premium Rahasia", 2)];

let outDir = "";
const read = (rel: string) => readFileSync(join(outDir, rel), "utf8");

beforeAll(async () => {
  mkdirSync(SCRATCH, { recursive: true });
  outDir = mkdtempSync(join(SCRATCH, "run-"));
  const covers = Object.fromEntries(BOOKS.map((b) => [b.slug, { small: "/covers/a.webp", large: "/covers/b.webp" }]));
  await generateSitePages(ROOT, outDir, BOOKS as any, covers, {});
});
afterAll(() => {
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

// A small DOM; innerHTML throws, so markup built from a reader's name fails the test.
class Node {
  children: Node[] = [];
  attrs: Record<string, string> = {};
  listeners: Record<string, (e: unknown) => void> = {};
  className = "";
  hidden = false;
  value = "";
  src = "";
  private own = "";
  constructor(public tag: string) {}
  get textContent(): string {
    return this.own + this.children.map((c) => c.textContent).join("");
  }
  set textContent(v: unknown) {
    this.own = String(v);
    this.children = [];
  }
  set innerHTML(_: string) {
    throw new Error("innerHTML used");
  }
  appendChild(c: Node) {
    this.children.push(c);
    return c;
  }
  setAttribute(n: string, v: string) {
    this.attrs[n] = String(v);
  }
  addEventListener(type: string, fn: (e: unknown) => void) {
    this.listeners[type] = fn;
  }
  find(tag: string): Node[] {
    return this.children.flatMap((c) => [...(c.tag === tag ? [c] : []), ...c.find(tag)]);
  }
  querySelector(tag: string) {
    return this.find(tag)[0] ?? null;
  }
}

const settle = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0));
};

/** Runs a built hub script against the ids its own page declares. */
async function run(script: string, page: string, answer: { status: number; body?: unknown }) {
  const html = read(page);
  const ids: Record<string, Node> = {};
  for (const [tag, name, id] of html.matchAll(/<([a-z]+)\b[^>]*\sid="([^"]+)"[^>]*>/g)) {
    ids[id] = new Node(name);
    ids[id].hidden = /\shidden/.test(tag);
  }
  if (ids["pembaca-tabel"]) ids["pembaca-tabel"].appendChild(new Node("tbody"));
  const data = /id="profil-data-buku">([\s\S]*?)<\/script>/.exec(html);
  if (data) ids["profil-data-buku"].textContent = data[1];
  const calls: string[] = [];
  const document = {
    readyState: "complete",
    getElementById: (id: string) => ids[id] ?? null,
    createElement: (tag: string) => new Node(tag),
    createTextNode: (text: string) => Object.assign(new Node("#text"), { textContent: text }),
  };
  const fetch = async (url: string) => {
    calls.push(url);
    return { ok: answer.status === 200, status: answer.status, json: async () => answer.body };
  };
  new Function("window", "document", "fetch", read(`hub-scripts/${script}`))({}, document, fetch);
  await settle();
  return { ids, calls };
}

describe("/profil", () => {
  const PROFILE = {
    name: "Ani <b>",
    picture: "https://lh3.googleusercontent.com/a",
    points: 150,
    month_points: 90,
    chapters_read: 5,
    quizzes_taken: 1,
    books: [{ book_slug: "poac", points: 150, chapters_read: 5, quizzes_taken: 1 }],
    recent: [
      { kind: "quiz_retake", book_slug: "poac", chapter_path: "/books/poac/content/02_bab.html", points: 10, created_at: "" },
      { kind: "read", book_slug: "poac", chapter_path: "/books/poac/content/10_bab.html", points: 20, created_at: "" },
    ],
  };

  test("is noindex, tells who can see the points and leaves the premium books out", () => {
    const html = read("profil.html");
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain("Pengelola Dawnbook dapat melihat nama, email, dan poinmu");
    expect(html).not.toContain("Judul Premium Rahasia");
  });

  test("shows the totals, the books and the latest points", async () => {
    const { ids, calls } = await run("profile.js", "profil.html", { status: 200, body: PROFILE });
    expect(calls).toEqual(["/api/profile"]);
    expect(ids["profil-isi"].hidden).toBe(false);
    expect(ids["profil-status"].textContent).toBe("");
    expect(ids["profil-nama"].textContent).toBe("Ani <b>");
    expect(["poin", "bulan", "bab", "kuis"].map((id) => ids[`profil-${id}`].textContent)).toEqual(["150", "90", "5", "1"]);
    const [item] = ids["profil-buku"].children;
    expect(item.textContent).toBe("Fungsi </script> POAC4/4 bab1 kuis150 poin");
    expect(item.find("a")[0].attrs.href).toBe("/books/poac/");
    expect(item.find("progress")[0].attrs).toMatchObject({ max: "4", value: "4" });
    expect(ids["profil-riwayat"].children.map((li) => li.textContent)).toEqual([
      "Kuis diulang bab 2, Fungsi </script> POAC+10",
      "Selesai membaca bab 10, Fungsi </script> POAC+20",
    ]);
  });

  test("a new reader is told how to start", async () => {
    const empty = { ...PROFILE, name: null, picture: null, books: [], recent: [] };
    const { ids } = await run("profile.js", "profil.html", { status: 200, body: empty });
    expect(ids["profil-foto"].hidden).toBe(true);
    expect(ids["profil-buku"].textContent).toContain("Baca satu bab sampai akhir");
  });

  test("a visitor gets a sign-in link and an error gets a message, both without the numbers", async () => {
    const visitor = await run("profile.js", "profil.html", { status: 401 });
    expect(visitor.ids["profil-status"].find("a")[0].attrs.href).toBe("/sign-in?redirect_url=/profil");
    expect(visitor.ids["profil-isi"].hidden).toBe(true);
    const broken = await run("profile.js", "profil.html", { status: 500 });
    expect(broken.ids["profil-status"].textContent).toContain("belum bisa dimuat");
    expect(broken.ids["profil-isi"].hidden).toBe(true);
  });
});

describe("/admin/pembaca", () => {
  const READERS = [
    { name: "Ani", email: "ani@example.com", points: 150, chapters_read: 5, quizzes_taken: 1, last_activity: "" },
    { name: null, email: "budi@example.com", points: 20, chapters_read: 1, quizzes_taken: 0, last_activity: "" },
  ];
  const rows = (ids: Record<string, Node>) =>
    ids["pembaca-tabel"].find("tr").map((tr) => tr.children.map((td) => td.textContent));

  test("is noindex and holds no reader itself", () => {
    const html = read("admin/pembaca.html");
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain("<tbody></tbody>");
  });

  test("the build's minifier keeps every selector of the table", () => {
    const css = minifyCss(readFileSync(join(ROOT, "apps/hub/src/components/HubLayout.css"), "utf8"));
    expect(css).toContain(".pembaca-tabel td{");
    expect(css).not.toMatch(/\.(pembaca|profil)-[a-z]+:is/);
  });

  test("lists the readers and asks again for a period", async () => {
    const { ids, calls } = await run("admin-readers.js", "admin/pembaca.html", { status: 200, body: { readers: READERS } });
    expect(ids["pembaca-tabel"].hidden).toBe(false);
    expect(rows(ids)).toEqual([
      ["1", "Aniani@example.com", "150", "5", "1"],
      ["2", "budi@example.com", "20", "1", "0"],
    ]);
    ids["pembaca-dari"].value = "2026-12-01";
    ids["pembaca-sampai"].value = "2026-12-31";
    ids["pembaca-periode"].listeners.submit({ preventDefault() {} });
    await settle();
    expect(calls).toEqual(["/api/admin/readers", "/api/admin/readers?from=2026-12-01&to=2026-12-31"]);
    expect(rows(ids)).toHaveLength(2);
  });

  for (const [status, body, message] of [
    [200, { readers: [] }, "Belum ada poin pada periode ini."],
    [403, {}, "Halaman ini khusus admin."],
    [400, {}, "Periksa lagi tanggalnya."],
    [500, {}, "Daftar belum bisa dimuat."],
  ] as const) {
    test(`a ${status} answer${status === 200 ? " without readers" : ""} says so and shows no table`, async () => {
      const { ids } = await run("admin-readers.js", "admin/pembaca.html", { status, body });
      expect(ids["pembaca-status"].textContent).toContain(message);
      expect(ids["pembaca-tabel"].hidden).toBe(true);
    });
  }
});
