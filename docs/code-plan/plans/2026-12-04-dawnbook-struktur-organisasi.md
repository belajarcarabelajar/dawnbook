---
schema: ultra-plan/v1
plan_id: 2026-12-04-dawnbook-struktur-organisasi
status: Complete
version: 1
runner_contract: true
skill: "vivera (loaded through the Skill tool, then vivera-rules, vivera-brainstorm and vivera-plan)"
session: "dawnbook-struktur-organisasi (pr-registry branch 2026-12-04-dawnbook-struktur-organisasi/dawnbook-struktur-organisasi)"
worktree: /mnt/belajarcarabelajar/wt/dawnbook-wt/dawnbook-struktur-organisasi
author: "Iwan Kurniawan <110369962+belajarcarabelajar@users.noreply.github.com>"
coauthor_trailer: none
research_notes: docs/code-plan/plans/research-dawnbook-struktur-organisasi.md
defaults:
  retry_transient_max: 1
  step_timeout_s: 300
  on_precondition_fail: stop-task-continue-independent
  allow_loose_skip_if: []
  require_impacts: true
  allow_no_impacts: []
  retry_if: any
  require_traceability: true
tasks:
  - id: R0
    depends_on: []
    impacts: ["chapter facts read by C2-C14 and the book test - rg -l research-dawnbook-struktur-organisasi docs/code-plan/plans tests/books"]
    files: { create: [docs/code-plan/plans/research-dawnbook-struktur-organisasi.md], modify: [], test: [] }
    idempotency_key: "R0:research-notes"
    skip_if: "false"
    verify_exit: 0
  - id: T0
    depends_on: [R0]
    impacts: ["new book test reads the research notes source table and the owner's private notes - bun test tests/books/struktur-dan-desain-organisasi.test.ts"]
    files: { create: [tests/books/struktur-dan-desain-organisasi.test.ts], modify: [], test: [] }
    idempotency_key: "T0:book-test"
    skip_if: "HEAVY_LOCAL=book-test timeout 120 bun test tests/books/struktur-dan-desain-organisasi.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=book-test-red timeout 120 bun test tests/books/struktur-dan-desain-organisasi.test.ts"
        expect_exit: 1
        retry: 0
      - cmd: "HEAVY_LOCAL=typecheck bun run typecheck"
        expect_exit: 0
        retry: 0
  - id: C1
    depends_on: [R0]
    impacts: ["hub manifest and card (title, icon, chapter count, release timestamp) - bun run build", "D1 books row and subject label after deploy - bun run scripts/migrate-to-d1.ts", "release-dates.json read by the hub build - rg -n release-dates scripts/build.ts", "icon uniqueness guard over every book - bun test tests/books/icon-unique.test.ts"]
    files: { create: [books/struktur-dan-desain-organisasi/book.toml, books/struktur-dan-desain-organisasi/icon.txt, books/struktur-dan-desain-organisasi/src/SUMMARY.md], modify: [release-dates.json], test: [] }
    idempotency_key: "C1:scaffold"
    skip_if: "false"
    verify_exit: 0
  - id: C2
    depends_on: [C1]
    impacts: ["SUMMARY link target and public preview chapter 01 - bun run build"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/01_struktur-organisasi-dan-desainnya.md], modify: [], test: [] }
    idempotency_key: "C2:ch01"
    skip_if: "false"
    verify_exit: 0
  - id: C3
    depends_on: [C1]
    impacts: ["SUMMARY link target - bun run build"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/02_enam-elemen-desain-organisasi.md], modify: [], test: [] }
    idempotency_key: "C3:ch02"
    skip_if: "false"
    verify_exit: 0
  - id: C4
    depends_on: [C1]
    impacts: ["SUMMARY link target - bun run build"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/03_model-mekanistik-dan-organik.md], modify: [], test: [] }
    idempotency_key: "C4:ch03"
    skip_if: "false"
    verify_exit: 0
  - id: C5
    depends_on: [C1]
    impacts: ["SUMMARY link target and the diagram cache of the book - bun run check:diagrams --book struktur-dan-desain-organisasi"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/04_struktur-fungsional.md], modify: [], test: [] }
    idempotency_key: "C5:ch04"
    skip_if: "false"
    verify_exit: 0
  - id: C6
    depends_on: [C1]
    impacts: ["SUMMARY link target - bun run build"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/05_struktur-divisional.md], modify: [], test: [] }
    idempotency_key: "C6:ch05"
    skip_if: "false"
    verify_exit: 0
  - id: C7
    depends_on: [C1]
    impacts: ["SUMMARY link target and the diagram cache of the book - bun run check:diagrams --book struktur-dan-desain-organisasi"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/06_struktur-matriks-dan-pelaporan-ganda.md], modify: [], test: [] }
    idempotency_key: "C7:ch06"
    skip_if: "false"
    verify_exit: 0
  - id: C8
    depends_on: [C1]
    impacts: ["SUMMARY link target and the diagram cache of the book - bun run check:diagrams --book struktur-dan-desain-organisasi"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/07_struktur-tim-dan-jaringan.md], modify: [], test: [] }
    idempotency_key: "C8:ch07"
    skip_if: "false"
    verify_exit: 0
  - id: C9
    depends_on: [C1]
    impacts: ["SUMMARY link target - bun run build"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/08_faktor-kontinjensi-dalam-desain-organisasi.md], modify: [], test: [] }
    idempotency_key: "C9:ch08"
    skip_if: "false"
    verify_exit: 0
  - id: C10
    depends_on: [C1]
    impacts: ["SUMMARY link target - bun run build"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/09_dampak-struktur-pada-perilaku-karyawan.md], modify: [], test: [] }
    idempotency_key: "C10:ch09"
    skip_if: "false"
    verify_exit: 0
  - id: C11
    depends_on: [C1]
    impacts: ["SUMMARY link target - bun run build"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/10_mengukur-efektivitas-struktur.md], modify: [], test: [] }
    idempotency_key: "C11:ch10"
    skip_if: "false"
    verify_exit: 0
  - id: C12
    depends_on: [C1]
    impacts: ["SUMMARY link target - bun run build"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/11_memilih-model-struktur-yang-tepat.md], modify: [], test: [] }
    idempotency_key: "C12:ch11"
    skip_if: "false"
    verify_exit: 0
  - id: C13
    depends_on: [C1]
    impacts: ["SUMMARY link target and the diagram cache of the book - bun run check:diagrams --book struktur-dan-desain-organisasi"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/12_mengelola-transisi-antarstruktur.md], modify: [], test: [] }
    idempotency_key: "C13:ch12"
    skip_if: "false"
    verify_exit: 0
  - id: C14
    depends_on: [C1]
    impacts: ["SUMMARY link target and every outbound reference link - bun test tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts"]
    files: { create: [books/struktur-dan-desain-organisasi/src/content/13_referensi.md], modify: [], test: [] }
    idempotency_key: "C14:ch13"
    skip_if: "false"
    verify_exit: 0
  - id: CV
    depends_on: [C1]
    impacts: ["share cards for every page of the book and the cover gate - bun run check:covers --book struktur-dan-desain-organisasi", "og:image of every page - bun run build"]
    files: { create: [books/struktur-dan-desain-organisasi/cover.svg], modify: [], test: [] }
    idempotency_key: "CV:cover"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=check-covers bun run check:covers --book struktur-dan-desain-organisasi"
        expect_exit: 0
        retry: 0
  - id: V1
    depends_on: [T0, C2, C3, C4, C5, C6, C7, C8, C9, C10, C11, C12, C13, C14, CV]
    impacts: ["every chapter of the new book - parent line-by-line read plus scans for em dash, emoji, Anda, colon headings, contrast framing, opener length, runs shared with the owner's notes, URLs outside the source table, protected math blocks"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "V1:parent-audit"
    skip_if: "false"
    verify_exit: 0
  - id: V2
    depends_on: [V1]
    impacts: ["build and deploy gate for all books - bun run build", "heading, voice, diagram and cover gates for all books - bun run check:headings", "strict typecheck over tests - bun run typecheck", "functions/lib/built-stats.ts regenerated by the build - git diff --stat functions/lib/built-stats.ts"]
    files: { create: [], modify: [functions/lib/built-stats.ts], test: [tests/books/struktur-dan-desain-organisasi.test.ts] }
    idempotency_key: "V2:gates"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=writes-svg-cache bun run diagrams:render --book struktur-dan-desain-organisasi"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=new-book-tests timeout 120 bun test tests/books/struktur-dan-desain-organisasi.test.ts tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts tests/books/known-misattributions.test.ts tests/books/icon-unique.test.ts"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts struktur-dan-desain-organisasi"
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
      - cmd: "HEAVY_LOCAL=check-diagrams bun run check:diagrams"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-covers bun run check:covers --book struktur-dan-desain-organisasi"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=typecheck bun run typecheck"
        expect_exit: 0
        retry: 0
      - cmd: "(git worktree remove --force /home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build || true) && git worktree add --detach /home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build HEAD"
        expect_exit: 0
        retry: 0
      - cmd: "rsync -a --delete books/struktur-dan-desain-organisasi/ /home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build/books/struktur-dan-desain-organisasi/"
        expect_exit: 0
        retry: 0
      - cmd: "cp release-dates.json /home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build/release-dates.json"
        expect_exit: 0
        retry: 0
      - cmd: "ln -sfn /home/belajarcarabelajar/Proyek/dawnbook/node_modules /home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build/node_modules"
        expect_exit: 0
        retry: 0
      - cmd: "cd /home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build && HEAVY_LOCAL=full-build-nvme bun run build"
        expect_exit: 0
        retry: 0
        timeout_s: 900
      - cmd: "cp /home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build/functions/lib/built-stats.ts functions/lib/built-stats.ts"
        expect_exit: 0
        retry: 0
      - cmd: "git worktree remove --force /home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build"
        expect_exit: 0
        retry: 0
  - id: V3
    depends_on: [V2]
    impacts: ["review report artifact - docs/code-plan/artifacts/2026-12-04-dawnbook-struktur-organisasi-review-report.md"]
    files: { create: [docs/code-plan/artifacts/2026-12-04-dawnbook-struktur-organisasi-review-report.md], modify: [], test: [] }
    idempotency_key: "V3:review"
    skip_if: "false"
    verify_exit: 0
  - id: D1
    depends_on: [V3]
    impacts: ["merge order in pr.registry.json - bun ~/vivera/scripts/pr-registry.mjs order"]
    files: { create: [docs/code-plan/artifacts/2026-12-04-dawnbook-struktur-organisasi-pr-body.md], modify: [], test: [] }
    idempotency_key: "D1:pull-request"
    skip_if: "false"
    verify_exit: 0
  - id: S1
    depends_on: [D1]
    impacts: ["learning ledger and project memory - docs/code-plan/artifacts/2026-12-04-dawnbook-struktur-organisasi-learning-ledger.md"]
    files: { create: [docs/code-plan/artifacts/2026-12-04-dawnbook-struktur-organisasi-learning-ledger.md], modify: [], test: [] }
    idempotency_key: "S1:debt-sweep"
    skip_if: "false"
    verify_exit: 0
---

# Plan: Dawnbook book Struktur dan Desain Organisasi by Iwan Kurniawan

Status: Complete
Session: dawnbook-struktur-organisasi
Branch: 2026-12-04-dawnbook-struktur-organisasi/dawnbook-struktur-organisasi
Worktree: /mnt/belajarcarabelajar/wt/dawnbook-wt/dawnbook-struktur-organisasi
Skill: vivera (Skill tool), with vivera-rules, vivera-brainstorm and vivera-plan loaded before their phases.
Author: Iwan Kurniawan with the GitHub noreply address, no co-author trailer (GEMINI.md section 18; the owner named Iwan Kurniawan in the request).
Classification: Architectural (stated to the owner at the start; doubt goes to the heavier path). The design is held in sections 1 to 3 of this file, as in the two earlier new-book plans, and approved together with the plan at Gate 2.
Source: a local Markdown export of 12 course modules from the owner's personal Learn Earth archive (path only in the `DAWNBOOK_SDO_SOURCE` environment variable, never in the repository). The archive's own workflow note says it is for personal use and must not be committed to a public repository, so the book is a new essay grounded in web-verified sources; the notes and this plan share no 16-word run with it.

## Checklist

- [x] Claim: session slot claimed and worktree created. Evidence: `bun ~/vivera/scripts/pr-registry.mjs claim --plan 2026-12-04-dawnbook-struktur-organisasi --session dawnbook-struktur-organisasi --repo /home/belajarcarabelajar/Proyek/dawnbook --worktree` exit 0 (after `git worktree prune` and `git fetch origin main`); worktree at origin/main ce2c1d1d; node_modules linked by wt-new.
- [x] Intent (Gate 1): AskUserQuestion 2026-12-04: Chapters = 12 real topics + Referensi; Diagrams = where the text supports them; Formulas = keep the KPI formulas as protected math, drop the Python pseudo-code; Intent = Approve and continue.
- [x] Plan (Gate 2): this file validates (`Validation: OK`), published at Draft, owner approves. Evidence: `bun ~/vivera/scripts/ultra-plan-runner.mjs <plan>` exit 0, `Validation: OK`, 22 tasks; `plan-sync.mjs --project dawnbook` publish exit 0, issue-sync exit 0 (issue #299); AskUserQuestion 2026-12-04: Plan = Approve and execute.
- [x] Research (R0): every claim the chapters may keep is checked with TinyFish and written to the research notes with a section 9 source table. Evidence: 3 researcher reports (aqua 40, timid 50, aqua 52 tool uses as reported by the harness, over the 30-call brief); docs/code-plan/plans/research-dawnbook-struktur-organisasi.md with items K1-K12, fact ownership, 8 banned claims and a 36-row source table of fetched pages only (snippet-only items marked HEDGE or DROP); parent restored 5 URLs to their exact fetched form after a copy slip; shared 16-word runs with the owner notes: 0 in the notes, 0 in the plan (parent scan).
- [x] Test RED (T0): book test written before any chapter; fails because the book is absent. Evidence: chef wrote tests/books/struktur-dan-desain-organisasi.test.ts (417 lines, ASCII-only, 24 tests: 14 book cases, 10 detector controls); `HEAVY_LOCAL=book-test-red timeout 120 bun test <test>` exit 1, 11 pass, 3 skip, 10 fail, every fail a missing book file; with DAWNBOOK_SDO_SOURCE set, `-t shared` exit 1 with only the chapter case failing (notes and plan clean); `HEAVY_LOCAL=typecheck bun run typecheck` exit 0 (chef report). The structure case also caught the 157-character description over the 155 root-meta cut; the parent shortened it to 144 characters.
- [x] Scaffold (C1): book.toml, icon.txt, theme/, src/SUMMARY.md (13 entries), release-dates.json key. Evidence: nappy report plus parent check: book.toml differs from the template only in language, title, description (144 chars after the T0 finding) and subject_label Manajemen; `diff -r` theme exit 0; SUMMARY.md 13 entries in plan order; icon.txt bytes f0 9f 8f 97 ef b8 8f 0a; `git diff release-dates.json` adds one key (1796376024951) plus a comma; src/content empty. C14 (Referensi) is dispatched after C2-C13 land so it lists the sources the chapters actually cite (still depends only on C1 in the DAG).
- [x] Author (C2-C14): 13 chapter files, one subagent each, inside the byte budget; book test RED to GREEN. Evidence: 12 chapters 6004 to 6973 B, 13_referensi.md 6230 B with 31 linked entries (nappy); `DAWNBOOK_SDO_SOURCE=<notes> HEAVY_LOCAL=book-test timeout 120 bun test tests/books/struktur-dan-desain-organisasi.test.ts` exit 0, 24 pass, 0 fail; `bun test tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts` exit 0, 4 pass (nappy report).
- [x] Cover (CV): cover.svg passes `check:covers`, preview cards read by the parent. Evidence: cover.svg 2867 B (crane lowering a block onto a tiered stack; saffron, charcoal, coral, cobalt, cream); `HEAVY_LOCAL=check-covers bun run check:covers --book struktur-dan-desain-organisasi` exit 0, 0 violations (hoggy report); parent Read index.png and the ch08 card (longest title, four lines): on topic, nothing clipped, no text-like marks.
- [x] Audit (V1): parent line-by-line read of every chapter plus scans. Evidence: parent read chapters 01-12 and Referensi in full (backups in ~/.cache/tmp/dawnbook-struktur-organisasi/pre-v1/); fixed two first-person lines ("pembacaan saya" ch05, "Menurut pandangan saya" ch06) to "penulis"; `diagrams:render --book <slug> --prune` exit 0 (1 orphan pruned, 4 cached); `check:voice` exit 0; book test with DAWNBOOK_SDO_SOURCE exit 0; `check-book-structure.ts <slug>` exit 0 (13 chapters, 0 problems); `check-heading-colons.ts` exit 0; `check-repeated-headings.ts` exit 0; `check:diagrams --book <slug>` exit 0; `check:covers --book <slug>` exit 0. Logs: ~/.cache/tmp/dawnbook-struktur-organisasi/v1/.
- [x] Gates (V2): every run[] step exit 0, SEO validation passed in the NVMe build. Evidence (logs ~/.cache/tmp/dawnbook-struktur-organisasi/v1/): diagrams:render exit 0; five focused test files exit 0, 28 pass, 3 skip (shared-run cases without DAWNBOOK_SDO_SOURCE; with it, exit 0 in V1), 0 fail; check-book-structure exit 0; check:headings exit 0; check-repeated-headings exit 0; check:voice exit 0; check:diagrams (all books) exit 0; check:covers exit 0; typecheck exit 0; NVMe worktree at HEAD plus rsync of the book and release-dates.json, `DAWNBOOK_PREMIUM_DIR=~/Proyek/dawnbook-premium HEAVY_LOCAL=full-build-nvme bun run build` exit 0, "SEO Validation passed! All rules (R1-R7) satisfied.", indexing check passed, slug in output/manifest.json, 14 page metas uncut; built-stats.ts copied back (2 lines changed); build worktree removed exit 0.
- [x] Review (V3): independent reviewers, findings resolved, report saved. Evidence: three staid reviewers (facts ch01-06, facts ch07-13, voice and rules); 0 blockers; every should item resolved or accepted with a reason in docs/code-plan/artifacts/2026-12-04-dawnbook-struktur-organisasi-review-report.md (Lewin terms corrected in ch12 and K12-1, MHI and SCMP sources added, hedges and author labels, section 21 and 29 reshapes by nappy and hoggy); after fixes: focused tests exit 0 (31 pass), check-book-structure, check:headings, check-repeated-headings, check:voice, check:diagrams, check:covers, typecheck exit 0, NVMe build exit 0 with SEO validation passed.
- [x] Deliver (D1): commit by explicit paths, PR opened through pr-registry with `Refs #<issue>`. Evidence: commits 98a9a459 and fcf21fb4 as Iwan Kurniawan (noreply), no trailer, staged by explicit path (main checkout GEMINI.md untouched); `bun ~/vivera/scripts/check-copy-rules.mjs --diff origin/main` exit 0 after the plan emoji was named (first run exit 1, 3 emoji in the plan); `pr-registry state verified` exit 0; push exit 0; `pr-registry open` exit 0, PR #300 with `Refs #299`.
- [x] Sweep (S1): debt sweep, learning ledger, graphify sync, closeout decision. Evidence: see ## Closeout status (2 follow-ups done, keep-open decision, graphify sync deferred to the main checkout after merge).

## Active Project Profile

Snapshot taken 2026-12-04 at origin/main ce2c1d1d.

- Repository root: /home/belajarcarabelajar/Proyek/dawnbook (public). Session worktree on the external disk (ext4 image). Runtime Bun 1.4.5, mdBook v0.5.4 in ~/.cargo/bin.
- Target scope: new directory `books/struktur-dan-desain-organisasi/`, one `release-dates.json` entry, one book test, the research notes and session artifacts, and `functions/lib/built-stats.ts` regenerated by the build.
- Book layout (as in books/etimologi-dan-derivasi-anthropos): book.toml (template copy with title, authors, language, description, subject_label), icon.txt, theme/ copied from the template, src/SUMMARY.md, src/content/NN_kebab.md, cover.svg, diagrams/ cache when a chapter has a Mermaid block.
- Subject label `Manajemen` exists in data/subject-labels.json (also used by fungsi-manajemen-poac). Icon U+1F3D7 (building construction) is used by no other book (checked over every books/*/icon.txt in the main checkout, premium copies included).
- Heavy work runs on this PC with a `HEAVY_LOCAL=<reason>` prefix, one job at a time (AGENTS.md A47). The full build runs in a detached NVMe worktree (/home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build), never on the external disk (GEMINI.md section 19, AGENTS.md A44).
- Gates: check-book-structure, check:headings, check-repeated-headings, check:voice, diagrams:render then check:diagrams, check:covers, typecheck, build. Copy rules: `bun ~/vivera/scripts/check-copy-rules.mjs --diff origin/main` (AGENTS.md A27).
- Protected boundaries: no edits to other books, books/_template/, CSS, scripts or functions; the main checkout's uncommitted GEMINI.md edit belongs to another session and is never staged; GitHub Actions stay off; no deploy, D1 seed or Telegram announcement inside this plan.

## 1. Intent and Scope

- Goal: a 13-page Dawnbook book (12 content chapters + Referensi) by Iwan Kurniawan on organizational structure and design, built from the 12 topics the owner's notes actually cover, every claim verified on the web, the voice cooked (GEMINI.md section 29).
- Slug `struktur-dan-desain-organisasi`. Title `Struktur dan Desain Organisasi`. Subject label `Manajemen`. Icon U+1F3D7 (building construction) (icon.txt only). Language `id`. Free book.
- Description (144 characters, shortened from the 157-character draft because the structure gate cuts the root meta at 155): "Panduan memahami struktur fungsional, divisional, matriks, tim, dan jaringan, serta cara memilih dan mengubah desain organisasi sesuai strategi."
- Owner decisions (AskUserQuestion, 2026-12-04): chapters follow the real content of the 12 modules (the notes' module titles do not match their bodies; culture and remote work, which only appear as titles, are not written) plus Referensi; Mermaid diagrams only where the text states the structure or process; the KPI formulas of module 10 stay as protected display math (GEMINI.md section 9), the Python pseudo-code is dropped and its logic told in prose.
- Improvements over the notes, applied in every chapter: "kamu" instead of "Anda" (133 in the notes); no emoji, em dash, colon heading or reveal colon; no "bukan X, tetapi Y" framing; no stock scaffolds ("Real-World Application", "Aplikasi Dunia Nyata", "Think about this", "Refleksi", "Pelajaran Penting", "Analogi" labels repeated per chapter); invented named cases ("Maju Jaya", "Ritel X", "Dompet Digital", "Tech-StartUp", "Pabrik Semen Nasional") become at most one unnamed, announced example per chapter (section 21); company claims (Google, Toyota, GoTo, Apple, McDonald's, IDEO, Spotify, Boeing 787) kept only where R0 verifies them, otherwise dropped; factual errors fixed silently.
- Non-goals: no edits to any other book, template, CSS or script; no chapter on culture or remote work; no deploy, D1 seed or announcement without a separate owner decision after merge.
- Acceptance criteria:
  - [x] AC-1: 13 entries in SUMMARY.md equal 13 files in src/content; each chapter's first heading equals its SUMMARY title. Check: `HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts struktur-dan-desain-organisasi` exit 0. Evidence: `check-book-structure.ts struktur-dan-desain-organisasi` exit 0, 13 chapters, 0 problems (final text).
  - [x] AC-2: 0 em dash, 0 emoji outside icon.txt, 0 "Anda", 0 colon headings, no heading repeated across chapters, every chapter meta 110 to 155 characters, 0 contrast-framing hits, 0 code fences other than mermaid; math only in chapter 10, as protected display blocks. Check: the book test, `check:headings`, `check:voice`. Evidence: book test exit 0 (31 pass in the focused set), `check:headings` exit 0, `check:voice` exit 0; built page metas 120 to 151 characters, none cut.
  - [x] AC-3: no chapter, the research notes or this plan shares 16 or more consecutive words with the owner's notes, and no dropped or corrected claim reappears. Check: book test shared-run and banned-phrase cases (skipped with a warning when `DAWNBOOK_SDO_SOURCE` is unset). Evidence: book test with DAWNBOOK_SDO_SOURCE set exit 0 (shared-run and banned-phrase cases ran, 0 fail).
  - [x] AC-4: every URL in the book appears in research notes section 9, every Referensi entry is a markdown link, no archive.org/details link. Check: book test allowlist case, `tests/books/referensi-links.test.ts`, `tests/books/referensi-presence.test.ts`. Evidence: book test allowlist case, `referensi-links.test.ts` and `referensi-presence.test.ts` exit 0 (with `--timeout 60000` on the HDD worktree); Referensi 33 linked entries, no archive.org.
  - [x] AC-5: cover passes `check:covers --book struktur-dan-desain-organisasi`; the NVMe `bun run build` exit 0 with SEO validation passed and the slug in output/manifest.json; `check:diagrams` exit 0. Evidence: `check:covers --book <slug>` exit 0; NVMe `bun run build` exit 0, SEO validation passed, slug in output/manifest.json; `check:diagrams` exit 0.

**Traceability:**

| AC | Task | Check | Evidence |
|---|---|---|---|
| AC-1 | C1, C2, C14, V2 | `HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts struktur-dan-desain-organisasi` | exit 0, 13 chapters, 0 problems |
| AC-2 | T0, V1, V2 | `HEAVY_LOCAL=new-book-tests timeout 120 bun test tests/books/struktur-dan-desain-organisasi.test.ts` | exit 0 plus check:headings and check:voice exit 0 |
| AC-3 | T0, V1 | `HEAVY_LOCAL=new-book-tests timeout 120 bun test tests/books/struktur-dan-desain-organisasi.test.ts` | shared-run cases run (not skipped) and pass |
| AC-4 | C14, V2 | `HEAVY_LOCAL=new-book-tests timeout 120 bun test tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts` | exit 0 |
| AC-5 | CV, V2 | `cd /home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build && HEAVY_LOCAL=full-build-nvme bun run build` | exit 0, SEO validation passed, slug in output/manifest.json |

## 2. Visual Implementation Map

```mermaid
flowchart TD
    accTitle: Book authoring plan for Struktur dan Desain Organisasi
    accDescr: Research notes feed the book test and the scaffold; the scaffold feeds thirteen parallel chapter tasks and the cover, which converge on the parent audit, the gates, an independent review, the pull request and the debt sweep.
    R0["R0: research notes"] --> T0["T0: book test (RED first)"]
    R0 --> C1["C1: scaffold"]
    C1 --> C2["C2: ch01"]
    C1 --> C3["C3: ch02"]
    C1 --> C4["C4: ch03"]
    C1 --> C5["C5: ch04"]
    C1 --> C6["C6: ch05"]
    C1 --> C7["C7: ch06"]
    C1 --> C8["C8: ch07"]
    C1 --> C9["C9: ch08"]
    C1 --> C10["C10: ch09"]
    C1 --> C11["C11: ch10"]
    C1 --> C12["C12: ch11"]
    C1 --> C13["C13: ch12"]
    C1 --> C14["C14: ch13 Referensi"]
    C1 --> CV["CV: cover"]
    T0 --> V1["V1: parent audit"]
    C2 --> V1
    C3 --> V1
    C4 --> V1
    C5 --> V1
    C6 --> V1
    C7 --> V1
    C8 --> V1
    C9 --> V1
    C10 --> V1
    C11 --> V1
    C12 --> V1
    C13 --> V1
    C14 --> V1
    CV --> V1
    V1 --> V2["V2: gates and NVMe build"]
    V2 --> V3["V3: independent review"]
    V3 --> D1["D1: pull request"]
    D1 --> S1["S1: debt sweep and closeout"]
    S1 --> DONE(["Verify tail: closeout decision"])
```

Gate 2 sits before R0 in time: no task starts before the owner approves this plan.

## 2b. Affected Surfaces

| Task | Surface it can break | Evidence command |
|---|---|---|
| C1 | Hub card and manifest.json | `bun run build`, then `jq` on output/manifest.json |
| C1 | D1 books row and subject label after deploy | `bun run scripts/migrate-to-d1.ts` (post-merge, owner-gated) |
| C1 | Icon uniqueness guard over every book | `bun test tests/books/icon-unique.test.ts` |
| C2-C14 | mdBook build, SEO meta extraction, heading, voice and diagram gates shared by all books | `bun run build`, `check:headings`, `check:voice`, `check:diagrams` |
| C11 | MathJax rendering of the KPI formulas | protected display blocks per GEMINI.md section 9; V1 reads the built page |
| C14 | Repository-wide Referensi guards | `bun test tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts` |
| CV | Share cards of every page of this book | `check:covers --book struktur-dan-desain-organisasi`, `og:preview struktur-dan-desain-organisasi` |
| V2 | Build gate for every book; built-stats.ts counts | `bun run build` exit code, `git diff --stat functions/lib/built-stats.ts` |

## 3. Batch Manifest

Each chunk has one owner and writes one file (C1 writes its scaffold set). Subagents write only inside the worktree, write .md files with a Bash heredoc or python (the Write hook refuses them), and never run git or gh. Chapter paths are under books/struktur-dan-desain-organisasi/src/content/. The parent renders the Mermaid cache after the chapters land. "Module" = the module of the owner's private notes, sent to the writer as a line range in the dispatch prompt only; "K<n>-*" = verified items for chapter n in the research notes.

| Chunk | Owner | Target file | Chapter title (= SUMMARY entry) | Notes | Web items | Budget | Verification |
|---|---|---|---|---|---|---|---|
| T0 | chef | tests/books/struktur-dan-desain-organisasi.test.ts | (book test) | n/a | section 9 | n/a | `bun test <file>` exit 1 for the right reason |
| C1 | nappy | book.toml, icon.txt, theme/, src/SUMMARY.md, release-dates.json | (scaffold) | n/a | n/a | n/a | `diff` against template, `git diff release-dates.json` |
| C2 | chef | 01_struktur-organisasi-dan-desainnya.md | Struktur Organisasi dan Desainnya | module 1 | K1-* | 6-8.5 KB | `wc -c`, parent read |
| C3 | nappy | 02_enam-elemen-desain-organisasi.md | Enam Elemen Desain Organisasi | module 2 | K2-* | 6-8.5 KB | `wc -c`, parent read |
| C4 | hoggy | 03_model-mekanistik-dan-organik.md | Model Mekanistik dan Organik | module 3 | K3-* | 6-8.5 KB | `wc -c`, parent read |
| C5 | chef | 04_struktur-fungsional.md | Struktur Fungsional | module 4 | K4-* | 6-8.5 KB | `wc -c`, parent read |
| C6 | nappy | 05_struktur-divisional.md | Struktur Divisional | module 5 | K5-* | 6-8.5 KB | `wc -c`, parent read |
| C7 | hoggy | 06_struktur-matriks-dan-pelaporan-ganda.md | Struktur Matriks dan Pelaporan Ganda | module 6 | K6-* | 6-8.5 KB | `wc -c`, parent read |
| C8 | chef | 07_struktur-tim-dan-jaringan.md | Struktur Tim dan Jaringan | module 7 | K7-* | 6-8.5 KB | `wc -c`, parent read |
| C9 | nappy | 08_faktor-kontinjensi-dalam-desain-organisasi.md | Faktor Kontinjensi dalam Desain Organisasi | module 8 | K8-* | 6-8.5 KB | `wc -c`, parent read |
| C10 | hoggy | 09_dampak-struktur-pada-perilaku-karyawan.md | Dampak Struktur pada Perilaku Karyawan | module 9 | K9-* | 6-8.5 KB | `wc -c`, parent read |
| C11 | chef | 10_mengukur-efektivitas-struktur.md | Mengukur Efektivitas Struktur | module 10 | K10-* | 6-8.5 KB | `wc -c`, parent read |
| C12 | nappy | 11_memilih-model-struktur-yang-tepat.md | Memilih Model Struktur yang Tepat | module 11 | K11-* | 6-8.5 KB | `wc -c`, parent read |
| C13 | hoggy | 12_mengelola-transisi-antarstruktur.md | Mengelola Transisi Antarstruktur | module 12 | K12-* | 6-8.5 KB | `wc -c`, parent read |
| C14 | nappy | 13_referensi.md | Referensi | n/a | section 9 rows used by the chapters | 3-12 KB | `wc -c`, parent read |
| CV | hoggy | cover.svg | (cover) | n/a | book.toml, SUMMARY.md | under 40 KB | `check:covers --book struktur-dan-desain-organisasi`, `og:preview struktur-dan-desain-organisasi` |

Fan-out: R0 = 3 read-only researchers (aqua, timid, aqua; 30 tool calls each, report by then) on modules 1-4, 5-8 and 9-12. T0 and C1 run as one batch of 2. C2-C14 and CV run as one batch of 14 after C1 is integrated. On a 429 session limit, dispatch stops and the rest is finished inline or after the reset (AGENTS.md A16).

Fact ownership: a fact shared by two chapters (for example rentang kendali in chapters 2, 9 and 10, or the contingency factors in chapters 3 and 8) is told once in its owner chapter (research notes section 7); other chapters refer back with "di bab N".

Per-chunk contract (sent in full in each dispatch prompt): worktree path, one target file, chapter title, the notes line range and the K items to use, assigned opener device, closing section title, bridge form and optional diagram from the table below, one owner chapter per fact, names and titles exactly as the research notes give them (nothing from memory), no causal links, generalisations or superlatives the notes do not support, facts corrected by R0 stated directly with no trace of the old error, DROP items left out, at most one invented example per chapter (announced with "Sebagai contoh", "Misalnya" or "Contohnya", varied across chapters, inside one section, no named person or company, addressed to kamu or unnamed), the voice paragraph of GEMINI.md section 29 verbatim, byte budget with a mandatory `wc -c` self-trim (3-attempt cap, section 20), the house rules (kamu not Anda, 0 emoji, 0 em dash, no colon in any heading or bold sub-title, scaffold-label and connector caps of section 24, first sentence 110 to 155 characters), no code fences other than mermaid, no `$` except chapter 10 whose KPI formulas follow the protected display block rule of section 9 (`<div>`, `$$`, formula, `$$`, `</div>` with no blank line inside, multi-letter names in `\text{...}`, percent as `\%`), the Mermaid contract paragraph of section 25 for chapters with a diagram, the cover contract paragraph of section 27 for CV, the Referensi rules for C14 (each entry names the chapter it supports, deep links or DOIs only, no archive.org/details, titles exactly as the source table records them), no git, no files outside the target.

### Opener, closer, bridge and diagram assignments (GEMINI.md sections 21, 24 and 25)

No chapter opens with an invented scenario (section 21). The one optional invented example per chapter is announced with the assigned phrase: ch01 none, ch02 Sebagai contoh, ch03 none, ch04 none, ch05 Misalnya, ch06 Contohnya, ch07 none, ch08 none, ch09 Sebagai contoh, ch10 Misalnya, ch11 Contohnya, ch12 none ("none" = no invented example).

| Ch | Opener device | Closing section title | Bridge to the next chapter | Optional diagram |
|---|---|---|---|---|
| 01 | question: how thousands of people in one company know whom to ask | Intisari | a question about the building blocks | none |
| 02 | data point: a verified figure or dated claim on specialization (only as R0 verified it) | Ringkasan | an image of two opposite organizations | none |
| 03 | contrast image: a machine and a living organism | Benang Merah | a turn toward the first concrete structure | none |
| 04 | data point: Apple in 1997, one functional organization and one profit-and-loss statement (K4-5) | Poin Penting | a question about growth beyond one product | flowchart TD: a functional org chart (top manager to function heads), only units the chapter names |
| 05 | paradox: units that compete with their own company | Inti Pembahasan | an image of one employee with two bosses | none |
| 06 | question: what happens when two managers ask for the same hour | Yang Perlu Kamu Ingat | none, a closing image of a project team breaking up | flowchart LR: dual reporting, a project member linked to a functional and a project manager |
| 07 | analogy: a jazz band against a classical orchestra | Kesimpulan Bab | a question: which of these fits a given company | flowchart LR hub-and-spoke: a core firm and its outside partners, only roles the chapter names |
| 08 | historical opener: "structure follows strategy" as R0 dates and attributes it | Poin Kunci | a turn from the organization to the people inside it | none |
| 09 | question built on Lewin's B = f(P, E): what part of how you work comes from you, and what from the place (K9-1) | Recap | a question: how do you know the structure works | none |
| 10 | number: a metric defined in the chapter (revenue per employee) | Gagasan Utama | a turn toward choosing | none (protected math blocks for the KPI formulas instead) |
| 11 | analogy: choosing a vehicle for a journey | Catatan Akhir Bab | an image of a company mid-move | none |
| 12 | historical opener: Kurt Lewin and his three-stage model, as R0 verifies | Penutup | none (final content chapter) | stateDiagram-v2: unfreezing, changing, refreezing |
| 13 | short orientation sentence | (no closer) | none | none |

## 4. Tasks

### Task R0

Three read-only researchers verify every factual claim in the owner's notes with TinyFish `search` then `fetch_content`: definitions and the six elements (Robbins and Judge style textbook sources or university pages), Burns and Stalker on mechanistic and organic forms, Chandler on structure and strategy, Lawrence and Lorsch and the contingency factors, Woodward on technology, matrix and network forms, person-organization fit, revenue per employee and the vitality index, Lewin's three-stage model, and each company example. The parent writes docs/code-plan/plans/research-dawnbook-struktur-organisasi.md: method, items K1-K12 per chapter in paraphrase with status CONFIRMED, CORRECTED, HEDGE or DROP, the claims that must not reappear (section 8), fact ownership (section 7) and the source table (section 9, one row per fetched page with its exact title). The notes copy no 16-word run from the owner's notes and never name the notes' origin.

### Task T0

chef writes tests/books/struktur-dan-desain-organisasi.test.ts before any chapter exists, modelled on tests/books/etimologi-dan-derivasi-anthropos.test.ts and reusing `checkBookStructure`, `extractUrls`, `extractLinkTargets`, `contentFiles`, `sourceTableSection`, `sourceTableUrls`, `extractLeadText`, `formatSerpDescription`. Cases: 13 chapters with Referensi last and no structural problems; byte budget per chapter (5.5 to 9 KB, Referensi 3 to 12 KB); chapter metas 110 to 155 characters computed as the build does, with a positive and a negative control; every URL in the book from the source table; banned scaffolds, the invented case names and the section 8 phrases in no chapter; no fence other than mermaid; `$` only in chapter 10, and every `$$` there inside a `<div>` block with no blank line; no 16-word run shared with the owner's notes in any chapter, the research notes or this plan (path only from `DAWNBOOK_SDO_SOURCE`, skipped with a printed warning when unset), with a 16-word positive and a 15-word negative control; at most 2 headings per book starting with a scaffold label. The file stays ASCII (em dash built with `String.fromCharCode`).
Seams (vivera-tdd): `checkBookStructure(bookDir)` catches SUMMARY/disk/title drift but not voice; `extractLeadText` + `formatSerpDescription` catch meta length as the build computes it but not meaning; `sourceTableUrls` catches links outside the verified table but not a wrong fact behind an allowed link; the test's own shared-run detector catches copied runs of 16+ words but not close paraphrase (V1 and V3 read for that).
- [x] Step 1: write the test (chef).
- [x] Step 2: `HEAVY_LOCAL=book-test-red timeout 120 bun test tests/books/struktur-dan-desain-organisasi.test.ts` exit 1 because the book is absent; book-independent cases pass.
- [x] Step 3: `HEAVY_LOCAL=typecheck bun run typecheck` exit 0.

### Task C1

nappy creates books/struktur-dan-desain-organisasi/: book.toml as a copy of books/_template/book.toml with `title = "Struktur dan Desain Organisasi"`, `authors = ["Iwan Kurniawan"]`, `language = "id"`, the description above and `subject_label = "Manajemen"`; icon.txt with U+1F3D7 (building construction); theme/ copied from the template; src/SUMMARY.md with the 13 titles of the manifest in order; one key `"struktur-dan-desain-organisasi"` added at the end of release-dates.json with the current epoch milliseconds; src/content/ empty. Evidence: `diff books/_template/book.toml`, `diff -r` of theme/, `git diff release-dates.json`.

### Task C2

Writes books/struktur-dan-desain-organisasi/src/content/01_struktur-organisasi-dan-desainnya.md, titled `## Struktur Organisasi dan Desainnya`, from module 1 of the owner's notes and the verified items K1-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C3

Writes books/struktur-dan-desain-organisasi/src/content/02_enam-elemen-desain-organisasi.md, titled `## Enam Elemen Desain Organisasi`, from module 2 of the owner's notes and the verified items K2-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C4

Writes books/struktur-dan-desain-organisasi/src/content/03_model-mekanistik-dan-organik.md, titled `## Model Mekanistik dan Organik`, from module 3 of the owner's notes and the verified items K3-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C5

Writes books/struktur-dan-desain-organisasi/src/content/04_struktur-fungsional.md, titled `## Struktur Fungsional`, from module 4 of the owner's notes and the verified items K4-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C6

Writes books/struktur-dan-desain-organisasi/src/content/05_struktur-divisional.md, titled `## Struktur Divisional`, from module 5 of the owner's notes and the verified items K5-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C7

Writes books/struktur-dan-desain-organisasi/src/content/06_struktur-matriks-dan-pelaporan-ganda.md, titled `## Struktur Matriks dan Pelaporan Ganda`, from module 6 of the owner's notes and the verified items K6-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C8

Writes books/struktur-dan-desain-organisasi/src/content/07_struktur-tim-dan-jaringan.md, titled `## Struktur Tim dan Jaringan`, from module 7 of the owner's notes and the verified items K7-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C9

Writes books/struktur-dan-desain-organisasi/src/content/08_faktor-kontinjensi-dalam-desain-organisasi.md, titled `## Faktor Kontinjensi dalam Desain Organisasi`, from module 8 of the owner's notes and the verified items K8-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C10

Writes books/struktur-dan-desain-organisasi/src/content/09_dampak-struktur-pada-perilaku-karyawan.md, titled `## Dampak Struktur pada Perilaku Karyawan`, from module 9 of the owner's notes and the verified items K9-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C11

Writes books/struktur-dan-desain-organisasi/src/content/10_mengukur-efektivitas-struktur.md, titled `## Mengukur Efektivitas Struktur`, from module 10 of the owner's notes and the verified items K10-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C12

Writes books/struktur-dan-desain-organisasi/src/content/11_memilih-model-struktur-yang-tepat.md, titled `## Memilih Model Struktur yang Tepat`, from module 11 of the owner's notes and the verified items K11-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C13

Writes books/struktur-dan-desain-organisasi/src/content/12_mengelola-transisi-antarstruktur.md, titled `## Mengelola Transisi Antarstruktur`, from module 12 of the owner's notes and the verified items K12-* of the research notes, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the writer's self-check output, the parent read in V1.

### Task C14

Writes books/struktur-dan-desain-organisasi/src/content/13_referensi.md, titled `## Referensi`, from research notes section 9 and the K items each chapter uses, by the per-chunk contract above. Evidence: `wc -c` inside the budget, the referensi guards, the parent read in V1.

### Task CV

hoggy writes books/struktur-dan-desain-organisasi/cover.svg by the GEMINI.md section 27 contract after SUMMARY.md is final. Step: `HEAVY_LOCAL=check-covers bun run check:covers --book struktur-dan-desain-organisasi` exit 0, then `HEAVY_LOCAL=read-preview bun run og:preview struktur-dan-desain-organisasi` and the parent reads index.png and the longest-title card.

### Task V1

The parent reads every chapter end to end against the research notes (pre-edit copies saved to ~/.cache/tmp/dawnbook-struktur-organisasi/pre-v1/), checks hedges, names, the one example per chapter, recap bullets and first sentences, then fixes defects with targeted edits. Scans: em dash, emoji, "Anda", colon headings, contrast framing, duplicate headings across chapters, opener length, `$` outside chapter 10, non-mermaid fences.

### Task V2

Every run[] step in the frontmatter, in order: diagrams render, the focused tests, structure, headings, repeated headings, voice, diagrams, covers, typecheck, then the full build in a detached NVMe worktree (/home/belajarcarabelajar/.cache/tmp/dawnbook-struktur-organisasi-build) that receives the book directory and release-dates.json by copy and links the main checkout's node_modules; the regenerated functions/lib/built-stats.ts is copied back and the NVMe worktree is removed. Each step records its exit code. Before the PR, the all-books guards (icon-unique, referensi) also run against the main checkout's books, which hold the premium copies (memory: new-book-authoring-traps rule 16).

### Task V3

Three staid reviewers in parallel (ch01-06; ch07-12 with Referensi; test, scaffold, cover, diagrams, math, notes and plan), each against the research notes. The parent triages each finding with a reason, dispatches fixers on disjoint chapter groups with pre-edit copies, diffs every changed sentence, re-runs the V2 gates and writes docs/code-plan/artifacts/2026-12-04-dawnbook-struktur-organisasi-review-report.md.

### Task D1

The parent commits as Iwan Kurniawan with the noreply address and no trailer, staging every path by name and comparing `git show --name-only HEAD` with the staged list (AGENTS.md A34); runs the attribution scan on the message; `pr-registry state dawnbook-struktur-organisasi verified`; pushes the branch and opens the PR with `pr-registry open` and docs/code-plan/artifacts/2026-12-04-dawnbook-struktur-organisasi-pr-body.md, which says `Refs #<plan issue>`. Merge and deploy are separate owner decisions.

### Task S1

Session-close debt sweep (vivera-sweep): debts found during the session, learning ledger docs/code-plan/artifacts/2026-12-04-dawnbook-struktur-organisasi-learning-ledger.md, KEEP rules to project memory, follow-ups and Close plan through one question-tool call, closeout readiness, plan ticks with `plan-mark-done.mjs`, third sync, `graphify update .` then `bun run graphify:sync`.

## Assumptions

- The book is free (not in data/premium-books.json); chapter 1 is the public preview.
- The release timestamp pinned in release-dates.json is the time C1 runs.
- Company examples are kept only as R0 verifies them; an unverifiable example is dropped, never replaced by one from memory.
- Learn Earth's personal-use note is honoured by publishing no text from the archive: the book is a new essay on verified sources, and the shared-run guard proves the distance.

## Risks and rollback

- Risk: a researcher misses a wrong claim in the notes. Mitigation: V1 reads every sentence against the research notes; V3 reviewers check facts independently; claims without a source row are dropped.
- Risk: the KPI math renders wrong (mdBook backslash stripping, MathJax). Mitigation: protected display blocks only; V1 reads the built chapter 10 page.
- Risk: the build on the external disk times out. Mitigation: V2 builds on the NVMe.
- Risk: a 14-agent wave hits the session limit. Mitigation: AGENTS.md A16.
- Rollback: the work lives on the session branch only; `git worktree remove` and deleting the branch undo it. After merge, a revert commit removes the book directory, the release-dates.json key and the built-stats change.

## Follow-up Backlog

- Deploy, D1 seed (`bun run scripts/migrate-to-d1.ts`), Telegram announcement and GSC resubmission run after merge, each only when the owner asks (GEMINI.md sections 19, 28, 11).


## Closeout status

- 2026-12-04, `bun ~/vivera/scripts/plan-closeout.mjs --readiness <plan>`: NEEDS-HUMAN. All task step boxes are ticked, but every task's skip_if is the `false` sentinel or empty. Issue #299 is CURRENT.
- Owner decision (Close plan gate): keep it open.
- What remains: the merge of PR #300, the production deploy (`scripts/deploy-website.sh`, then `scripts/migrate-to-d1.ts`), and the Telegram announcement from the deploy script.
- Reopen trigger: after the deploy, check the live page `/books/struktur-dan-desain-organisasi/`, then ask Close plan again.
- `plan-close-loop.mjs --keep-open` could not record this yet. It reads the main checkout, which does not have this plan until the merge, so run it after the merge.
- Graphify: the graph lives in the main checkout (`graphify-out/` is gitignored, and this worktree has none). Run `graphify update .` and then `bun ~/vivera/scripts/graphify-sync.mjs --root "$(pwd)"` in the main checkout after the merge.
- Follow-ups selected in the sweep, both done on this branch:
  - The archive.org case in `tests/books/referensi-links.test.ts` now has a 30 s timeout. It measured 8.5 s and failed at the 5 s default on the HDD worktree.
  - Remaining nits polished: one figure cut from the 787 paragraph in chapter 7, and chapter 10's measure names labelled as the author's terms.
  - Checks after the follow-ups: `referensi-links.test.ts` exit 0 (2 pass), the book test exit 0, check-voice exit 0, check-book-structure exit 0, typecheck exit 0.
- Learning: memory `hdd-worktree-tool-hangs` records that Edit and Write calls hang on wt/, that a python replace script followed by a re-read works, that tests need `--timeout`, and that PIPESTATUS is passed through literally in a REPL `$` template.
- 2026-12-09: closed on the owner's word (GitHub issue audit session, AskUserQuestion "Close plans"). PR #300 merged; live `/books/struktur-dan-desain-organisasi/` answers 200 with the title "Struktur Organisasi dan Desainnya - Struktur dan Desain Organisasi" (curl, 2026-12-09).
