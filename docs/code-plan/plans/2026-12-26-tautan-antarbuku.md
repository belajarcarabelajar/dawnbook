---
schema: ultra-plan/v1
plan_id: 2026-12-26-tautan-antarbuku
status: Complete
version: 1
runner_contract: true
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
    impacts: ["chapter gates - bun run scripts/check-voice.ts", "quiz evidence quotes - bun test tests/books/quiz-data.test.ts", "page descriptions built from the first paragraph - rg -n extractLeadText scripts/inject-gating.ts"]
    files: { create: [tests/books/cross-book-links.test.ts], modify: ["books/*/src/content/*.md"], test: [tests/books/cross-book-links.test.ts] }
    idempotency_key: "T1:cross-book-links"
    skip_if: "HEAVY_LOCAL=tests bun test tests/books/cross-book-links.test.ts"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=tests bun test tests/books/cross-book-links.test.ts"
        expect_exit: 1
        retry: 0
      - cmd: "HEAVY_LOCAL=tests bun test tests/books/cross-book-links.test.ts"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-structure bun run check:structure"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-voice bun run check:voice"
        expect_exit: 0
        retry: 0
---
# Cross-book links in the free books

**Goal:** Let a reader (and a crawler) move from a sentence about a subject to the free book on that subject.

**Architecture:** Plain Markdown links on words that already stand in a chapter. The target is always the book root, `/books/<slug>/`, which is public, indexable and the canonical of chapter 1. No sentence is added, removed or reworded.

**Scope:** 136 links in 52 books to 46 books. The owner approved a design with 140; four were dropped because their words were too general or the target was not about them, and 10 anchors were widened to say more. At most one link to the same book per chapter.

**Non-Goals:** No "Buku terkait" component, no quiz change, no edit of `MDBOOK_SYSTEM_RULES.md`, no deploy, no promise about rankings.

**Visual Map:**

```mermaid
flowchart LR
    accTitle: Cross-book link work
    accDescr: The owner approves the design, the links are added with a guard test, the gates run, and a pull request waits for review.
    G{{Design approved by the owner}} --> T1["T1: add links and guard test"]
    T1 --> V["Verify: test, structure, voice, headings, quiz data"]
    V --> P["Pull request, owner reviews"]
```

**Acceptance Criteria:** AC-1 every cross-book link points at an existing listed free book root and never at its own book. AC-2 removing the link markup gives back the original chapter text. AC-3 the content gates and the quiz data test stay green.

**Traceability:**

| AC | Task | Check | Evidence |
|---|---|---|---|
| AC-1 | T1 | `bun test tests/books/cross-book-links.test.ts` | exit 0 |
| AC-2 | T1 | word diff of `origin/main` with link markup stripped | empty diff |
| AC-3 | T1 | `check:structure`, `check:voice`, `check:headings`, quiz data test | exit 0 |

**Assumptions & Open Questions:** The four books with quizzes get at most two links each, outside the quoted sentences, because another pull request adds questions to them.

**Risks & Rollback:** A new quiz quote may fall on a linked sentence; the quiz data test names it. Rollback is a revert of the pull request.

## Tasks

### Task T1: Links and guard test

- [x] Step 1: Write the guard test and see it fail (exit 1, 2 books linked where 50 are expected)
- [x] Step 2: Add the links, reading each passage (136 links in 123 chapters)
- [x] Step 3: Run the guard test and the content gates (guard, quiz data, structure, voice, headings, embeds: exit 0)
- [x] Step 4: Compare the stripped text with `origin/main` (123 files, no difference)
- [x] Step 5: Commit and open the pull request

## Closed (2027-01-02)

Closed by the owner after an audit of the open plans.

- Delivered in pull request #353 (0ee166b6), with `tests/books/cross-book-links.test.ts`.
- No test was run again for this note.
