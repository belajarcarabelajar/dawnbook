---
schema: ultra-plan/v1
plan_id: 2026-12-24-dawnbook-honeyworks
status: Complete
version: 1
runner_contract: true
session: "dawnbook-honeyworks"
worktree: /mnt/belajarcarabelajar/wt/dawnbook-wt/dawnbook-honeyworks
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
  - id: R0
    depends_on: []
    impacts: ["chapter facts read by W1 to W4, RF and T0 - rg -l research-dawnbook-honeyworks docs/code-plan/plans tests/books"]
    files: { create: ["docs/code-plan/plans/research-dawnbook-honeyworks.md"], modify: [], test: [] }
    idempotency_key: "R0:research-notes"
    skip_if: "false"
    verify_exit: 0
  - id: T0
    depends_on: [R0]
    impacts: ["new book test reads the source table of the research notes - bun test tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts"]
    files: { create: ["tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts"], modify: [], test: [] }
    idempotency_key: "T0:book-test"
    skip_if: "HEAVY_LOCAL=book-test bun test --timeout 60000 tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=book-test-red bun test --timeout 60000 tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts"
        expect_exit: 1
        retry: 0
      - cmd: "HEAVY_LOCAL=typecheck bun run typecheck"
        expect_exit: 0
        retry: 0
  - id: C1
    depends_on: [R0]
    impacts: ["homepage grid, manifest and book page data table - bun run build", "icon uniqueness guard over every book - bun test tests/books/icon-unique.test.ts", "release timestamp read by the hub build - rg -n release-dates scripts/build.ts"]
    files: { create: ["books/tes-tes-satu-dua-aku-suka-kamu/book.toml", "books/tes-tes-satu-dua-aku-suka-kamu/icon.txt", "books/tes-tes-satu-dua-aku-suka-kamu/src/SUMMARY.md"], modify: ["release-dates.json"], test: [] }
    idempotency_key: "C1:scaffold"
    skip_if: "false"
    verify_exit: 0
  - id: W1
    depends_on: [C1]
    impacts: ["SUMMARY link targets and shared heading, voice and diagram gates - bun run build"]
    files: { create: ["books/tes-tes-satu-dua-aku-suka-kamu/src/content/01_lagu-tentang-jalan-yang-berpisah.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/02_pengakuan-yang-disebut-latihan.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/03_satu-kejadian-dari-dua-sisi.md"], modify: [], test: [] }
    idempotency_key: "W1:chapters-01-03"
    skip_if: "false"
    verify_exit: 0
  - id: W2
    depends_on: [C1]
    impacts: ["SUMMARY link targets and shared heading, voice and diagram gates - bun run build"]
    files: { create: ["books/tes-tes-satu-dua-aku-suka-kamu/src/content/04_tokoh-yang-disusun-belakangan.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/05_lagu-yang-menjadi-novel.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/06_ketika-tokohnya-punya-suara.md"], modify: [], test: [] }
    idempotency_key: "W2:chapters-04-06"
    skip_if: "false"
    verify_exit: 0
  - id: W3
    depends_on: [C1]
    impacts: ["SUMMARY link targets and shared heading, voice and diagram gates - bun run build"]
    files: { create: ["books/tes-tes-satu-dua-aku-suka-kamu/src/content/07_film-untuk-penonton-belasan-tahun.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/08_cinta-yang-saling-membelakangi.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/09_jarak-sepuluh-sentimeter.md"], modify: [], test: [] }
    idempotency_key: "W3:chapters-07-09"
    skip_if: "false"
    verify_exit: 0
  - id: W4
    depends_on: [C1]
    impacts: ["SUMMARY link targets and shared heading, voice and diagram gates - bun run build"]
    files: { create: ["books/tes-tes-satu-dua-aku-suka-kamu/src/content/10_dua-idol-yang-lahir-dari-lagu.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/11_dari-mona-sampai-kawaikute-gomen.md", "books/tes-tes-satu-dua-aku-suka-kamu/src/content/12_game-yang-tutup-dan-generasi-baru.md"], modify: [], test: [] }
    idempotency_key: "W4:chapters-10-12"
    skip_if: "false"
    verify_exit: 0
  - id: RF
    depends_on: [W1, W2, W3, W4]
    impacts: ["repository-wide Referensi guards - bun test tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts"]
    files: { create: ["books/tes-tes-satu-dua-aku-suka-kamu/src/content/13_referensi.md"], modify: [], test: [] }
    idempotency_key: "RF:referensi"
    skip_if: "false"
    verify_exit: 0
  - id: V1
    depends_on: [T0, RF]
    impacts: ["every chapter of the new book - bun test tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "V1:parent-audit"
    skip_if: "false"
    verify_exit: 0
  - id: CV
    depends_on: [V1]
    impacts: ["homepage grid, book page and share cards - bun run check:front-covers --book tes-tes-satu-dua-aku-suka-kamu and bun run check:covers --book tes-tes-satu-dua-aku-suka-kamu"]
    files: { create: ["books/tes-tes-satu-dua-aku-suka-kamu/front-cover.svg", "books/tes-tes-satu-dua-aku-suka-kamu/front-cover.json", "books/tes-tes-satu-dua-aku-suka-kamu/cover.svg"], modify: [], test: [] }
    idempotency_key: "CV:covers"
    skip_if: "false"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=one-cover bun run check:front-covers --book tes-tes-satu-dua-aku-suka-kamu"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-covers bun run check:covers --book tes-tes-satu-dua-aku-suka-kamu"
        expect_exit: 0
        retry: 0
  - id: OC
    depends_on: [CV]
    impacts: ["subtitle and cover shown on the homepage - bun run covers:preview tes-tes-satu-dua-aku-suka-kamu"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "OC:owner-cover-look"
    skip_if: "false"
    verify_exit: 0
  - id: V2
    depends_on: [OC]
    impacts: ["build and deploy gate for all books - bun run build", "built-stats.ts regenerated by the build - git diff --stat functions/lib/built-stats.ts"]
    files: { create: [], modify: ["functions/lib/built-stats.ts"], test: ["tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts"] }
    idempotency_key: "V2:gates"
    skip_if: "false"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=writes-svg-cache bun run diagrams:render --book tes-tes-satu-dua-aku-suka-kamu"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=new-book-tests bun test --timeout 60000 tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts tests/books/known-misattributions.test.ts tests/books/icon-unique.test.ts"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts tes-tes-satu-dua-aku-suka-kamu"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-headings bun run check:headings"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-headings bun run scripts/check-repeated-headings.ts"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-voice bun run check:voice"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-diagrams bun run check:diagrams --book tes-tes-satu-dua-aku-suka-kamu"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=one-cover bun run check:front-covers --book tes-tes-satu-dua-aku-suka-kamu"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-covers bun run check:covers --book tes-tes-satu-dua-aku-suka-kamu"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=typecheck bun run typecheck"
        expect_exit: 0
        retry: 0
      - cmd: "git worktree add --detach /home/belajarcarabelajar/.cache/tmp/dawnbook-honeyworks-build HEAD"
        expect_exit: 0
        retry: 0
      - cmd: "rsync -a --delete books/tes-tes-satu-dua-aku-suka-kamu/ /home/belajarcarabelajar/.cache/tmp/dawnbook-honeyworks-build/books/tes-tes-satu-dua-aku-suka-kamu/"
        expect_exit: 0
        retry: 0
      - cmd: "cp release-dates.json /home/belajarcarabelajar/.cache/tmp/dawnbook-honeyworks-build/release-dates.json"
        expect_exit: 0
        retry: 0
      - cmd: "ln -sfn /home/belajarcarabelajar/Proyek/dawnbook/node_modules /home/belajarcarabelajar/.cache/tmp/dawnbook-honeyworks-build/node_modules"
        expect_exit: 0
        retry: 0
      - cmd: "cd /home/belajarcarabelajar/.cache/tmp/dawnbook-honeyworks-build && HEAVY_LOCAL=full-build-nvme bun run build"
        expect_exit: 0
        retry: 0
        timeout_s: 900
      - cmd: "cp /home/belajarcarabelajar/.cache/tmp/dawnbook-honeyworks-build/functions/lib/built-stats.ts functions/lib/built-stats.ts"
        expect_exit: 0
        retry: 0
      - cmd: "git worktree remove --force /home/belajarcarabelajar/.cache/tmp/dawnbook-honeyworks-build"
        expect_exit: 0
        retry: 0
  - id: V3
    depends_on: [V2]
    impacts: ["review report - git log --oneline -- docs/code-plan/artifacts/2026-12-24-dawnbook-honeyworks-review-report.md"]
    files: { create: ["docs/code-plan/artifacts/2026-12-24-dawnbook-honeyworks-review-report.md"], modify: [], test: [] }
    idempotency_key: "V3:independent-review"
    skip_if: "false"
    verify_exit: 0
  - id: D1
    depends_on: [V3]
    impacts: ["merge order in the PR registry - bun ~/vivera/scripts/pr-registry.mjs order"]
    files: { create: ["docs/code-plan/artifacts/2026-12-24-dawnbook-honeyworks-pr-body.md"], modify: [], test: [] }
    idempotency_key: "D1:pull-request"
    skip_if: "false"
    verify_exit: 0
  - id: S1
    depends_on: [D1]
    impacts: ["learning ledger and project memory - git log --oneline -- docs/code-plan/artifacts/2026-12-24-dawnbook-honeyworks-learning-ledger.md"]
    files: { create: ["docs/code-plan/artifacts/2026-12-24-dawnbook-honeyworks-learning-ledger.md"], modify: [], test: [] }
    idempotency_key: "S1:debt-sweep"
    skip_if: "false"
    verify_exit: 0
---

# Plan: Dawnbook book Tes, Tes, Satu Dua, Aku Suka Kamu by Iwan Kurniawan

Status: Complete
Session: dawnbook-honeyworks
Branch: 2026-12-24-dawnbook-honeyworks/dawnbook-honeyworks
Worktree: /mnt/belajarcarabelajar/wt/dawnbook-wt/dawnbook-honeyworks
Author: Iwan Kurniawan with the GitHub noreply address, no co-author trailer (GEMINI.md section 18; the owner named the author in the request).
Classification: Architectural. The design is held in sections 1 to 3 and approved with the plan at Gate 2, as in the earlier new-book plans.
Source: a private topic export from the owner's personal archive (path only in the `DAWNBOOK_HWK_SOURCE` environment variable, never in the repository). It is for personal use, so it serves as a topic list only. The book is a new essay on web-verified sources.

## Checklist

- [x] Claim: `pr-registry.mjs claim --plan 2026-12-24-dawnbook-honeyworks --session dawnbook-honeyworks --worktree` exit 0, worktree at origin/main 73be318b.
- [x] Intent (Gate 1), AskUserQuestion 2026-12-24: angle = song to universe; scope = 12 chapters and Referensi; no personal story; outline = Approve and continue; title = Tes, Tes, Satu Dua, Aku Suka Kamu.
- [x] Plan (Gate 2): `Validation: OK`, `ultra-plan-runner.mjs` exit 0; published at Draft, issue #346; AskUserQuestion 2026-12-24: Approve and execute.
- [x] Cover (gate OC): the owner looked at the front cover and the subtitle "Kisah HoneyWorks, dari satu lagu ke semesta cerita"; AskUserQuestion 2026-12-24: Approve both.

## Active Project Profile

- Repository: public, Bun 1.5.0, mdBook v0.5.4. The session worktree is on the external disk, so the full build runs in a detached worktree on the internal disk (GEMINI.md section 19).
- Scope: new directory `books/tes-tes-satu-dua-aku-suka-kamu/`, one `release-dates.json` key, one book test, the research notes, session artifacts and the regenerated `functions/lib/built-stats.ts`.
- Protected: other books, templates, CSS, scripts and functions; GitHub Actions stay off; no merge, deploy, D1 seed or Telegram announcement inside this plan.

## 1. Intent and Scope

- Goal: a free, listed book that tells how one HoneyWorks song from 2011 grew into the Confession Executive Committee series, with the characters' stories as the examples in each chapter.
- Reader: an Indonesian fan or a curious newcomer who has never heard the songs.
- Slug `tes-tes-satu-dua-aku-suka-kamu`. Subject label `J-Pop`. Icon U+1F3A4 (microphone, from the title). Subtitle draft for the cover: "Kisah HoneyWorks, dari satu lagu ke semesta cerita".
- Description (147 characters): "Kisah HoneyWorks dan Confession Executive Committee, dari satu lagu Vocaloid tahun 2011 sampai novel, film, anime, idol virtual, dan generasi baru."
- Spelling: one romanisation and one name order for every person and title, fixed in the research notes before writing.
- Rights: no lyric quotes, no invented dialogue or scenes for the characters, no character likeness or imitation of Yamako's drawing style on either cover, and a sentence in Referensi that says this is an unofficial fan work. HoneyWorks asks that its illustrations are not distributed and not used in a way that looks official (honeyworks.jp/contact, read 2026-12-24).
- Spoilers: chapters 07 to 09 may tell how a story ends, and say so near the start.
- Overlap: media mix in general belongs to the book Soft Power Jepang (chapter 3) and unrequited love as advice to Saat Dia Suka, tapi Kamu Tidak. This book stays with HoneyWorks and does not repeat them.
- Non-goals: a watch-order guide, a character encyclopedia, music theory, game mechanics, life-advice sections.

Acceptance criteria:

- [x] AC-1: 13 SUMMARY entries equal 13 files, each first heading equals its SUMMARY title.
- [x] AC-2: every house rule holds: no em dash, emoji, "Anda", colon heading, contrast framing or inline link in prose; chapter metas of 110 to 155 characters.
- [x] AC-3: no run of 16 or more shared words with the private export in any chapter, the notes or this plan, and no claim from the banned list of the notes.
- [x] AC-4: every URL in the book is in the source table of the notes, and Referensi carries the fan-work sentence.
- [x] AC-5: both covers pass their gates and the owner has seen the subtitle and the front cover.
- [x] AC-6: the full build exits 0 with the slug in `output/manifest.json`.

**Traceability:**

| AC | Task | Check | Evidence |
|---|---|---|---|
| AC-1 | C1, V2 | `HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts tes-tes-satu-dua-aku-suka-kamu` | exit 0 |
| AC-2 | T0, V1, V2 | `HEAVY_LOCAL=check-voice bun run check:voice` and the book test | exit 0 |
| AC-3 | T0, V1 | `HEAVY_LOCAL=book-test bun test --timeout 60000 tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts` with the source variable set | shared-run cases run and exit 0 |
| AC-4 | RF, V2 | `HEAVY_LOCAL=new-book-tests bun test --timeout 60000 tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts` | exit 0 |
| AC-5 | CV, OC | `HEAVY_LOCAL=one-cover bun run check:front-covers --book tes-tes-satu-dua-aku-suka-kamu` | exit 0 and the owner's answer |
| AC-6 | V2 | `cd /home/belajarcarabelajar/.cache/tmp/dawnbook-honeyworks-build && HEAVY_LOCAL=full-build-nvme bun run build` | exit 0 |

## 2. Visual Implementation Map

```mermaid
flowchart TD
    accTitle: Authoring plan for the HoneyWorks book
    accDescr: Research feeds the book test and the scaffold, four writers work in parallel, then Referensi, audit, covers, the owner look, gates, review and the pull request follow in order.
    G2{{"Gate 2: owner approves this plan"}}
    R0["R0: research notes"]
    T0["T0: book test, RED first"]
    C1["C1: scaffold"]
    W1["W1: chapters 01 to 03"]
    W2["W2: chapters 04 to 06"]
    W3["W3: chapters 07 to 09"]
    W4["W4: chapters 10 to 12"]
    RF["RF: Referensi"]
    V1["V1: parent audit"]
    CV["CV: front cover and square cover"]
    OC["OC: owner looks at subtitle and cover"]
    V2["V2: gates and NVMe build"]
    V3["V3: independent review"]
    D1["D1: pull request"]
    S1["S1: debt sweep and closeout"]
    G2 --> R0
    R0 --> T0
    R0 --> C1
    C1 --> W1
    C1 --> W2
    C1 --> W3
    C1 --> W4
    W1 --> RF
    W2 --> RF
    W3 --> RF
    W4 --> RF
    T0 --> V1
    RF --> V1
    V1 --> CV
    CV --> OC
    OC --> V2
    V2 --> V3
    V3 --> D1
    D1 --> S1
    S1 --> DONE(["Verify tail: closeout decision"])
```

## 3. Batch Manifest

| Task | First owner in the wave | Chapter file | Title | Core facts to verify and use |
|---|---|---|---|---|
| W1 | chef | 01_lagu-tentang-jalan-yang-berpisah.md | Lagu tentang Jalan yang Berpisah | Hatsukoi no Ehon (18 November 2011, GUMI) as the first song of the series; Gom, shito and Yamako; why the members later wanted a happier ending |
| W1 | chef | 02_pengakuan-yang-disebut-latihan.md | Pengakuan yang Disebut Latihan | Kokuhaku Yokou Renshuu (27 October 2012), Natsuki and Yuu, the confession called a rehearsal |
| W1 | chef | 03_satu-kejadian-dari-dua-sisi.md | Satu Kejadian dari Dua Sisi | the another story versions, for Yuu (17 November 2012), then for Akari in Yakimochi no Kotae (2013) |
| W2 | nappy | 04_tokoh-yang-disusun-belakangan.md | Tokoh yang Disusun Belakangan | songs that were not linked at first; character settings from 2013, the free Comic Market manga, Yamako as illustrator |
| W2 | nappy | 05_lagu-yang-menjadi-novel.md | Lagu yang Menjadi Novel | Kadokawa Beans Bunko from 1 February 2014, Fujitani Touko and Kousaka Mari as writers, the 3 million figure for the series and related titles |
| W2 | nappy | 06_ketika-tokohnya-punya-suara.md | Ketika Tokohnya Punya Suara | from Vocaloid to voice actors, the 2014 albums, and how a voice changed the way Yamako saw a character |
| W3 | hoggy | 07_film-untuk-penonton-belasan-tahun.md | Film untuk Penonton Belasan Tahun | Zutto Mae kara Suki deshita (23 April 2016), its teenage target audience, 250 thousand viewers and 300 million yen |
| W3 | hoggy | 08_cinta-yang-saling-membelakangi.md | Cinta yang Saling Membelakangi | Suki ni Naru Sono Shunkan o (17 December 2016), Hina, Kotaro and Koyuki |
| W3 | hoggy | 09_jarak-sepuluh-sentimeter.md | Jarak Sepuluh Sentimeter | the six-episode TV series (25 November to 30 December 2017), Miou and Haruki, and the return to the first song |
| W4 | chef | 10_dua-idol-yang-lahir-dari-lagu.md | Dua Idol yang Lahir dari Lagu | LIP x LIP, Romeo (2017), Yujiro and Aizo, the film and virtual live of 25 December 2020 |
| W4 | chef | 11_dari-mona-sampai-kawaikute-gomen.md | Dari mona sampai Kawaikute Gomen | mona from 2018, Heroine Tarumono (April to June 2022), Kawaikute Gomen (18 November 2022) |
| W4 | chef | 12_game-yang-tutup-dan-generasi-baru.md | Game yang Tutup dan Generasi Baru | HoneyWorks Premium Live (18 November 2020 to 31 March 2023) and the children generation series announced in 2025 |
| RF | nappy | 13_referensi.md | Referensi | source table rows the chapters use |

Fan-out: three read-only researchers for R0; T0 and C1 together; twelve writers with one chapter each, sent as the research for their chapters is confirmed (owner request 2026-12-24 to run the work in parallel); one agent per cover, drafting while the research runs and finishing after V1; three reviewers. Subagents never run git and write only their own files.

Contract in every writing dispatch: the target files and titles, the verified items of those chapters, one owner chapter per fact, names exactly as the notes give them, no motive or cause the notes do not state, the voice paragraph of docs/rules/voice.md, the heading rule of docs/rules/headings.md, the diagram paragraph of docs/rules/diagrams.md where a diagram is allowed, 6 to 8.5 KB per chapter with `wc -c` before returning, a first sentence of 110 to 155 characters, and at most one announced example per chapter that never uses the characters.

| Ch | Opener device | Closing section title | Bridge | Optional diagram |
|---|---|---|---|---|
| 01 | a fact: a sad song posted in 2011 that later got a second version | Lagu yang Belum Mau Berakhir | a question about the next, louder song | none |
| 02 | the title image: a mic check and a rehearsal say the same thing, "not yet for real" | Latihan yang Terlalu Jujur | an image: the other person heard it too | none |
| 03 | a question: what did the person being confessed to hear | Dua Lagu untuk Satu Sore | none | none |
| 04 | a contrast in time: the songs came first, the shared school came later | Sekolah yang Dibangun dari Lagu | a question: what fits in a book that does not fit in a song | flowchart LR: from separate songs to shared characters, only steps the chapter dates |
| 05 | a number: the circulation figure, with its date | Ruang untuk Isi Kepala | an image of a character still without a human voice | none |
| 06 | a comparison: the same song sung by software and by an actor | Suara yang Mengubah Gambar | none | none |
| 07 | a decision: marketing one film to teenagers | Bioskop yang Penuh Seragam (keep only if R0 supports it, else a plain title) | a question about the younger siblings | none |
| 08 | an image: three people in a line, each looking at the next back | Yang Disimpan Hina (final wording after R0 settles what Hina does) | none | flowchart LR: who likes whom, only the arrows the chapter states |
| 09 | a measurement: ten centimetres next to an ordinary object | Kembali ke Lagu Pertama | a turn from the school corridor to the stage | none |
| 10 | a fact: an idol unit whose members are drawn | Panggung untuk Tokoh Gambar | an image of a singer who works alone | none |
| 11 | a line about names: mona written in lower case, as the official pages do | Lagu yang Keluar dari Ceritanya | none | none |
| 12 | a date: 31 March 2023, 15.00 | Lagu yang Diwariskan | none, final content chapter | timeline: only dates stated in chapters 1 to 12 |

## 4. Tasks

### Task R0

- [x] Research notes with 62 source rows and facts per chapter; the notes and source-table tests exit 0.

Three researchers check every core fact above and write nothing. Source order: honeyworks.jp, kadokawa.co.jp, the film and anime sites, interviews (Real Sound 2023-03, PASH! PLUS 2020-12, anan 2020-02, Wacom), trade press (ITmedia, gamebiz, Natalie, Oricon), then ja.wikipedia only as a second source, because the page read on 2026-12-24 misspells two names. The parent writes docs/code-plan/plans/research-dawnbook-honeyworks.md: items K1 to K12 with CONFIRMED, CORRECTED, HEDGE or DROP, the name table, fact owners, banned claims and the source table with exact page titles.

Already found on 2026-12-24 and to be confirmed on the primary page: the series starts with Hatsukoi no Ehon, and Kokuhaku Yokou Renshuu followed in October 2012; the rhythm game closed on 31 March 2023; Ijiwaru na Deai belongs to Shibasaki Ken; Hina keeps her feelings to herself according to ja.wikipedia, while the Apple TV synopsis says she decides to confess, so the film or its official synopsis settles chapter 08.

Banned until a source is found: a named house style for the songs, any quoted lyric, what the novels say inside a character's head, counts of viewers or streams without a date.

### Task T0

- [x] Book test written first: exit 1, 15 fail before the chapters existed; exit 0, 30 pass now, with the source variable set.

chef writes tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts on the model of tests/books/struktur-dan-desain-organisasi.test.ts: chapter count and order, byte budget, chapter metas, allowed URLs, banned phrases, the fan-work sentence, fences other than mermaid, and the 16-word shared-run detector with a positive and a negative control. It fails first because the book does not exist.

### Task C1

- [x] Scaffold, 13 SUMMARY titles, icon and release date; `check-book-structure.ts` exit 0.

nappy copies books/_template/book.toml and theme/, sets title, author, language, description and subject label, writes icon.txt and SUMMARY.md with the 13 titles, and adds one release-dates.json key.

### Task W1

- [x] Chapters 01 to 03 written, per-chapter checker exit 0 each.

Chapters 01 to 03 by the contract above.

### Task W2

- [x] Chapters 04 to 06 written, per-chapter checker exit 0 each.

Chapters 04 to 06 by the contract above.

### Task W3

- [x] Chapters 07 to 09 written, per-chapter checker exit 0 each.

Chapters 07 to 09 by the contract above.

### Task W4

- [x] Chapters 10 to 12 written, per-chapter checker exit 0 each.

Chapters 10 to 12 by the contract above.

### Task RF

- [x] Referensi with 61 entries; the test that compares it with the source table exit 1 with one entry removed, exit 0 complete.

APA entries for the sources the chapters use, linked to the exact page, plus the unofficial fan-work sentence.

### Task V1

- [x] Parent read all chapters against the notes; edits recorded in the review report.

The parent reads every chapter against the notes, sentence by sentence, and fixes hedges, names, motives, repeated shapes and stiff prose.

### Task CV

- [x] Front cover and square cover; `check:front-covers --book` and `check:covers --book` exit 0.

hoggy draws front-cover.svg with its brief, and cover.svg, by the two dispatch paragraphs of docs/rules/covers.md. Idea to start from: a microphone whose tangled cable falls into the shape of a heart, with the title words set like a sound check. At least two rounds with the preview.

### Task OC

- [x] Owner approved the front cover and the subtitle on 2026-12-24 (AskUserQuestion, Approve both).

The parent shows the preview image and the subtitle in chat and asks the owner. A change request returns to CV.

### Task V2

- [x] All V2 gates exit 0; full build in the detached worktree on the internal disk exit 0 with the book identical to commit a0204bb1 and the slug in output/manifest.json.

The run steps of the frontmatter, in order. The all-books icon and Referensi guards also run against the main checkout, which holds the premium copies.

### Task V3

- [x] Three review rounds; the last verdict, on commit 5a2a4ce7, is correct (review report).

Three staid reviewers: chapters 01 to 06, chapters 07 to 12 with Referensi, and test, covers, notes and plan. The parent triages, fixes, runs the V2 gates again and writes the review report.

### Task D1

- [x] Branch pushed, pull request #347 open with `Refs #346`.

Commit by explicit path, push, open the pull request with `Refs` to the plan issue. Merge and deploy wait for the owner's own request.

### Task S1

- [x] Debt sweep found no code debt (no `defer:` marker in the new files); ledger committed, project memory updated; closeout question asked with the pull request open.

Debt sweep, learning ledger, memory, closeout question.

## Assumptions

- The book is free; chapter 01 is the public preview.
- A chapter whose core fact cannot be sourced is narrowed or merged, and the owner hears about it before writing starts.

## Risks and rollback

- Japanese sources misread: V3 checks names and dates against the primary pages again.
- The series is still running: chapter 12 dates its last statement.
- Rollback: the work lives on the session branch. After a merge, a revert commit removes the book directory, the release-dates.json key and the built-stats change.

## Follow-up Backlog

- Deploy, D1 seed, Telegram announcement and Search Console run after the merge, only when the owner asks.

## Closeout status

- 2026-12-24: the owner answered Mark Complete at the `Close plan` gate, with pull request #347 open and not merged.
- Readiness: open step boxes 0, open NOW follow-ups 0. T0 is proven by its `skip_if`; the other 14 tasks are asserted from the evidence in their step lines, because their `skip_if` is `false`.
- Merge, deploy, D1 seed, Telegram announcement and Search Console wait for the owner's own request.
