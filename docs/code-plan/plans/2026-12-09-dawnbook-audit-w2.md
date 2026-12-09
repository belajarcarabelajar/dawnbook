---
schema: ultra-plan/v1
plan_id: 2026-12-09-dawnbook-audit-w2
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
    impacts: ["the 504 wave-2 findings every later task reads, each anchored once in current main - python3 -I $HOME/Proyek/batch-kredit-20261209/anchor_w2.py $HOME/Proyek/batch-kredit-20261209 $HOME/Proyek/dawnbook"]
    files: { create: ["/home/belajarcarabelajar/Proyek/batch-kredit-20261209/anchor_w2.py"], modify: [], test: [] }
    idempotency_key: "T1:wave2-anchors"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09-w2.test.ts"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/anchor_w2.py $HOME/Proyek/batch-kredit-20261209 $HOME/Proyek/dawnbook"
        expect_exit: 0
        retry: 0
  - id: T2
    depends_on: [T1]
    impacts: ["the 276 logic decisions of the batch triage - python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w2-logika"]
    files: { create: ["/home/belajarcarabelajar/Proyek/batch-kredit-20261209/build_triage_w2.py"], modify: [], test: [] }
    idempotency_key: "T2:logic-triage"
    skip_if: "git -C $HOME/Proyek/dawnbook merge-base --is-ancestor 1aff409c86da516a2a88b04bdeb78435e15751d5 origin/main"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w2-logika"
        expect_exit: 0
        retry: 0
  - id: T3
    depends_on: [T1]
    impacts: ["the 228 fact decisions with their evidence (soften, or an opened source with a quoted passage) - python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w2-fakta"]
    files: { create: [], modify: ["/home/belajarcarabelajar/Proyek/batch-kredit-20261209/validate_triage.py"], test: [] }
    idempotency_key: "T3:fact-triage"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09-w2.test.ts"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w2-fakta"
        expect_exit: 0
        retry: 0
  - id: T4
    depends_on: [T2, T3]
    impacts: ["flagged logic decisions and a sample of fact sources a reviewer may turn into reject or backlog - python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w2-fakta"]
    files: { create: ["/home/belajarcarabelajar/Proyek/batch-kredit-20261209/triase-w2-logika/review.md", "/home/belajarcarabelajar/Proyek/batch-kredit-20261209/triase-w2-fakta/review.md"], modify: [], test: [] }
    idempotency_key: "T4:independent-review"
    skip_if: "false"
  - id: T5
    depends_on: [T4]
    impacts: ["logic edits in the chapters of the w2-logika worktree, their regression test, commits per book and gates - python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/triase-w2-logika"]
    files: { create: [tests/books/audit-fixes-2026-12-09-w2.test.ts, tests/books/audit-fixes-2026-12-09-w2.data.json], modify: [docs/audits/2026-12-09-batch-audit/ledger.jsonl, docs/audits/2026-12-09-batch-audit/LEDGER.md], test: [tests/books/audit-fixes-2026-12-09-w2.test.ts] }
    idempotency_key: "T5:logic-apply"
    skip_if: "git -C $HOME/Proyek/dawnbook merge-base --is-ancestor 1aff409c86da516a2a88b04bdeb78435e15751d5 origin/main"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/triase-w2-logika"
        expect_exit: 0
        retry: 0
      - cmd: "ma-run -C /mnt/belajarcarabelajar/wt/dawnbook-wt/w2-logika -- bun run check:voice"
        expect_exit: 0
        retry: 1
        timeout_s: 1800
  - id: T6
    depends_on: [T5]
    impacts: ["pull request A on GitHub after the owner sample check - gh pr view 2026-12-09-dawnbook-audit-w2/w2-logika --json state"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T6:logic-pr"
    skip_if: "[ \"$(gh pr view 316 --repo belajarcarabelajar/dawnbook --json state --jq .state)\" = MERGED ]"
  - id: T7
    depends_on: [T6]
    impacts: ["fact edits in the chapters of the w2-fakta worktree, regression data, commits per book, gates and the quiz answer-key re-check - python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/triase-w2-fakta"]
    files: { create: [], modify: [tests/books/audit-fixes-2026-12-09-w2.data.json, docs/audits/2026-12-09-batch-audit/ledger.jsonl, docs/audits/2026-12-09-batch-audit/LEDGER.md], test: [tests/books/audit-fixes-2026-12-09-w2.test.ts] }
    idempotency_key: "T7:fact-apply"
    skip_if: "HEAVY_LOCAL=tes-satu-berkas bun test tests/books/audit-fixes-2026-12-09-w2.test.ts"
    verify_exit: 0
    run:
      - cmd: "python3 -I $HOME/Proyek/batch-kredit-20261209/verify_applied.py . $HOME/Proyek/batch-kredit-20261209/triase-w2-fakta"
        expect_exit: 0
        retry: 0
      - cmd: "ma-run -C /mnt/belajarcarabelajar/wt/dawnbook-wt/w2-fakta -- bun run check:voice"
        expect_exit: 0
        retry: 1
        timeout_s: 1800
  - id: T8
    depends_on: [T7]
    impacts: ["pull request B on GitHub after the owner sample check - gh pr view 2026-12-09-dawnbook-audit-w2/w2-fakta --json state"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T8:fact-pr"
    skip_if: "[ \"$(gh pr view 316 --repo belajarcarabelajar/dawnbook --json state --jq .state)\" = MERGED ] && [ \"$(gh pr view 317 --repo belajarcarabelajar/dawnbook --json state --jq .state)\" = MERGED ]"
---
# Dawnbook audit fixes, wave 2 (batch audit 2026-12-09)

> For agentic workers: REQUIRED EXECUTION METHOD: Batch API for T2, delegated subagents for T3, T4, T5 and T7 apply, inline for the rest. Steps use checkbox syntax.

**Goal:** settle every one of the 504 wave-2 findings (276 logika, 228 fakta, prose, second opinion valid) with one recorded outcome and apply the trustworthy fixes in two pull requests.
**Architecture:** the wave-1 pipeline (plan `2026-12-09-dawnbook-audit-w1`: triage, validator, independent review, Edit-tool apply, exact-diff guard, regression test, ledger) with two triage tracks. Logic findings are decided from the chapter text alone, so they run on the Batch API (owner approved ~$4-8 on 2026-12-09). Fact findings run in web-capable subagents, one owner per book, under the evidence contract below.
**Tech Stack:** Markdown chapters (mdBook), Bun tests, Python 3 tools in `~/Proyek/batch-kredit-20261209/` (not scratch), TinyFish search and fetch for sources.
**Active Project Profile:** repository `~/Proyek/dawnbook`, base `origin/main` = `ef591d02` (after PR #313 and #314, deployed 2026-12-09). Session A `w2-logika` (worktree `/mnt/belajarcarabelajar/wt/dawnbook-wt/w2-logika`), session B `w2-fakta` claimed after PR A merges. Gates: `check:structure`, `check:voice`, `check:headings`, book tests under `tests/books/`.
**Project Commands:** heavy commands through `ma-run -C <worktree> -- <cmd>` after a push (A47); one test file locally with `HEAVY_LOCAL=tes-satu-berkas bun test <file>`.
**Protected Boundaries:** GEMINI.md section 16 (Edit tool only on book content), section 18 (commit author from `book.toml`, Kania Salsabila trailer), section 29, `voice-ok` markers, `<div>` display-math blocks.
**Spec:** `docs/code-plan/specs/2026-10-25-dawnbook-audit-fixes-design.md`, plus owner decisions of 2026-12-09: unverified fact corrections are softened when softening alone fixes them, otherwise backlog; two PRs by track; logic triage on the Batch API.
**Scope:** the 504 wave-2 findings; their ledger rows; the quiz evidence quotes and answer keys of edited chapters.
**Non-Goals:** the 59 wave-1 backlog decisions and a1209-0486 (owner decisions after this plan), the 145 findings in Referensi, math or code, new citations in Referensi, deploy.

## Evidence contract (fact track)

- `evidence.type = soften`: the edit only weakens the claim (hedge, narrower scope, drops "hanya", "membuktikan", "selalu"); no new fact, number, name or date.
- `evidence.type = source`: the edit states a different fact; it carries `url` and `passage` (a sentence copied from a page the agent opened). Without both, the decision is soften or backlog.
- The validator refuses an apply or adapt fact decision that breaks this contract; the reviewer re-opens at least 20% of the cited sources.

## Visual map

```mermaid
flowchart LR
    accTitle: Wave-2 audit fix plan
    accDescr: The findings are re-anchored, triaged in two tracks (logic on the Batch API, facts by web-capable subagents), reviewed, then applied and delivered as two pull requests, logic first, each after an owner sample check.
    T1["T1 re-anchor 504"] --> T2["T2 logic triage (batch)"]
    T1 --> T3["T3 fact triage (web)"]
    T2 --> T4["T4 independent review"]
    T3 --> T4
    T4 --> T5["T5 logic apply + gates"]
    T5 --> T6["T6 logic PR"]
    T6 --> T7["T7 fact apply + gates"]
    T7 --> T8["T8 fact PR"]
    T6 -.- G1{{"Manual check A"}}
    T8 -.- G2{{"Manual check B"}}
    T8 --> V(["Verify: both PRs open, ledger 843"])
```

**Reasoning Lenses:** investigative (each finding is a claim; 289 of 504 are low confidence), critical (the second opinion was model-only; fact fixes need an opened source), verification (validator, exact-diff guard, RED-first regression test, full check-voice per chapter after all edits, mdBook render for structural edits, quiz re-check).

**Acceptance Criteria:**
- [x] AC-1: all 504 findings anchor exactly once in current main, or are recorded stale. (`anchor_w2.py` exit 0, 504 ok; 0522 re-anchored after PR #316)
- [x] AC-2: every logic decision passes the validator (wave-1 rules plus voice caps). (`validate_triage.py ... triase-w2-logika` exit 0, 276 decisions)
- [x] AC-3: every fact decision passes the validator, including the evidence contract. (`validate_triage.py ... triase-w2-fakta` exit 0 on main `1aff409c`, 228 decisions; four red fixtures exit 1)
- [x] AC-4: the reviewer has judged every flagged logic decision and re-opened at least 20% of the cited sources; each P1 or P2 is fixed or becomes reject or backlog. (logic: 153 flagged decisions judged, 18 overrides; fact: 56 of 91 sources reopened (62%), all 119 soften edits read, 32 overrides)
- [x] AC-5: for each track, the regression test fails on its base and passes after the edits; `verify_applied.py` exits 0; one commit per book with the book.toml author. (logic: RED 59 fail, verify 193 files 0 mismatching, 59 commits; fact: RED 55 fail, verify 171 files 0 mismatching, 55 commits)
- [x] AC-6: for each track, `check:structure`, `check:voice`, `check:headings` and the audit tests exit 0 via ma-run; mdBook render of structural edits as intended; quiz quotes re-checked and every question whose chapter sentence changed by a fact edit re-judged. (gates exit 0 at `9bc238de` and `28d36ca1`; renders of gegar-budaya and analisis-wacana-kritis exit 0; quiz data outside the repository: logic 31 and fact 31 questions re-judged by two subagents, `kuis_cek.py` exit 0 with 4,044 of 4,044 quotes matching)
- [x] AC-7: the ledger records one outcome for each of the 843 findings and no wave2 row remains after T7. (`build_ledger.py --check` exit 0 at `28d36ca1`: 843 ids, apply 170, adapt 342, reject 88, backlog 243, no wave2 key)
- [x] AC-8: two pull requests are open in the registry after the owner sample checks. (PR #316 after Manual check A, merged `1aff409c`; PR #317 after Manual check B)

**Traceability:**

| AC | Task | Check | Evidence |
|---|---|---|---|
| AC-1 | T1 | `anchor_w2.py` | exit 0 |
| AC-2 | T2 | `validate_triage.py ... triase-w2-logika` | exit 0 |
| AC-3 | T3 | `validate_triage.py ... triase-w2-fakta` | exit 0 |
| AC-4 | T4 | review.md per track | verdicts, then validator exit 0 |
| AC-5 | T5, T7 | test RED/GREEN, `verify_applied.py` | exit codes |
| AC-6 | T5, T7 | ma-run gates, render, quiz check | exit 0 each |
| AC-7 | T7 | `build_ledger.py --check` | exit 0, 0 wave2 |
| AC-8 | T6, T8 | `gh pr view` | PR numbers |

**Assumptions & Open Questions:** a fact and a logic finding may hit the same sentence; the second track re-anchors its `old` text against main after PR A merges and re-triages any finding whose quote changed.
**Dependencies & Impact:** quiz data (`~/Proyek/batch-kredit-20261209/hasil/dawnbook-kuis`) quotes chapter sentences; `db/seed.sql` and D1 stay on the old text until a deploy (asked separately).
**Risks & Rollback:** a wrong fact in a public book; mitigations are the evidence contract, the source re-check and the owner sample. Branches can be deleted; nothing merges without the owner.
**Security & Compatibility:** the ledger stores ids, outcomes, short reasons and source URLs; no credentials.
**Operations & Rollout:** none until the owner merges; deploy and reseed are asked separately.
**CI/Review Gate:** no repository CI; local gates via ma-run and the reviewer agent in T4.
**Documentation:** LEDGER.md; this plan.
**Definition of Done:** AC-1 to AC-8 with exit codes recorded in the checklist.
**Plan Status & Version:** Approved (Plan gate: Approve and execute, 2026-12-09), version 1.
**Reproducibility:** batch inputs and outputs in `triase-w2-logika/`; subagent decisions in `triase-w2-fakta/`.
**Test Reliability:** the regression test reads files only.
**Privacy & Data Governance:** no personal data.
**Dependencies & Supply Chain:** no new packages.
**UX States:** N/A (content fixes).
**Persistent State & Artifact Storage:** N/A.
**Entity & Sourcing Verification:** the evidence contract above.
**Verification:** the run[] commands above, each exit code written into the checklist.

## Global Constraints

- Edits use the Edit tool only; reader is "kamu"; no em dash; no emoji; no "namun", "melainkan", "bukan X, tapi Y".
- Logic fixes add no outside knowledge; fact fixes follow the evidence contract.

## Checklist

- [x] T1: anchors. Evidence: `anchor_w2.py` exit 0 on `ef591d02`: 504 of 504 quotes occur once (0 stale, 0 ambiguous), 62 books.
- [x] T2: logic triage valid. Evidence: `validate_triage.py ... triase-w2-logika` exit 0 after review (276 decisions: 73 apply, 139 adapt, 18 reject, 46 backlog; 18 math/code flagged); first run exit 1 on 4 problems (crutch cap, unflagged math, two growth flags), resolved by reviewer overrides and a per-decision growth check (planted growth control exit 1).
- [x] T3: fact triage valid. Evidence: `validate_triage.py ... triase-w2-fakta` exit 0 after review overrides (228 decisions: 15 apply, 188 adapt, 8 reject, 17 backlog); first run exit 1 on 5 evidence problems, all resolved in `overrides.jsonl` (27 lines from the T4 fact review).
- [x] T4: review done. Evidence: logic: 5 reviewers, 153 flagged decisions (all adapts, math/code, validator problems): 0 P1 in sets 1-4, 3 P1 and 1 P2 in set 5, 18 overrides; fact: 4 source reviewers reopened 56 of 91 sources (62%), 2 reviewers read all 119 soften edits, 32 overrides (e.g. a1209-0624 turned to reject: the chapter date was right). Review files: `triase-w2-logika/review/set-1..5.md`, `triase-w2-fakta/review/src-1..4.md`, `soft-1..2.md`; both validators exit 0.
- [x] T5: logic applied, gates green. Evidence: see Task T5 steps; quiz quotes: 4,013 of 4,044 still match, the 31 moved by logic edits are re-judged outside the repository (quiz data is not in this repo).
- [x] T6: logic PR open. Evidence: PR #316 opened after Manual check A, merged as `1aff409c` on owner answer "Merge the PR".
- [x] T7: fact applied, gates green. Evidence: see Task T7 steps.
- [x] T8: fact PR open. Evidence: PR #317 recorded for w2-fakta after Manual check B.

## Tasks

### Task T1: Re-anchor the 504 findings against current main
Run 2026-12-09 on `ef591d02`: 504 of 504 quotes occur exactly once (0 stale, 0 ambiguous), 62 books.
- [x] Step 1: Run | cmd: `python3 -I $HOME/Proyek/batch-kredit-20261209/anchor_w2.py $HOME/Proyek/batch-kredit-20261209 $HOME/Proyek/dawnbook` | expect: exit 0 | retry: 0 | on_fail: record stale or ambiguous rows, rerun

### Task T2: Logic triage on the Batch API
`build_triage_w2.py` writes one request per chapter (237) with the chapter text and its logic findings; the system prompt allows only softening, internal cross-reference fixes and alignment with the chapter itself. Pilot 3 chapters, then the rest.
- [x] Step 1: Pilot of 3 chapters; read the decisions (4 decisions, validator exit 0, ~USD 0.06)
- [x] Step 2: Full run of 237 chapters (`batchkit.py run triase-w2-logika` exit 0: 237/237 succeeded, ~USD 3.92)
- [x] Step 3: Run | cmd: `python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w2-logika` | expect: exit 0 | retry: 0 | on_fail: fix decision lines through overrides.jsonl, rerun

### Task T3: Fact triage by web-capable subagents
A one-book pilot measures tool calls per finding; then about ten subagents, each owning whole books, decide each fact finding under the evidence contract and return decision JSON; the parent writes it into the job directory. The validator gains the evidence-contract check (RED with a planted source-less correction first).
- [x] Step 1: One-book pilot; size the waves (neurobiologi-sistem-vestibular: 5 decisions, 2 soften, 3 source, ~34 tool calls)
- [x] Step 2: Validator evidence check, RED then GREEN (fixtures fx-red-url, fx-red-soften, fx-red-none, fx-red-noun exit 1; fx-green exit 0; words already in the base chapter are not new tokens)
- [x] Step 3: Dispatch the book groups; gather decisions (14 subagents plus the pilot: 228 decisions, `fakta_to_results.py` exit 0)
- [x] Step 4: Run | cmd: `python3 -I $HOME/Proyek/batch-kredit-20261209/validate_triage.py $HOME/Proyek/dawnbook $HOME/Proyek/batch-kredit-20261209/triase-w2-fakta` | expect: exit 0 | retry: 0 | on_fail: fix through overrides.jsonl, rerun

### Task T4: Independent review
A reviewer agent reads every adapt and every structural logic decision as old and new pairs in context, and re-opens at least 20% of the cited fact sources (all `tinggi` and `sedang` confidence corrections first). P1 and P2 are fixed in overrides.jsonl or turned into reject or backlog; both validators rerun.
- [x] Step 1: Evidence: logic review files `triase-w2-logika/review/set-1..5.md` (5 reviewers, 153 flagged decisions: 0 P1 in sets 1-4, 3 P1 and 1 P2 in set 5, 18 overrides); fact review files `triase-w2-fakta/review/src-1..4.md` and `soft-1..2.md` (56 of 91 sources reopened (62%), all 119 soften edits read, 32 overrides); both validators exit 0.

### Task T5: Apply the logic track
Implementer subagents (disjoint book groups, Edit tool only) apply the logic edits in the w2-logika worktree; regression data RED on the base first; `verify_applied.py` exit 0; one commit per book; ledger; push; ma-run gates (structure, voice, headings, audit tests); mdBook render of structural edits; quiz quote re-check.
- [x] Step 1: Regression test RED on the base (`make_regression_data.py` exit 0: 222 entries, 59 books; `bun test tests/books/audit-fixes-2026-12-09-w2.test.ts` exit 1, 0 pass, 59 fail; committed `7a2712b3`)
- [x] Step 2: Apply; `verify_applied.py` exit 0; test exit 0 (8 implementers, Edit tool only, 222 edits, 0 skipped; `verify_applied.py` exit 0: 193 files predicted, 0 mismatching, 0 unexpected; w2 and w1 audit tests exit 0, 96 pass)
- [x] Step 3: Commit per book; ledger; push; gates exit 0 (`commit_per_book.py` exit 0, 59 book commits, 10 by Kania Salsabila with the section 18 trailer; `build_ledger.py --check --jobs triase-w1,triase-w2-logika` exit 0; at `9bc238de` via ma-run: `check:structure` exit 0, `check:voice` exit 0, `check:headings` exit 0, three audit tests exit 0; mdBook render of gegar-budaya (a1209-0207 list change) exit 0, list closes cleanly)

### Task T6: Logic PR
Manual check A, 2026-12-09: owner approved the 15-pair sample ("Looks right, open PR").
Show 15 before and after pairs; ask the Manual check gate; open PR A with `pr-registry open w2-logika`. Merge and deploy are asked separately.

### Task T7: Apply the fact track
After PR A merges: claim `w2-fakta`, re-anchor the fact decisions on the new main, then the same steps as T5, plus the quiz answer-key re-judge for every question whose chapter sentence a fact edit changed.
- [x] Step 1: Re-anchor; regression data RED (`validate_triage.py` on main `1aff409c` exit 1 only on a1209-0522, its second edit dropped because logic fix a1209-0523 changed that sentence, then exit 0; `make_regression_data.py` exit 0, 212 entries in 55 books; w2 test exit 1, 7 pass, 55 fail; committed `e09da964`)
- [x] Step 2: Apply; `verify_applied.py` exit 0; test exit 0 (8 implementers, Edit tool only, 203 decisions, 0 skipped; a1209-0414 needed one extra Edit to restore a line break the deletion took; `verify_applied.py` exit 0: 171 files predicted, 0 mismatching, 0 unexpected; w2 and w1 audit tests exit 0, 99 pass)
- [x] Step 3: Commit per book; ledger (0 wave2 rows); push; gates exit 0; quiz re-check (`commit_per_book.py` exit 0, 55 book commits, 11 by Kania Salsabila; `build_ledger.py --check` exit 0, 843 ids, no wave2 rows; at `28d36ca1` via ma-run: `check:structure`, `check:voice`, `check:headings`, three audit tests all exit 0; mdBook render of analisis-wacana-kritis (heading rename a1209-0060) exit 0, no internal link to the old anchor; quiz data lives outside the repository and is re-judged there)

### Task T8: Fact PR
Manual check B, 2026-12-09: owner approved the 15-pair sample ("Looks right, open PR").
Show 15 before and after pairs with their sources; ask the Manual check gate; open PR B. Merge and deploy are asked separately.

## Backlog (LATER)

- 59 wave-1 backlog decisions and a1209-0486, for the owner after this plan.
- Wave-2 backlog decisions, listed in LEDGER.md.

## Closeout status

Kept open by the owner, 2026-12-09. Readiness at the PR #317 head: NOT-READY (exit 1). T2 and T5 now prove their merge (`merge-base --is-ancestor 1aff409c origin/main`, exit 0; control on the unmerged PR B head exit 1). T1 is OPEN because its anchor check reads main, where the logic edits already consumed their anchors; T3 and T7 will turn OPEN the same way once PR #317 merges. T4, T6 and T8 rest on the review, the Manual checks and the PRs (UNPROVEN).
Reopen trigger: after PR #317 merges, rewrite the T1, T3 and T7 skip_if checks into post-merge proofs (ask the owner first), then re-run readiness.

2026-12-09: skip_if checks rewritten to post-merge proofs (owner approved); readiness re-measured on main 0dce4f94.

Complete (owner, Close plan gate, 2026-12-09): `bun scripts/plan-closeout.mjs --readiness` exit 0, READY (1 asserted), measured on origin/main 0dce4f94 after the skip_if rewrite; issue sync CURRENT.

Plan cost (`bun scripts/plan-cost.mjs --plan 2026-12-09-dawnbook-audit-w2`):

```text
caveat: other work done in a claiming session, before or after the claim, is also counted
caveat: a claim behind an env prefix (VAR=x bun ...), inside bash -c or a subshell, or split by a backslash line continuation is not counted
shared: 1 (matched transcripts that also claimed another plan)
transcripts: d0a8aad4-9ddb-4dd7-ac04-40ac1dbf50a6.jsonl
```
