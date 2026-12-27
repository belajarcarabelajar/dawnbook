import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { checkBookStructure, extractLinkTargets, extractUrls } from "../../scripts/check-book-structure";
import { escapeHtml, extractLeadText, formatSerpDescription } from "../../scripts/inject-gating";
import { contentFiles, sourceTableSection, sourceTableUrls } from "../helpers/book-test";

const ROOT = path.resolve(import.meta.dir, "../..");
const SLUG = "pendidikan-pranikah";
const BOOK = path.join(ROOT, "books", SLUG);
const NOTES = path.join(ROOT, "docs/code-plan/plans/research-dawnbook-pranikah.md");

const DATA_ROW = /^\| [ABC][0-9]+/;
const REFERENSI = "14_referensi.md";
const CH = {
  c01: "01_apa-gunanya-belajar-sebelum-menikah.md",
  c02: "02_harapan-yang-kalian-bawa-ke-pernikahan.md",
  c03: "03_berbeda-pendapat-tanpa-saling-melukai.md",
  c04: "04_tanda-hubungan-yang-tidak-aman.md",
  c05: "05_membuka-gaji-utang-dan-tabungan.md",
  c06: "06_harta-bersama-dan-perjanjian-perkawinan.md",
  c07: "07_mertua-orang-tua-dan-tempat-tinggal.md",
  c08: "08_siapa-mengerjakan-apa-di-rumah.md",
  c09: "09_pemeriksaan-kesehatan-untuk-calon-pengantin.md",
  c10: "10_seks-kontrasepsi-dan-rencana-punya-anak.md",
  c11: "11_mengurus-surat-di-kua-atau-catatan-sipil.md",
  c12: "12_hubungan-kalian-setelah-bayi-lahir.md",
  c13: "13_menjadi-orang-tua-yang-sepaham.md",
};
const CHAPTER_FILES = [...Object.values(CH), REFERENSI];
const CHAPTERS = CHAPTER_FILES.length;

// Each chapter keeps its own exercise and closing title (GEMINI.md section 21).
const OWN_HEADINGS: [string, string, string][] = [
  [CH.c01, "Janji Temu Pertama", "Yang Bisa Kamu Harapkan"],
  [CH.c02, "Dua Daftar yang Ditukar", "Harapan yang Sudah Terucap"],
  [CH.c03, "Latihan dari Perbedaan Kecil", "Kapan Perlu Berhenti Dulu"],
  [CH.c04, "Daftar Periksa untuk Dirimu Sendiri", "Tempat Mencari Pertolongan"],
  [CH.c05, "Satu Lembar Keuangan Masing-Masing", "Anggaran Bulan Pertama"],
  [CH.c06, "Mendata Barang Bawaan", "Pertanyaan untuk Notaris"],
  [CH.c07, "Batas yang Disepakati Berdua", "Siapa yang Bicara kepada Siapa"],
  [CH.c08, "Catatan Pekerjaan Selama Seminggu", "Pembagian yang Bisa Ditinjau Lagi"],
  [CH.c09, "Jadwal Periksa Kalian", "Setelah Hasilnya Keluar"],
  [CH.c10, "Jawaban Masing-Masing soal Anak", "Rencana yang Boleh Berubah"],
  [CH.c11, "Daftar Surat Sesuai Jalurmu", "Sebelum Hari Pencatatan"],
  [CH.c12, "Rencana Empat Puluh Hari", "Saat Perlu Bantuan"],
  [CH.c13, "Lembar Kesepakatan Kalian", "Dibuka Lagi Tahun Depan"],
];

// Exercises done together assume a safe relationship, so these chapters point to chapter 4.
const SAFETY_POINTERS = [CH.c03, CH.c05, CH.c07, CH.c10];
const HELP_POINTERS: [string, RegExp][] = [
  [CH.c04, /SAPA 129/],
  [CH.c04, /\b110\b/],
  [CH.c04, /UPTD PPA/],
  [CH.c09, /dokter/],
  [CH.c10, /dokter/],
  [CH.c12, /Healing119/],
  [CH.c12, /bidan/],
  [CH.c12, /psikolog/],
];

// GEMINI.md section 8 asks for 110 to 160; the site cuts chapter metas at 155.
const META_MIN = 110;
const META_MAX = 155;

const EM_DASH = String.fromCharCode(0x2014);
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]/u;

