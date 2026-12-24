import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setPremiumRegistryForTest } from "../../functions/lib/premium";
import { injectBookInfo, insertBookInfo, readBookInfo, renderBookInfo, type BookInfo } from "../../scripts/builder/book-info";
import type { BuiltBook } from "../../scripts/builder/metadata";
import { COVER_FONTS } from "../../scripts/covers/fonts";

const COVER = { small: "/covers/buku-uji-abc-320.webp", large: "/covers/buku-uji-abc-640.webp" };
const FENCE = "```";
const words = (n: number) => Array(n).fill("kata").join(" ");

const INFO: BookInfo = {
  slug: "buku-uji",
  title: "Buku Uji",
  subtitle: "Belajar dari contoh",
  author: "Iwan Kurniawan",
  description: "Deskripsi buku uji.",
  synopsis: "",
  subject: "Filsafat",
  chapterCount: 3,
  minutes: 50,
  references: 9,
  diagrams: 4,
  published: "18 Jun 2026",
  cover: COVER,
  chapters: [
    { title: "Pembuka", href: "/books/buku-uji/content/01_pembuka", minutes: 3 },
    { title: "Isi", href: "/books/buku-uji/content/02_isi", minutes: 5 },
    { title: "Referensi", href: "/books/buku-uji/content/03_referensi", minutes: 1 },
  ],
};

const MARKUP = [
  '<section class="dawnbook-buku" aria-label="Tentang buku ini">',
  '<div class="dawnbook-buku-atas dawnbook-buku-pendek">',
  '<img src="/covers/buku-uji-abc-640.webp" srcset="/covers/buku-uji-abc-320.webp 320w, /covers/buku-uji-abc-640.webp 640w" sizes="(max-width: 520px) 112px, (max-width: 780px) 128px, 260px" width="640" height="960" alt="Sampul buku Buku Uji karya Iwan Kurniawan" fetchpriority="high" decoding="async">',
  '<div class="dawnbook-buku-kepala"><p class="dawnbook-buku-judul">Buku Uji</p><p class="dawnbook-buku-subjudul">Belajar dari contoh</p><p class="dawnbook-buku-penulis">oleh Iwan Kurniawan</p></div>',
  '<p class="dawnbook-buku-deskripsi">Deskripsi buku uji.</p>',
  '<table class="dawnbook-buku-data"><tbody>' +
    '<tr><th scope="row">Bidang</th><td>Filsafat</td><th scope="row">Bahasa</th><td>Indonesia</td></tr>' +
    '<tr><th scope="row">Isi</th><td>3 bab</td><th scope="row">Waktu baca</th><td>±50 menit</td></tr>' +
    '<tr><th scope="row">Rujukan</th><td>9 sumber</td><th scope="row">Diagram</th><td>4</td></tr>' +
    '<tr><th scope="row">Terbit</th><td>18 Jun 2026</td><th scope="row">Akses</th><td>Gratis, pakai akun</td></tr>' +
    "</tbody></table>",
  "</div>",
  '<div class="dawnbook-buku-lanjut"><div><p><span class="dawnbook-buku-lanjut-teks">Mulai dari bab 1,</span> <strong>Pembuka</strong></p><p class="dawnbook-buku-lanjut-ket">3 menit, bisa dibaca tanpa akun</p></div><a class="dawnbook-buku-tombol" href="/books/buku-uji/content/01_pembuka">Mulai baca</a></div>',
  '<div class="dawnbook-buku-bab"><p class="dawnbook-buku-bab-judul">Daftar bab</p><div class="dawnbook-buku-bab-kolom">' +
    '<ol><li><span class="dawnbook-buku-no">1</span><a href="/books/buku-uji/content/01_pembuka">Pembuka</a><span class="dawnbook-buku-menit">3 mnt</span></li>' +
    '<li><span class="dawnbook-buku-no">2</span><a href="/books/buku-uji/content/02_isi">Isi</a><span class="dawnbook-buku-menit">5 mnt</span></li></ol>' +
    '<ol start="3"><li><span class="dawnbook-buku-no">3</span><a href="/books/buku-uji/content/03_referensi">Referensi</a><span class="dawnbook-buku-menit">1 mnt</span></li></ol></div></div>',
  "</section>",
].join("\n");

const rows = (html: string) =>
  [...html.matchAll(/<tr>(.*?)<\/tr>/g)].map((row) => [...row[1].matchAll(/<th scope="row">(.*?)<\/th><td>(.*?)<\/td>/g)].map((cell) => cell[1] + "=" + cell[2]));

