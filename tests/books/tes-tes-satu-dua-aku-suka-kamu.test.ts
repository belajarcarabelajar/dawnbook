import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { checkBookStructure, extractLinkTargets, extractUrls } from "../../scripts/check-book-structure";
import { escapeHtml, extractLeadText, formatSerpDescription } from "../../scripts/inject-gating";
import { contentFiles, sourceTableSection, sourceTableUrls } from "../helpers/book-test";

const ROOT = path.resolve(import.meta.dir, "../..");
const SLUG = "tes-tes-satu-dua-aku-suka-kamu";
const BOOK = path.join(ROOT, "books", SLUG);
const NOTES = path.join(ROOT, "docs/code-plan/plans/research-dawnbook-honeyworks.md");
const PLAN = path.join(ROOT, "docs/code-plan/plans/2026-12-24-dawnbook-honeyworks.md");

const DATA_ROW = /^\| S[0-9]+ \|/;
const REFERENSI = "13_referensi.md";
const CHAPTER_FILES = [
  "01_lagu-tentang-jalan-yang-berpisah.md",
  "02_pengakuan-yang-disebut-latihan.md",
  "03_satu-kejadian-dari-dua-sisi.md",
  "04_tokoh-yang-disusun-belakangan.md",
  "05_lagu-yang-menjadi-novel.md",
  "06_ketika-tokohnya-punya-suara.md",
  "07_film-untuk-penonton-belasan-tahun.md",
  "08_cinta-yang-saling-membelakangi.md",
  "09_jarak-sepuluh-sentimeter.md",
  "10_dua-idol-yang-lahir-dari-lagu.md",
  "11_dari-mona-sampai-kawaikute-gomen.md",
  "12_game-yang-tutup-dan-generasi-baru.md",
  REFERENSI,
];
// Chapters that may tell how a story ends must warn the reader near the start.
const SPOILER_CHAPTERS = CHAPTER_FILES.slice(6, 9);
const CHAPTERS = CHAPTER_FILES.length;

// GEMINI.md section 8 asks for 110 to 160; the site cuts chapter metas at 155.
const META_MIN = 110;
const META_MAX = 155;

// Built at run time so this file stays ASCII; the Write tool would decode an escape into the real character.
const EM_DASH = String.fromCharCode(0x2014);
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]/u;
const FENCE = "```";

// Wrong or unsourced claims from the owner's notes, plus banned scaffolds.
const BANNED_PHRASES = [
  "Gomaki",
  "Ryouseirui",
  "Yokou Enshuu",
  "generasi ketiga",
  "Kejujuran Bertahap",
  "Solo Striker",
  "Polaroid",
  "Pengakuan Dosa",
  "Real-World Application",
  "Aplikasi Dunia Nyata",
  "Think about this",
  "Insight Penting",
  "Latihan Refleksi",
];

// GEMINI.md section 24 caps generic scaffold labels at 2 headings per book.
const SCAFFOLD_LABELS = ["Analogi", "Studi Kasus", "Skenario", "Kasus", "Kesimpulan", "Contoh"];
const SCAFFOLD_LABEL_CAP = 2;

// The build reads the lead from the mdBook HTML with extractLeadText and cuts it like injectSeoAndGating
// (155, then 145 if the escaped meta passes 160). Bun.markdown stands in for mdBook's CommonMark renderer.
function chapterMeta(md: string): string {
  const lead = extractLeadText(`<main>${Bun.markdown.html(md)}</main>`);
  const meta = formatSerpDescription(lead, 155);
  return escapeHtml(meta).length > 160 ? formatSerpDescription(lead, 145) : meta;
}

function metaOk(meta: string): boolean {
  return meta.length >= META_MIN && meta.length <= META_MAX && !meta.endsWith("...");
}

// The owner's notes are private study material, so they stay outside the repository and the scan reads them at run time.
const SOURCE = process.env.DAWNBOOK_HWK_SOURCE ?? "";
const SOURCE_EXISTS = SOURCE !== "" && fs.existsSync(SOURCE);
if (!SOURCE_EXISTS) console.warn("shared-run scan skipped: set DAWNBOOK_HWK_SOURCE to the owner's notes file");

