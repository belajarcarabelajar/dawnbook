---
schema: ultra-plan/v1
plan_id: 2026-12-09-dawnbook-audit-w1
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
    impacts: ["the 180 wave-1 decision lines that every later task reads - python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w1"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T1:wave1-decisions-valid"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09.test.ts"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w1"
        expect_exit: 0
        retry: 0
  - id: T2
    depends_on: [T1]
    impacts: ["the adapt, math-touching, list-indent and heading decisions a reviewer may turn into reject or backlog - python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w1"]
    files: { create: ["/home/belajarcarabelajar/Proyek/batch-kredit-20261209/triase-w1/review.md"], modify: [], test: [] }
    idempotency_key: "T2:independent-review"
    skip_if: "false"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w1"
        expect_exit: 0
        retry: 0
  - id: T3
    depends_on: [T2]
    impacts: ["a new data-driven book test that later content edits must keep green - HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09.test.ts"]
    files: { create: [tests/books/audit-fixes-2026-12-09.test.ts, tests/books/audit-fixes-2026-12-09.data.json, "/home/belajarcarabelajar/Proyek/batch-kredit-20261209/make_regression_data.py"], modify: [], test: [] }
    idempotency_key: "T3:regression-test-red"
    skip_if: "git merge-base --is-ancestor ce649efda59e8b415b05d490918272325938b641 origin/main"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09.test.ts"
        expect_exit: 1
        retry: 0
  - id: T4
    depends_on: [T3]
    impacts: ["the chapter files of 37 books in the session worktree - python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/triase-w1"]
    files: { create: ["/home/belajarcarabelajar/Proyek/batch-kredit-20261209/verify_applied.py"], modify: [], test: [tests/books/audit-fixes-2026-12-09.test.ts] }
    idempotency_key: "T4:apply-and-exact-diff"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09.test.ts"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/triase-w1"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09.test.ts"
        expect_exit: 0
        retry: 0
        timeout_s: 600
  - id: T5
    depends_on: [T4]
    impacts: ["the branch history: one commit per book with the author from its book.toml - git log --format=%an origin/main..HEAD"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T5:commit-per-book"
    skip_if: "git merge-base --is-ancestor ce649efda59e8b415b05d490918272325938b641 origin/main"
    verify_exit: 0
    run:
      - cmd: "git diff --quiet HEAD -- books tests"
        expect_exit: 0
        retry: 0
  - id: T6
    depends_on: [T5]
    impacts: ["the public ledger of all 843 findings and the repository gates on the final tree - python3 -I $HOME/Proyek/batch-kredit-20261209/build_ledger.py --check docs/audits/2026-12-09-batch-audit"]
    files: { create: [docs/audits/2026-12-09-batch-audit/ledger.jsonl, docs/audits/2026-12-09-batch-audit/LEDGER.md, "/home/belajarcarabelajar/Proyek/batch-kredit-20261209/build_ledger.py"], modify: [], test: [] }
    idempotency_key: "T6:ledger-and-gates"
    skip_if: "python3 -I $HOME/Proyek/batch-kredit-20261209/build_ledger.py --check docs/audits/2026-12-09-batch-audit"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/build_ledger.py --check docs/audits/2026-12-09-batch-audit"
        expect_exit: 0
        retry: 0
      - cmd: "ma-run -C /mnt/belajarcarabelajar/wt/dawnbook-wt/audit-w1 -- bun run check:structure"
        expect_exit: 0
        retry: 1
        timeout_s: 1800
      - cmd: "ma-run -C /mnt/belajarcarabelajar/wt/dawnbook-wt/audit-w1 -- bun run check:voice"
        expect_exit: 0
        retry: 1
        timeout_s: 1800
      - cmd: "ma-run -C /mnt/belajarcarabelajar/wt/dawnbook-wt/audit-w1 -- bun run check:headings"
        expect_exit: 0
        retry: 1
        timeout_s: 1800
      - cmd: "ma-run -C /mnt/belajarcarabelajar/wt/dawnbook-wt/audit-w1 -- bun test tests/books/audit-fixes-2026-12-09.test.ts tests/books/audit-fixes-2026-10-24.test.ts"
        expect_exit: 0
        retry: 1
        timeout_s: 1800
  - id: T7
    depends_on: [T6]
    impacts: ["none: owner reads before/after pairs, no file changes unless a note loops back to T4 - git diff --stat origin/main HEAD"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T7:owner-sample-check"
    skip_if: "false"
  - id: T8
    depends_on: [T7]
    impacts: ["one pull request on GitHub for the session branch - gh pr view 2026-12-09-dawnbook-audit-w1/audit-w1 --json state"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T8:pull-request"
    skip_if: "[ \"$(gh pr view 313 --repo belajarcarabelajar/dawnbook --json state --jq .state)\" = MERGED ]"
---
# Dawnbook audit fixes, wave 1 (batch audit 2026-12-09)

> For agentic workers: REQUIRED EXECUTION METHOD: delegated task execution for T2 and T4, inline for the rest. Steps use checkbox syntax.

**Goal:** apply the trustworthy wave-1 fixes (format, grammar, spelling) of the 2026-12-09 batch audit to 37 books, with one recorded outcome for each of the 843 verified findings.
**Architecture:** the pipeline of spec `docs/code-plan/specs/2026-10-25-dawnbook-audit-fixes-design.md` (triage, validator, independent review, apply with the Edit tool, exact-diff guard, ledger, regression test), rebuilt because the October tools lived in a scratch folder that was swept. Triage of wave 1 ran on the Batch API (owner approved the spend on 2026-12-09): 143 chapters, 180 findings, 84 apply, 15 adapt, 24 reject, 57 backlog, 150 edits, validator exit 0.
**Tech Stack:** Markdown chapters (mdBook), Bun tests, Python 3 tools outside the repository in `~/Proyek/batch-kredit-20261209/` (not scratch).
**Active Project Profile:** repository `~/Proyek/dawnbook`, session worktree `/mnt/belajarcarabelajar/wt/dawnbook-wt/audit-w1` on branch `2026-12-09-dawnbook-audit-w1/audit-w1`, base `origin/main` = `a3bb214a` (2026-12-08). Gates: `check:structure`, `check:voice`, `check:headings` (package.json), book tests under `tests/books/` (`bun:test`).
**Project Commands:** heavy commands through `ma-run -C /mnt/belajarcarabelajar/wt/dawnbook-wt/audit-w1 -- <cmd>` after the branch is pushed (A47); one test file locally with `HEAVY_LOCAL=tes-satu-berkas bun test <file>`.
**Protected Boundaries:** GEMINI.md section 16 (no batch scripts on book content: edits use the Edit tool), section 18 (commit author from `book.toml`; Kania Salsabila's books carry the `Co-authored-by: Iwan Kurniawan` trailer the section requires), section 29 (scaffold caps), the `voice-ok` markers, `<div>` display-math wrappers.
**Spec:** `docs/code-plan/specs/2026-10-25-dawnbook-audit-fixes-design.md`, with two owner decisions of 2026-12-09: word-only fixes inside `\text{}` and code comments are allowed when flagged for review; triage of wave 1 by the Batch API.
**Scope:** the 180 wave-1 findings (format, tata_bahasa, salah_ketik outside Referensi); the ledger of all 843 findings.
**Non-Goals:** wave 2 (504 fakta and logika findings in prose, which need an opened source or softening), the 145 findings in Referensi, formulas or code beyond word-only fixes, merge, deploy, D1 seed, Search Console.

## Visual map

```mermaid
flowchart LR
    accTitle: Wave-1 audit fix plan
    accDescr: Decisions are validated and reviewed, a regression test is written red, the edits are applied and checked against the prediction, committed per book, logged in the ledger with the gates run, checked by the owner, then delivered as one pull request.
    T1["T1 validate decisions"] --> T2["T2 independent review"]
    T2 --> T3["T3 regression test RED"]
    T3 --> T4["T4 apply + exact diff"]
    T4 --> T5["T5 commit per book"]
    T5 --> T6["T6 ledger + gates"]
    T6 --> T7["T7 owner sample check"]
    T7 --> T8["T8 pull request"]
    T7 -.- G{{"Manual check gate"}}
    T8 --> V(["Verify: gates exit 0, PR open"])
```

**Reasoning Lenses:** investigative (each decision is a claim until the validator and reviewer pass it), critical (a third same-model pass is not review: the reviewer is a separate agent on old and new pairs, plus the owner sample), verification (exact-diff guard, RED-first regression test, gate exit codes).

**Acceptance Criteria:**
- [x] AC-1: every wave-1 decision passes the validator (old text unique, no em dash, no "Anda", no emoji, no new namun/melainkan, URLs and HTML comments unchanged, math and code unchanged unless flagged). Evidence: `validate_triage.py` exit 0 (final run after the a1209-0606 override).
- [x] AC-2: every flagged decision (adapt, math or code, list indentation, heading) has a reviewer verdict, and each P1 or P2 problem is fixed or the decision becomes reject or backlog. Evidence: `triase-w1/review.md` 0 P1; the P2 a1209-0486 moved to backlog.
- [x] AC-3: the regression test fails on the base tree and passes after the edits. Evidence: test exit 1 on base (37 fail), exit 0 after edits; at `99cc5bc8` via ma-run exit 0.
- [x] AC-4: the worktree equals the prediction (base plus the approved edits) and no other file changed. Evidence: `verify_applied.py` exit 0 (78 predicted, 0 mismatching, 0 unexpected).
- [x] AC-5: one commit per book, author from book.toml. Evidence: 37 book commits from `commit_per_book.py` (exit 0) plus two follow-up commits (elastisitas `e43bbc6e`, resiliensi `c249705c`), authors per book.toml; Kania commits carry the section 18 trailer.
- [x] AC-6: the ledger has one line per finding (843) and LEDGER.md lists counts and the backlog; structure, voice, headings and both audit tests exit 0 via ma-run. Evidence: `build_ledger.py --check` exit 0 (843 ids); at `99cc5bc8` via ma-run voice, structure, headings, audit tests each exit 0.
- [x] AC-7: the owner has seen 15 before and after pairs and answered the Manual check gate. Evidence: Manual check gate answered "Looks right, open PR" (2026-12-09).
- [x] AC-8: one pull request is open and recorded in the PR registry. Evidence: PR #313, registry state open.

**Traceability:**

| AC | Task | Check | Evidence |
|---|---|---|---|
| AC-1 | T1 | `validate_triage.py` | exit 0, 180 decisions |
| AC-2 | T2 | `review.md` plus `validate_triage.py` | verdict per flagged decision, exit 0 |
| AC-3 | T3, T4 | `bun test tests/books/audit-fixes-2026-12-09.test.ts` | exit 1 in T3, exit 0 in T4 |
| AC-4 | T4 | `verify_applied.py` | exit 0, 0 mismatching, 0 unexpected |
| AC-5 | T5 | `git log --format=%an origin/main..HEAD` | one commit per changed book |
| AC-6 | T6 | `build_ledger.py --check` and the four ma-run gates | exit 0 each |
| AC-7 | T7 | Manual check gate answer | recorded below |
| AC-8 | T8 | `gh pr view` | PR number in the registry |

**Assumptions & Open Questions:** the batch triage cannot open sources, so wave 1 holds no fact edits (owner-approved scope). The validator compares against `origin/main` at `a3bb214a`; if main moves in a touched chapter before T4, the affected decisions are re-validated.
**Dependencies & Impact:** `db/seed.sql` embeds chapter text and stays stale until a deploy seeds it (as in October). Book tests that quote an edited sentence are listed by T6's gates.
**Risks & Rollback:** a wrong edit in a public book; mitigations are the reviewer, the owner sample and the exact-diff guard. Nothing merges without the owner; the branch can be deleted.
**Security & Compatibility:** the ledger stores finding ids, files, categories, outcomes and short reasons; no credentials or personal data.
**Operations & Rollout:** none until the owner merges; deploy and seed are asked separately.
**CI/Review Gate:** repository CI on the PR; reviewer agent in T2.
**Documentation:** LEDGER.md; this plan.
**Definition of Done:** AC-1 to AC-8 with exit codes recorded in the checklist.
**Plan Status & Version:** Approved (Plan gate: Approve and execute, 2026-12-09), version 1.
**Reproducibility:** batch inputs `triase-w1/requests.jsonl`, outputs `results.jsonl`, decisions `decisions.jsonl` in `~/Proyek/batch-kredit-20261209/`.
**Test Reliability:** the regression test reads files only; deterministic.
**Privacy & Data Governance:** no personal data in findings.
**Dependencies & Supply Chain:** no new packages.
**UX States:** N/A (content fixes).
**Persistent State & Artifact Storage:** N/A.
**Entity & Sourcing Verification:** no external facts are added in wave 1.
**Verification:** the run[] commands above, each exit code written into the checklist.

## Global Constraints

- Edits use the Edit tool only (GEMINI.md section 16); the simulation and the guard may read and copy files.
- Reader is "kamu"; no em dash; no emoji; no new fact, number or name; no stronger claim.
- Math and code unchanged except flagged word-only fixes inside `\text{}` or code comments.

## Checklist

- [x] T1: decisions valid. Evidence: `validate_triage.py` exit 0, 180 decisions; control with a planted unflagged math change exit 1.
- [x] T2: review done, P1 and P2 resolved. Evidence: reviewer report `triase-w1/review.md` (47 flagged: 43 OK, 0 P1, 1 P2, 3 P3); a1209-0486 (P2, heading re-parenting) and a1209-0196 (P3, inside a mermaid fence) turned into backlog via `overrides.jsonl`; `validate_triage.py` exit 0 (83 apply, 14 adapt, 24 reject, 59 backlog).
- [x] T3: regression test RED on the base tree. Evidence: `make_regression_data.py` exit 0 (145 entries, 37 books, 0 skipped); `bun test tests/books/audit-fixes-2026-12-09.test.ts` exit 1 (0 pass, 37 fail) before the edits; committed `be124962`.
- [x] T4: edits applied, exact-diff guard and test green. Evidence: 8 implementer subagents (disjoint book groups, Edit tool only); `verify_applied.py` exit 0 (78 files predicted, 0 mismatching, 0 unexpected); `bun test tests/books/audit-fixes-2026-12-09.test.ts` exit 0 (37 pass, 0 fail).
- [x] T5: one commit per book. Evidence: `commit_per_book.py` exit 0, 37 book commits (30 Iwan Kurniawan, 7 Kania Salsabila with the section 18 trailer); `git diff --quiet HEAD -- books tests` exit 0.
- [x] T6: ledger and gates. Evidence: `build_ledger.py --check` exit 0 (843 ids, 145 edits present); at `5a7fdcfd` via ma-run: `check:structure` exit 0, `check:voice` exit 0, `check:headings` exit 0, the two audit tests exit 0. The first `check:voice` run (at `68a94be4`) exited 1 on one chapter (a1209-0163 added "tetap" past the crutch-word cap); fixed by adapting the edit to "masih" (`e43bbc6e`).
- [x] T7: owner sample check. Evidence: 15 before/after pairs (`triase-w1/sampel-T7.md`) shown in chat; Manual check gate answered "Looks right, open PR" on 2026-12-09.
- [x] T8: pull request open. Evidence: PR #313 opened via `pr-registry open` (exit 0), registry state open; merge and deploy not requested. Post-open checks: mdBook render of 7 chapters base vs head (each `mdbook build` exit 0, fixes render as intended); resiliensi 01 formula got its `<div>` wrapper (`c249705c`); copy-rules exit 1 only on the section 18 Kania trailers; 0 older tests quote an edited string; at `99cc5bc8` via ma-run `check:voice`, `check:structure`, `check:headings`, the two audit tests each exit 0.

## Tasks

### Task T1: Validate the wave-1 decisions
Already run once on 2026-12-09: `validate_triage.py` exit 0, 180 decisions; a planted unflagged math change made it exit 1 (control). Re-run before T2.
- [x] Step 1: Run | cmd: `python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w1` | expect: exit 0 | retry: 0 | on_fail: fix the decision lines, rerun

### Task T2: Independent review of flagged decisions
A reviewer agent (not the triage model) reads every adapt decision, every edit that touches math or code, every list-indentation fix and every heading edit as an old and new pair in its chapter context, and writes `triase-w1/review.md` with P1 (wrong or breaks a rule), P2 (worse than needed) and P3 (taste) per id. The parent fixes each P1 and P2 in `decisions.jsonl` (edit the line, or turn it into reject or backlog) and reruns the validator.
- [x] Step 1: Dispatch the reviewer with the flagged ids and chapter paths; read the report
- [x] Step 2: Patch the decisions; run | cmd: `python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w1` | expect: exit 0 | retry: 0 | on_fail: fix and rerun
- [x] Step 3: Evidence: reviewer report `triase-w1/review.md` (47 flagged: 43 OK, 0 P1, 1 P2, 3 P3); a1209-0486 (P2) and a1209-0196 (P3) turned into backlog via `overrides.jsonl`; `validate_triage.py` exit 0.

### Task T3: Regression test, RED
`make_regression_data.py` writes `tests/books/audit-fixes-2026-12-09.data.json` from the reviewed apply and adapt edits, in the 2026-10-24 format (`o`: removed text that must not return, when `old` is not inside `new`; `n`: fixed text that must be present otherwise). The test file copies the shape of `tests/books/audit-fixes-2026-10-24.test.ts`.
- [x] Step 1: Write the data generator and the test
- [x] Step 2: Run | cmd: `HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09.test.ts` | expect: exit 1 (one failure per touched book) | retry: 0 | on_fail: a pass here means the data is wrong; fix it
- [x] Step 3: Parent commits the test and data by path

### Task T4: Apply with the Edit tool, then the exact-diff guard
Fan-out: four implementer subagents, each owning a disjoint set of about nine books, apply that set's apply and adapt edits with the Edit tool in the session worktree, in file order, and nothing else; no git writes. `verify_applied.py` rebuilds the prediction (base file plus edits) for every touched chapter, compares it byte for byte with the worktree, and lists any other changed file under `books/`.
- [x] Step 1: Write `verify_applied.py`; run it before the edits | expect: exit 1 (mismatch in every touched file)
- [x] Step 2: Dispatch the four implementers; gather their reports
- [x] Step 3: Run | cmd: `python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/triase-w1` | expect: exit 0 | retry: 0 | on_fail: fix the deviating file with the Edit tool, rerun
- [x] Step 4: Run | cmd: `HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09.test.ts` | expect: exit 0 | retry: 0 | on_fail: back to Step 3

### Task T5: One commit per book
Author from each book's `book.toml`; message `content(books): apply the 2026-12-09 audit fixes to <slug>`. Stage `books/<slug>/src` by path; check `git show --name-only HEAD` after each commit (A34).
- [x] Step 1: Commit per book
- [x] Step 2: Run | cmd: `git diff --quiet HEAD -- books tests` | expect: exit 0 | retry: 0 | on_fail: commit what is left

### Task T6: Ledger and gates
`build_ledger.py` writes `docs/audits/2026-12-09-batch-audit/ledger.jsonl` (843 lines: wave-1 outcome from the decisions; `wave2` for the 504 fakta and logika findings in prose; `backlog` for Referensi, math and code outside the word-only rule, and `ragu`; `reject` for the 38 the second opinion found invalid) and `LEDGER.md` (counts, backlog list). `--check` verifies 843 unique ids and that every applied edit's `new` text is in its chapter. Push the branch, then run the gates through ma-run.
- [x] Step 1: Write the ledger tool; run `--check` | expect: exit 0
- [x] Step 2: Push the session branch with an explicit refspec
- [x] Step 3: Run the four ma-run gates in parallel | expect: exit 0 each | retry: 1 | on_fail: fix the cause in the affected chapter or test, recommit, rerun

### Task T7: Owner sample check
Show 15 before and after pairs (all categories, including the flagged math or code ones) and the gate exit codes in chat, then ask the `Manual check` gate. A note that something is wrong loops back to T4 for that book.
- [x] Step 1: Evidence: 15 before/after pairs (`triase-w1/sampel-T7.md`) shown in chat; the owner answered "Looks right, open PR" via AskUserQuestion (Manual check gate) on 2026-12-09.

### Task T8: Pull request
`bun ~/vivera/scripts/pr-registry.mjs open audit-w1 --title "content(books): apply the 2026-12-09 audit fixes, wave 1" --body-file <body>`; the body lists counts, the gate exit codes and the wave-2 backlog. Merge, deploy and seed are asked separately.

## Backlog (LATER)

- Wave 2: 504 fakta and logika findings in prose (each needs an opened source, or the claim is softened or moved to backlog), as its own plan.
- 57 wave-1 backlog decisions and 145 findings in Referensi, math or code, listed in LEDGER.md for the owner.

## Manual check

Manual check gate, 2026-12-09: owner approved the 15-pair sample ("Looks right, open PR"). The reviewer's shorter wording for a1209-0372 was offered and not taken.

## Closeout status

Kept open (owner, Close plan gate, 2026-12-09). Readiness: `bun scripts/plan-closeout.mjs --readiness` exit 3, NEEDS-HUMAN: T2, T7, T8 have `skip_if: false` (reviewer report, Manual check answer, PR); 0 open boxes. Sweep follow-ups done on this branch: validator voice-cap check (planted a1209-0163 "tetap" fixture exit 1, real run exit 0), five test anchors widened to 15+ chars (`5df7c3ef`), 11 one-line display formulas in 6 files wrapped as protected blocks (`ba09e271`..`b497e099`); at `b497e099` via ma-run voice, structure, headings, audit tests each exit 0. Remaining: merge of PR #313 (asked separately). Reopen the question after PR #313 merges.

2026-12-09: skip_if checks rewritten to post-merge proofs (owner approved); readiness re-measured on main 0dce4f94.

Complete (owner, Close plan gate, 2026-12-09): `bun scripts/plan-closeout.mjs --readiness` exit 0, READY (2 asserted), measured on origin/main 0dce4f94 after the skip_if rewrite; issue sync CURRENT.

Plan cost (`bun scripts/plan-cost.mjs --plan 2026-12-09-dawnbook-audit-w1`):

```text
caveat: other work done in a claiming session, before or after the claim, is also counted
caveat: a claim behind an env prefix (VAR=x bun ...), inside bash -c or a subshell, or split by a backslash line continuation is not counted
shared: 1 (matched transcripts that also claimed another plan)
transcripts: d0a8aad4-9ddb-4dd7-ac04-40ac1dbf50a6.jsonl
```
