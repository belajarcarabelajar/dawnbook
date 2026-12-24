import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { $ } from "bun";
import { loadEnv } from "./builder/env";
import { buildAllBooks } from "./builder/mdbook-runner";
import { writeBuiltStats } from "./builder/stats-aggregator";
import { generateSitePages, copyAssets, buildHeaders } from "./builder/template-engine";
import { runHeadingGate } from "./heading-gate";
import { checkCovers, COVER_FILE } from "./check-covers";
import { checkFrontCovers, violationFile } from "./check-front-covers";
import { runVoiceGate } from "./check-voice";
import { runStructureGate } from "./check-book-structure";
import { checkSynopses } from "./check-synopsis";
import { runEmbedGate } from "./check-embeds";
import { checkIndexingOutput } from "./check-indexing-output";
import { renderHomeCardFile, renderOgCards } from "./render-og-cards";
import { writeCoverImages } from "./covers/images";
import { injectBookInfo } from "./builder/book-info";
import { normalizeTocLinks } from "./builder/normalize-toc-links";
import { syncPremiumBooksForRepo } from "./premium-sync";
import { markPremiumPages, unmarkedPremiumPages } from "./premium/mark-pages";
import { PREMIUM_MEDIA_DIR, stagePremiumMedia } from "./premium/move-media";
import { premiumSlugs } from "../functions/lib/premium";

async function build() {
  await loadEnv();

  const rootDir = process.cwd();
  const booksDir = join(rootDir, "books");
  const outputDir = join(rootDir, "output");
  const outputBooksDir = join(outputDir, "books");

  // Premium books come from the private checkout and must be in books/ before any gate reads it.
  console.log("Syncing premium books...");
  try {
    syncPremiumBooksForRepo(rootDir);
  } catch (err) {
    console.error(`Premium sync failed: ${(err as Error).message}`);
    process.exit(1);
  }

  // Fails before the slow mdBook builds: every book needs its covers (GEMINI.md section 27).
  console.log("Checking book covers...");
  const coverProblems = [
    ...checkCovers(rootDir).map((v) => ({ ...v, file: `books/${v.book}/${COVER_FILE}` })),
    ...checkFrontCovers(rootDir).map((v) => ({ ...v, file: violationFile(v) })),
  ];
  if (coverProblems.length > 0) {
    for (const p of coverProblems) console.error(`${p.file} [${p.rule}] ${p.message}`);
    process.exit(1);
  }

  // Section 29 scaffolds ("Perhatikan", "Menariknya", "bab berikutnya", ...) fail the build (GEMINI.md section 29).
  console.log("Checking chapter voice...");
  const voiceGate = runVoiceGate(booksDir);
  if (!voiceGate.ok) {
    for (const p of voiceGate.problems) console.error(`books/${p}`);
    process.exit(1);
  }

  // Chapter title level and SUMMARY match, repeated section headings, openers that the meta cut
  // truncates, and the other per-book structure rules (GEMINI.md section 24).
  console.log("Checking book structure...");
  const structureGate = runStructureGate(booksDir);
  if (!structureGate.ok) {
    for (const p of structureGate.problems) console.error(`books/${p}`);
    process.exit(1);
  }

  // The space beside the cover is filled, and a chapter shows the videos it discusses (sections 27 and 29).
  console.log("Checking synopses and videos...");
  const readerProblems = [...checkSynopses(rootDir), ...runEmbedGate(booksDir).problems.map((p) => "books/" + p)];
  if (readerProblems.length > 0) {
    for (const p of readerProblems) console.error(p);
    process.exit(1);
  }

  // Ensure output directories exist
  await mkdir(outputDir, { recursive: true });
  await mkdir(outputBooksDir, { recursive: true });

  const builtBooks = await buildAllBooks(booksDir, outputBooksDir);

  // Premium images are served from R2 after the access check (GEMINI.md section 30), so the
  // Pages output must not carry them; deploy-website.sh uploads the staging folder.
  const media = stagePremiumMedia({ outputDir, stagingDir: join(rootDir, PREMIUM_MEDIA_DIR), slugs: premiumSlugs() });
  console.log(`Staged premium images in ${PREMIUM_MEDIA_DIR}/: ${media.moved.join(", ") || "none"}`);

  console.log("Computing build-time stats (chapters, contributors)...");
  const builtStats = await writeBuiltStats(rootDir);
  console.log(
    `  → ${builtStats.totalChapters} chapters, ${builtStats.contributors.total} contributors`,
  );

  console.log("Writing cover images...");
  const premium = new Set(premiumSlugs());
  const listedSlugs = builtBooks.map((b) => b.slug).filter((slug) => !premium.has(slug));
  const covers = await writeCoverImages(rootDir, outputDir, listedSlugs);

  console.log("Generating premium hub site...");

  await generateSitePages(rootDir, outputDir, builtBooks, covers);

  await copyAssets(rootDir, outputDir);

  // Before inject-gating, which points each page's og:image at its card.
  console.log("Rendering share cards...");
  await renderOgCards(rootDir, outputDir, builtBooks);
  await renderHomeCardFile(rootDir, outputDir);

  console.log("Applying anti-FOUC script to gated books...");
  await $`bun run scripts/inject-gating.ts`;

  // After inject-gating, which reads the meta description from the first paragraphs of the page.
  console.log("Adding cover, book data and chapter list to book main pages...");
  console.log(`  → ${await injectBookInfo(rootDir, outputDir, builtBooks, covers)} pages`);

  console.log("Normalizing sidebar links in toc JS...");
  const toc = await normalizeTocLinks(outputBooksDir);
  console.log(`  → ${toc.files} toc files, ${toc.changed} changed`);
  if (builtBooks.length > 0 && toc.files === 0) {
    console.error(
      "No toc-*.js file found under output/books although books were built: the mdBook sidebar layout changed, so its .html links would not be normalized.",
    );
    process.exit(1);
  }

  console.log("Marking paid pages...");
  console.log(`  → ${markPremiumPages(outputDir, premiumSlugs())} premium files marked`);
  const unmarked = unmarkedPremiumPages(outputDir, premiumSlugs());
  if (unmarked.length > 0) {
    console.error("These paid files carry no marker, so the edge could not recognise them (GEMINI.md section 30):");
    for (const path of unmarked) console.error(`  ${path}`);
    process.exit(1);
  }

  console.log("Generating security headers...");
  await buildHeaders(outputDir);

  console.log("Checking heading colons...");
  const headingGate = runHeadingGate(rootDir);
  if (!headingGate.ok) {
    console.error(headingGate.output);
    process.exit(1);
  }

  console.log("Generating sitemap...");
  await $`bun run scripts/generate-sitemap.ts`;

  console.log("Generating llms.txt...");
  await $`bun run scripts/generate-llmstxt.ts`;

  console.log("Running SEO validation...");
  await $`bun run scripts/check-seo.ts`;

  console.log("Checking indexing signals in output...");
  const indexingProblems = checkIndexingOutput(outputDir);
  if (indexingProblems.length > 0) {
    console.error(`Indexing check failed: ${indexingProblems.length} problem(s)`);
    for (const p of indexingProblems.slice(0, 60)) console.error(`  ${p}`);
    if (indexingProblems.length > 60) console.error(`  ... and ${indexingProblems.length - 60} more`);
    process.exit(1);
  }
  console.log("  → indexing check passed");

  console.log("Premium Hub site generated successfully.");
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
