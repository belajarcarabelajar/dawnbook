import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { checkBookStructure, extractLinkTargets, extractUrls } from "../../scripts/check-book-structure";
import { escapeHtml, extractLeadText, formatSerpDescription } from "../../scripts/inject-gating";
import { contentFiles, sourceTableSection, sourceTableUrls } from "../helpers/book-test";

const ROOT = path.resolve(import.meta.dir, "../..");
const SLUG = "struktur-dan-desain-organisasi";
const BOOK = path.join(ROOT, "books", SLUG);
const NOTES = path.join(ROOT, "docs/code-plan/plans/research-dawnbook-struktur-organisasi.md");
const PLAN = path.join(ROOT, "docs/code-plan/plans/2026-12-04-dawnbook-struktur-organisasi.md");

const DATA_ROW = /^\| S[0-9]+ \|/;
const SOURCE_ROWS = 36;
const MATH_CHAPTER = "10_mengukur-efektivitas-struktur.md";
const REFERENSI = "13_referensi.md";
const CHAPTER_FILES = [
  "01_struktur-organisasi-dan-desainnya.md",
  "02_enam-elemen-desain-organisasi.md",
  "03_model-mekanistik-dan-organik.md",
  "04_struktur-fungsional.md",
  "05_struktur-divisional.md",
  "06_struktur-matriks-dan-pelaporan-ganda.md",
  "07_struktur-tim-dan-jaringan.md",
  "08_faktor-kontinjensi-dalam-desain-organisasi.md",
  "09_dampak-struktur-pada-perilaku-karyawan.md",
  MATH_CHAPTER,
  "11_memilih-model-struktur-yang-tepat.md",
  "12_mengelola-transisi-antarstruktur.md",
  REFERENSI,
];
const CHAPTERS = CHAPTER_FILES.length;

// GEMINI.md section 8 asks for 110 to 160; the site cuts chapter metas at 155.
const META_MIN = 110;
const META_MAX = 155;

// Built at run time so this file stays ASCII; the Write tool would decode an escape into the real character.
const EM_DASH = String.fromCharCode(0x2014);
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]/u;
const FENCE = "```";

// Invented case names and wrong or unsourced claims from the owner's notes, plus banned scaffolds (plan section 8).
const BANNED_PHRASES = [
  "Maju Jaya",
  "Ritel X",
  "ModeLama",
  "CepatTanggap",
  "TeknoMaju",
  "Dompet Digital",
  "Tech-StartUp",
  "Pabrik Semen Nasional",
  "Google",
  "Starbucks",
  "NASA",
  "IDEO",
  "GoTo",
  "Toyota",
  "diseconomies of scale",
  "eksponensial",
  "Real-World Application",
  "Aplikasi Dunia Nyata",
  "Think about this",
  "Pelajaran Penting",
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
const SOURCE = process.env.DAWNBOOK_SDO_SOURCE ?? "";
const SOURCE_EXISTS = SOURCE !== "" && fs.existsSync(SOURCE);
if (!SOURCE_EXISTS) console.warn("shared-run scan skipped: set DAWNBOOK_SDO_SOURCE to the owner's notes file");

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

// Source narration the owner called robotic (2026-12-04): textbook and web-page attributions
// and "author's reading" labels. Facts are stated plainly; thinkers are named once in prose.
const NARRATED_SOURCE = [
  "bahan ajar", "buku teks", "OpenStax", "Lumen", "PMI", "Design News", "London Business School",
  "menurut penulis", "menurut pembacaan", "menurut pandangan", "pembacaan penulis", "pandangan penulis",
  "racikan penulis", "sintesis penulis", "halaman", "liputan", "artikel", "esai", "laporan tahunan",
  "seperti dirangkum", "seperti dicatat", "seperti diulas", "seperti ditelusuri", "mencatat",
];

function narratedSourceHits(md: string): string[] {
  return NARRATED_SOURCE.filter((p) => phraseRe(p).test(md));
}

function bannedHits(md: string): string[] {
  const hits = BANNED_PHRASES.filter((p) => phraseRe(p).test(md));
  if (/(?<![\p{L}\p{N}])Anda(?![\p{L}\p{N}])/u.test(md)) hits.push("Anda");
  return hits;
}

// Lines holding "$$" outside a protected display block: a "<div>" line, then lines with no blank line
// among them, then a "</div>" line (GEMINI.md section 9). blocks counts protected blocks that hold "$$".
function unprotectedDisplayMath(md: string): { unprotected: string[]; blocks: number } {
  const lines = md.split(/\r?\n/);
  const inside = new Set<number>();
  let blocks = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() !== "<div>") continue;
    let j = i + 1;
    while (j < lines.length && lines[j].trim() !== "" && lines[j].trim() !== "</div>") j++;
    if (j < lines.length && lines[j].trim() === "</div>") {
      let hasMath = false;
      for (let k = i + 1; k < j; k++) {
        inside.add(k);
        if (lines[k].includes("$$")) hasMath = true;
      }
      if (hasMath) blocks++;
      i = j;
    }
  }
  const unprotected = lines.filter((l, i) => l.includes("$$") && !inside.has(i)).map((l) => l.trim());
  return { unprotected, blocks };
}

