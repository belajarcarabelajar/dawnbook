---
schema: ultra-plan/v1
plan_id: 2026-12-22-dawnbook-book-covers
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
    impacts: ["new module, read by T2, T3 and T5 - HEAVY_LOCAL=one-file bun test tests/scripts/front-cover-render.test.ts"]
    files: { create: ["scripts/covers/fonts.ts", "scripts/covers/brief.ts", "scripts/covers/slots.ts", "scripts/covers/images.ts", "tests/scripts/front-cover-render.test.ts"], modify: ["package.json", "bun.lock", "THIRD-PARTY-NOTICES.md"], test: ["tests/scripts/front-cover-render.test.ts"] }
    idempotency_key: "T1:cover-library"
    skip_if: "HEAVY_LOCAL=one-file bun test tests/scripts/front-cover-render.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test tests/scripts/front-cover-render.test.ts"
        expect_exit: 0
        retry: 0
  - id: T2
    depends_on: [T1]
    impacts: ["command used by T6 to T11 and by every later book - HEAVY_LOCAL=one-file bun test tests/scripts/check-front-covers.test.ts"]
    files: { create: ["scripts/check-front-covers.ts", "tests/scripts/check-front-covers.test.ts"], modify: ["package.json"], test: ["tests/scripts/check-front-covers.test.ts"] }
    idempotency_key: "T2:front-cover-gate"
    skip_if: "HEAVY_LOCAL=one-file bun test tests/scripts/check-front-covers.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test tests/scripts/check-front-covers.test.ts"
        expect_exit: 0
        retry: 0
  - id: T3
    depends_on: [T1]
    impacts: ["homepage search, filter, sort and pin, and every page that loads HubLayout.css - HEAVY_LOCAL=one-file bun test tests/scripts/hub-book-grid.test.ts tests/scripts/hub-inline-scripts.test.ts tests/scripts/premium-surfaces.test.ts tests/scripts/hub-seo.test.ts"]
    files: { create: ["scripts/builder/book-grid.ts", "tests/scripts/hub-book-grid.test.ts"], modify: ["scripts/builder/template-engine.ts", "apps/hub/src/components/HubLayout.css", "apps/hub/src/scripts/hub-runtime.ts", "i18n/id.json", "i18n/en.json", "tests/scripts/hub-inline-scripts.test.ts"], test: ["tests/scripts/hub-book-grid.test.ts", "tests/scripts/hub-inline-scripts.test.ts"] }
    idempotency_key: "T3:homepage-grid"
    skip_if: "HEAVY_LOCAL=one-file bun test tests/scripts/hub-book-grid.test.ts tests/scripts/hub-inline-scripts.test.ts tests/scripts/premium-surfaces.test.ts tests/scripts/hub-seo.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test tests/scripts/hub-book-grid.test.ts tests/scripts/hub-inline-scripts.test.ts tests/scripts/premium-surfaces.test.ts tests/scripts/hub-seo.test.ts"
        expect_exit: 0
        retry: 0
  - id: T4
    depends_on: [T3]
    impacts: ["response headers and Function routing of the whole site - HEAVY_LOCAL=one-file bun test tests/scripts/cover-caching.test.ts"]
    files: { create: ["tests/scripts/cover-caching.test.ts"], modify: ["scripts/builder/template-engine.ts"], test: ["tests/scripts/cover-caching.test.ts"] }
    idempotency_key: "T4:covers-caching"
    skip_if: "HEAVY_LOCAL=one-file bun test tests/scripts/cover-caching.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test tests/scripts/cover-caching.test.ts"
        expect_exit: 0
        retry: 0
  - id: T5
    depends_on: [T1]
    impacts: ["link previews of every book main page, listed and premium - HEAVY_LOCAL=one-file bun test tests/scripts/og-cards.test.ts tests/scripts/inject-gating-og-image.test.ts"]
    files: { create: [], modify: ["scripts/og/cards.ts", "scripts/render-og-cards.ts", "tests/scripts/og-cards.test.ts"], test: ["tests/scripts/og-cards.test.ts"] }
    idempotency_key: "T5:main-page-share-card"
    skip_if: "HEAVY_LOCAL=one-file bun test tests/scripts/og-cards.test.ts tests/scripts/inject-gating-og-image.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test tests/scripts/og-cards.test.ts tests/scripts/inject-gating-og-image.test.ts"
        expect_exit: 0
        retry: 0
  - id: T6
    depends_on: [T2]
    impacts: ["input of every drawing task - bun run check:front-covers --briefs-only"]
    files: { create: ["books/aerodinamika-dan-desain-airfoil/front-cover.json", "books/analisis-ekspresif-9-summers-10-autumns/front-cover.json", "books/analisis-wacana-kritis-awk-dalam-kriminologi/front-cover.json", "books/arsitektur-kernel-linux/front-cover.json", "books/bias-kognitif/front-cover.json", "books/digital-minimalisme/front-cover.json", "books/ekonomi-laissez-faire/front-cover.json", "books/eksistensialisme-dan-kehendak-bebas/front-cover.json", "books/eksistensialisme-dan-makna-hidup/front-cover.json", "books/elastisitas-harga-permintaan-dan-penawaran/front-cover.json", "books/etimologi-dan-derivasi-anthropos/front-cover.json", "books/filosofi-stoikisme/front-cover.json", "books/fungsi-manajemen-poac/front-cover.json", "books/gegar-budaya/front-cover.json", "books/geopolitik-dalam-sejarah-piala-dunia/front-cover.json", "books/human-capital-theory/front-cover.json", "books/iklan-digital-dan-penargetan-algoritma/front-cover.json", "books/kecerdasan-interpersonal/front-cover.json", "books/kenapa-kebiasaan-susah-diubah/front-cover.json", "books/kenapa-kita-gampang-percaya-hoax/front-cover.json", "books/kenapa-kita-suka-menunda-nunda/front-cover.json", "books/literasi-keuangan/front-cover.json", "books/logika-dan-penalaran-kritis/front-cover.json", "books/matriks-keputusan-decision-matrix/front-cover.json", "books/mekanisme-koping-dan-manajemen-stres/front-cover.json", "books/memahami-algoritma-x-untuk-pembaca/front-cover.json", "books/menemukan-tujuan-hidup-ikigai/front-cover.json", "books/metakognisi/front-cover.json", "books/metodologi-microteaching/front-cover.json", "books/multiple-intelligences/front-cover.json", "books/neurobiologi-motivasi-dopamin/front-cover.json", "books/neurobiologi-sistem-vestibular/front-cover.json", "books/neuroplastisitas-dalam-belajar/front-cover.json", "books/nudge-theory/front-cover.json", "books/pejorasi-dan-ameliorasi/front-cover.json", "books/pelajaran-hidup-dari-harvest-moon-back-to-nature/front-cover.json", "books/peluruhan-beta/front-cover.json", "books/pembelajaran-multidisiplin/front-cover.json", "books/pengaruh-uang-terhadap-kebahagiaan/front-cover.json", "books/piaget/front-cover.json", "books/psikologi-bencana-dan-manajemen-panik/front-cover.json", "books/psikologi-di-balik-keputusan-finansial-kita/front-cover.json", "books/psikologi-positif/front-cover.json", "books/quarter-life-crisis/front-cover.json", "books/relief-karmawibhangga-dan-hukum-sebab-akibat/front-cover.json", "books/resiliensi-dan-ketangguhan/front-cover.json", "books/saat-dia-suka-tapi-kamu-tidak/front-cover.json", "books/sejarah-evolusi-drama-korea/front-cover.json", "books/siklus-hidrologi-mikrofisika-awan/front-cover.json", "books/simbolisme-alam-dalam-sastra/front-cover.json", "books/sistem-modul-rust/front-cover.json", "books/sistem-pengendalian-topik-dalam-wacana-pedagogi-di-sekolah-dasar/front-cover.json", "books/sistem-peringatan-dini-early-warning-system/front-cover.json", "books/soft-power-jepang-lewat-manga-dan-anime/front-cover.json", "books/state-of-flow/front-cover.json", "books/strategi-manajemen-kelas-proaktif/front-cover.json", "books/struktur-dan-desain-organisasi/front-cover.json", "books/struktur-pasar-dan-persaingan/front-cover.json", "books/teori-gaya-kelekatan/front-cover.json", "books/teori-permainan-game-theory/front-cover.json", "books/teori-teori-kepribadian/front-cover.json", "books/tonsilektomi/front-cover.json", "books/virtue-ethics-aristoteles/front-cover.json"], modify: [], test: [] }
    idempotency_key: "T6:briefs-and-subtitles"
    skip_if: "bun run check:front-covers --briefs-only"
    verify_exit: 0
    run:
      - cmd: "bun run check:front-covers --briefs-only"
        expect_exit: 0
        retry: 0
  - id: T7
    depends_on: [T6]
    impacts: ["homepage images and main page share cards of 16 books - bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-1.txt"]
    files: { create: ["books/bias-kognitif/front-cover.svg", "books/arsitektur-kernel-linux/front-cover.svg", "books/saat-dia-suka-tapi-kamu-tidak/front-cover.svg", "books/soft-power-jepang-lewat-manga-dan-anime/front-cover.svg", "books/relief-karmawibhangga-dan-hukum-sebab-akibat/front-cover.svg", "books/analisis-ekspresif-9-summers-10-autumns/front-cover.svg", "books/sistem-pengendalian-topik-dalam-wacana-pedagogi-di-sekolah-dasar/front-cover.svg", "books/peluruhan-beta/front-cover.svg", "books/filosofi-stoikisme/front-cover.svg", "books/literasi-keuangan/front-cover.svg", "books/tonsilektomi/front-cover.svg", "books/teori-permainan-game-theory/front-cover.svg", "books/pelajaran-hidup-dari-harvest-moon-back-to-nature/front-cover.svg", "books/siklus-hidrologi-mikrofisika-awan/front-cover.svg", "books/metakognisi/front-cover.svg", "books/geopolitik-dalam-sejarah-piala-dunia/front-cover.svg"], modify: [], test: [] }
    idempotency_key: "T7:covers-batch-1"
    skip_if: "bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-1.txt"
    verify_exit: 0
    run:
      - cmd: "bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-1.txt"
        expect_exit: 0
        retry: 0
  - id: T8
    depends_on: [T7]
    impacts: ["homepage images and main page share cards of 16 books - bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-2.txt"]
    files: { create: ["books/aerodinamika-dan-desain-airfoil/front-cover.svg", "books/analisis-wacana-kritis-awk-dalam-kriminologi/front-cover.svg", "books/digital-minimalisme/front-cover.svg", "books/ekonomi-laissez-faire/front-cover.svg", "books/eksistensialisme-dan-kehendak-bebas/front-cover.svg", "books/eksistensialisme-dan-makna-hidup/front-cover.svg", "books/elastisitas-harga-permintaan-dan-penawaran/front-cover.svg", "books/etimologi-dan-derivasi-anthropos/front-cover.svg", "books/fungsi-manajemen-poac/front-cover.svg", "books/gegar-budaya/front-cover.svg", "books/human-capital-theory/front-cover.svg", "books/iklan-digital-dan-penargetan-algoritma/front-cover.svg", "books/kecerdasan-interpersonal/front-cover.svg", "books/kenapa-kebiasaan-susah-diubah/front-cover.svg", "books/kenapa-kita-gampang-percaya-hoax/front-cover.svg", "books/kenapa-kita-suka-menunda-nunda/front-cover.svg"], modify: [], test: [] }
    idempotency_key: "T8:covers-batch-2"
    skip_if: "bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-2.txt"
    verify_exit: 0
    run:
      - cmd: "bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-2.txt"
        expect_exit: 0
        retry: 0
  - id: T9
    depends_on: [T8]
    impacts: ["homepage images and main page share cards of 16 books - bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-3.txt"]
    files: { create: ["books/logika-dan-penalaran-kritis/front-cover.svg", "books/matriks-keputusan-decision-matrix/front-cover.svg", "books/mekanisme-koping-dan-manajemen-stres/front-cover.svg", "books/memahami-algoritma-x-untuk-pembaca/front-cover.svg", "books/menemukan-tujuan-hidup-ikigai/front-cover.svg", "books/metodologi-microteaching/front-cover.svg", "books/multiple-intelligences/front-cover.svg", "books/neurobiologi-motivasi-dopamin/front-cover.svg", "books/neurobiologi-sistem-vestibular/front-cover.svg", "books/neuroplastisitas-dalam-belajar/front-cover.svg", "books/nudge-theory/front-cover.svg", "books/pejorasi-dan-ameliorasi/front-cover.svg", "books/pembelajaran-multidisiplin/front-cover.svg", "books/pengaruh-uang-terhadap-kebahagiaan/front-cover.svg", "books/piaget/front-cover.svg", "books/psikologi-bencana-dan-manajemen-panik/front-cover.svg"], modify: [], test: [] }
    idempotency_key: "T9:covers-batch-3"
    skip_if: "bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-3.txt"
    verify_exit: 0
    run:
      - cmd: "bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-3.txt"
        expect_exit: 0
        retry: 0
  - id: T10
    depends_on: [T9]
    impacts: ["homepage images and main page share cards of 15 books - bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-4.txt"]
    files: { create: ["books/psikologi-di-balik-keputusan-finansial-kita/front-cover.svg", "books/psikologi-positif/front-cover.svg", "books/quarter-life-crisis/front-cover.svg", "books/resiliensi-dan-ketangguhan/front-cover.svg", "books/sejarah-evolusi-drama-korea/front-cover.svg", "books/simbolisme-alam-dalam-sastra/front-cover.svg", "books/sistem-modul-rust/front-cover.svg", "books/sistem-peringatan-dini-early-warning-system/front-cover.svg", "books/state-of-flow/front-cover.svg", "books/strategi-manajemen-kelas-proaktif/front-cover.svg", "books/struktur-dan-desain-organisasi/front-cover.svg", "books/struktur-pasar-dan-persaingan/front-cover.svg", "books/teori-gaya-kelekatan/front-cover.svg", "books/teori-teori-kepribadian/front-cover.svg", "books/virtue-ethics-aristoteles/front-cover.svg"], modify: [], test: [] }
    idempotency_key: "T10:covers-batch-4"
    skip_if: "bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-4.txt"
    verify_exit: 0
    run:
      - cmd: "bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-4.txt"
        expect_exit: 0
        retry: 0
  - id: T11
    depends_on: [T4, T5, T10]
    impacts: ["every build and deploy: a listed book without a valid front cover stops it - HEAVY_LOCAL=one-file bun test tests/scripts/build.test.ts && bun run check:front-covers"]
    files: { create: [], modify: ["scripts/build.ts", "scripts/check-front-covers.ts", "tests/scripts/build.test.ts"], test: ["tests/scripts/build.test.ts"] }
    idempotency_key: "T11:build-wiring"
    skip_if: "HEAVY_LOCAL=one-file bun test tests/scripts/build.test.ts && bun run check:front-covers"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-file bun test tests/scripts/build.test.ts && bun run check:front-covers"
        expect_exit: 0
        retry: 0
  - id: T12
    depends_on: [T11]
    impacts: ["instructions loaded by every agent session in this repository - bun run check:headings"]
    files: { create: [], modify: ["GEMINI.md", "docs/rules/covers.md", "MDBOOK_SYSTEM_RULES.md", "CONTRIBUTING.md"], test: [] }
    idempotency_key: "T12:rules"
    skip_if: "false"
  - id: T13
    depends_on: [T12]
    impacts: ["the built site, checked in a browser, then one pull request - gh pr view --json state"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T13:integrate-and-pr"
    skip_if: "false"
---
# Dawnbook: book covers for every listed book (2026-12-22)

> For agentic workers: REQUIRED EXECUTION METHOD: delegated task execution. T2, T3 and T5 run in parallel after T1 (disjoint files). Drawing subagents own only their own books. The parent does git, owner reviews, integration and the PR.

**Goal:** all 63 listed books have a unique portrait cover on the homepage, produced and checked by a process that later books reuse.
**Spec:** `docs/code-plan/specs/2026-12-22-dawnbook-book-covers-design.md` (`Spec` gate approved 2026-12-22).
**Architecture:** `books/<slug>/front-cover.json` (brief) and `front-cover.svg` (drawing with text slots) → `scripts/check-front-covers.ts` → `scripts/covers/` outlines the slots and writes `output/covers/<slug>-<hash>-<320|640>.webp` → homepage grid and the main page share card.
**Tech Stack:** Bun 1.5.0 (`Bun.Image` for WebP), resvg, opentype.js, satori, `@fontsource` packages.
**Active Project Profile:** repository `~/Proyek/dawnbook`, base `origin/main` = `e4dd8d68`; session `sampul-buku`, worktree from `pr-registry.mjs claim`.
**Project Commands:** `bun run typecheck`; one test file `HEAVY_LOCAL=one-file bun test <file>`; heavy jobs through `ma-run -C <worktree> -- <cmd>` after a push; the full build only from a checkout on the internal disk.
**Protected Boundaries:** GEMINI.md sections 1 (no edits to a book's `book.toml`, so subtitles live in the brief), 3 (only `/covers/` is exempt), 19 (no workflow runs, no deploy without a request), 30 (no premium files in this repository), 32 (no inline script on hub pages).
**Non-Goals:** premium books, covers inside book pages, chapter share cards, print covers, merge and deploy.
**Reasoning Lenses:** creative (types and briefs), user-centered (three widths, two themes, keyboard, screen reader), performance (image bytes, caching, Function use), compatibility (premium folders, share cards), behavioural tests.

## Visual map

```mermaid
flowchart TD
    accTitle: Book cover plan tasks
    accDescr: The cover library comes first, then the gate, homepage and share card in parallel. Briefs and four reviewed drawing batches follow the gate. Build wiring joins all branches, then rules and the pull request.
    T1["T1 cover library"] --> T2["T2 cover checks"]
    T1 --> T3["T3 homepage grid"]
    T1 --> T5["T5 main page share card"]
    T3 --> T4["T4 caching of /covers/"]
    T2 --> T6["T6 briefs and subtitles"]
    T6 -.- G1{{"Owner approves subtitles"}}
    T6 --> T7["T7 covers batch 1"]
    T7 --> T8["T8 covers batch 2"]
    T8 --> T9["T9 covers batch 3"]
    T9 --> T10["T10 covers batch 4"]
    T7 -.- G2{{"Owner reviews each batch"}}
    T4 --> T11["T11 build wiring"]
    T5 --> T11
    T10 --> T11
    T11 --> T12["T12 rules and docs"]
    T12 --> T13["T13 verify, browser check, PR"]
    T13 -.- G3{{"Owner decides merge and deploy"}}
```

## Acceptance criteria

- [x] AC-1: every listed book has a brief and a front cover that pass all checks, with or without premium folders present.
- [x] AC-2: each check has a fixture that makes it fail.
- [x] AC-3: the homepage shows 2, 4 and 5 columns at 360, 820 and 1440 px with no sideways scrolling, in both themes.
- [x] AC-4: search, subject filter, sort and pin work, a search with one result keeps the normal cover size, and the link and pin button are separate focus stops.
- [x] AC-5: `/covers/` files are cacheable for a year and are served without a session lookup; every other path keeps its current headers.
- [x] AC-6: a book's main page share card shows its front cover; chapter cards are byte-identical to before.
- [x] AC-7: the build stops when a listed book lacks a valid front cover.
- [x] AC-8: the owner approved the subtitle list and all four batches.
- [x] AC-9: the rules tell an author of a new book how to brief, draw, check and present a cover.

## Traceability

| AC | Task | Check | Evidence |
|---|---|---|---|
| AC-1 | T10, T11 | `bun run check:front-covers` | exit 0 for 63 books |
| AC-2 | T2 | `HEAVY_LOCAL=one-file bun test tests/scripts/check-front-covers.test.ts` | one failing fixture per rule |
| AC-3 | T3, T13 | browser script at three widths, two themes | column count and overflow values, screenshots |
| AC-4 | T3, T13 | `HEAVY_LOCAL=one-file bun test tests/scripts/hub-book-grid.test.ts` | markup and runtime tests, then the same steps in the browser |
| AC-5 | T4, T13 | `HEAVY_LOCAL=one-file bun test tests/scripts/cover-caching.test.ts` | generated files, then curl against a local Pages server |
| AC-6 | T5 | `HEAVY_LOCAL=one-file bun test tests/scripts/og-cards.test.ts tests/scripts/inject-gating-og-image.test.ts` | main card differs, chapter card bytes equal |
| AC-7 | T11 | `HEAVY_LOCAL=one-file bun test tests/scripts/build.test.ts` | build order test, and a run with one cover moved away exits 1 |
| AC-8 | T6, T7, T8, T9, T10 | owner answers in the Approval table | five recorded answers |
| AC-9 | T12 | reviewer follows the rules for one invented book | reviewer report |

## Contracts

**Brief** (`front-cover.json`):

```json
{
  "type": "object-metaphor",
  "subtitle": "Kesalahan berpikir yang berulang dan bisa ditebak",
  "concept": "A straight pencil looks broken in water, as a judgement does through a bias.",
  "palette": ["#7f93ff", "#14163a", "#ffc31f"],
  "fonts": ["bricolage-grotesque-800", "bricolage-grotesque-600"],
  "motifs": [{ "what": "distorting lens", "chapter": "content/01_pengantar-bias-kognitif.md" }]
}
```

- **Types:** `scene`, `object-metaphor`, `typographic`, `geometric`, `texture`, `comic`, `diagram`, `handwritten`.
- **Text slot:** `<text data-slot="title|subtitle|author" data-font="<id>" x y font-size fill>`, optional `text-anchor`, `letter-spacing` and `transform`. Title slots joined with spaces, in document order, equal the `book.toml` title.
- **Exports:** `COVER_FONTS`, `loadCoverFont(id)`; `COVER_TYPES`, `CoverBrief`, `readBrief(bookDir)`; `parseSlots(svg)`, `outlineSlots(svg)`; `renderFrontCover(svg, width)`, `writeCoverImages(rootDir, outputDir, slugs)` returning `CoverManifest = Record<slug, { small: string; large: string }>`; `checkFrontCovers(root, { books, briefsOnly })`.
- **Command:** `bun run check:front-covers [--book <slug>] [--books-file <list>] [--briefs-only] [--root <dir>]`. Similarity compares the named books with every finished cover; variety is judged only on the full set.
- **Cover contract for drawing subagents:** read the brief and its motif chapters first. Draw one clear idea with the title as part of the composition. No letters or digits drawn as shapes, no logos, flags, brand marks, recognisable people or characters, no copy of an existing book cover, no gore. Do not reuse the layout of another cover in the batch.

## Tasks

### Task T1: Cover library

**Blocked by:** none. **Delivers:** a front cover SVG becomes stable WebP files with outlined text.

**Files:** see frontmatter.

- [x] Step 1: Replace the worktree `node_modules` link with its own `bun install`, then add the font packages (exact versions, OFL-1.1 checked in each package).
- [x] Step 2: Write `front-cover-render.test.ts`: slots parsed in order, outlined SVG holds no text element, unknown font and missing glyph throw, WebP has the asked width, two runs give equal bytes, a changed SVG changes the file name.
- [x] Step 3: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/front-cover-render.test.ts` | expect: exit 1 | retry: 0 | on_fail: n/a.
- [x] Step 4: Implement the four modules by lifting the spike logic; list the fonts in the third-party notices.
- [x] Step 5: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/front-cover-render.test.ts` | expect: exit 0 | retry: 0 | on_fail: fix in this task.
- [x] Step 6: Parent commits by explicit path.

**Evidence (2026-12-22):** `bun test front-cover-render.test.ts` exit 0, 32 pass; `bun run typecheck` exit 0. Commits `06c2e841` and `cbd1f163` (adds `data-shadow` for carved and comic lettering).

### Task T2: Cover checks

**Blocked by:** T1. **Delivers:** one command that names the book, the rule and the fix.

**Files:** see frontmatter.

- [x] Step 1: Write one failing fixture per rule of the spec table, plus a valid pair, plus a premium slug that is ignored.
- [x] Step 2: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/check-front-covers.test.ts` | expect: exit 1 | retry: 0 | on_fail: n/a.
- [x] Step 3: Implement the rules. Contrast compares each slot colour with the rendered pixels under its box, drawn without text.
- [x] Step 4: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/check-front-covers.test.ts` | expect: exit 0 | retry: 0 | on_fail: fix in this task.
- [x] Step 5: Prove the similarity rule on the spike covers: a duplicated cover fails, two different books pass.
- [x] Step 6: Parent commits by explicit path.

**Evidence (2026-12-22):** `bun test check-front-covers.test.ts check-covers.test.ts` exit 0, 60 pass; red run on a stub exit 1, 44 fail. A copied sample cover is reported at distance 0.0. Commit `ef1a0e62`.

### Task T3: Homepage grid

**Blocked by:** T1. **Delivers:** the approved homepage layout.

**Files:** see frontmatter.

- [x] Step 1: Write `hub-book-grid.test.ts`: cover image with size and `srcset`, hidden title, caption fields, separate link and pin button, newest first, lazy loading after the first rows, no premium book, no emoji.
- [x] Step 2: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/hub-book-grid.test.ts tests/scripts/hub-inline-scripts.test.ts tests/scripts/premium-surfaces.test.ts tests/scripts/hub-seo.test.ts` | expect: exit 1 | retry: 0 | on_fail: n/a.
- [x] Step 3: Move the card markup out of `template-engine.ts` (714 lines) into `scripts/builder/book-grid.ts` and change it there with the CSS; move pinned styling to a class; make the runtime read the title with `textContent` and write only the view number.
- [x] Step 4: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/hub-book-grid.test.ts tests/scripts/hub-inline-scripts.test.ts tests/scripts/premium-surfaces.test.ts tests/scripts/hub-seo.test.ts` | expect: exit 0 | retry: 0 | on_fail: fix in this task.
- [x] Step 5: Parent commits by explicit path.

**Evidence (2026-12-22):** 11 test files exit 0, 179 pass; screenshots at 360, 820 and 1440 px in both themes looked at. `build.ts` already passes the cover images on. Commits `7abef56b` and `9f5e878` (keyboard focus stays on the pin).

### Task T4: Caching of /covers/

**Blocked by:** T3. **Delivers:** covers stored by browsers without touching other paths.

**Files:** see frontmatter.

- [x] Step 1: Write `cover-caching.test.ts` on the generated `_headers` (the covers rule removes and replaces `Cache-Control`) and `_routes.json` (include all, exclude `/covers/*`; the exclusion was removed after review, so the access gate sees every path).
- [x] Step 2: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/cover-caching.test.ts` | expect: exit 1 | retry: 0 | on_fail: n/a.
- [x] Step 3: Generate both files.
- [x] Step 4: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/cover-caching.test.ts` | expect: exit 0 | retry: 0 | on_fail: fix in this task.
- [x] Step 5: Parent commits by explicit path.

**Evidence (2026-12-22):** `bun test cover-caching.test.ts` and three neighbouring files exit 0, 79 pass; red run exit 1. Commit `a592a3d`.

### Task T5: Main page share card

**Blocked by:** T1. **Delivers:** a shared book link that matches the homepage.

**Files:** see frontmatter.

- [x] Step 1: Record the current bytes of one chapter card, then write tests: the main card uses the front cover when one exists, falls back to the square art without one (premium), and the chapter card bytes stay equal.
- [x] Step 2: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/og-cards.test.ts tests/scripts/inject-gating-og-image.test.ts` | expect: exit 1 | retry: 0 | on_fail: n/a.
- [x] Step 3: Implement the main card layout: text panel beside the 420 x 630 cover.
- [x] Step 4: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/og-cards.test.ts tests/scripts/inject-gating-og-image.test.ts` | expect: exit 0 | retry: 0 | on_fail: fix in this task.
- [x] Step 5: Parent looks at two main cards and commits by explicit path.

**Evidence (2026-12-22):** `bun test og-cards.test.ts inject-gating-og-image.test.ts` exit 0, 29 pass; chapter card hashes unchanged; three main cards looked at. Commit `09e138a1`.

### Task T6: Briefs and subtitles

**Blocked by:** T2. **Delivers:** 63 approved subtitles and a balanced spread of types.

**Files:** one brief per listed book.

- [x] Step 1: Dispatch 4 subagents with about 16 books each; each reads the book before writing its brief.
- [x] Step 2: Parent balances types and palettes across the set and checks each subtitle against the book: natural Indonesian, no claim the book does not make, no colon.
- [x] Step 3: Run: `bun run check:front-covers --briefs-only` | expect: exit 0 | retry: 0 | on_fail: return the named brief to its author.
- [x] Step 4: Show the full subtitle table in chat and ask the owner (header `Subtitles`); apply the changes.
- [x] Step 5: Parent commits by explicit path.

**Evidence (2026-12-22):** `check:front-covers --briefs-only` exit 0; the owner approved all 63 subtitles.

### Task T7: Covers batch 1 (16 books)

**Blocked by:** T6. **Delivers:** 16 covers the owner has approved.

**Files:** the books in `docs/code-plan/artifacts/2026-12-22-book-covers/batch-1.txt`.

The chosen spike covers are the starting point for seven of these books.

- [x] Step 1: Dispatch 4 drawing subagents with 4 covers or fewer each and the cover contract; each one renders its covers, looks at them at 1000 px and 154 px, and revises before reporting.
- [x] Step 2: Run: `bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-1.txt` | expect: exit 0 | retry: 0 | on_fail: return the named cover to its author.
- [x] Step 3: Parent looks at every cover at both sizes: topic fit, letters drawn as shapes, crowding, likeness to neighbours.
- [x] Step 4: Open the batch sheet and a homepage grid in Gwenview and ask the owner (header `Batch 1`); redraw what the owner rejects and show it again.
- [x] Step 5: Parent commits the batch by explicit path.

**Evidence (2026-12-22):** the owner approved batch 1 with a new Hydrology cloud; the redrawn cloud was approved together with batch 2. All 16 covers committed.

### Task T8: Covers batch 2 (16 books)

**Blocked by:** T7. **Delivers:** 16 covers the owner has approved.

**Files:** the books in `docs/code-plan/artifacts/2026-12-22-book-covers/batch-2.txt`.

- [x] Step 1: Dispatch 4 drawing subagents with 4 covers or fewer each and the cover contract; each one renders its covers, looks at them at 1000 px and 154 px, and revises before reporting.
- [x] Step 2: Run: `bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-2.txt` | expect: exit 0 | retry: 0 | on_fail: return the named cover to its author.
- [x] Step 3: Parent looks at every cover at both sizes: topic fit, letters drawn as shapes, crowding, likeness to neighbours.
- [x] Step 4: Open the batch sheet and a homepage grid in Gwenview and ask the owner (header `Batch 2`); redraw what the owner rejects and show it again.
- [x] Step 5: Parent commits the batch by explicit path.

**Evidence (2026-12-22):** drawn by groups of at most four covers, viewed by the parent; one returned (title order on Ekonomi Laissez-faire). The full check over 63 covers: exit 0, 0 violations. Shown in Gwenview with the homepage grid; the owner approved.

### Task T9: Covers batch 3 (16 books)

**Blocked by:** T8. **Delivers:** 16 covers the owner has approved.

**Files:** the books in `docs/code-plan/artifacts/2026-12-22-book-covers/batch-3.txt`.

- [x] Step 1: Dispatch 4 drawing subagents with 4 covers or fewer each and the cover contract; each one renders its covers, looks at them at 1000 px and 154 px, and revises before reporting.
- [x] Step 2: Run: `bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-3.txt` | expect: exit 0 | retry: 0 | on_fail: return the named cover to its author.
- [x] Step 3: Parent looks at every cover at both sizes: topic fit, letters drawn as shapes, crowding, likeness to neighbours.
- [x] Step 4: Open the batch sheet and a homepage grid in Gwenview and ask the owner (header `Batch 3`); redraw what the owner rejects and show it again.
- [x] Step 5: Parent commits the batch by explicit path.

**Evidence (2026-12-22):** drawn by groups of at most four covers and viewed by the parent; the full check over 63 covers: exit 0, 0 violations. The owner approved batch 3 and asked for a new runner on one cover, which was redrawn, viewed and committed.

### Task T10: Covers batch 4 (15 books)

**Blocked by:** T9. **Delivers:** 15 covers the owner has approved.

**Files:** the books in `docs/code-plan/artifacts/2026-12-22-book-covers/batch-4.txt`.

- [x] Step 1: Dispatch 4 drawing subagents with 4 covers or fewer each and the cover contract; each one renders its covers, looks at them at 1000 px and 154 px, and revises before reporting.
- [x] Step 2: Run: `bun run check:front-covers --books-file docs/code-plan/artifacts/2026-12-22-book-covers/batch-4.txt` | expect: exit 0 | retry: 0 | on_fail: return the named cover to its author.
- [x] Step 3: Parent looks at every cover at both sizes: topic fit, letters drawn as shapes, crowding, likeness to neighbours.
- [x] Step 4: Open the batch sheet and a homepage grid in Gwenview and ask the owner (header `Batch 4`); redraw what the owner rejects and show it again.
- [x] Step 5: Parent commits the batch by explicit path.

**Evidence (2026-12-22):** drawn by groups of at most four covers and viewed by the parent; the full check over 63 covers: exit 0, 0 violations. The owner approved batch 4 and asked for a new hand on one cover, which was redrawn, viewed and committed.

### Task T11: Build wiring

**Blocked by:** T4, T5, T10. **Delivers:** no build without valid covers.

**Files:** see frontmatter.

- [x] Step 1: Extend `build.test.ts`: the front cover check runs beside the square art check, and cover images are written before the hub pages.
- [x] Step 2: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/build.test.ts` | expect: exit 1 | retry: 0 | on_fail: n/a.
- [x] Step 3: Wire the check and `writeCoverImages` into `build.ts`.
- [x] Step 4: Measure all 63 distances and record the final similarity limit with its evidence.
- [x] Step 5: Run: `HEAVY_LOCAL=one-file bun test tests/scripts/build.test.ts && bun run check:front-covers` | expect: exit 0 | retry: 0 | on_fail: fix in this task.
- [x] Step 6: Move one cover away, confirm the check exits 1, and restore it. Parent commits by explicit path.

**Evidence (2026-12-22):** the thumbnails are now averaged from a 320 px drawing, because fine patterns vanished at 16 px; on the full set the closest pair is Relief Karmawibhangga and Simbolisme Alam at 20.3, then 22.8 and 23.0, so the limit is 18. `check:front-covers` on all 63 covers: exit 0, 0 violations; with one cover moved away: exit 1 and `missing-cover`; the file was put back. `bun test build.test.ts`: exit 0.

### Task T12: Rules and docs

**Blocked by:** T11. **Delivers:** later books follow the same process.

**Files:** see frontmatter.

- [x] Step 1: Update GEMINI.md sections 3, 13, 14 and 27 as short summaries, and put the full rule, type catalogue, dispatch paragraph and revert in `docs/rules/covers.md`.
- [x] Step 2: Add the front cover step and success gate to Phase B, and a line in CONTRIBUTING.
- [x] Step 3: A reviewer subagent follows the text for one invented book and reports every gap; fix the gaps.
- [x] Step 4: Parent commits by explicit path.

**Evidence (2026-12-22):** a reviewer followed the text for one invented book and reported 15 gaps in the text and the check; all fixed, commit 06b8aa3. `bun test` over the four affected files: exit 0, 109 pass, 0 fail; typecheck exit 0.

### Task T13: Verify, browser check and PR

**Blocked by:** T12. **Delivers:** one reviewed pull request, ready for the owner.

**Files:** none.

- [x] Step 1: Run typecheck and the targeted tests, then a full build from an internal-disk checkout with premium folders present.
- [x] Step 2: Serve the output with a local Pages server and check with curl that `/covers/` is cacheable and `/books/` is not.
- [x] Step 3: Browser at 360, 820 and 1440 px in both themes: columns, overflow, search, filter, sort, pin, keyboard focus.
- [x] Step 4: Open the real homepage screenshots in Gwenview for the owner.
- [x] Step 5: Independent reviewer audits the diff against the acceptance criteria; fix findings.
- [x] Step 6: Push, open the PR with `Refs #<plan issue>`, and sync the plan. Merge and deploy wait for the owner.

**Evidence (2026-12-22):** typecheck exit 0; 35 targeted test files: exit 0, 652 pass, 0 fail; full build from an internal-disk checkout with premium books present: exit 0. Local Pages server: covers carry a one-year `Cache-Control`, `/`, `/books/`, `/api/` and `/manifest.json` stay `no-store`. Browser at 360, 820 and 1440 px in both themes: 2, 4 and 5 columns, no sideways scroll, search, subject filter, sort, pin (also after a reload), Tab order and Enter all work. 15 sampled chapter cards are byte-identical to the live ones. A reviewer read the diff and reported 7 findings, fixed in `c83c381`; the second round answered "correct" with two small points, fixed in `e887d32` and `999624c`. Windows of 1351 to 1700 px show 5 columns, 1280 px shows 4, so that author names stay on one line.

## Assumptions and open questions

- The similarity limit started at 22 from 19 sample covers. On the full set the thumbnails turned out to be measured wrongly for covers with fine patterns; they are now averaged from a larger drawing, and the limit is 18 (closest pair 20.3).
- A new book's cover is shown to the owner before that book ships, like the batches here.
- `icon.txt` stays, because other checks and the premium folders use it.

## Risks and rollback

- **Covers drift toward one look:** variety and similarity checks, one contract, and an owner review per batch.
- **A cover misstates a book:** each motif names its chapter, and the parent checks it.
- **Conflict with parallel sessions on `GEMINI.md` or the hub:** rebase on `origin/main` before T12 and T13.
- **Rollback:** revert the pull request. No database, square art or emoji file changes.

## Definition of done

All acceptance criteria hold with commands and exit codes recorded here, the reviewer has no open finding, and the pull request is open.

## Approval

| Gate | Answer | Date |
|---|---|---|
| `Spec` | Approve | 2026-12-22 |
| `Plan` | Approve | 2026-12-22 |
| `Subtitles` | Approve all | 2026-12-22 |
| `Batch 1` | Approve, with a new cloud on Siklus Hidrologi | 2026-12-22 |
| `Batch 2` | Approve, with the new Hydrology cloud | 2026-12-22 |
| `Batch 3` | Approve, with a new runner on Pengaruh Uang terhadap Kebahagiaan | 2026-12-22 |
| `Batch 4` | Approve, with a new hand on Psikologi di Balik Keputusan Finansial Kita | 2026-12-22 |

## Follow-up backlog

| Item | Class | Note |
|---|---|---|
| Translate the search box, subject filter and sort menu of the homepage (`scripts/builder/template-engine.ts`) | LATER | `defer: labels only, when the homepage texts are next edited` |

## Closeout status

Closed by the owner on 2026-12-22. `plan-closeout.mjs --readiness`: READY, 0 open steps, 0 open follow-ups; T1 to T11 proven by their commands, T12 and T13 by the evidence written above. The path rule of the middleware shipped first, in pull request #337.
