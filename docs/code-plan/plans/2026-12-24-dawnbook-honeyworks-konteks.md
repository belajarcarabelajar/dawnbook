---
schema: ultra-plan/v1
plan_id: 2026-12-24-dawnbook-honeyworks-konteks
status: Complete
version: 1
runner_contract: true
session: "dawnbook-honeyworks-konteks"
worktree: /mnt/belajarcarabelajar/wt/dawnbook-wt/dawnbook-honeyworks-konteks
research_notes: docs/code-plan/plans/research-dawnbook-honeyworks.md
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
  - id: G1
    depends_on: []
    impacts: ["build gates run by scripts/build.ts and the cover block of every listed book - bun run build"]
    files: { create: ["scripts/check-synopsis.ts", "scripts/check-embeds.ts", "scripts/builder/synopsis-fit.ts", "tests/scripts/check-synopsis.test.ts", "tests/scripts/check-embeds.test.ts"], modify: ["scripts/build.ts", "scripts/builder/book-info.ts", "books/shared-header.css", "package.json"], test: ["tests/scripts/book-info.test.ts"] }
    idempotency_key: "G1:konteks"
    skip_if: "HEAVY_LOCAL=tests bun test tests/scripts/check-synopsis.test.ts tests/scripts/check-embeds.test.ts tests/scripts/book-info.test.ts"
    verify_exit: 0
  - id: S1
    depends_on: [G1]
    impacts: ["book main pages of all listed books - bun run check:synopsis"]
    files: { create: [], modify: ["books/*/book.toml"], test: [] }
    idempotency_key: "S1:konteks"
    skip_if: "HEAVY_LOCAL=check bun run check:synopsis"
    verify_exit: 0
  - id: D1
    depends_on: []
    impacts: ["rules every authoring dispatch reads - rg -n check:synopsis GEMINI.md"]
    files: { create: [], modify: ["GEMINI.md", "docs/rules/voice.md", "docs/rules/covers.md", "MDBOOK_SYSTEM_RULES.md", "CONTRIBUTING.md"], test: [] }
    idempotency_key: "D1:konteks"
    skip_if: "false"
    verify_exit: 0
  - id: W1
    depends_on: [G1]
    impacts: ["chapters, Referensi and book test of one book - bun test tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts"]
    files: { create: [], modify: ["books/tes-tes-satu-dua-aku-suka-kamu/src/content/01_lagu-tentang-jalan-yang-berpisah.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/02_pengakuan-yang-disebut-latihan.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/03_satu-kejadian-dari-dua-sisi.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/04_tokoh-yang-disusun-belakangan.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/05_lagu-yang-menjadi-novel.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/06_ketika-tokohnya-punya-suara.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/07_film-untuk-penonton-belasan-tahun.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/08_cinta-yang-saling-membelakangi.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/09_jarak-sepuluh-sentimeter.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/10_dua-idol-yang-lahir-dari-lagu.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/11_dari-mona-sampai-kawaikute-gomen.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/12_game-yang-tutup-dan-generasi-baru.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/13_referensi.md", "docs/code-plan/plans/research-dawnbook-honeyworks.md"], test: ["tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts"] }
    idempotency_key: "W1:konteks"
    skip_if: "false"
    verify_exit: 0
  - id: R1
    depends_on: [W1]
    impacts: ["chapters rewritten after the cold read - bun run check:voice"]
    files: { create: [], modify: ["books/tes-tes-satu-dua-aku-suka-kamu/src/content/*.md"], test: [] }
    idempotency_key: "R1:konteks"
    skip_if: "false"
    verify_exit: 0
  - id: V1
    depends_on: [S1, D1, R1]
    impacts: ["whole site output - bun run build"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "V1:konteks"
    skip_if: "false"
    verify_exit: 0
---

# The HoneyWorks book with context, a full book page, and rules that keep it so

**Goal:** a reader who has never heard of HoneyWorks can follow all 12 chapters, the space beside every cover is filled, and rules plus build gates keep both true for later books.

**Owner's words (2026-12-24):** the facts are there but the context is lost in the writing; a video is discussed and never shown; the text beside the cover is far too short; write this down as rules and guards so it never happens again. Approved through questions on 2026-12-24: synopses for every listed book, and merge and deploy once every check and the cold readers pass.

## Visual map

```mermaid
flowchart LR
  accTitle: Revision of the HoneyWorks book and the book pages
  accDescr: Gates come first, then synopses and chapters in parallel with the rules, then a cold read, then build and delivery.
  G1[G1 Gates and page layout] --> S1[S1 Synopses for every listed book]
  G1 --> W1[W1 Rewrite 12 chapters with videos]
  W1 --> R1[R1 Cold read and fact check]
  S1 --> V1[V1 Build, browser measurement, pull request]
  D1[D1 Rules] --> V1
  R1 --> V1
```

## Acceptance criteria

| # | Criterion | Task |
|---|---|---|
| AC1 | Cold readers without notes report each of the 12 chapters as "can be followed" | W1, R1 |
| AC2 | Each discussed video is embedded with a caption, and `check:embeds` exits 0 | G1, W1 |
| AC3 | The text beside the cover ends within 18 px of its foot on every listed book, measured in a browser | G1, S1, V1 |
| AC4 | A missing or short synopsis and a discussed but unseen video fail the build | G1 |
| AC5 | The rules stand in `GEMINI.md` sections 27 and 29, `docs/rules/` and the pipeline steps | D1 |
| AC6 | Every new fact has a row in the source table, and every source used is in Referensi | W1, R1 |

**Evidence (2026-12-24):** `bun run build` exit 0 and `bun run typecheck` exit 0 on the internal disk; `check:embeds` and `check:synopsis` exit 0; 64 book pages measured at 1440 px, the space between the end of the text and the foot of the cover is 4 px at most; all 21 videos render at 1366 px and the page does not scroll sideways at 390 px; independent readers and fact checkers went through every chapter, and the last one read the whole book in order and closed with "can be followed".

**Non-goals:** the premium books, new subjects or chapters, renaming chapter files.
**Risk:** a new fact added for context may be wrong; R1 checks each one against its source. **Rollback:** revert the pull request; each rule file names its own revert.

## Task G1: Gates and page layout

- [x] Step 1: failing tests for both gates, then the gates
- [x] Step 2: synopsis in the cover block, data table over the full width

## Task S1: Synopses for every listed book

- [x] Step 1: write 64 synopses from the books
- [x] Step 2: fact check against the books and fix

## Task D1: Rules

- [x] Step 1: GEMINI.md sections 27 and 29, voice.md, covers.md, MDBOOK_SYSTEM_RULES.md, CONTRIBUTING.md

## Task W1: Rewrite 12 chapters with videos

- [x] Step 1: rewrite the chapters from the cold readers' findings
- [x] Step 2: source table, Referensi and book test follow the new facts

## Task R1: Cold read and fact check

- [x] Step 1: fresh readers without notes read all chapters
- [x] Step 2: reviewers check every new fact against its source
- [x] Step 3: fix and read the changed chapters again

## Task V1: Build, browser measurement, pull request

- [x] Step 1: full build on the internal disk, targeted tests, typecheck
- [x] Step 2: measure every book page in a browser and look at screenshots
- [x] Step 3: pull request, then merge and deploy as approved