function emDashOrEmoji(md: string): string[] {
  const issues: string[] = [];
  if (md.includes(EM_DASH)) issues.push("em dash");
  if (EMOJI.test(md)) issues.push("emoji");
  return issues;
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
      const max = isRef ? 12000 : 9000;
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

  test(`the research notes source table has ${SOURCE_ROWS} data rows`, () => {
    const notes = fs.readFileSync(NOTES, "utf-8");
    expect(sourceTableSection(notes).filter((l) => DATA_ROW.test(l)).length).toBe(SOURCE_ROWS);
    expect(sourceTableUrls(notes, DATA_ROW).length).toBe(SOURCE_ROWS);
  });

  test("every absolute URL and link target in the book comes from the source table", () => {
    const allowed = new Set(sourceTableUrls(fs.readFileSync(NOTES, "utf-8"), DATA_ROW));
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    const used = files.flatMap((f) => {
      const md = readChapter(f);
      const targets = extractLinkTargets(md).filter((t) => /^https?:\/\//i.test(t));
      return [...extractUrls(md), ...targets].map((u) => ({ f, u }));
    });
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((x) => !allowed.has(x.u))).toEqual([]);
  });

  test("banned case names, claims, scaffolds and Anda appear in no chapter", () => {
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    const hits = files.flatMap((f) => bannedHits(readChapter(f)).map((phrase) => ({ f, phrase })));
    expect(hits).toEqual([]);
  });

  test("prose chapters carry no inline links; sources live in Referensi", () => {
    const hits = proseChapters().flatMap((f) => (readChapter(f).match(/\]\(https?:\/\/[^)]+\)/g) ?? []).map((l) => ({ f, l })));
    expect(hits).toEqual([]);
  });

  test("prose chapters never narrate where a fact came from", () => {
    const hits = proseChapters().flatMap((f) => narratedSourceHits(readChapter(f)).map((phrase) => ({ f, phrase })));
    expect(hits).toEqual([]);
  });

  test("no chapter has a fenced code block other than mermaid", () => {
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    const bad = files.flatMap((f) => nonMermaidFences(readChapter(f)).map((fence) => ({ f, fence })));
    expect(bad).toEqual([]);
  });

  test("no chapter except chapter 10 has a dollar sign", () => {
    const files = contentFiles(BOOK);
    expect(files.length).toBe(CHAPTERS);
    expect(files.filter((f) => f !== MATH_CHAPTER && readChapter(f).includes("$"))).toEqual([]);
  });

  test("chapter 10 keeps every display formula inside a protected div block and has at least one", () => {
    expect(contentFiles(BOOK)).toContain(MATH_CHAPTER);
    const { unprotected, blocks } = unprotectedDisplayMath(readChapter(MATH_CHAPTER));
    expect(unprotected).toEqual([]);
    expect(blocks).toBeGreaterThanOrEqual(1);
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
    expect(bannedHits("Nasabah bank membaca ideologi perusahaan saat gotong royong.")).toEqual([]);
    expect(bannedHits("Seperti nasa dan Google, toyota pun berubah.")).toEqual(["Google", "NASA", "Toyota"]);
    expect(bannedHits("Kalau anda ragu, tanyakan.")).toEqual([]);
    expect(bannedHits("Kalau Anda ragu, tanyakan.")).toEqual(["Anda"]);
    expect(bannedHits("Pertumbuhan Eksponensial itu nyata.")).toEqual(["eksponensial"]);
  });

  test("narrated-source check flags attributions and passes a plain statement", () => {
    expect(narratedSourceHits("Seperti dirangkum dalam bahan ajar itu, OpenStax mencatat enam elemen.")).toEqual(["bahan ajar", "OpenStax", "seperti dirangkum", "mencatat"]);
    expect(narratedSourceHits("Struktur organisasi biasanya diuraikan lewat enam elemen.")).toEqual([]);
  });

  test("fence check flags a non-mermaid fence and passes a mermaid block", () => {
    const md = ["Teks.", "", FENCE + "mermaid", "flowchart TD", "  A --> B", FENCE, "", FENCE + "python", "x = 1", FENCE, ""].join("\n");
    expect(nonMermaidFences(md)).toEqual([FENCE + "python"]);
    expect(nonMermaidFences([FENCE + "mermaid", "pie", FENCE].join("\n"))).toEqual([]);
  });

  test("display math check accepts a protected block and flags a blank line or a bare block", () => {
    const ok = ["Teks.", "", "<div>", "$$", "\\text{ROA} = 10\\%", "$$", "</div>", ""].join("\n");
    expect(unprotectedDisplayMath(ok)).toEqual({ unprotected: [], blocks: 1 });
    const gap = ["<div>", "", "$$", "x = 1", "$$", "</div>"].join("\n");
    expect(unprotectedDisplayMath(gap).unprotected).toEqual(["$$", "$$"]);
    const bare = ["Teks.", "", "$$", "x = 1", "$$", ""].join("\n");
    expect(unprotectedDisplayMath(bare)).toEqual({ unprotected: ["$$", "$$"], blocks: 0 });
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