function words(text: string): string[] {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(" ")
    .filter((w) => w.length > 0);
}

function nGrams(ws: string[], n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i + n <= ws.length; i++) out.push(ws.slice(i, i + n).join(" "));
  return out;
}

function sharedRuns(text: string, source: string, n = 16): string[] {
  const sourceRuns = new Set(nGrams(words(source), n));
  return [...new Set(nGrams(words(text), n).filter((r) => sourceRuns.has(r)))];
}

// Opening fence lines whose info string is not "mermaid"; closing fences are skipped by tracking state.
function nonMermaidFences(md: string): string[] {
  const bad: string[] = [];
  let open: string | null = null;
  for (const line of md.split(/\r?\n/)) {
    const m = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (!m) continue;
    if (open === null) {
      open = m[1];
      if (m[2].trim() !== "mermaid") bad.push(line.trim());
    } else if (m[1].startsWith(open[0]) && m[1].length >= open.length && m[2].trim() === "") {
      open = null;
    }
  }
  return bad;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Heading lines ("##" and deeper) outside code fences whose text, after an optional "N." prefix, starts with a label.
function scaffoldLabelHeadings(md: string, labels: string[]): string[] {
  const label = new RegExp(`^(?:${labels.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}])`, "iu");
  const hits: string[] = [];
  let inFence = false;
  for (const line of md.split(/\r?\n/)) {
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = /^##+\s+(.*)$/.exec(line);
    if (!m) continue;
    const text = m[1].replace(/^\d+\.\s*/, "");
    if (label.test(text)) hits.push(line.trim());
  }
  return hits;
}

// Whole-word match, so "NASA" does not hit "nasabah" and "IDEO" does not hit "ideologi".
function phraseRe(phrase: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(phrase)}(?![\\p{L}\\p{N}])`, "iu");
}

// Source narration the owner called robotic (2026-12-04). Facts are stated plainly.
const NARRATED_SOURCE = [
  "Wikipedia", "Real Sound", "Oricon News", "situs resmi mencatat", "bahan ajar", "buku teks",
  "menurut penulis", "menurut pembacaan", "menurut pandangan", "pembacaan penulis", "pandangan penulis",
  "seperti dirangkum", "seperti dicatat", "seperti diulas", "seperti ditelusuri",
];

function narratedSourceHits(md: string): string[] {
  const hits = NARRATED_SOURCE.filter((p) => phraseRe(p).test(md));
  const profile = /profil resmi[^.\n]{0,60}(?:mencatat|mencantumkan)/iu.exec(md);
  return profile ? [...hits, profile[0]] : hits;
}

function bannedHits(md: string): string[] {
  const hits = BANNED_PHRASES.filter((p) => phraseRe(p).test(md));
  if (/(?<![\p{L}\p{N}])Anda(?![\p{L}\p{N}])/u.test(md)) hits.push("Anda");
  return hits;
}

// Japanese script stays in Referensi, so no Japanese lyric can slip into the prose.
const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

function emDashOrEmoji(md: string): string[] {
  const issues: string[] = [];
  if (md.includes(EM_DASH)) issues.push("em dash");
  if (EMOJI.test(md)) issues.push("emoji");
  return issues;
}

// An embedded video counts as its watch page, the address the source table and Referensi hold.
function watchUrl(url: string): string {
  return url.replace(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})$/, "https://www.youtube.com/watch?v=$1");
}

function readChapter(f: string): string {
  return fs.readFileSync(path.join(BOOK, "src/content", f), "utf-8");
}

function proseChapters(): string[] {
  return contentFiles(BOOK).filter((f) => f !== REFERENSI);
}

describe(`book ${SLUG}`, () => {
  test("has the 13 planned chapter files with Referensi last and no structural problems", () => {
    const result = checkBookStructure(BOOK);
    expect(result.problems).toEqual([]);
    expect(result.chapters).toBe(CHAPTERS);
    expect(contentFiles(BOOK)).toEqual(CHAPTER_FILES);
    expect(contentFiles(BOOK).at(-1)).toBe(REFERENSI);
  });

  test("every chapter stays inside the house byte budget", () => {
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    for (const f of files) {
      const size = Buffer.byteLength(readChapter(f), "utf-8");
      const isRef = f === REFERENSI;
      // Japanese titles take three bytes per character, so Referensi gets a higher ceiling.
      const max = isRef ? 22000 : 10000;
      const min = isRef ? 3000 : 5500;
      expect({ f, size, ok: size >= min && size <= max }).toEqual({ f, size, ok: true });
    }
  });

  test("every chapter meta description, computed as the build does, is 110 to 155 characters with no ellipsis", () => {
    const files = proseChapters();
    expect(files.length).toBe(CHAPTERS - 1);
    const bad = files
      .map((f) => ({ f, meta: chapterMeta(readChapter(f)) }))
      .filter((m) => !metaOk(m.meta))
      .map((m) => ({ f: m.f, length: m.meta.length, meta: m.meta }));
    expect(bad).toEqual([]);
  });

  test("the research notes source table has data rows with one URL each", () => {
    const notes = fs.readFileSync(NOTES, "utf-8");
    const rows = sourceTableSection(notes).filter((l) => DATA_ROW.test(l));
    expect(rows.length).toBeGreaterThanOrEqual(CHAPTERS);
    expect(sourceTableUrls(notes, DATA_ROW).length).toBe(rows.length);
  });

  test("every absolute URL and link target in the book comes from the source table", () => {
    const allowed = new Set(sourceTableUrls(fs.readFileSync(NOTES, "utf-8"), DATA_ROW));
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    const used = files.flatMap((f) => {
      const md = readChapter(f);
      const targets = extractLinkTargets(md).filter((t) => /^https?:\/\//i.test(t));
      return [...extractUrls(md), ...targets].map((u) => ({ f, u: watchUrl(u) }));
    });
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((x) => !allowed.has(x.u))).toEqual([]);
  });

  test("every source row that names a chapter has its entry in Referensi", () => {
    const notes = fs.readFileSync(NOTES, "utf-8");
    const cited = sourceTableSection(notes).filter((l) => DATA_ROW.test(l) && !/\| - \|$/.test(l.trim()));
    expect(cited.length).toBeGreaterThanOrEqual(CHAPTERS);
    const referensi = readChapter(REFERENSI);
    const missing = cited.map((l) => l.split(" | ")[1]).filter((url) => !referensi.includes(`(${url})`));
    expect(missing).toEqual([]);
  });

  test("banned case names, claims, scaffolds and Anda appear in no chapter", () => {
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    const hits = files.flatMap((f) => bannedHits(readChapter(f)).map((phrase) => ({ f, phrase })));
    expect(hits).toEqual([]);
  });

  test("prose chapters carry no inline links; sources live in Referensi", () => {
    expect(proseChapters().length).toBe(CHAPTERS - 1);
    const hits = proseChapters().flatMap((f) => (readChapter(f).match(/\]\(https?:\/\/[^)]+\)/g) ?? []).map((l) => ({ f, l })));
    expect(hits).toEqual([]);
  });

  test("prose chapters never narrate where a fact came from", () => {
    expect(proseChapters().length).toBe(CHAPTERS - 1);
    const hits = proseChapters().flatMap((f) => narratedSourceHits(readChapter(f)).map((phrase) => ({ f, phrase })));
    expect(hits).toEqual([]);
  });

  test("no chapter has a fenced code block other than mermaid", () => {
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    const bad = files.flatMap((f) => nonMermaidFences(readChapter(f)).map((fence) => ({ f, fence })));
    expect(bad).toEqual([]);
  });

  test("no chapter has a dollar sign", () => {
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    expect(files.filter((f) => readChapter(f).includes("$"))).toEqual([]);
  });

  test("prose chapters hold no Japanese script", () => {
    const files = proseChapters();
    expect(files.length).toBe(CHAPTERS - 1);
    expect(files.filter((f) => JAPANESE.test(readChapter(f)))).toEqual([]);
  });

  test("Referensi says the book is an unofficial fan work", () => {
    const md = readChapter(REFERENSI);
    expect(md).toContain("karya penggemar");
    expect(md).toContain("tidak resmi");
  });

  test("chapters that tell an ending warn about spoilers near the start", () => {
    const missing = SPOILER_CHAPTERS.filter((f) => !/bocoran|spoiler/iu.test(readChapter(f).slice(0, 1500)));
    expect(missing).toEqual([]);
  });

  test(`at most ${SCAFFOLD_LABEL_CAP} headings in the book start with a generic scaffold label`, () => {
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    const hits = files.flatMap((f) => scaffoldLabelHeadings(readChapter(f), SCAFFOLD_LABELS).map((h) => ({ f, h })));
    expect({ count: hits.length, hits, ok: hits.length <= SCAFFOLD_LABEL_CAP }).toEqual({
      count: hits.length,
      hits,
      ok: true,
    });
  });

  test("no chapter and no SUMMARY.md has an em dash or emoji", () => {
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    const summary = path.join(BOOK, "src/SUMMARY.md");
    expect(fs.existsSync(summary)).toBe(true);
    const bad = [
      ...files.flatMap((f) => emDashOrEmoji(readChapter(f)).map((issue) => ({ f, issue }))),
      ...emDashOrEmoji(fs.readFileSync(summary, "utf-8")).map((issue) => ({ f: "SUMMARY.md", issue })),
    ];
    expect(bad).toEqual([]);
  });

  test.skipIf(!SOURCE_EXISTS)("no chapter has a shared 16-word run with the owner's notes", () => {
    const notes = fs.readFileSync(SOURCE, "utf-8");
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    // Report counts only, so a failing run never prints the private notes.
    const hits = files.map((f) => ({ f, runs: sharedRuns(readChapter(f), notes).length })).filter((h) => h.runs > 0);
    expect(hits).toEqual([]);
  });

  test.skipIf(!SOURCE_EXISTS)("the research notes have no shared 16-word run with the owner's notes", () => {
    const notes = fs.readFileSync(SOURCE, "utf-8");
    // Report counts only, so a failing run never prints the private notes.
    expect(sharedRuns(fs.readFileSync(NOTES, "utf-8"), notes).length).toBe(0);
  });

  test.skipIf(!SOURCE_EXISTS)("the plan file has no shared 16-word run with the owner's notes", () => {
    const notes = fs.readFileSync(SOURCE, "utf-8");
    // Report counts only, so a failing run never prints the private notes.
    expect(sharedRuns(fs.readFileSync(PLAN, "utf-8"), notes).length).toBe(0);
  });
});

describe(`${SLUG} detectors`, () => {
  const source =
    "Struktur organisasi menentukan siapa melapor kepada siapa dan bagaimana tugas dibagi di antara bagian yang ada dalam perusahaan.";
  const longSecond =
    "Kamu duduk di beranda sambil memperhatikan genangan air yang memantulkan langit kelabu, lalu bertanya mengapa begitu banyak puisi memilih hujan sebagai lambang.";

  test("meta check flags a 79-character opener cut before a long second sentence", () => {
    const shortOpener = "Hujan sore itu turun pelan di atas atap seng rumah nenek di ujung kampung kami.";
    const short = chapterMeta(`## Hujan\n\n${shortOpener} ${longSecond}\n\nParagraf berikutnya.\n`);
    expect(short).toBe(shortOpener);
    expect(short.length).toBe(79);
    expect(metaOk(short)).toBe(false);
  });

  test("meta check passes a 123-character opener", () => {
    const okOpener =
      "Sebuah pohon beringin besar berdiri di tengah alun-alun desa, dan setiap generasi menitipkan cerita yang berbeda kepadanya.";
    const ok = chapterMeta(`## Beringin\n\n${okOpener} ${longSecond}\n`);
    expect(ok).toBe(okOpener);
    expect(ok.length).toBe(123);
    expect(metaOk(ok)).toBe(true);
  });

  test("meta check flags a lead cut with an ellipsis", () => {
    const noStop = longSecond.replace(/\.$/, "");
    const meta = chapterMeta(`## Panjang\n\n${noStop} ${noStop}\n`);
    expect(meta.endsWith("...")).toBe(true);
    expect(metaOk(meta)).toBe(false);
  });

  test("shared-run detector flags a 16-word run copied from the notes despite case and punctuation", () => {
    // Words 1 to 16 of the source, then a different word.
    const text =
      "STRUKTUR organisasi menentukan siapa, melapor kepada-siapa dan bagaimana tugas dibagi; di antara bagian yang ada kini.";
    expect(sharedRuns(text, source)).toEqual([
      "struktur organisasi menentukan siapa melapor kepada siapa dan bagaimana tugas dibagi di antara bagian yang ada",
    ]);
  });

  test("shared-run detector ignores a run of exactly 15 shared words", () => {
    const text =
      "Struktur organisasi menentukan siapa melapor kepada siapa dan bagaimana tugas dibagi di antara bagian yang kini.";
    expect(sharedRuns(text, source)).toEqual([]);
    expect(sharedRuns(text, source, 15)).toEqual([
      "struktur organisasi menentukan siapa melapor kepada siapa dan bagaimana tugas dibagi di antara bagian yang",
    ]);
  });

  test("banned phrase check matches whole words only and Anda case-sensitively", () => {
    expect(bannedHits("Kamera Polaroidku hilang, lalu anda pulang.")).toEqual([]);
    expect(bannedHits("Gaya gomaki dan foto polaroid itu.")).toEqual(["Gomaki", "Polaroid"]);
    expect(bannedHits("Kalau Anda ragu, tanyakan.")).toEqual(["Anda"]);
  });

  test("Japanese script check flags kana and kanji and passes romaji", () => {
    expect(JAPANESE.test("Hatsukoi no Ehon")).toBe(false);
    expect(JAPANESE.test(String.fromCodePoint(0x521d, 0x604b))).toBe(true);
    expect(JAPANESE.test(String.fromCodePoint(0x306e))).toBe(true);
  });

  test("narrated-source check flags attributions and passes a plain statement", () => {
    expect(narratedSourceHits("Seperti dirangkum Wikipedia, lagu itu terbit pada 2011.")).toEqual(["Wikipedia", "seperti dirangkum"]);
    expect(narratedSourceHits("Lagu itu terbit pada 2011.")).toEqual([]);
  });

  test("fence check flags a non-mermaid fence and passes a mermaid block", () => {
    const md = ["Teks.", "", FENCE + "mermaid", "flowchart TD", "  A --> B", FENCE, "", FENCE + "python", "x = 1", FENCE, ""].join("\n");
    expect(nonMermaidFences(md)).toEqual([FENCE + "python"]);
    expect(nonMermaidFences([FENCE + "mermaid", "pie", FENCE].join("\n"))).toEqual([]);
  });

  test("scaffold label check counts numbered and plain label headings and skips longer words and fenced lines", () => {
    const md = [
      "## 3. Analogi Pohon Keluarga",
      "### Studi Kasus di Laboratorium",
      "## Kasusnya Belum Selesai",
      "## Contoh",
      FENCE + "mermaid",
      "## Kesimpulan di dalam fence",
      FENCE,
      "## Rantai Komando",
      "",
    ].join("\n");
    expect(scaffoldLabelHeadings(md, SCAFFOLD_LABELS)).toEqual([
      "## 3. Analogi Pohon Keluarga",
      "### Studi Kasus di Laboratorium",
      "## Contoh",
    ]);
  });

  test("em dash and emoji check flags both and passes plain text", () => {
    expect(emDashOrEmoji("Struktur, lalu desain.")).toEqual([]);
    expect(emDashOrEmoji("Struktur " + EM_DASH + " desain " + String.fromCodePoint(0x1f3d7))).toEqual(["em dash", "emoji"]);
  });
});