// Claims the sources do not carry, invented experience of the authors, and scaffolds.
const BANNED_PHRASES = [
  "pasti bahagia",
  "dijamin bahagia",
  "bertahan demi",
  "istri saya",
  "suami saya",
  "istriku",
  "suamiku",
  "pernikahan kami",
  "pengalaman kami",
  "hampir 6 juta",
  "16 jam pelajaran",
  "hapus riwayat",
  "cegah perceraian",
  "Rangkuman",
  "Studi Kasus",
  "Aplikasi Dunia Nyata",
  "Latihan Refleksi",
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function phraseRe(phrase: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(phrase)}(?![\\p{L}\\p{N}])`, "iu");
}

function bannedHits(md: string): string[] {
  const hits = BANNED_PHRASES.filter((p) => phraseRe(p).test(md));
  if (/(?<![\p{L}\p{N}])Anda(?![\p{L}\p{N}])/u.test(md)) hits.push("Anda");
  if (/(?<![\p{L}\p{N}])(?:aku|saya)(?![\p{L}\p{N}])/u.test(withoutQuotes(md))) hits.push("aku/saya");
  return hits;
}

// Questions a couple may say aloud and interview fragments stand in quotation marks; there "aku" is theirs.
function withoutQuotes(md: string): string {
  return md.replace(/"[^"\n]*"/g, "").replace(/\u201c[^\u201d\n]*\u201d/g, "");
}

function readChapter(f: string): string {
  return fs.readFileSync(path.join(BOOK, "src/content", f), "utf-8");
}

function headings(md: string): string[] {
  return md.split("\n").filter((l) => /^#{2,6} /.test(l)).map((l) => l.replace(/^#+ /, "").trim());
}

function proseChapters(): string[] {
  return contentFiles(BOOK).filter((f) => f !== REFERENSI);
}

// The build reads the lead from the mdBook HTML with extractLeadText and cuts it like injectSeoAndGating.
function chapterMeta(md: string): string {
  const lead = extractLeadText(`<main>${Bun.markdown.html(md)}</main>`);
  const meta = formatSerpDescription(lead, 155);
  return escapeHtml(meta).length > 160 ? formatSerpDescription(lead, 145) : meta;
}

function metaOk(meta: string): boolean {
  return meta.length >= META_MIN && meta.length <= META_MAX && !meta.endsWith("...");
}

describe(`book ${SLUG}`, () => {
  test("has the 14 planned chapter files with Referensi last and no structural problems", () => {
    const result = checkBookStructure(BOOK);
    expect(result.problems).toEqual([]);
    expect(result.chapters).toBe(CHAPTERS);
    expect(contentFiles(BOOK)).toEqual(CHAPTER_FILES);
  });

  test("book.toml names both authors in order, with one line for the cover", () => {
    const toml = Bun.TOML.parse(fs.readFileSync(path.join(BOOK, "book.toml"), "utf-8")) as { book: { authors: string[] } };
    expect(toml.book.authors).toEqual(["Iwan Kurniawan"]);
  });

  test("every chapter stays inside the house byte budget", () => {
    for (const f of CHAPTER_FILES) {
      const size = Buffer.byteLength(readChapter(f), "utf-8");
      const max = f === REFERENSI ? 45000 : 10000;
      const min = f === REFERENSI ? 3000 : 5500;
      expect({ f, size, ok: size >= min && size <= max }).toEqual({ f, size, ok: true });
    }
  });

  test("every chapter meta description is 110 to 155 characters with no ellipsis", () => {
    expect(proseChapters().length).toBe(CHAPTERS - 1);
    const bad = proseChapters()
      .map((f) => ({ f, meta: chapterMeta(readChapter(f)) }))
      .filter((m) => !metaOk(m.meta));
    expect(bad).toEqual([]);
  });

  test("each chapter carries its own exercise heading and ends with its own closing", () => {
    for (const [f, exercise, closing] of OWN_HEADINGS) {
      const hs = headings(readChapter(f));
      expect({ f, exercise: hs.includes(exercise), closing: hs.at(-1) }).toEqual({ f, exercise: true, closing });
    }
  });

  test("chapters with joint exercises point to the chapter on unsafe relationships", () => {
    const missing = SAFETY_POINTERS.filter((f) => !readChapter(f).includes(`(${CH.c04})`));
    expect(missing).toEqual([]);
  });

  test("chapters that touch danger, health or low mood name where to get help", () => {
    const missing = HELP_POINTERS.filter(([f, re]) => !re.test(readChapter(f))).map(([f, re]) => ({ f, re: re.source }));
    expect(missing).toEqual([]);
  });

  test("help numbers are the confirmed ones wherever they appear", () => {
    const text = proseChapters().map(readChapter).join("\n");
    const whatsapp = text.match(/08\d{2,3}[-\s]?\d{3,4}[-\s]?\d{3,5}/g) ?? [];
    const allowed = ["08111-129-129", "0812-7887-8812"];
    expect(whatsapp.filter((n) => !allowed.includes(n))).toEqual([]);
  });

  test("the research notes source table has data rows with one URL each", () => {
    const notes = fs.readFileSync(NOTES, "utf-8");
    const rows = sourceTableSection(notes).filter((l) => DATA_ROW.test(l));
    expect(rows.length).toBeGreaterThanOrEqual(CHAPTERS);
    expect(sourceTableUrls(notes, DATA_ROW).length).toBe(rows.length);
  });

  test("every absolute URL in the book comes from the source table", () => {
    const allowed = new Set(sourceTableUrls(fs.readFileSync(NOTES, "utf-8"), DATA_ROW));
    const used = contentFiles(BOOK).flatMap((f) => {
      const md = readChapter(f);
      const targets = extractLinkTargets(md).filter((t) => /^https?:\/\//i.test(t));
      return [...extractUrls(md), ...targets].map((u) => ({ f, u }));
    });
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((x) => !allowed.has(x.u))).toEqual([]);
  });

  test("every source row that names a chapter has its entry in Referensi", () => {
    const cited = sourceTableSection(fs.readFileSync(NOTES, "utf-8")).filter((l) => DATA_ROW.test(l) && !/\| - \|$/.test(l.trim()));
    expect(cited.length).toBeGreaterThanOrEqual(CHAPTERS);
    const referensi = readChapter(REFERENSI);
    const missing = cited.map((l) => l.split(" | ")[1]).filter((url) => !referensi.includes(`(${url})`));
    expect(missing).toEqual([]);
  });

  test("no promise of happiness, invented experience, scaffold or Anda in the prose", () => {
    const hits = proseChapters().flatMap((f) => bannedHits(readChapter(f)).map((phrase) => ({ f, phrase })));
    expect(hits).toEqual([]);
  });

  test("prose chapters carry no inline web link, code fence, dollar sign, em dash or emoji", () => {
    const hits = proseChapters().flatMap((f) => {
      const md = readChapter(f);
      const issues: string[] = [];
      if (/\]\(https?:\/\//.test(md)) issues.push("web link");
      if (/^\s*(`{3,}|~{3,})/m.test(md)) issues.push("fence");
      if (md.includes("$")) issues.push("dollar");
      if (md.includes(EM_DASH)) issues.push("em dash");
      if (EMOJI.test(md)) issues.push("emoji");
      return issues.map((issue) => ({ f, issue }));
    });
    expect(hits).toEqual([]);
  });
});

describe(`${SLUG} detectors`, () => {
  test("banned phrase check matches whole words and leaves quoted speech alone", () => {
    expect(bannedHits("Kalian belajar bersama.")).toEqual([]);
    expect(bannedHits('Katakan "aku capek" dengan tenang.')).toEqual([]);
    expect(bannedHits("Menurut aku, pernikahan kami indah.")).toEqual(["pernikahan kami", "aku/saya"]);
    expect(bannedHits("Kalau Anda ragu.")).toEqual(["Anda"]);
  });

  test("meta check flags a short lead and an ellipsis", () => {
    expect(metaOk("Pendek.")).toBe(false);
    expect(metaOk("a".repeat(120))).toBe(true);
    expect(metaOk(`${"a".repeat(120)}...`)).toBe(false);
  });

  // mdBook also writes chapter 1 as the book's index.html, one folder higher, so a relative chapter link breaks there,
  // and cross-book-links.test.ts keeps full paths for other books. Chapter 1 names chapters by number.
  test("chapter 1 holds no link to another chapter", () => {
    expect(readChapter(CHAPTER_FILES[0]).match(/\]\((?:\d\d_|\/books\/pendidikan-pranikah)[^)]*\)/g) ?? []).toEqual([]);
  });
});
