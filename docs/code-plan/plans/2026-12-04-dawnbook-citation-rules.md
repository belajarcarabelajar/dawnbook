---
schema: ultra-plan/v1
plan_id: 2026-12-04-dawnbook-citation-rules
status: Complete
version: 1
runner_contract: true
skill: "vivera (vivera-rules, vivera-plan, vivera-tdd)"
session: "dawnbook-citation-rules (pr-registry branch 2026-12-04-dawnbook-citation-rules/dawnbook-citation-rules)"
worktree: /mnt/belajarcarabelajar/wt/dawnbook-wt/dawnbook-citation-rules
author: "Iwan Kurniawan <110369962+belajarcarabelajar@users.noreply.github.com>"
coauthor_trailer: none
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
  - id: T1
    depends_on: []
    impacts: ["voice gate - scripts/check-voice.ts (run by bun run build over every book)", "voice tests - tests/scripts/check-voice.test.ts"]
    files: { create: [], modify: [scripts/check-voice.ts, tests/scripts/check-voice.test.ts, tests/books/pelajaran-hidup-dari-harvest-moon-back-to-nature.test.ts], test: [tests/scripts/check-voice.test.ts] }
    idempotency_key: "T1:citation-guard"
    skip_if: "false"
    verify_exit: 0
  - id: T2
    depends_on: []
    impacts: ["agent rules - GEMINI.md section 0 and section 29 (AGENTS.md and CLAUDE.md are symlinks)", "voice detail - docs/rules/voice.md"]
    files: { create: [], modify: [GEMINI.md, docs/rules/voice.md], test: [] }
    idempotency_key: "T2:rules-text"
    skip_if: "false"
    verify_exit: 0
  - id: T3
    depends_on: []
    impacts: ["seed snapshot - db/seed.sql"]
    files: { create: [], modify: [db/seed.sql], test: [] }
    idempotency_key: "T3:seed"
    skip_if: "false"
    verify_exit: 0
  - id: T4
    depends_on: []
    impacts: ["previous plan - docs/code-plan/plans/2026-12-04-dawnbook-sdo-citation-voice.md, issue #302"]
    files: { create: [], modify: [docs/code-plan/plans/2026-12-04-dawnbook-sdo-citation-voice.md], test: [] }
    idempotency_key: "T4:close-sdo-plan"
    skip_if: "false"
    verify_exit: 0
  - id: V1
    depends_on: [T1, T2, T3, T4]
    impacts: ["voice gate over all books - bun run check:voice"]
    files: { create: [], modify: [], test: [tests/scripts/check-voice.test.ts] }
    idempotency_key: "V1:gates"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=tests timeout 300 bun test --timeout 60000 tests/scripts/check-voice.test.ts tests/scripts/check-voice-cli.test.ts"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-voice bun run check:voice"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=typecheck bun run typecheck"
        expect_exit: 0
        retry: 0
  - id: D1
    depends_on: [V1]
    impacts: ["pull request - gh pr list --head 2026-12-04-dawnbook-citation-rules/dawnbook-citation-rules"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "D1:pr"
    skip_if: "false"
    verify_exit: 0
---

# Citation rule: links live only in Referensi

## Checklist

- [x] Design gate: owner approved "Approve as planned", 2026-12-04.
- [x] Intent: owner, 2026-12-04, grilling round. Cite rule = "Links only in Referensi"; other books = "Fix worst 4-6 books" (batch = the 6 link-heavy books, a later plan); seed = "Commit in follow-up PR"; close plan = "Tick D1, close if READY"; PR split = "Rules PR first, then books"; Section 0 = "Yes, include it"; sample chapter before the book fan-out = yes.
- [x] Premium decision: owner, 2026-12-04, "Exempt premium books" (the 3 revised premium books failed the new caps on tool and product links; private copies exist only in the main checkout).
- [x] T1-T4, V1, D1 (below).

## 1. Intent and Scope

GEMINI.md section 29 item 2, item 10 and its dispatch paragraph still tell writers to put "one link" on a source in the chapter and to "keep the links". That produced the inline-link, source-narrating chapters the owner called robotic (PR #301). This PR changes the rule before any more book is written or rewritten, and makes the voice gate enforce it.

- AC-1: `scripts/check-voice.ts` fails a chapter (every chapter except the Referensi/Daftar Pustaka one) on any markdown link to http(s) outside code fences, and on the narrated-source phrases: bahan ajar, buku teks, menurut penulis, menurut pembacaan, menurut pandangan, pembacaan penulis, pandangan penulis, racikan penulis, sintesis penulis, seperti dirangkum, seperti dicatat, seperti diulas, seperti ditelusuri. The `voice-ok` marker still exempts a verbatim line. Check: new cases in `tests/scripts/check-voice.test.ts` (RED first).
- AC-2: books that fail the new caps today are listed in a grandfather set in `check-voice.ts` (16 slugs measured 2026-12-04: etimologi-dan-derivasi-anthropos, gegar-budaya, human-capital-theory, kenapa-kita-suka-menunda-nunda, memahami-algoritma-x-untuk-pembaca, metakognisi, metodologi-microteaching, neurobiologi-motivasi-dopamin, pelajaran-hidup-dari-harvest-moon-back-to-nature, psikologi-positif, relief-karmawibhangga-dan-hukum-sebab-akibat, saat-dia-suka-tapi-kamu-tidak, simbolisme-alam-dalam-sastra, sistem-pengendalian-topik-dalam-wacana-pedagogi-di-sekolah-dasar, soft-power-jepang-lewat-manga-dan-anime, strategi-manajemen-kelas-proaktif). A test fails when a grandfathered book already passes, so the list only shrinks. `check:voice` exits 0 over every book.
- AC-3: GEMINI.md section 29 item 2, item 10, the "Mechanical guards" bullet and the dispatch paragraph say: name a source once in prose (author and year or title), no link in the chapter, every link in the APA Referensi chapter; never narrate where a fact came from (the phrase list). `docs/rules/voice.md` records the 2026-12-04 measurement and the grandfather set. Section 0 (commands and architecture quick reference, uncommitted in the main checkout) is added verbatim.
- AC-4: `db/seed.sql` equals the seeder output of the 2026-12-04 deploy (copied from the main checkout).
- AC-5: the citation-voice plan has D1 ticked with evidence (PR #301 merged as 8c351032, deploy exit 0, seed exit 0) and `status: Complete` only if readiness says READY.
- Non-goals: no book text changes (the 6-book rewrite is the next plan), no change to the referensi tests.
- Risk: the always-loaded instruction files for this repo already total about 159k characters (GEMINI.md 81.6k with Section 0, ~/AGENTS.md 66k, ~/CLAUDE.md 5.4k, MEMORY.md 6.1k), over the 150k warning. Section 0 adds about 3.1k. The section 29 edits must not grow the file; net growth is reported in the PR.

**Traceability:**

| AC | Task | Check |
|---|---|---|
| AC-1 | T1 | new cases in tests/scripts/check-voice.test.ts |
| AC-2 | T1 | grandfather test + `check:voice` exit 0 |
| AC-3 | T2 | rg for the old wording returns nothing; parent reads the diff |
| AC-4 | T3 | cmp against the main checkout |
| AC-5 | T4 | plan-closeout --readiness verdict |

## 2. Visual Implementation Map

```mermaid
flowchart TD
    accTitle: Citation rule plan
    accDescr: Four independent tasks (the voice gate, the rules text, the seed snapshot and the previous plan close) run in parallel, then the gates, then the pull request.
    T1["T1 check-voice citation caps"] --> V1["V1 gates"]
    T2["T2 GEMINI.md section 0 and 29"] --> V1
    T3["T3 db/seed.sql"] --> V1
    T4["T4 close previous plan"] --> V1
    V1 --> D1{{"D1 PR, owner decides merge"}}
```

## 4. Tasks

### Task T1: citation caps in the voice gate
- [x] Step 1: add RED cases to `tests/scripts/check-voice.test.ts`: an inline link in a prose chapter fails, a link in a Referensi chapter passes, each narrated phrase fails, a plain statement passes, a `voice-ok` line passes, a grandfathered slug is skipped, and every grandfathered slug still has a hit.
- [x] Step 2: run them, confirm they fail for the right reason. RED: check-voice.test.ts exit 1, 55 pass, 17 fail (the new cases); premium case exit 1; checkVoice-default case exit 1.
- [x] Step 3: implement the caps and the grandfather set; run the test file and `check:voice` green. Also: premium registry slugs skip the two caps (owner), `checkVoice(dir)` defaults to the slug's options so direct callers agree, harvest-moon test uses `optionsFor`.

### Task T2: rules text
- [x] Step 1: add Section 0 verbatim; rewrite section 29 item 2, item 10, the Mechanical guards bullet and the dispatch paragraph per AC-3; add the 2026-12-04 note to docs/rules/voice.md.
- [x] Step 2: `rg -n 'one link|keep the links|link on the author' GEMINI.md` returns nothing; report `wc -m GEMINI.md` before and after. rg exit 1 (no match); wc -m 78473 -> 82192 (+3.1k Section 0, +613 section 29), plus one premium-exemption sentence.

### Task T3: seed snapshot
- [x] Step 1: copy db/seed.sql from the main checkout; `cmp` equal. cmp exit 0.

### Task T4: close the previous plan
- [x] Step 1: tick D1 with its evidence, run `plan-closeout --readiness`, set `status: Complete` with the readiness output only on READY. Readiness exit 0, READY (7 asserted); status Complete.

### Task V1: gates
- [x] Step 1: run every command in `run[]`; each must exit 0. 2026-12-04 (fresh run): 14 test files incl. every direct checkVoice caller exit 0 (177 pass, 0 fail); `check:voice` worktree exit 0; new gate over the main checkout incl. the 3 premium copies exit 0 (66 books, 0 problems); typecheck exit 0.

### Task D1: deliver
- [x] Step 1: commit by explicit path, `pr-registry open`, ask the owner the merge question, then (separately) whether to deploy (rules only, so no deploy is needed).

## Closeout status

- 2026-12-04: kept open. The owner's answer was "Tick D1, close if READY". The work merged as PR #304 (merge commit e95e5ff7), and D1 was ticked in the anthropos pilot PR. `bun ~/vivera/scripts/plan-closeout.mjs --readiness` reports NOT-READY (6 asserted): every task's `skip_if` is `false`, so the ticks carry no machine proof. Its gate evidence is in PR #304 (check-voice tests, check:voice, typecheck, each exit 0).
- Reopens: when the owner answers a `Close plan` question for this plan (the evidence above is everything a READY verdict could add).
- 2026-12-09: closed on the owner's word (GitHub issue audit session, AskUserQuestion "Close plans"). PR #304 merged (e95e5ff7); rules only, no deploy needed.
