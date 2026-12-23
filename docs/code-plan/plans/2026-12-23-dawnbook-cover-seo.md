---
schema: ultra-plan/v1
plan_id: 2026-12-23-dawnbook-cover-seo
status: Complete
version: 1
runner_contract: true
defaults:
  retry_transient_max: 1
  step_timeout_s: 300
  on_precondition_fail: stop-task-continue-independent
  allow_loose_skip_if: []
  require_impacts: true
  allow_no_impacts: []
  require_traceability: true
  retry_if: any
tasks:
  - id: T1
    depends_on: []
    impacts: ["every listed book main page and shared-header.css on all book pages - HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/book-info.test.ts"]
    files: { create: ["scripts/builder/book-info.ts", "tests/scripts/book-info.test.ts"], modify: ["scripts/build.ts", "books/shared-header.css"], test: ["tests/scripts/book-info.test.ts"] }
    idempotency_key: "T1:book-info-block"
    skip_if: "HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/book-info.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/book-info.test.ts"
        expect_exit: 0
        retry: 0
  - id: T2
    depends_on: []
    impacts: ["head of every book page and the 404 noindex rule - HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/inject-gating-image-preview.test.ts tests/scripts/book-404-noindex.test.ts"]
    files: { create: ["tests/scripts/inject-gating-image-preview.test.ts"], modify: ["scripts/inject-gating.ts", "tests/scripts/book-404-noindex.test.ts"], test: ["tests/scripts/inject-gating-image-preview.test.ts", "tests/scripts/book-404-noindex.test.ts"] }
    idempotency_key: "T2:book-page-image-metadata"
    skip_if: "HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/inject-gating-image-preview.test.ts tests/scripts/book-404-noindex.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/inject-gating-image-preview.test.ts tests/scripts/book-404-noindex.test.ts"
        expect_exit: 0
        retry: 0
  - id: T3
    depends_on: []
    impacts: ["head of every hub page and the share card renderer - HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/hub-seo.test.ts tests/scripts/og-cards.test.ts"]
    files: { create: [], modify: ["scripts/builder/template-engine.ts", "scripts/render-og-cards.ts", "scripts/og/cards.ts", "tests/scripts/hub-seo.test.ts", "tests/scripts/og-cards.test.ts"], test: ["tests/scripts/hub-seo.test.ts", "tests/scripts/og-cards.test.ts"] }
    idempotency_key: "T3:homepage-metadata"
    skip_if: "HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/hub-seo.test.ts tests/scripts/og-cards.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/hub-seo.test.ts tests/scripts/og-cards.test.ts"
        expect_exit: 0
        retry: 0
  - id: T4
    depends_on: []
    impacts: ["sitemap.xml read by check-seo.ts and Search Console - HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/generate-sitemap.test.ts"]
    files: { create: [], modify: ["scripts/generate-sitemap.ts", "tests/scripts/generate-sitemap.test.ts"], test: ["tests/scripts/generate-sitemap.test.ts"] }
    idempotency_key: "T4:sitemap-images"
    skip_if: "HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/generate-sitemap.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/generate-sitemap.test.ts"
        expect_exit: 0
        retry: 0
  - id: T5
    depends_on: [T1, T2, T3, T4]
    impacts: ["the finished site that T6 deploys - bun run scripts/check-indexing-output.ts && bun run scripts/check-seo.ts && bun run typecheck"]
    files: { create: [], modify: ["docs/rules/covers.md", "docs/rules/indexing.md", "GEMINI.md"], test: [] }
    idempotency_key: "T5:build-measure-docs"
    skip_if: "bun run scripts/check-indexing-output.ts && bun run scripts/check-seo.ts && bun run typecheck"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=build bun run build"
        expect_exit: 0
        retry: 0
        timeout_s: 3000
      - cmd: "bun run scripts/check-indexing-output.ts && bun run scripts/check-seo.ts && bun run typecheck"
        expect_exit: 0
        retry: 0
        timeout_s: 900
  - id: T6
    depends_on: [T1, T2, T3, T4, T5]
    impacts: ["the live site - curl -sSf https://dawnbook.belajarcarabelajar.com/sitemap.xml"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T6:deploy"
    skip_if: "curl -sSf https://dawnbook.belajarcarabelajar.com/sitemap.xml | rg -q -F image:loc"
    verify_exit: 0
---
# Cover SEO: Book Page Cover, Image Metadata, Homepage and Sitemap

> For agentic workers: REQUIRED EXECUTION METHOD: delegated task execution. Steps use checkbox syntax.

**Goal:** Google and readers find each book cover on the page of that book, with metadata that allows a large image preview.
**Architecture:** A new build step writes a cover block into the main page of each listed book after `inject-gating`, using the book list and cover manifest that `build.ts` already holds in memory. The robots, JSON-LD, homepage and sitemap changes extend the scripts that own them. The sitemap reads cover names from `output/covers/`, so no new file is deployed.
**Tech Stack:** Bun 1.5.0, TypeScript, mdBook 0.5.4, resvg and satori (share cards).
**Active Project Profile:** repository `dawnbook`, rules in `GEMINI.md`, base `origin/main` at `dccba84a`.
**Project Commands:** targeted `bun test` per file, `bun run typecheck`, full build from an internal-disk checkout only (section 19).
**Protected Boundaries:** premium books stay unlisted (section 30); `404.html` of each book keeps noindex (section 31); the 1 cm gap below the header stays (section 4); no inline script on hub pages (section 32); cover URLs stay the ones the homepage uses.
**Spec:** this file and the approved mockups in `docs/code-plan/artifacts/2026-12-23-dawnbook-cover-seo/`.
**Scope:** main page of the 63 listed books, robots and JSON-LD on book pages, homepage and hub robots, sitemap images, rules in docs.
**Non-Goals:** redrawing covers, new cover sizes, chapter text, premium books, titles and descriptions of the other hub pages.

## Visual Map

```mermaid
flowchart TD
  accTitle: Task order for the cover SEO plan
  accDescr: Four independent tasks feed one build and measurement task, and the deploy waits for that task and for the order of the owner.
  G1{{Owner approves design}} --> T1[T1 Cover block on book pages]
  G1 --> T2[T2 Robots and JSON-LD image]
  G1 --> T3[T3 Homepage metadata and share card]
  G1 --> T4[T4 Sitemap images]
  T1 --> T5[T5 Build, measure, docs]
  T2 --> T5
  T3 --> T5
  T4 --> T5
  T5 --> G2{{Owner orders merge and deploy}}
  G2 --> T6[T6 Deploy]
  T1 --> T6
  T2 --> T6
  T3 --> T6
  T4 --> T6
  T5 --> T6
  T6 --> D[Live check]
```

**Reasoning Lenses:** algorithmic (data flow above), risk (table below), UX (mockups measured at nine column widths), compatibility (premium, noindex, spacing).

## Acceptance Criteria

- [x] AC-1: the main page of every listed book shows one cover `img` with alt text "Sampul buku <title> karya <author>", width, height and `srcset`, plus title, subtitle, author, description and the data table.
- [x] AC-2: that page links every chapter in its HTML with extensionless URLs; the chapter 1 file, premium books, `toc`, `404` and `print` pages carry no block.
- [x] AC-3: on all 63 books, at a content column of 740 px or more the table ends within 2 px of the bottom of the cover, and no cell overflows at column widths of 290, 335, 375, 445, 645 and 750 px. Checked in the light and navy themes.
- [x] AC-4: each page has one robots meta: `max-image-preview:large` on indexable book and hub pages, `noindex` alone on the pages that carry it today.
- [x] AC-5: the JSON-LD Article `image` lists the 1200x630 share card, and on a book main page also the 640 px cover.
- [x] AC-6: the homepage has the approved title and description and a 1200x630 `og:image`.
- [x] AC-7: the sitemap has one `image:loc` for each listed book main page and none for a premium book.
- [x] AC-8: the meta description of each book main page is unchanged, and the gap below the header is still 1 cm.
- [x] AC-9: the full build and the typecheck exit 0.

**Traceability:**

| AC | Task | Check | Evidence |
|---|---|---|---|
| AC-1, AC-2, AC-8 | T1 | `HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/book-info.test.ts` | fixture with a listed and a premium book |
| AC-3 | T5 | headless Chromium measurement over the built pages of 63 books | table of widths in the PR body |
| AC-4, AC-5 | T2 | `HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/inject-gating-image-preview.test.ts tests/scripts/book-404-noindex.test.ts` | head of root, chapter and 404 fixtures |
| AC-6 | T3 | `HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/hub-seo.test.ts tests/scripts/og-cards.test.ts` | homepage head and card size |
| AC-7 | T4 | `HEAVY_LOCAL=one-file bun test --timeout 60000 tests/scripts/generate-sitemap.test.ts` | sitemap fixture |
| AC-9 | T5 | `HEAVY_LOCAL=build bun run build` then `bun run typecheck` | exit codes |

## Fixed Decisions

- **Table:** Bidang, Bahasa, Isi, Waktu baca, Rujukan, Diagram, Terbit, Akses. Rujukan counts lines with a link in the Referensi chapter. Waktu baca is words divided by 200, rounded to 5 minutes, and per chapter to 1 minute (at least 1). Terbit comes from `BuiltBook`. Akses reads "Gratis, pakai akun", because an anonymous reader gets a 401 from chapter 2 on. A row without data is left out; Bahasa drops first to keep the pairs even.
- **Homepage title:** "Dawnbook | Buku Belajar Gratis Berbahasa Indonesia".
- **Homepage description:** "Kumpulan buku belajar gratis berbahasa Indonesia tentang psikologi, filsafat, ekonomi, sains, dan teknologi. Baca langsung di browser, bab demi bab."
- **Homepage share card:** five covers on the dark card used by the book cards (mockup in the artifacts folder). The five slugs are fixed in code, and the build fails when one has no cover.
- **Large preview source:** the share card is 1200 px wide, so it is the first JSON-LD image. No larger cover file is added. `defer: cover files stop at 640 px, add a 1200 px size if Google Images shows covers but clicks stay low`.

**Assumptions & Open Questions:** none open; the owner chose layout 1C on 2026-12-23.
**Added on 2026-12-23 by the owner:** load Syne and Epilogue on book pages (`books/_template/theme/head.hbs`, `tests/books/book-fonts.test.ts`), and make Indonesian the hub default without a language cookie, with no such cookie for search bots (`apps/hub/src/scripts/i18n-runtime.js`, `functions/_middleware.ts`).
**Dependencies & Impact:** `extractLeadText` reads the first paragraphs of a page, so the block is written after `inject-gating`. `book-404-noindex.test.ts` and `hub-seo.test.ts` now expect no robots meta on indexable pages and change with the rule.
**Risks & Rollback:** two robots tags could hide a noindex, so one tag is built in one place. The block pushes chapter 1 down on phones; the owner accepted this with layout 1C. Rollback: revert the pull request and deploy again.
**Security & Compatibility:** all values are HTML-escaped; no script is added. CSS container queries are the only newer feature; a browser without them shows the side-by-side layout.
**Operations & Rollout:** merge and deploy on the order of the owner. After the deploy, resubmit the sitemap; this needs a fresh Search Console sign-in by the owner. Compare Google Images data 4 to 6 weeks later.
**CI/Review Gate:** GitHub Actions are off (section 19); targeted tests, typecheck, build and an independent diff review.
**Documentation:** `docs/rules/covers.md` (block and data sources), `docs/rules/indexing.md` (robots, sitemap images), one line each in `GEMINI.md` sections 27 and 31.
**Definition of Done:** AC-1 to AC-9 with evidence, PR open, plan synced.
**Reproducibility:** Bun 1.5.0, mdBook 0.5.4, `bun install --frozen-lockfile`.
**Test Reliability:** fixtures in temporary folders, no network, no clock.
**Privacy & Data Governance:** N/A, public book data only.
**Dependencies & Supply Chain:** no new package.
**UX States:** long titles, missing data rows, narrow phones, dark themes; tables use row headers for screen readers.
**Persistent State & Artifact Storage:** N/A.
**Entity & Sourcing Verification:** Google Search Central pages on image SEO (updated 2026-03-02), robots meta (2026-03-24), image sitemaps (2025-12-10) and Discover (2026-12-01), read on 2026-12-23.
**Verification:** the Traceability table.
**Plan Status & Version:** Approved by the owner on 2026-12-23 (Design question, answer "Approve"), version 1.

## Tasks

### Task T1: Cover block on book pages

**Blocked by:** none. **Delivers:** the cover, book data and chapter links on 63 main pages.

- [x] Step 1: Write `book-info.test.ts`: block on the root of a listed book, extensionless links to all chapters, none on chapter 1 or a premium book, unchanged meta description, missing rows.
- [x] Step 2: Run it and see it fail (exit 1).
- [x] Step 3: Write `injectBookInfo(rootDir, outputDir, books, covers)` and `renderBookInfo(info)` in `scripts/builder/book-info.ts`, call it in `build.ts` after inject-gating, and add the CSS from `mockup.py` under a `dawnbook-buku-` prefix.
- [x] Step 4: Run it and see it pass (exit 0).
- [x] Step 5: Parent commits the named files.

### Task T2: Robots and JSON-LD image

**Blocked by:** none. **Delivers:** permission for large previews and a named image on every book page.

- [x] Step 1: Write `inject-gating-image-preview.test.ts` and update `book-404-noindex.test.ts`.
- [x] Step 2: Run them and see them fail (exit 1).
- [x] Step 3: Build one robots meta in `injectSeoAndGating` and add `image` to the Article.
- [x] Step 4: Run them and see them pass (exit 0).
- [x] Step 5: Parent commits the named files.

### Task T3: Homepage metadata and share card

**Blocked by:** none. **Delivers:** a homepage link that shows covers and says what the site is.

- [x] Step 1: Extend `hub-seo.test.ts` and `og-cards.test.ts`.
- [x] Step 2: Run them and see them fail (exit 1).
- [x] Step 3: Add title, description, robots and Open Graph tags in `template-engine.ts` and the homepage card in `render-og-cards.ts`.
- [x] Step 4: Run them and see them pass (exit 0).
- [x] Step 5: Parent commits the named files.

### Task T4: Sitemap images

**Blocked by:** none. **Delivers:** cover URLs in the sitemap.

- [x] Step 1: Extend `generate-sitemap.test.ts` with a covers folder and a premium slug.
- [x] Step 2: Run it and see it fail (exit 1).
- [x] Step 3: Read `output/covers/` and write the image namespace and `image:loc`.
- [x] Step 4: Run it and see it pass (exit 0).
- [x] Step 5: Parent commits the named files.

### Task T5: Build, measure, docs

**Blocked by:** T1, T2, T3, T4. **Delivers:** one measured build, ready for the owner.

- [x] Step 1: Update the docs.
- [x] Step 2: Run the full build from an internal-disk checkout (exit 0).
- [x] Step 3: Run the indexing check, SEO check and typecheck (exit 0).
- [x] Step 4: Measure 63 built pages at the AC-3 widths in two themes and look at the homepage card.
- [x] Step 5: Independent review of the diff, then push and open the PR.

### Task T6: Deploy (terminal)

**Blocked by:** T1, T2, T3, T4, T5, order of the owner. **Delivers:** the change on the live site.

- [x] Step 1: Deploy with `scripts/deploy-website.sh` after the owner orders it.
- [x] Step 2: Check three live book pages, the homepage and the sitemap.
- [x] Step 3: Resubmit the sitemap once the owner has signed in again.

## Closeout status

Complete on 2026-12-23. PR #343 is merged and deployed. The live check found the cover block on 63 of 63 listed book pages, 63 cover images in the sitemap and the new homepage share image, and the sitemap was resubmitted to Search Console. `plan-closeout.mjs --readiness` reported T1 to T6 as DONE. The Google Images comparison is scheduled for 2027-01-27.