describe("renderBookInfo", () => {
  test("writes the agreed markup", () => {
    expect(renderBookInfo(INFO)).toBe(MARKUP);
  });

  test("shows the synopsis instead of the short description, and marks the block as full", () => {
    const html = renderBookInfo({ ...INFO, synopsis: "Teks panjang & lengkap." });
    expect(html).toContain('<div class="dawnbook-buku-atas dawnbook-buku-pendek dawnbook-buku-lengkap">');
    expect(html).toContain('<p class="dawnbook-buku-deskripsi">Teks panjang &amp; lengkap.</p>');
    expect(html).not.toContain("Deskripsi buku uji.");
  });

  test("escapes every value", () => {
    const html = renderBookInfo({
      ...INFO,
      title: 'Tanya & "Jawab"',
      subtitle: "<i>sub</i>",
      author: 'A "B" C',
      description: "x < y",
      subject: "Seni & Budaya",
      chapters: [{ title: "Bab <satu> & dua", href: '/books/x/"a"', minutes: 1 }],
    });
    expect(html).toContain('alt="Sampul buku Tanya &amp; &quot;Jawab&quot; karya A &quot;B&quot; C"');
    expect(html).toContain('<p class="dawnbook-buku-judul">Tanya &amp; &quot;Jawab&quot;</p>');
    expect(html).toContain("&lt;i&gt;sub&lt;/i&gt;");
    expect(html).toContain("oleh A &quot;B&quot; C");
    expect(html).toContain("x &lt; y");
    expect(html).toContain("<td>Seni &amp; Budaya</td>");
    expect(html).toContain('<a href="/books/x/&quot;a&quot;">Bab &lt;satu&gt; &amp; dua</a>');
  });

  test("leaves out a pair without data and drops Bahasa when an odd number is left", () => {
    expect(rows(renderBookInfo({ ...INFO, diagrams: 0 }))).toEqual([
      ["Bidang=Filsafat", "Isi=3 bab"],
      ["Waktu baca=±50 menit", "Rujukan=9 sumber"],
      ["Terbit=18 Jun 2026", "Akses=Gratis, pakai akun"],
    ]);
  });

  test("keeps Bahasa when an even number is left", () => {
    expect(rows(renderBookInfo({ ...INFO, references: 0, published: "" }))).toEqual([
      ["Bidang=Filsafat", "Bahasa=Indonesia"],
      ["Isi=3 bab", "Waktu baca=±50 menit"],
      ["Diagram=4", "Akses=Gratis, pakai akun"],
    ]);
  });

  test.each([
    [22, "pendek"],
    [23, "sedang"],
    [44, "sedang"],
    [45, "panjang"],
  ])("a title of %i characters gets the size %s", (length, size) => {
    expect(renderBookInfo({ ...INFO, title: "a".repeat(length) })).toContain('<div class="dawnbook-buku-atas dawnbook-buku-' + size + '">');
  });

  test("splits the chapters over two lists, the first one rounded up", () => {
    const chapters = Array.from({ length: 13 }, (_, i) => ({ title: "Bab", href: "/b/" + i, minutes: 1 }));
    const [first, second] = renderBookInfo({ ...INFO, chapters }).split('<ol start="8">');
    expect(first.match(/<li>/g)).toHaveLength(7);
    expect(second.match(/<li>/g)).toHaveLength(6);
  });

  test("has one list for a single chapter", () => {
    expect(renderBookInfo({ ...INFO, chapters: INFO.chapters.slice(0, 1) }).match(/<ol/g)).toHaveLength(1);
  });
});

describe("insertBookInfo", () => {
  const BLOCK = '<section class="dawnbook-buku">$& $1</section>';

  test("puts the block right after the main tag", () => {
    expect(insertBookInfo('<body><main class="x">\n<h2>A</h2></main></body>', BLOCK)).toBe('<body><main class="x">' + BLOCK + "\n<h2>A</h2></main></body>");
  });

  test("returns a page that has the block unchanged", () => {
    const page = insertBookInfo("<main><h2>A</h2></main>", BLOCK);
    expect(page).toContain(BLOCK);
    expect(insertBookInfo(page, BLOCK)).toBe(page);
  });

  test("throws on zero or two main tags", () => {
    expect(() => insertBookInfo("<body><p>A</p></body>", BLOCK)).toThrow("found 0");
    expect(() => insertBookInfo("<main></main><main></main>", BLOCK)).toThrow("found 2");
  });
});

