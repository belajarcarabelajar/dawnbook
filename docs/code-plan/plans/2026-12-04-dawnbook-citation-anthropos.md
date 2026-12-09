---
schema: ultra-plan/v1
plan_id: 2026-12-04-dawnbook-citation-anthropos
status: Complete
version: 1
runner_contract: true
skill: "vivera (vivera-rules, vivera-plan, vivera-tdd)"
session: "dawnbook-citation-anthropos (pr-registry branch 2026-12-04-dawnbook-citation-anthropos/dawnbook-citation-anthropos)"
worktree: /mnt/belajarcarabelajar/wt/dawnbook-wt/dawnbook-citation-anthropos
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
    impacts: ["voice gate grandfather set - scripts/check-voice.ts", "book test size floors - tests/books/etimologi-dan-derivasi-anthropos.test.ts"]
    files: { create: [], modify: [scripts/check-voice.ts, tests/scripts/check-voice.test.ts, tests/books/etimologi-dan-derivasi-anthropos.test.ts], test: [tests/scripts/check-voice.test.ts, tests/books/etimologi-dan-derivasi-anthropos.test.ts] }
    idempotency_key: "T0:ungrandfather-anthropos"
    skip_if: "false"
    verify_exit: 0
  - id: W1
    depends_on: []
    impacts: ["chapters 01-03 - books/etimologi-dan-derivasi-anthropos/src/content/"]
    files: { create: [], modify: [books/etimologi-dan-derivasi-anthropos/src/content/01_akar-kata-anthropos.md, books/etimologi-dan-derivasi-anthropos/src/content/02_antropologi-ragawi-dan-budaya.md, books/etimologi-dan-derivasi-anthropos/src/content/03_filantropi-sebagai-cinta-pada-sesama.md], test: [tests/books/etimologi-dan-derivasi-anthropos.test.ts] }
    idempotency_key: "W1:anthropos-ch1-3"
    skip_if: "false"
    verify_exit: 0
  - id: W2
    depends_on: []
    impacts: ["chapters 04-06 - books/etimologi-dan-derivasi-anthropos/src/content/"]
    files: { create: [], modify: [books/etimologi-dan-derivasi-anthropos/src/content/04_ketika-misantropi-tumbuh-dari-kecewa.md, books/etimologi-dan-derivasi-anthropos/src/content/05_antropomorfisme-di-sekitar-kita.md, books/etimologi-dan-derivasi-anthropos/src/content/06_antroposentrisme-dalam-etika-lingkungan.md], test: [tests/books/etimologi-dan-derivasi-anthropos.test.ts] }
    idempotency_key: "W2:anthropos-ch4-6"
    skip_if: "false"
    verify_exit: 0
  - id: W3
    depends_on: []
    impacts: ["chapters 07-09 - books/etimologi-dan-derivasi-anthropos/src/content/"]
    files: { create: [], modify: [books/etimologi-dan-derivasi-anthropos/src/content/07_antropoid-dan-kerabat-terdekat-manusia.md, books/etimologi-dan-derivasi-anthropos/src/content/08_antroposen-dan-jejak-manusia-di-bumi.md, books/etimologi-dan-derivasi-anthropos/src/content/09_mengukur-tubuh-lewat-antropometri.md], test: [tests/books/etimologi-dan-derivasi-anthropos.test.ts] }
    idempotency_key: "W3:anthropos-ch7-9"
    skip_if: "false"
    verify_exit: 0
  - id: W4
    depends_on: []
    impacts: ["chapters 10-13 - books/etimologi-dan-derivasi-anthropos/src/content/"]
    files: { create: [], modify: [books/etimologi-dan-derivasi-anthropos/src/content/10_antroponim-dan-kisah-di-balik-nama.md, books/etimologi-dan-derivasi-anthropos/src/content/11_antropofagi-dalam-sejarah-dan-ilmu.md, books/etimologi-dan-derivasi-anthropos/src/content/12_likantropi-dan-mitos-manusia-serigala.md, books/etimologi-dan-derivasi-anthropos/src/content/13_warisan-anthropos-dalam-kosakata-dunia.md], test: [tests/books/etimologi-dan-derivasi-anthropos.test.ts] }
    idempotency_key: "W4:anthropos-ch10-13"
    skip_if: "false"
    verify_exit: 0
  - id: W5
    depends_on: []
    impacts: ["Referensi chapter - books/etimologi-dan-derivasi-anthropos/src/content/14_referensi.md"]
    files: { create: [], modify: [books/etimologi-dan-derivasi-anthropos/src/content/14_referensi.md], test: [tests/books/etimologi-dan-derivasi-anthropos.test.ts, tests/books/referensi-links.test.ts, tests/books/referensi-presence.test.ts] }
    idempotency_key: "W5:anthropos-referensi-apa"
    skip_if: "false"
    verify_exit: 0
  - id: V1
    depends_on: [T0, W1, W2, W3, W4, W5]
    impacts: ["book gates - bun run check:voice, check-book-structure"]
    files: { create: [], modify: [], test: [tests/books/etimologi-dan-derivasi-anthropos.test.ts] }
    idempotency_key: "V1:gates"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=book-test timeout 300 bun test --timeout 60000 tests/books/etimologi-dan-derivasi-anthropos.test.ts tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts tests/scripts/check-voice.test.ts"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts etimologi-dan-derivasi-anthropos"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-voice bun run check:voice"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-headings bun run check:headings"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-diagrams bun run check:diagrams --book etimologi-dan-derivasi-anthropos"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=typecheck bun run typecheck"
        expect_exit: 0
        retry: 0
  - id: D1
    depends_on: [V1]
    impacts: ["pull request - gh pr list --head 2026-12-04-dawnbook-citation-anthropos/dawnbook-citation-anthropos"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "D1:pr"
    skip_if: "false"
    verify_exit: 0
---

# Anthropos pilot: links only in Referensi

## Checklist

- [x] Design gate: owner approved "Approve as planned" (chapter floor 4,500), 2026-12-04.
- [x] Intent: owner, 2026-12-04. Book batch = the link-heavy books; memahami-algoritma-x-untuk-pembaca keeps its how-to links (stays grandfathered), so the series is 5 books; this plan is the pilot (anthropos) run end to end before the other four. Sample = "Yes, this style" (corrected sample: `~/.cache/tmp/dawnbook-sdo-citation-voice/sample-anthropos-03.md`); Referensi = "Convert to APA"; size caps = "Raise caps to fit".
- [x] T0, W1-W5, V1, D1 (below).

## 1. Intent and Scope

PR #304 made section 29 say "links only in Referensi" and made the voice gate enforce it, with 16 books grandfathered. Etimologi dan Derivasi Anthropos has 104 inline links in 12 of its 13 prose chapters and 5 narrated-source phrases ("seperti dicatat", "seperti dirangkum"); its Referensi is grouped by chapter, with bare linked page titles.

- AC-1: chapters 01-13 have 0 inline links and 0 narrated-source phrases; the slug leaves `CITATION_GRANDFATHERED`; `check:voice` exits 0.
- AC-2: rewriting adds nothing. Every number and every capitalised word or name in a new chapter also occurs in the old one (parent script `additions.py`, plus a line-by-line read). Facts may be dropped only when they existed only to point at a link (for example "kamu bisa membaca adegannya dalam terjemahan Inggris karya Smyth"); each such drop is listed in the PR.
- AC-3: Referensi is APA, alphabetical, one paragraph per entry, every URL clickable as `[URL](URL)`. The set of URLs in the book is identical before and after (105 in Referensi; the 104 chapter URLs are all among them). Authors and years come from the page itself (a tool-call budget per writer), never from memory: an organisation is the author when no person is named, and "t.t." marks a page without a date, explained once in the intro.
- AC-4: the book test's size floors follow the new lengths. Link removal alone takes chapters from 5,796-6,815 bytes to 5,186-6,557 (the corrected sample is 5,176); the chapter minimum drops from 5,500 to 4,500 bytes and the Referensi ceiling is raised to its new size plus 10 percent, each with a dated reason in the test.
- Non-goals: no heading, diagram or structure changes; no new sources; other books.

**Traceability:**

| AC | Task | Check |
|---|---|---|
| AC-1 | T0, W1-W4 | check:voice exit 0 with the slug out of the grandfather set |
| AC-2 | W1-W4 | additions.py report empty or explained; parent diff read |
| AC-3 | W5 | URL set equality script; referensi-links and referensi-presence tests |
| AC-4 | T0 | book test exit 0 |

## 2. Visual Implementation Map

```mermaid
flowchart TD
    accTitle: Anthropos citation pilot plan
    accDescr: The grandfather and size-floor change and five writers run in parallel, then the gates, then the pull request.
    T0["T0 un-grandfather and size floors"] --> V1["V1 gates"]
    W1["W1 ch01-03"] --> V1
    W2["W2 ch04-06"] --> V1
    W3["W3 ch07-09"] --> V1
    W4["W4 ch10-13"] --> V1
    W5["W5 Referensi APA"] --> V1
    V1 --> D1{{"D1 PR, owner decides merge and deploy"}}
```

## 4. Tasks

### Task T0: un-grandfather and size floors (parent)
- [x] Step 1: remove the slug from `CITATION_GRANDFATHERED` and the pinned list in `tests/scripts/check-voice.test.ts`; lower the chapter floor and raise the Referensi ceiling in the book test with dated reasons.

### Task W1: chapters 01-03
- [x] Step 1: rewrite per the writer contract; the corrected sample is chapter 03.

### Task W2: chapters 04-06
- [x] Step 1: same contract.

### Task W3: chapters 07-09
- [x] Step 1: same contract.

### Task W4: chapters 10-13
- [x] Step 1: same contract (chapter 13 has no links; check it for narrated phrases only).

### Task W5: Referensi
- [x] Step 1: APA conversion per AC-3.

### Task V1: gates
- [x] Step 1: `additions.py` over every chapter and the URL-set check, then every command in `run[]`; each must exit 0.

### Task D1: deliver
- [x] Step 1: commit by explicit path, `pr-registry open`, ask the merge question, then the deploy question. Carry the citation-rules plan close-out (its D1 box) into this PR.

## 8. Backlog (LATER)

- The other four books, one plan each, after this pilot merges: saat-dia-suka-tapi-kamu-tidak, simbolisme-alam-dalam-sastra (3 chapter URLs missing from Referensi), soft-power-jepang-lewat-manga-dan-anime (Referensi at 11,999 of 12,000 bytes), pelajaran-hidup-dari-harvest-moon-back-to-nature.
- Referensi years in struktur-dan-desain-organisasi taken from URL dates (Cross & Parker 2004, Only Dead Fish 2014, Boeing 2005) are unverified against the sources.

## Closeout status

- 2026-12-04: kept open (owner, "Keep it open"). Merged as #306 (667e7874), deployed with `deploy-website.sh` exit 0 and `migrate-to-d1.ts` exit 0; the live chapter 1 shows 0 citation links (5 before) and chapter 3 is still gated (401). Readiness is NOT-READY only because every tick is asserted (`skip_if: false`).
- Reopens: the owner answers a `Close plan` question for this plan.
- 2026-12-09: closed on the owner's word (GitHub issue audit session, AskUserQuestion "Close plans"). PR #306 merged and deployed (see above).
