---
schema: ultra-plan/v1
plan_id: 2026-12-09-dawnbook-audit-backlog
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
    impacts: ["the 59 wave-1 backlog decisions, re-decided from the owner's picks of 2026-12-09 - python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-backlog"]
    files: { create: ["/home/belajarcarabelajar/Proyek/batch-kredit-20261209/triase-backlog/results.jsonl"], modify: [], test: [] }
    idempotency_key: "T1:backlog-decisions"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09-w2.test.ts"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-backlog"
        expect_exit: 0
        retry: 0
  - id: T2
    depends_on: [T1]
    impacts: ["the edited chapters, their regression data, diagram caches of two books, the ledger and the gates - python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/triase-backlog"]
    files: { create: [], modify: [tests/books/audit-fixes-2026-12-09-w2.data.json, docs/audits/2026-12-09-batch-audit/ledger.jsonl, docs/audits/2026-12-09-batch-audit/LEDGER.md], test: [tests/books/audit-fixes-2026-12-09-w2.test.ts] }
    idempotency_key: "T2:backlog-apply"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09-w2.test.ts"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/triase-backlog"
        expect_exit: 0
        retry: 0
  - id: T3
    depends_on: [T2]
    impacts: ["the backlog pull request on GitHub after the owner sample check - gh pr view 2026-12-09-dawnbook-audit-backlog/backlog-w1 --json state"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T3:backlog-pr"
    skip_if: "[ \"$(gh pr view 320 --repo belajarcarabelajar/dawnbook --json state --jq .state)\" = MERGED ]"
---
# Dawnbook audit backlog decisions (wave 1, 2026-12-09)

> For agentic workers: REQUIRED EXECUTION METHOD: delegated subagents draft the exact edits (T1) and apply them with the Edit tool (T2); parent validates, commits and opens the PR. Steps use checkbox syntax.

**Goal:** give each of the 59 wave-1 backlog findings a final outcome from the owner's decisions of 2026-12-09 and apply the approved edits in one pull request.
**Architecture:** the audit pipeline of plan `2026-12-09-dawnbook-audit-w2`: decisions as a triage job (`triase-backlog`, one request holding all 59 ids), validator, Edit-tool apply, exact-diff guard, RED-first regression data, ledger (later job wins), gates.
**Tech Stack:** Markdown chapters (mdBook), Bun tests, Python 3 tools in `~/Proyek/batch-kredit-20261209/`, Mermaid cache render (`diagrams:render`).
**Active Project Profile:** repository `~/Proyek/dawnbook`, base `origin/main` = `218786eb` (after PR #317). Session `backlog-w1`, worktree `/mnt/belajarcarabelajar/wt/dawnbook-wt/backlog-w1`.
**Project Commands:** gates through `ma-run -C <worktree> -- <cmd>` after a push (A47); one test file locally with `HEAVY_LOCAL=tes-satu-berkas bun test <file>`; diagram cache on this PC with `HEAVY_LOCAL=writes-svg-cache bun run diagrams:render --book <slug>`.
**Protected Boundaries:** GEMINI.md section 9 (math edited by hand, protected display blocks, \\_ in inline math, no \\|), section 16 (Edit tool only), section 18 (commit author), section 25 (diagram cache committed with the chapter).
**Spec:** owner decisions of 2026-12-09 (AskUserQuestion): 38 findings that match GEMINI.md:87 and :89 are rejected (owner: "you decide"; agent chose reject); 3 decimal points inside math become the decimal comma written {,}; a1209-0166 uses \\lvert ... \\rvert with a render check; the 17 editorial items follow the agent's picks shown in chat (0048 and 0265 left as they are, 0716 only with an opened source).
**Scope:** the 59 wave-1 backlog ids and their ledger rows.
**Non-Goals:** the 46 logic and 17 fact backlog decisions of wave 2; deploy.

## Visual map

```mermaid
flowchart LR
    accTitle: Backlog decision plan
    accDescr: The owner's picks become validated decisions, the approved edits are applied and checked, and one pull request carries them after an owner sample check.
    T1["T1 decisions + validator"] --> T2["T2 apply + gates"]
    T2 --> T3["T3 backlog PR"]
    T3 -.- G1{{"Manual check"}}
    T3 --> V(["Verify: ledger 843, no backlog row from wave 1"])
```

**Reasoning Lenses:** verification (validator, exact-diff guard, RED-first regression data, render of math and diagram edits), critical (0716 needs an opened source).

**Traceability:**

| AC | Task | Check |
|---|---|---|
| AC-1 | T1 | `validate_triage.py ... triase-backlog` exit 0 |
| AC-2 | T2 | RED run exit 1, `verify_applied.py` exit 0, `bun test tests/books/audit-fixes-2026-12-09-w2.test.ts` exit 0 |
| AC-3 | T2 | ma-run gates exit 0, `check:diagrams` exit 0, mdBook render read |
| AC-4 | T2, T3 | `build_ledger.py --check` exit 0 |

## Acceptance

- [x] AC-1: each of the 59 ids has one validated decision (validator exit 0).
- [x] AC-2: regression data fails on the base and passes after the edits; `verify_applied.py` exits 0; one commit per book.
- [x] AC-3: gates exit 0 via ma-run; mdBook render shows the decimal commas, 0166 bars, 0575 display block and heading outlines as intended; diagram caches re-rendered for 0196 and 0798 and `check:diagrams` exits 0.
- [x] AC-4: the ledger has no wave-1 backlog row left.

### Task T1: Decisions
- [x] Step 1: Three drafting subagents write exact edits for the 20 items with edits; parent adds the 38 rule rejects and 0048, 0265.
- [x] Step 2: `validate_triage.py` exit 0.

### Task T2: Apply and gates
- [x] Step 1: Regression data RED.
- [x] Step 2: Apply with the Edit tool; `verify_applied.py` exit 0; diagram caches rendered.
- [x] Step 3: Commit per book; ledger; push; gates exit 0; render check.

### Task T3: Backlog PR
Show the before and after pairs; ask the Manual check gate; open the PR. Merge and deploy are asked separately.

## Evidence (2026-12-09)

- T1: `validate_triage.py ~/Proyek/dawnbook triase-backlog` exit 0 (59 decisions: 42 reject, 17 adapt). a1209-0798 was applied, then undone: `check:diagrams --book teori-teori-kepribadian` exit 1 (split-word on "Self-Actualization"); after the undo and `--prune`, exit 0.
- T2: regression test exit 1 on base (14 fail), exit 0 after the edits (62 pass); `verify_applied.py` exit 0 (17 predicted, 0 mismatching, 0 unexpected); on `374b12e0` via ma-run `check:voice`, `check:structure`, `check:headings`, `check:diagrams` and the test file each exit 0; `build_ledger.py --check` exit 0 with 0 wave-1 backlog rows left; independent reviewer verdict correct, 0 P1, six `mdbook build` runs exit 0 with the math and headings rendered as intended; quiz data realigned, `kuis_cek.py` exit 0 (4044 of 4044).

## Manual check

- 2026-12-09, owner (AskUserQuestion "Manual check"): 15 before/after samples "Looks right, open PR". Owner also approved `[sic]` on the second "Tahajut" quote in analisis-ekspresif ch10 (commit after `731664d0`).

## Follow-ups (debt sweep, owner 2026-12-09)

- [x] Detektor section moved under "2. Bidang Industri" (extra edits of a1209-0486); `check-book-structure.ts peluruhan-beta` exit 0.
- [x] elastisitas ch04 line 61 uses `\lvert ... \rvert` (extra edit of a1209-0166); test exit 0.
- [ ] defer: 204 unprotected `$` blocks in 25 books, own plan and PR (owner decision 2026-12-09); scan: `~/.cache/tmp/batch-kredit-20261209/scan_dollars.py`.

## Closeout status

Kept open (owner, 2026-12-09). `plan-closeout.mjs --readiness` exit 3, NEEDS-HUMAN: T1 and T2 DONE, T3 UNPROVEN (rests on the owner's Manual check and PR #320). Reopen after PR #320 merges.

2026-12-09: skip_if checks rewritten to post-merge proofs (owner approved); readiness re-measured on main 0dce4f94.

Complete (owner, Close plan gate, 2026-12-09): `bun scripts/plan-closeout.mjs --readiness` exit 0, READY, measured on origin/main 0dce4f94 after the skip_if rewrite; issue sync CURRENT.

Plan cost (`bun scripts/plan-cost.mjs --plan 2026-12-09-dawnbook-audit-backlog`):

```text
caveat: other work done in a claiming session, before or after the claim, is also counted
caveat: a claim behind an env prefix (VAR=x bun ...), inside bash -c or a subshell, or split by a backslash line continuation is not counted
shared: 1 (matched transcripts that also claimed another plan)
transcripts: d0a8aad4-9ddb-4dd7-ac04-40ac1dbf50a6.jsonl
```
