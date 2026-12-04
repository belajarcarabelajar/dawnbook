---
schema: ultra-plan/v1
plan_id: 2026-12-04-dawnbook-sdo-citation-voice
status: Complete
version: 1
runner_contract: true
skill: "vivera (vivera-rules, vivera-plan, vivera-tdd)"
session: "dawnbook-sdo-citation-voice (pr-registry branch 2026-12-04-dawnbook-sdo-citation-voice/dawnbook-sdo-citation-voice)"
worktree: /mnt/belajarcarabelajar/wt/dawnbook-wt/dawnbook-sdo-citation-voice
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
  - id: T0
    depends_on: []
    impacts: ["book guard test - tests/books/struktur-dan-desain-organisasi.test.ts"]
    files: { create: [], modify: [tests/books/struktur-dan-desain-organisasi.test.ts], test: [tests/books/struktur-dan-desain-organisasi.test.ts] }
    idempotency_key: "T0:narration-tests"
    skip_if: "false"
    verify_exit: 0
  - id: W1
    depends_on: [T0]
    impacts: ["chapters 01-04 - books/struktur-dan-desain-organisasi/src/content/0[1-4]_*.md"]
    files: { create: [], modify: [books/struktur-dan-desain-organisasi/src/content/01_struktur-organisasi-dan-desainnya.md, books/struktur-dan-desain-organisasi/src/content/02_enam-elemen-desain-organisasi.md, books/struktur-dan-desain-organisasi/src/content/03_model-mekanistik-dan-organik.md, books/struktur-dan-desain-organisasi/src/content/04_struktur-fungsional.md], test: [tests/books/struktur-dan-desain-organisasi.test.ts] }
    idempotency_key: "W1:ch01-04"
    skip_if: "false"
    verify_exit: 0
  - id: W2
    depends_on: [T0]
    impacts: ["chapters 05-08 - books/struktur-dan-desain-organisasi/src/content/0[5-8]_*.md"]
    files: { create: [], modify: [books/struktur-dan-desain-organisasi/src/content/05_struktur-divisional.md, books/struktur-dan-desain-organisasi/src/content/06_struktur-matriks-dan-pelaporan-ganda.md, books/struktur-dan-desain-organisasi/src/content/07_struktur-tim-dan-jaringan.md, books/struktur-dan-desain-organisasi/src/content/08_faktor-kontinjensi-dalam-desain-organisasi.md], test: [tests/books/struktur-dan-desain-organisasi.test.ts] }
    idempotency_key: "W2:ch05-08"
    skip_if: "false"
    verify_exit: 0
  - id: W3
    depends_on: [T0]
    impacts: ["chapters 09-12 - books/struktur-dan-desain-organisasi/src/content/09_*.md and 1[0-2]_*.md"]
    files: { create: [], modify: [books/struktur-dan-desain-organisasi/src/content/09_dampak-struktur-pada-perilaku-karyawan.md, books/struktur-dan-desain-organisasi/src/content/10_mengukur-efektivitas-struktur.md, books/struktur-dan-desain-organisasi/src/content/11_memilih-model-struktur-yang-tepat.md, books/struktur-dan-desain-organisasi/src/content/12_mengelola-transisi-antarstruktur.md], test: [tests/books/struktur-dan-desain-organisasi.test.ts] }
    idempotency_key: "W3:ch09-12"
    skip_if: "false"
    verify_exit: 0
  - id: W4
    depends_on: [T0]
    impacts: ["Referensi chapter - books/struktur-dan-desain-organisasi/src/content/13_referensi.md"]
    files: { create: [], modify: [books/struktur-dan-desain-organisasi/src/content/13_referensi.md], test: [tests/books/referensi-links.test.ts, tests/books/referensi-presence.test.ts] }
    idempotency_key: "W4:referensi-apa"
    skip_if: "false"
    verify_exit: 0
  - id: V1
    depends_on: [W1, W2, W3, W4]
    impacts: ["book gates - bun run check:voice", "build - bun run build"]
    files: { create: [], modify: [], test: [tests/books/struktur-dan-desain-organisasi.test.ts] }
    idempotency_key: "V1:gates"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=book-test timeout 300 bun test --timeout 60000 tests/books/struktur-dan-desain-organisasi.test.ts"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts struktur-dan-desain-organisasi"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-voice bun run check:voice"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-headings bun run check:headings"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-diagrams bun run check:diagrams --book struktur-dan-desain-organisasi"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=typecheck bun run typecheck"
        expect_exit: 0
        retry: 0
  - id: D1
    depends_on: [V1]
    impacts: ["pull request - gh pr list --head 2026-12-04-dawnbook-sdo-citation-voice/dawnbook-sdo-citation-voice"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "D1:pr"
    skip_if: "false"
    verify_exit: 0
---

# Struktur dan Desain Organisasi: cite like the older books

## Checklist

- [x] Intent: owner, 2026-12-04, said the citations read robotic ("gak perlu bilang menurut buku ajar bla bla"). AskUserQuestion answer was Rewrite = "Yes, rewrite everything".
- [x] T0, W1-W4, V1, D1 (below).

## 1. Intent and Scope

GEMINI.md section 29 item 2 says to name a source once and then tell its content as plain statements. The shipped book (PR #300) instead narrates its sources in about 40 sentences: "seperti dirangkum dalam bahan ajar *What is Organizational Structure?*", "Menurut *The Dreamliner...*", "OpenStax mencatat", and the "menurut pembacaan penulis" labels added during review. It also has 41 inline links whose link text is often a raw English page title. Older books have 0 inline links and an APA Referensi.

- Acceptance AC-1: prose chapters 01-12 have 0 markdown links and 0 narrated-source phrases. Check: the two new book-test cases.
- Acceptance AC-2: no fact, number, name or hedge is added, and no fact is dropped silently. Check: the parent diff read, line by line.
- Acceptance AC-3: Referensi is in APA style like teori-gaya-kelekatan, alphabetical, and keeps the same 33 sources and URLs. Check: `referensi-links` and `referensi-presence` tests, plus the book-test URL allowlist.
- Non-goals: no new sources, no structure or heading changes, no diagram changes.

## 2. Visual Implementation Map

```mermaid
flowchart TD
    accTitle: Citation voice fix plan
    accDescr: The RED test comes first, then three chapter writers and one Referensi writer work in parallel, then the gates, then the pull request.
    T0["T0 RED tests"] --> W1["W1 ch01-04"]
    T0 --> W2["W2 ch05-08"]
    T0 --> W3["W3 ch09-12"]
    T0 --> W4["W4 Referensi APA"]
    W1 --> V1["V1 gates"]
    W2 --> V1
    W3 --> V1
    W4 --> V1
    V1 --> D1{{"D1 PR, owner decides merge"}}
```

## 4. Tasks

### Task T0: RED tests
- [x] Step 1: add the cases "prose chapters carry no inline links" and "never narrate where a fact came from", plus a detector control.
- [x] Step 2: `HEAVY_LOCAL=book-test timeout 300 bun test --timeout 60000 tests/books/struktur-dan-desain-organisasi.test.ts` exit 1, 22 pass, 2 fail (exactly the two new cases); typecheck exit 0.

### Task W1: chapters 01-04
- [x] Step 1: rewrite every source-narrating sentence, remove the inline links, and keep the facts and hedges.

### Task W2: chapters 05-08
- [x] Step 1: same contract.

### Task W3: chapters 09-12
- [x] Step 1: same contract.

### Task W4: Referensi
- [x] Step 1: APA entries, alphabetical, same 33 URLs.

### Task V1: gates
- [x] Step 1: run every command in `run[]`; each must exit 0. 2026-12-04: book test exit 0 (27 pass, 0 fail); referensi-links + referensi-presence exit 0 (4 pass); check-book-structure exit 0; check:voice exit 0; check:headings exit 0; check:diagrams --book exit 0; typecheck exit 0 (HEAVY_LOCAL, branch not yet pushed).

### Task D1: deliver
- [x] Step 1: commit by explicit path, `pr-registry open`, then ask the owner the merge and deploy question. 2026-12-04: PR #301 opened and merged by the owner (merge 8c351032); deploy `scripts/deploy-website.sh` exit 0 (announce: no new books); `migrate-to-d1.ts` exit 0; live chapter 1 shows the new Chandler sentence and no "bahan ajar".

## Closeout

- 2026-12-04: `bun scripts/plan-closeout.mjs --readiness <this plan>` exit 0, verdict `READY (7 asserted)`, issue sync CURRENT (#302). Owner answer at the Close plan gate: "Tick D1, close if READY".
- Cost estimate (`bun scripts/plan-cost.mjs --plan 2026-12-04-dawnbook-sdo-citation-voice`):

```text
usd: 48.3401 (estimate)
caveat: a session that continued the plan without running the registry claim is not counted
caveat: other work done in a claiming session, before or after the claim, is also counted
caveat: a claim behind an env prefix (VAR=x bun ...), inside bash -c or a subshell, or split by a backslash line continuation is not counted
shared: 1 (matched transcripts that also claimed another plan)
transcripts: 63a04c5b-92a1-482e-a4ab-eca45e5bf8ca.jsonl
```