describe("with book files", () => {
  let root: string;
  let output: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "dawnbook-book-info-"));
    output = path.join(root, "output");
  });
  afterEach(() => {
    setPremiumRegistryForTest(null);
    fs.rmSync(root, { recursive: true, force: true });
  });

  function put(file: string, text: string) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }

  function makeBook(slug: string, chapters: Record<string, string>, over: Partial<BuiltBook> = {}): BuiltBook {
    const files = Object.keys(chapters);
    put("books/" + slug + "/book.toml", '[book]\ntitle = "Buku Uji"\ndescription = "Deskripsi buku uji."\n\n[preprocessor.dawnbook]\nsubject_label = "Filsafat"\n');
    const motifs = [{ what: "pohon", chapter: "Pembuka" }];
    put("books/" + slug + "/front-cover.json", JSON.stringify({ type: "scene", subtitle: "Belajar dari contoh", concept: "Contoh.", palette: ["#112233"], fonts: [COVER_FONTS[0]], motifs }));
    put("books/" + slug + "/src/SUMMARY.md", "# Summary\n\n" + files.map((f, i) => "- [Nama " + (i + 1) + "](" + f + ")\n").join(""));
    for (const [file, text] of Object.entries(chapters)) put("books/" + slug + "/src/" + file, text);
    for (const page of ["index.html", "404.html", "content/01_pembuka.html"]) {
      put("output/books/" + slug + "/" + page, "<html><head></head><body><main>\n<h2>" + page + "</h2></main></body></html>");
    }
    return {
      slug,
      title: "Buku Uji",
      author: "Iwan Kurniawan",
      chapterCount: files.length,
      emoji: "",
      chapters: files.map((f) => "/books/" + slug + "/" + f.replace("README.md", "index.md").replace(/\.md$/, ".html")),
      mtimeMs: 0,
      formattedDate: "18 Juni 2026, 14.55 WIB",
      ...over,
    };
  }

  const CHAPTERS = {
    "content/01_pembuka.md": '<div class="' + words(600) + '">\n\n' + words(620) + "\n\n</div>\n",
    "content/02_isi.md": [words(1000), FENCE + "mermaid", "A --> B", FENCE, "> " + FENCE + "mermaid", "> C --> D", "> " + FENCE, "~~~text", FENCE + "mermaid", words(2000), "~~~", "akhir"].join("\n"),
    "content/03_referensi.md": "## Referensi\n\n- [A](https://doi.org/10.1/a) dan [B](https://example.org/b)\n- [C](http://example.org/c)\n- Tanpa tautan\n",
  };

  function snapshot(): Record<string, string> {
    const files = fs.readdirSync(output, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
    return Object.fromEntries(files.map((f) => path.join(f.parentPath, f.name)).map((f) => [path.relative(output, f), fs.readFileSync(f, "utf8")]));
  }

  test("reads the book data", async () => {
    expect(await readBookInfo(root, makeBook("buku-uji", CHAPTERS), COVER)).toEqual({
      slug: "buku-uji",
      title: "Buku Uji",
      subtitle: "Belajar dari contoh",
      author: "Iwan Kurniawan",
      description: "Deskripsi buku uji.",
      synopsis: "",
      subject: "Filsafat",
      chapterCount: 3,
      minutes: 10,
      references: 2,
      diagrams: 2,
      published: "18 Jun 2026",
      cover: COVER,
      chapters: [
        { title: "Nama 1", href: "/books/buku-uji/content/01_pembuka", minutes: 3 },
        { title: "Nama 2", href: "/books/buku-uji/content/02_isi", minutes: 5 },
        { title: "Nama 3", href: "/books/buku-uji/content/03_referensi", minutes: 1 },
      ],
    });
  });

  test("reads a short book without references, date or subject", async () => {
    const book = makeBook("buku-uji", { "README.md": "Satu https://example.org/x" }, { formattedDate: "" });
    put("books/buku-uji/book.toml", '[book]\ndescription = "D."\n');
    const info = await readBookInfo(root, book, COVER);
    expect(info).toMatchObject({ minutes: 5, references: 0, diagrams: 0, published: "", subject: "" });
    expect(info.chapters).toEqual([{ title: "Nama 1", href: "/books/buku-uji/", minutes: 1 }]);
  });

  test("changes only the main page of a listed book", async () => {
    setPremiumRegistryForTest({ "buku-premium": { products: [], productUrl: "" } });
    const books = ["buku-uji", "buku-premium", "buku-tanpa-sampul"].map((slug) => makeBook(slug, CHAPTERS));
    const before = snapshot();

    expect(await injectBookInfo(root, output, books, { "buku-uji": COVER, "buku-premium": COVER })).toBe(1);

    const after = snapshot();
    expect(Object.keys(after).filter((file) => after[file] !== before[file])).toEqual(["books/buku-uji/index.html"]);
    expect(after["books/buku-uji/index.html"]).toContain('<main><section class="dawnbook-buku"');
  });

  test("a second run changes nothing", async () => {
    const books = [makeBook("buku-uji", CHAPTERS)];
    expect(await injectBookInfo(root, output, books, { "buku-uji": COVER })).toBe(1);
    const first = snapshot();

    expect(await injectBookInfo(root, output, books, { "buku-uji": COVER })).toBe(0);
    expect(snapshot()).toEqual(first);
  });
});
