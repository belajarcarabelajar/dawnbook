---
schema: ultra-plan/v1
plan_id: 2026-12-09-dawnbook-quiz
status: Complete
version: 1
runner_contract: true
author: "Iwan Kurniawan <iwan@belajarcarabelajar.com>"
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
    impacts: ["quiz data of the four pilot books, read by the injection - HEAVY_LOCAL=tes-satu-berkas bun test tests/books/quiz-data.test.ts"]
    files: { create: [data/quiz/human-capital-theory.json, data/quiz/fungsi-manajemen-poac.json, data/quiz/mekanisme-koping-dan-manajemen-stres.json, data/quiz/relief-karmawibhangga-dan-hukum-sebab-akibat.json, tests/books/quiz-data.test.ts], modify: [], test: [tests/books/quiz-data.test.ts] }
    idempotency_key: "T1:quiz-data"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/quiz-data.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/quiz-data.test.ts"
        expect_exit: 0
        retry: 0
  - id: T2
    depends_on: [T1]
    impacts: ["D1 table quiz_scores and the /api/quiz endpoint used by the chapter and the hub - HEAVY_LOCAL=tes-satu-berkas bun test tests/functions/api/quiz.test.ts tests/db/migrations.test.ts"]
    files: { create: [db/migrations/0008_quiz_scores.sql, functions/api/quiz.ts, tests/functions/api/quiz.test.ts], modify: [tests/db/migrations.test.ts], test: [tests/functions/api/quiz.test.ts, tests/db/migrations.test.ts] }
    idempotency_key: "T2:storage-and-api"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/functions/api/quiz.test.ts tests/db/migrations.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=tes-satu-berkas bun test tests/functions/api/quiz.test.ts tests/db/migrations.test.ts"
        expect_exit: 0
        retry: 0
  - id: T3
    depends_on: [T1]
    impacts: ["every built chapter page of the pilot books and the book root, through the post-build pass - HEAVY_LOCAL=tes-satu-berkas bun test tests/scripts/inject-quiz.test.ts"]
    files: { create: [scripts/quiz/inject-quiz.ts, tests/scripts/inject-quiz.test.ts], modify: [scripts/inject-gating.ts], test: [tests/scripts/inject-quiz.test.ts] }
    idempotency_key: "T3:inject-block"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/scripts/inject-quiz.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=tes-satu-berkas bun test tests/scripts/inject-quiz.test.ts"
        expect_exit: 0
        retry: 0
  - id: T4
    depends_on: [T1]
    impacts: ["books/shared-script.js and shared-header.css, loaded by every book page - HEAVY_LOCAL=tes-satu-berkas bun test tests/books/shared-script-quiz.test.ts tests/books/shared-script.test.ts"]
    files: { create: [tests/books/shared-script-quiz.test.ts], modify: [books/shared-script.js, books/shared-header.css], test: [tests/books/shared-script-quiz.test.ts, tests/books/shared-script.test.ts] }
    idempotency_key: "T4:chapter-ui"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/shared-script-quiz.test.ts tests/books/shared-script.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/shared-script-quiz.test.ts tests/books/shared-script.test.ts"
        expect_exit: 0
        retry: 0
  - id: T5
    depends_on: [T1]
    impacts: ["every hub page (new side-nav link) and the new /kuis page - HEAVY_LOCAL=tes-satu-berkas bun test tests/scripts/hub-inline-scripts.test.ts tests/scripts/hub-quiz-page.test.ts"]
    files: { create: [scripts/builder/hub-scripts/quiz-scores.js, tests/scripts/hub-quiz-page.test.ts], modify: [scripts/builder/template-engine.ts, i18n/id.json, i18n/en.json, tests/scripts/hub-inline-scripts.test.ts], test: [tests/scripts/hub-inline-scripts.test.ts, tests/scripts/hub-quiz-page.test.ts] }
    idempotency_key: "T5:hub-page"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/scripts/hub-inline-scripts.test.ts tests/scripts/hub-quiz-page.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=tes-satu-berkas bun test tests/scripts/hub-inline-scripts.test.ts tests/scripts/hub-quiz-page.test.ts"
        expect_exit: 0
        retry: 0
  - id: T6
    depends_on: [T2, T3, T4, T5]
    impacts: ["the built output of the pilot books and the hub, typecheck and the repository gates, then one pull request - gh pr view --json state"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T6:integrate-and-pr"
    skip_if: "false"
  - id: T7
    depends_on: [T6]
    impacts: ["production: D1 migration 0008 and the live pilot chapters - curl -s -o /dev/null -w '%{http_code}' https://dawnbook.belajarcarabelajar.com/api/quiz"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T7:deploy"
    skip_if: "[ \"$(curl -s -o /dev/null -w '%{http_code}' https://dawnbook.belajarcarabelajar.com/api/quiz)\" = 401 ]"
---
# Dawnbook: chapter quiz for four pilot books (2026-12-09)

> For agentic workers: REQUIRED EXECUTION METHOD: T2 to T5 run as parallel implementer subagents (disjoint files, test first); the parent does T1, integration, git, the PR and the deploy. Steps use checkbox syntax.

**Goal:** a multiple-choice quiz at the end of every chapter of four pilot books, graded in the browser, latest and best score saved per signed-in user and listed on a hub page `/kuis`.
**Spec:** `docs/code-plan/specs/2026-12-09-dawnbook-quiz-design.md` (Approved, `Spec` gate 2026-12-09).
**Architecture:** `data/quiz/<slug>.json` → `scripts/quiz/inject-quiz.ts` called from `inject-gating.ts` adds a quiz block to the chapter HTML → IIFE in `books/shared-script.js` renders and grades it, `POST /api/quiz` → D1 `quiz_scores` → hub `/kuis` with `hub-scripts/quiz-scores.js` reads `GET /api/quiz`.
**Tech Stack:** Bun tests, Cloudflare Pages Functions + D1, mdBook output post-processing, plain JS for book and hub scripts.
**Active Project Profile:** repository `~/Proyek/dawnbook`, base `origin/main` = `c7a45f2c`; session `quiz`, worktree `/mnt/belajarcarabelajar/wt/dawnbook-wt/quiz`. Typecheck `bun run typecheck`; one test file `HEAVY_LOCAL=tes-satu-berkas bun test <file>`; heavy gates through `ma-run -C <worktree> -- <cmd>` after a push.
**Protected Boundaries:** GEMINI.md section 5 (progress paths with `.html`, no hardcoded book maps in the backend), section 3 (static asset names), section 30 (no premium text, free books only), section 32 (no inline script on hub pages), section 19 (deploy by hand, asked separately).
**Non-Goals:** premium books, the other free books, server-side grading, leaderboards, editing questions, e2e tests.
**Reasoning Lenses:** systems (gating inheritance), security (input validation, session, rate limit), user-centered (signed-out flow, empty state), compatibility (migration is additive).

## Visual map

```mermaid
flowchart TD
    accTitle: Quiz plan tasks
    accDescr: Data first, then four independent slices in parallel, then integration and the pull request, then the deploy as the terminal task.
    T1["T1 quiz data + quote test"] --> T2["T2 D1 table + /api/quiz"]
    T1 --> T3["T3 inject quiz block"]
    T1 --> T4["T4 chapter UI"]
    T1 --> T5["T5 hub /kuis page"]
    T2 --> T6["T6 integrate, gates, PR"]
    T3 --> T6
    T4 --> T6
    T5 --> T6
    T6 -.- G1{{"Manual check + Merge"}}
    T6 --> T7["T7 deploy (terminal)"]
    T7 -.- G2{{"Deploy question"}}
```

## Contracts (shared by T2 to T5)

- **Quiz key:** the chapter's output path inside its book, `content/NN_<name>.html`.
- **Data file** `data/quiz/<slug>.json`: `{ "book": "<slug>", "chapters": { "<quiz key>": [ { "question": string, "options": [4 strings], "answer_index": 0-3, "explanation": string, "evidence_quote": string, "difficulty": string } ] } }`.
- **Quiz block** (T3 writes it, T4 reads it), inserted right before the preferred-source card at the end of `<main>`, or right before `</main>` when there is no card:
  `<section class="dawnbook-kuis" data-kuis-key="<quiz key>" data-kuis-book="<slug>" aria-label="Kuis bab"></section>` followed by `<script type="application/json" class="dawnbook-kuis-data">{"book":"<slug>","key":"<quiz key>","questions":[{"question","options","answer_index","explanation"}]}</script>`, JSON with `<` written `\u003c`. Pages: every chapter page whose key has questions, and the book root `index.html` with chapter 1's questions and key. Never `toc.html`, `404.html`, `print.html`. At most one block per page (idempotent on a second pass).
- **API** (T2 serves it, T4 and T5 call it): `GET /api/quiz[?bookSlug=<slug>]` → 200 `{ "scores": [ { "book_slug", "chapter_path", "latest_score", "best_score", "total", "updated_at" } ] }`; 401 without a session. `POST /api/quiz` JSON `{ "bookSlug", "chapterPath", "score", "total" }` → 200 `{ "latest_score", "best_score", "total" }`; 400 for: slug not `^[a-z0-9-]{1,100}$`, `chapterPath` not a string, longer than 1000, outside `/books/<slug>/` or not ending in `.html`, `total` not an integer 1 to 50, `score` not an integer 0 to `total`; 401 without a session; 415 non-JSON; 429 rate limit. `chapter_path` = `/books/<slug>/<quiz key>`.
- **Table** `quiz_scores`: `user_id TEXT NOT NULL`, `book_slug TEXT NOT NULL`, `chapter_path TEXT NOT NULL`, `latest_score INTEGER NOT NULL`, `best_score INTEGER NOT NULL`, `total INTEGER NOT NULL`, `updated_at TEXT NOT NULL DEFAULT (datetime('now'))`, `PRIMARY KEY (user_id, book_slug, chapter_path)`; `CREATE TABLE IF NOT EXISTS`.
- **Copy (Indonesian, kamu, no em dash):** button "Periksa jawaban", "Ulangi"; result "N dari M benar"; saved line "Skor terakhir N/M, terbaik B/M"; signed out "Masuk untuk menyimpan skormu" linking `/sign-in`. Hub title "Skor Kuis", empty state "Kamu belum mengerjakan kuis.".

## Acceptance

| ID | Task | Proof |
|---|---|---|
| AC-1 | T1 | quote test exit 0 on 250 questions; RED: a planted wrong quote fails it |
| AC-2 | T2 | API test exit 0 (401, 415, each 400 rule, best kept on a lower score, GET filter) |
| AC-3 | T3 | injection test exit 0 (chapter, root, none on toc/404/print, no `evidence_quote`, idempotent) |
| AC-4 | T4 | UI test exit 0 (render, grade, explanation, 401 note, saved score) and the existing shared-script test exit 0 |
| AC-5 | T5 | hub tests exit 0 (no inline script on `/kuis`, noindex, side-nav link, empty and signed-out states) |
| AC-6 | T6 | typecheck exit 0; built pilot pages carry the block; owner Manual check; PR open |
| AC-7 | T7 | live `/api/quiz` answers 401 signed out; a live pilot chapter carries the block |

- [x] AC-1
- [x] AC-2
- [x] AC-3
- [x] AC-4
- [x] AC-5
- [x] AC-6
- [x] AC-7

### Task T1: Quiz data and quote test
- [x] Step 1: convert the four batch files into `data/quiz/<slug>.json` (parent; source path to quiz key, no question text changed).
- [x] Step 2: `tests/books/quiz-data.test.ts`: keys exist as chapters, 4 options, valid `answer_index`, each `evidence_quote` found in its chapter (whitespace and Markdown emphasis normalised as in `kuis_cek.py`); run, exit 0; plant one wrong quote in a scratch copy, exit 1.

### Task T2: D1 table and /api/quiz
- [x] Step 1: write `tests/functions/api/quiz.test.ts` (pattern of `progress.test.ts`) and a `0008` case in `tests/db/migrations.test.ts`; run, exit 1.
- [x] Step 2: `db/migrations/0008_quiz_scores.sql` and `functions/api/quiz.ts`; run, exit 0. `chapterPath` is limited to one file directly under `content/` (no sub-folder, no `..`).

### Task T3: Inject the quiz block
- [x] Step 1: write `tests/scripts/inject-quiz.test.ts` against `scripts/quiz/inject-quiz.ts` exports; run, exit 1.
- [x] Step 2: implement `inject-quiz.ts` and call it from `processDirectory` in `inject-gating.ts`; run, exit 0, plus `tests/scripts/inject-gating-preferred-source.test.ts` exit 0.

### Task T4: Chapter UI
- [x] Step 1: write `tests/books/shared-script-quiz.test.ts` (harness of `shared-script.test.ts`); run, exit 1.
- [x] Step 2: IIFE in `books/shared-script.js`, styles in `books/shared-header.css` (theme variables); run both shared-script tests, exit 0.

### Task T5: Hub /kuis page
- [x] Step 1: write `tests/scripts/hub-quiz-page.test.ts` and add `/kuis` to `hub-inline-scripts.test.ts`; run, exit 1.
- [x] Step 2: page in `generateSitePages` (noindex), `hub-scripts/quiz-scores.js` in the copy loop, side-nav link, i18n strings; run, exit 0.

### Task T6: Integrate, gates, PR
- [x] Step 1: merge the four slices; typecheck and all quiz test files exit 0 (ma-run).
- [x] Step 2: build the pilot books and the hub, run the injection on that output, show a built chapter's block and the `/kuis` page HTML; Manual check; open the PR.

### Task T7: Deploy (terminal)
- [x] Step 1: after the merge and its own Deploy question: `deploy-website.sh` (applies migration 0008), `migrate-to-d1.ts`, seed PR if `db/seed.sql` changed; check the live API and one live pilot chapter.

## Backlog

| ID | Item | Class |
|---|---|---|
| B1 | roll the quiz out to more free books (data-only, quote test) | LATER |

## Manual check and review (2026-12-09)

- Build `bun run build` at `7e3a9eef` exit 0: each pilot chapter with questions and each pilot book root carries one quiz block, toc and non-pilot books none, the preferred-source card stays last, no `evidence_quote` in the HTML; `kuis.html` has `noindex`. The three Referensi chapters have no questions in the data, so no block.
- Independent review (staid): verdict correct, 0 P1, 0 P2, four P3.
- Owner Manual check: "Looks right, open PR".
- Owner follow-ups on this branch: no save on an empty check and focus moves to the result; a late initial score request no longer overwrites a fresher save; spec notes how a changed question count is handled.

## Deploy evidence (2026-12-09)

- PR #326 merged (`3494c0b8`); `deploy-website.sh` exit 0, it applied D1 migration `0008_quiz_scores.sql`; `migrate-to-d1.ts` exit 0; seed refresh PR #327 merged (`09fb3931`).
- Live: `/api/quiz` signed out answers 401; `/books/human-capital-theory/` answers 200 with one quiz block; `/kuis` answers 200.

## Closeout status

Owner answered `Close plan` with "Mark Complete" on 2026-12-09.

`bun scripts/plan-closeout.mjs --readiness docs/code-plan/plans/2026-12-09-dawnbook-quiz.md` exit 0, 2026-12-09:

```text
T1	DONE	HEAVY_LOCAL=tes-satu-berkas bun test tests/books/quiz-data.test.ts
T2	DONE	HEAVY_LOCAL=tes-satu-berkas bun test tests/functions/api/quiz.test.ts tests/db/migrations.test.ts
T3	DONE	HEAVY_LOCAL=tes-satu-berkas bun test tests/scripts/inject-quiz.test.ts
T4	DONE	HEAVY_LOCAL=tes-satu-berkas bun test tests/books/shared-script-quiz.test.ts tests/books/shared-script.test.ts
T5	DONE	HEAVY_LOCAL=tes-satu-berkas bun test tests/scripts/hub-inline-scripts.test.ts tests/scripts/hub-quiz-page.test.ts
T6	DONE-ASSERTED	false
T7	DONE	[ "$(curl -s -o /dev/null -w '%{http_code}' https://dawnbook.belajarcarabelajar.com/api/quiz)" = 401 ]
open NOW follow-ups: 0
open step boxes: 0
other open boxes: 0 (outside task sections; tick by hand with evidence, not counted)
issue sync: CURRENT (issue #325 matches the plan)
readiness: READY (1 asserted)
```

Plan cost (`bun scripts/plan-cost.mjs --plan 2026-12-09-dawnbook-quiz`):

```text
plan: 2026-12-09-dawnbook-quiz
main transcripts: 1
subagent runs: 94
usd: 141.5414 (estimate)
caveat: a session that continued the plan without running the registry claim is not counted
caveat: other work done in a claiming session, before or after the claim, is also counted
caveat: a claim behind an env prefix (VAR=x bun ...), inside bash -c or a subshell, or split by a backslash line continuation is not counted
shared: 1 (matched transcripts that also claimed another plan)
transcripts: d0a8aad4-9ddb-4dd7-ac04-40ac1dbf50a6.jsonl
```
