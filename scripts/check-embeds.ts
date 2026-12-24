/**
 * Gate for videos in chapters (GEMINI.md section 29, item 11): a chapter that discusses a video shows it,
 * between a paragraph that introduces it and text that follows, with a caption that says what to look for.
 * A video that cannot be shown keeps a marker with the reason: <!-- tanpa-video: <reason> -->
 *
 *   bun run check:embeds [--books-dir <dir>]
 */
import fs from "node:fs";
import path from "node:path";
import { contentGateExemptSlugs } from "../functions/lib/premium";

/** Phrases that speak about one particular video; "video" alone is too wide (clips in general, lesson recordings). */
const DISCUSSED = /\b(?:video\*? (?:musik|lagu|klip)(?:nya)?|videoklip(?:nya)?|music video|klip musik(?:nya)?|(?:di )?bawah video|(?:deskripsi|keterangan) video(?:nya| (?:itu|ini|tersebut))|video resminya|(?-i:MV))\b/i;
const MATH = /\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g; // MV in the equation of exchange is not a music video
const WAIVER = /<!--\s*tanpa-video:\s*[^\s-][^>]*-->/;
const FIGURE = /<figure class="dawnbook-video">([\s\S]*?)<\/figure>/g;
const IFRAME = /<iframe\b[^>]*>/g;
const REFERENCES = /(^|[_-])(referensi|pustaka)([_-]|\.|$)/i;

export function embedProblems(file: string, md: string): string[] {
  const problems: string[] = [];
  const fail = (message: string) => problems.push(file + ": " + message);
  const figures = [...md.matchAll(FIGURE)];
  const iframes = md.match(IFRAME) ?? [];

  const discussed = DISCUSSED.exec(md.replace(MATH, " "))?.[0];
  if (iframes.length === 0 && discussed && !WAIVER.test(md)) {
    fail("discusses a video (" + discussed + ") but shows no video; embed it where it is told, or write <!-- tanpa-video: reason -->");
  }
  const inFigures = figures.reduce((sum, figure) => sum + (figure[1].match(IFRAME)?.length ?? 0), 0);
  if (inFigures !== iframes.length) fail('every iframe belongs in its own <figure class="dawnbook-video">');

  for (const iframe of iframes) {
    if (!/\bsrc="https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}"/.test(iframe)) fail("embed only https://www.youtube-nocookie.com/embed/<id>");
    if (!/\btitle="[^"]{10,}"/.test(iframe)) fail("the iframe needs a title that names the video");
    if (!/\bloading="lazy"/.test(iframe)) fail('the iframe needs loading="lazy"');
  }
  for (const figure of figures) {
    const caption = /<figcaption>([\s\S]*?)<\/figcaption>/.exec(figure[1])?.[1].replace(/<[^>]+>/g, "").trim() ?? "";
    if (caption.length <= 20) fail("the video needs a figcaption that names it and says what to look for");
    if (/\n[ \t]*\n/.test(figure[1])) fail("no blank line inside the video block, or Markdown breaks the HTML apart");
    if (!isProse(md.slice(0, figure.index).trimEnd().split(/\n\s*\n/).at(-1))) fail("write a paragraph right before the video that says what the reader is about to watch");
    if (!md.slice(figure.index + figure[0].length).trim()) fail("write what the video shows after it; it cannot close the chapter");
  }
  return problems;
}

const isProse = (block: string | undefined) => block !== undefined && /^\s*[^#<|\s]/.test(block);

export function runEmbedGate(booksDir: string): { ok: boolean; problems: string[] } {
  const exempt = contentGateExemptSlugs();
  const problems: string[] = [];
  let chapters = 0;
  for (const slug of fs.readdirSync(booksDir).sort()) {
    const dir = path.join(booksDir, slug, "src", "content");
    if (slug.startsWith("_") || exempt.includes(slug) || !fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".md") && !REFERENCES.test(f)).sort()) {
      chapters++;
      problems.push(...embedProblems(slug + "/" + file, fs.readFileSync(path.join(dir, file), "utf8")));
    }
  }
  if (chapters === 0) problems.push("no checkable chapters");
  return { ok: problems.length === 0, problems };
}

if (import.meta.main) {
  const at = process.argv.indexOf("--books-dir");
  const { problems } = runEmbedGate(at >= 0 ? path.resolve(process.argv[at + 1] ?? "") : path.resolve(import.meta.dir, "../books"));
  for (const p of problems) console.log(p);
  console.log("TOTAL: " + problems.length + " video problems");
  process.exit(problems.length === 0 ? 0 : 1);
}
