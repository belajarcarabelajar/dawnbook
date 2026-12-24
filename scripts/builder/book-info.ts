/** The cover block on the main page of each listed book: cover, book data and chapter links (docs/rules/covers.md). */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { premiumSlugs } from "../../functions/lib/premium";
import { readBrief } from "../covers/brief";
import { COVER_WIDTHS } from "../covers/files";
import type { CoverImage, CoverManifest } from "../covers/images";
import { summaryPages } from "../og/cards";
import type { BuiltBook } from "./metadata";
import { titleClass } from "./synopsis-fit";

const { escapeHTML } = Bun;
const WORDS_PER_MINUTE = 200;
const COMMENT = /<!--[\s\S]*?-->/g;
const HTML_TAG = /<\/?[a-z][^>\n]*>/gi;
// Also matches a fence inside a blockquote or a list item, where every line has a prefix.
const FENCED_BLOCK = /^[ \t>]*(`{3,}|~{3,})([^`\n]*)\n(?:.*\n)*?[ \t>]*\1[`~]*[ \t\r]*$/gm;

export interface BookInfo {
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  description: string;
  /** The long text beside the cover, from book.toml `synopsis`; empty for a book that has none yet. */
  synopsis: string;
  subject: string;
  chapterCount: number;
  minutes: number;
  references: number;
  diagrams: number;
  /** "18 Jun 2026", or empty when the release date is unknown. */
  published: string;
  cover: CoverImage;
  chapters: { title: string; href: string; minutes: number }[];
}

/** A text value of book.toml from [book] or [preprocessor.dawnbook]; empty when it is absent. */
export function tomlValue(toml: string, key: string): string {
  const { book, preprocessor } = Bun.TOML.parse(toml) as { book?: Record<string, unknown>; preprocessor?: { dawnbook?: Record<string, unknown> } };
  const value = book?.[key] ?? preprocessor?.dawnbook?.[key];
  return typeof value === "string" ? value : "";
}

const countWords = (markdown: string) =>
  markdown.replace(COMMENT, " ").replace(FENCED_BLOCK, " ").replace(HTML_TAG, " ").split(/\s+/).filter(Boolean).length;

const countDiagrams = (markdown: string) =>
  [...markdown.replace(COMMENT, " ").matchAll(FENCED_BLOCK)].filter((block) => /^mermaid\b/.test(block[2].trim())).length;

async function readChapter(srcDir: string, page: string): Promise<string> {
  try {
    return await readFile(path.join(srcDir, page + ".md"), "utf8");
  } catch (e) {
    // mdBook writes README.md as index.html.
    if (page !== "index") throw e;
    return readFile(path.join(srcDir, "README.md"), "utf8");
  }
}

export async function readBookInfo(rootDir: string, book: BuiltBook, cover: CoverImage): Promise<BookInfo> {
  const bookDir = path.join(rootDir, "books", book.slug);
  const srcDir = path.join(bookDir, "src");
  const base = "/books/" + book.slug + "/";
  const toml = await readFile(path.join(bookDir, "book.toml"), "utf8");
  const names = new Map(summaryPages(await readFile(path.join(srcDir, "SUMMARY.md"), "utf8")).map((entry) => [entry.page, entry.name]));

  const chapters: BookInfo["chapters"] = [];
  let words = 0;
  let diagrams = 0;
  let references = 0;
  for (const url of book.chapters) {
    const page = url.slice(base.length, -".html".length);
    const title = names.get(page);
    if (title === undefined) throw new Error("books/" + book.slug + "/src/SUMMARY.md: no chapter name for " + url);
    const markdown = await readChapter(srcDir, page);
    const chapterWords = countWords(markdown);
    words += chapterWords;
    diagrams += countDiagrams(markdown);
    // Overwritten by each chapter, so the last one decides.
    references = /referensi/i.test(path.basename(page)) ? markdown.split("\n").filter((line) => /https?:\/\//.test(line)).length : 0;
    chapters.push({ title, href: page === "index" ? base : base + page, minutes: Math.max(1, Math.round(chapterWords / WORDS_PER_MINUTE)) });
  }

  return {
    slug: book.slug,
    title: book.title,
    subtitle: (await readBrief(bookDir)).subtitle,
    author: book.author,
    description: tomlValue(toml, "description"),
    synopsis: tomlValue(toml, "synopsis"),
    subject: tomlValue(toml, "subject_label"),
    chapterCount: book.chapterCount,
    minutes: Math.max(5, Math.round(words / WORDS_PER_MINUTE / 5) * 5),
    references,
    diagrams,
    published: book.formattedDate.match(/^\d+ [A-Za-z]+ \d{4}/)?.[0].replace(/([A-Za-z]{3})[A-Za-z]*/, "$1") ?? "",
    cover,
    chapters,
  };
}

function dataTable(info: BookInfo): string {
  const cells = [
    ["Bidang", info.subject],
    ["Bahasa", "Indonesia"],
    ["Isi", info.chapterCount && info.chapterCount + " bab"],
    ["Waktu baca", info.minutes && "±" + info.minutes + " menit"],
    ["Rujukan", info.references && info.references + " sumber"],
    ["Diagram", info.diagrams],
    ["Terbit", info.published],
    ["Akses", "Gratis, pakai akun"],
  ].filter(([, value]) => value);
  const even = cells.length % 2 === 0 ? cells : cells.filter(([label]) => label !== "Bahasa");
  const html = even.map(([label, value]) => `<th scope="row">${label}</th><td>${escapeHTML(String(value))}</td>`);
  let rows = "";
  for (let i = 0; i < html.length; i += 2) rows += `<tr>${html[i]}${html[i + 1]}</tr>`;
  return `<table class="dawnbook-buku-data"><tbody>${rows}</tbody></table>`;
}

function chapterLists(chapters: BookInfo["chapters"]): string {
  const items = chapters.map(
    (chapter, i) =>
      `<li><span class="dawnbook-buku-no">${i + 1}</span><a href="${escapeHTML(chapter.href)}">${escapeHTML(chapter.title)}</a><span class="dawnbook-buku-menit">${chapter.minutes} mnt</span></li>`,
  );
  const half = Math.ceil(items.length / 2);
  const second = items.slice(half).join("");
  return `<ol>${items.slice(0, half).join("")}</ol>` + (second && `<ol start="${half + 1}">${second}</ol>`);
}

/** The start button. For a signed-in reader books/shared-script.js turns it into the resume button. */
function startStrip([first]: BookInfo["chapters"]): string {
  if (!first) return "";
  return `<div class="dawnbook-buku-lanjut"><div><p><span class="dawnbook-buku-lanjut-teks">Mulai dari bab 1,</span> <strong>${escapeHTML(first.title)}</strong></p><p class="dawnbook-buku-lanjut-ket">${first.minutes} menit, bisa dibaca tanpa akun</p></div><a class="dawnbook-buku-tombol" href="${escapeHTML(first.href)}">Mulai baca</a></div>
`;
}

export function renderBookInfo(info: BookInfo): string {
  const title = escapeHTML(info.title);
  const author = escapeHTML(info.author);
  const small = escapeHTML(info.cover.small);
  const large = escapeHTML(info.cover.large);
  const size = titleClass(info.title);
  return `<section class="dawnbook-buku" aria-label="Tentang buku ini">
<div class="dawnbook-buku-atas dawnbook-buku-${size}${info.synopsis && " dawnbook-buku-lengkap"}">
<img src="${large}" srcset="${small} ${COVER_WIDTHS[0]}w, ${large} ${COVER_WIDTHS[1]}w" sizes="(max-width: 520px) 112px, (max-width: 780px) 128px, 260px" width="640" height="960" alt="Sampul buku ${title} karya ${author}" fetchpriority="high" decoding="async">
<div class="dawnbook-buku-kepala"><p class="dawnbook-buku-judul">${title}</p><p class="dawnbook-buku-subjudul">${escapeHTML(info.subtitle)}</p><p class="dawnbook-buku-penulis">oleh ${author}</p></div>
<p class="dawnbook-buku-deskripsi">${escapeHTML(info.synopsis || info.description)}</p>
${dataTable(info)}
</div>
${startStrip(info.chapters)}<div class="dawnbook-buku-bab"><p class="dawnbook-buku-bab-judul">Daftar bab</p><div class="dawnbook-buku-bab-kolom">${chapterLists(info.chapters)}</div></div>
</section>`;
}

export function insertBookInfo(html: string, block: string): string {
  if (html.includes('<section class="dawnbook-buku"')) return html;
  const tags = [...html.matchAll(/<main(?:\s[^>]*)?>/gi)];
  if (tags.length !== 1) throw new Error("the book page must have one <main> tag, found " + tags.length);
  const end = tags[0].index + tags[0][0].length;
  return html.slice(0, end) + block + html.slice(end);
}

/** Returns how many main pages it changed. */
export async function injectBookInfo(rootDir: string, outputDir: string, books: BuiltBook[], covers: CoverManifest): Promise<number> {
  const premium = new Set(premiumSlugs());
  let changed = 0;
  for (const book of books) {
    if (!covers[book.slug] || premium.has(book.slug)) continue;
    const file = path.join(outputDir, "books", book.slug, "index.html");
    const html = await readFile(file, "utf8");
    let page: string;
    try {
      page = insertBookInfo(html, renderBookInfo(await readBookInfo(rootDir, book, covers[book.slug])));
    } catch (e) {
      throw new Error("books/" + book.slug + ": " + (e as Error).message);
    }
    if (page === html) continue;
    await writeFile(file, page);
    changed++;
  }
  return changed;
}
