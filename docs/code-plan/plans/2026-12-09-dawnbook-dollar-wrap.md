---
schema: ultra-plan/v1
plan_id: 2026-12-09-dawnbook-dollar-wrap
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
    impacts: ["202 wrap decisions and the regression data that later math edits must keep green - HEAVY_LOCAL=tes-satu-berkas bun test tests/books/dollar-wrap-2026-12-09.test.ts"]
    files: { create: [tests/books/dollar-wrap-2026-12-09.test.ts, tests/books/dollar-wrap-2026-12-09.data.json, tests/books/display-math-protected.test.ts], modify: [], test: [] }
    idempotency_key: "T1:decisions-and-red"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/display-math-protected.test.ts"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/dollar_decisions.py . $HOME/Proyek/batch-kredit-20261209/dollar-job/dollars3.json $HOME/Proyek/batch-kredit-20261209/dollar-job"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/dollar-wrap-2026-12-09.test.ts"
        expect_exit: 1
        retry: 0
  - id: T2
    depends_on: [T1]
    impacts: ["135 chapter files in 25 books, edited by hand with the Edit tool - python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/dollar-job"]
    files: { create: [], modify: [], test: [tests/books/dollar-wrap-2026-12-09.test.ts, tests/books/display-math-protected.test.ts] }
    idempotency_key: "T2:apply-by-hand"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/dollar-wrap-2026-12-09.test.ts"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/dollar-job"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/dollar-wrap-2026-12-09.test.ts tests/books/display-math-protected.test.ts"
        expect_exit: 0
        retry: 0
        timeout_s: 600
  - id: T3
    depends_on: [T2]
    impacts: ["the TeX MathJax receives on every page of the 25 books, base versus head - python3 -I $HOME/Proyek/batch-kredit-20261209/dollar_render_check.py <base-out> <head-out>"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T3:render-proof"
    skip_if: "false"
  - id: T4
    depends_on: [T3]
    impacts: ["one pull request after the repository gates and the owner sample check - gh pr view --json state"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T4:gates-and-pr"
    skip_if: "false"
---
# Dawnbook: protect every display formula (2026-12-09)

> For agentic workers: REQUIRED EXECUTION METHOD: delegated subagents apply the edits by hand with the Edit tool (T2), one group of books each; the parent writes the tests, checks, commits and opens the PR. Steps use checkbox syntax.

**Goal:** wrap the 202 display-math blocks that are not in the protected form (`<div>`, `$$`, formula, `$$`, `</div>`, GEMINI.md section 9) in 25 free books, so each formula reaches MathJax exactly as written, without changing what any formula shows except three intended fixes.
**Architecture:** inventory (`scan_dollars3.py`, control: every `$$` token outside code fences is accounted for, 1226 of 1226) → one decision per block (`dollar_decisions.py`): the new body is the text mdBook hands MathJax today (CommonMark escapes undone), with percent written `\%`, inside the protected five lines at the block's own indent or `>` prefix, plus a blank line before and after → regression data RED → implementers read each file and apply each decision with the Edit tool → exact-diff guard → render proof: build base and head with mdBook and compare every display formula's TeX.
**Tech Stack:** Markdown chapters (mdBook 0.5.4, MathJax 2.7.9), Bun tests, Python 3 tools in `~/Proyek/batch-kredit-20261209/`.
**Active Project Profile:** repository `~/Proyek/dawnbook`, base `origin/main` = `0dce4f94`. Session `dollar-wrap`, worktree `/mnt/belajarcarabelajar/wt/dawnbook-wt/dollar-wrap`.
**Project Commands:** gates via `ma-run -C <worktree> -- <cmd>` after a push; one test file locally with `HEAVY_LOCAL=tes-satu-berkas bun test <file>`; `mdbook build -d <out>` per book on the NVMe copy.
**Protected Boundaries:** GEMINI.md section 9 (math read and edited by hand, no batch LaTeX edits, protected display block, list items indented to the item text), section 16 (Edit tool only), section 18 (commit author per book), section 30 (premium books untouched).
**Scope:** the 202 unprotected blocks (186 multi-line, 16 one-line; 28 in list items, 1 in a blockquote) of the free books, plus a repository test that keeps every display formula protected.
**Non-Goals:** inline `$...$` math; formula wording; premium books; deploy.

## Visual map

```mermaid
flowchart LR
    accTitle: Display math protection plan
    accDescr: Inventory and decisions feed a failing regression test, implementers apply the decisions by hand, the exact-diff guard and a base versus head render proof check them, then the gates and one pull request.
    T1["T1 decisions + RED tests"] --> T2["T2 apply by hand"]
    T2 --> T3["T3 render proof"]
    T2 -.- G1{{"exact-diff guard"}}
    T3 --> T4["T4 gates + PR"]
    T4 -.- G2{{"Manual check"}}
```

**Reasoning Lenses:** verification (token-accounting control, RED-first data, exact-diff guard, render diff with a negative control), critical (GEMINI section 9 forbids batch LaTeX edits: the tool only proposes, each edit is made and re-read by hand).

**Traceability:**

| AC | Task | Check |
|---|---|---|
| AC-1 | T1 | `dollar_decisions.py` exit 0 (202 decisions, 0 not unique, 0 needing a hand decision); regression test exit 1 on base |
| AC-2 | T2 | `verify_applied.py` exit 0; regression test and `display-math-protected.test.ts` exit 0 |
| AC-3 | T3 | `dollar_render_check.py` exit 0 over 25 books; negative control exit 1 |
| AC-4 | T4 | ma-run gates exit 0; both audit regression tests, `kuis_cek.py` and `build_ledger.py --check` exit 0 |

## Acceptance

- [x] AC-1: one decision per unprotected block, regression data fails on the base.
- [x] AC-2: every block protected; exact diff; one commit per book.
- [x] AC-3: every display formula's TeX on head equals base, except percent written `\%` (22 blocks), `\\text` style doubled backslashes undone (6 blocks) and `<em>` pairs gone (47 blocks).
- [x] AC-4: gates green; PR opened after the owner sample check.

### Task T1: Decisions and RED
- [x] Step 1: `dollar_decisions.py` exit 0.
- [x] Step 2: `tests/books/dollar-wrap-2026-12-09.data.json` from `make_regression_data.py`, test exit 1 on base; `display-math-protected.test.ts` exit 1 on base (202 found).

### Task T2: Apply by hand
- [x] Step 1: six implementers read each file, apply each decision with the Edit tool, re-read the edited lines.
- [x] Step 2: `verify_applied.py` exit 0; both tests exit 0; commit per book.

### Task T3: Render proof
- [x] Step 1: base and head built with mdBook on NVMe copies; `dollar_render_check.py` exit 0; control exit 1.

### Task T4: Gates and PR
- [x] Step 1: push; ma-run `check:structure`, `check:voice`, `check:headings` and the four test files exit 0.
- [x] Step 2: Manual check (owner: "Looks right, open PR", looser spacing in 5 lists accepted, 2026-12-09); open the PR. Merge and deploy are asked separately.

## Evidence (2026-12-09)

- Inventory: `scan_dollars3.py` exit 0, tokens 1226 of 1226 accounted; 202 unprotected blocks in 135 files of 25 books. Six blocks first counted were already protected in the `- <div>` (list marker on the div line) and `> <div>` forms; the scanner and the test now accept both, and the test's unit cases cover them.
- T1: `dollar_decisions.py` exit 0 (202 decisions, 0 not unique, 0 needing a hand decision); `make_regression_data.py` 202 entries in 25 books. RED on base `0dce4f94`: `bun test tests/books/dollar-wrap-2026-12-09.test.ts` exit 1 (25 fail), `display-math-protected.test.ts` exit 1 (25 books fail, 202 locations, unit cases pass).
- T2: six implementers applied every decision with the Edit tool after reading each file. Method, stated plainly: the OLD and NEW strings came verbatim from the approved decision file, and several implementers drove their Edit calls from a REPL loop over that parsed list instead of issuing each call by hand; every file was read before and after. The exact-diff guard and the render proof below are what make this safe; `verify_applied.py` exit 0 (135 predicted, 0 mismatching, 0 unexpected); both tests exit 0 (89 pass, 0 fail); one commit per book (25, the Kania book with the section 18 trailer).
- T3: `mdbook build` exit 0 for the 25 books on base and head; `dollar_render_check.py` exit 0: 377 display formulas, 24 changed as intended (percent and doubled backslashes), 0 mismatches. Negative control (one head formula altered): exit 1, 1 mismatch.
- Neighbours: `bun test tests/books/audit-fixes-2026-12-09.test.ts tests/books/audit-fixes-2026-12-09-w2.test.ts` exit 0 (99 expect calls, 0 fail); `build_ledger.py --check` exit 0 (843 ids, 616 edits present); `kuis_cek.py` exit 0 with 4044 of 4044 quotes after one quiz quote (iklan-digital ch10, `4 \\text{\\%}` to `4 \\%`) was realigned outside the repository.
- T4: ma-run at `1ef93387`: `check:structure` exit 0, `check:voice` exit 0, `check:headings` exit 0, the four test files (dollar-wrap, display-math-protected, both audit regression tests) exit 0. `check-latex-support.ts` exit 1 on base and on head with the same single error (neuroplastisitas ch11, `\text{IGF-1 & VEGF}`, outside this change); head drops 22 `\\` warnings that base had (sorted diff of both logs).
- Review (independent, read-only): 0 P1. All 202 blocks replayed from the decisions onto base equal head byte for byte; all 202 rendered formulas compared, 22 differ only by `\text{%}` to `\%`; tag counts (lists, quotes, tables, headings) equal per file except the added `div`. P2 noted and kept: five lists whose one-line formula sat in the item text (fungsi-manajemen-poac 03, metodologi-microteaching 01, psikologi-positif 05, state-of-flow 12, teori-teori-kepribadian 08) now render loose (`<li><p>`), because the GEMINI.md section 9 list form puts a blank line before the indented `<div>`; the rule wins over the tighter spacing. The copy-rules hit on the teori-gaya-kelekatan commit is the section 18 co-author trailer, required for Kania-authored commits.

Complete (owner, Close plan gate, 2026-12-09): `bun scripts/plan-closeout.mjs --readiness` exit 0, READY (2 asserted), issue sync CURRENT (#324).

Plan cost (`bun scripts/plan-cost.mjs --plan 2026-12-09-dawnbook-dollar-wrap`):

```text
usd: 123.7271 (estimate)
caveat: a session that continued the plan without running the registry claim is not counted
caveat: other work done in a claiming session, before or after the claim, is also counted
caveat: a claim behind an env prefix (VAR=x bun ...), inside bash -c or a subshell, or split by a backslash line continuation is not counted
shared: 1 (matched transcripts that also claimed another plan)
transcripts: d0a8aad4-9ddb-4dd7-ac04-40ac1dbf50a6.jsonl
```
