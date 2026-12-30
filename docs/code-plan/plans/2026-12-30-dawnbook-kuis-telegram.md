---
schema: ultra-plan/v1
plan_id: 2026-12-30-dawnbook-kuis-telegram
status: InProgress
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
    impacts: ["old-book broadcast shares state.ts and run.ts - bun test tests/scripts/broadcast tests/scripts/broadcast-old-books.test.ts"]
    files: { create: [scripts/broadcast/poll.ts, tests/scripts/broadcast/poll.test.ts], modify: [scripts/announce-new-books.ts, scripts/broadcast/state.ts, scripts/broadcast/run.ts], test: [tests/scripts/broadcast/run.test.ts] }
    idempotency_key: "T1:poll-send-and-close"
    skip_if: "bun test tests/scripts/broadcast/poll.test.ts"
    verify_exit: 0
    run:
      - cmd: "bun test tests/scripts/broadcast/poll.test.ts"
        expect_exit: 1
        retry: 0
      - cmd: "bun test tests/scripts/broadcast"
        expect_exit: 0
        retry: 1
  - id: T2
    depends_on: [T1]
    impacts: ["data/quiz is only read - git diff --exit-code origin/main -- data/quiz"]
    files: { create: [scripts/telegram-quiz.ts, data/telegram-quiz.json, tests/scripts/telegram-quiz.test.ts], modify: [scripts/broadcast-old-books.ts], test: [] }
    idempotency_key: "T2:quiz-queue-and-cli"
    skip_if: "bun test tests/scripts/telegram-quiz.test.ts"
    verify_exit: 0
    run:
      - cmd: "bun test tests/scripts/telegram-quiz.test.ts"
        expect_exit: 1
        retry: 0
      - cmd: "bun test tests/scripts/broadcast tests/scripts/telegram-quiz.test.ts tests/scripts/broadcast-old-books.test.ts"
        expect_exit: 0
        retry: 1
      - cmd: "bun run typecheck"
        expect_exit: 0
        retry: 0
  - id: T3
    depends_on: [T2]
    impacts: ["GEMINI.md sections 28 and 33, read through the CLAUDE.md and AGENTS.md symlinks - bun ~/vivera/scripts/check-copy-rules.mjs --diff origin/main"]
    files: { create: [scripts/systemd/dawnbook-kuis.service, scripts/systemd/dawnbook-kuis.timer], modify: [GEMINI.md, docs/rules/telegram-announcements.md], test: [] }
    idempotency_key: "T3:units-and-rules"
    skip_if: "systemd-analyze --user verify scripts/systemd/dawnbook-kuis.service scripts/systemd/dawnbook-kuis.timer"
    verify_exit: 0
    run:
      - cmd: "systemd-analyze --user verify scripts/systemd/dawnbook-kuis.service scripts/systemd/dawnbook-kuis.timer"
        expect_exit: 0
        retry: 0
      - cmd: "bun ~/vivera/scripts/check-copy-rules.mjs --diff origin/main"
        expect_exit: 0
        retry: 0
  - id: T4
    depends_on: [T3]
    impacts: ["one quiz and one poll in the owner's private chat with the bot, never the group - bun run scripts/telegram-quiz.ts status"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T4:private-chat-proof"
    skip_if: "false"
  - id: T5
    depends_on: [T1, T2, T3, T4]
    impacts: ["Dawnbook Telegram group (1,618 members) and the paused healthchecks.io check dawnbook-broadcast - systemctl --user list-timers dawnbook-kuis.timer"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "T5:timer-enabled"
    skip_if: "systemctl --user is-enabled dawnbook-kuis.timer"
---
# Telegram Quiz and Poll Implementation Plan

> For agentic workers: REQUIRED EXECUTION METHOD: inline plan execution. T1 to T3 share run.ts and its types, so they are one sequence. Steps use checkbox syntax.

**Goal:** give the 1,618 members of the Dawnbook Telegram group something to answer every evening, as a two-week trial from Monday 2027-01-04 to Sunday 2027-01-17.

**Architecture:** the guarded run of the finished old-book broadcast (`scripts/broadcast/run.ts`: lock, 19.00 to 21.59 WIB window, one post per WIB day, in-flight record, no send retry, pause on doubt) also sends a poll item. `scripts/broadcast/poll.ts` holds the `sendPoll` and `stopPoll` calls. `scripts/telegram-quiz.ts` builds a frozen queue from `data/telegram-quiz.json`, which names each question by book, chapter and index and holds the Sunday poll text; the questions are read from `data/quiz`.

**Tech Stack:** Bun 1.5.0, TypeScript, systemd user timer, Telegram Bot API.

**Active Project Profile:** `~/Proyek/dawnbook`, branch `2026-12-30-dawnbook-kuis-telegram/kuis-telegram`, rules in `GEMINI.md`.

**Project Commands:** `bun test tests/scripts/broadcast tests/scripts/telegram-quiz.test.ts tests/scripts/broadcast-old-books.test.ts` and `bun run typecheck`, both through `ma-run` (global A47).

**Protected Boundaries:** `data/quiz` is read only. The state in `~/.local/state/dawnbook-broadcast/` (59 of 59 sent) is never touched. No token, chat id or invite link in the repository.

**Spec:** this file; the owner chose "Daily quiz + Sunday poll" on 2026-12-30.

**Scope:** 12 hand-picked quizzes (Monday to Saturday), 2 Sunday polls, a button to the chapter under each quiz, vote counts, one timer, and the rule text.

**Non-Goals:** automatic question picking, a leaderboard, opening the group chat, chapter excerpts, any change to website quizzes or points.

**Visual Map:**

```mermaid
flowchart LR
    accTitle: Telegram quiz and poll tasks
    accDescr: Poll sending comes first, then the queue and command, then units and rules, then a proof in a private chat, and the timer is enabled only after the owner approves.
    G1{{Design approval}} --> T1[T1 Send and close polls]
    T1 --> T2[T2 Frozen queue and command]
    T2 --> T3[T3 Units and rules]
    T3 --> T4[T4 Proof in private chat]
    T4 --> T5[T5 Enable the timer]
    T1 --> T5
    T2 --> T5
    T3 --> T5
    G2{{Owner approves the real messages}} --> T5
    T5 --> V[Verify first post and review after two weeks]
```

**Reasoning Lenses:** core, failure modes (duplicate or late post, a missed day), audience (members can vote and react, not write).

**Acceptance Criteria:**

- [ ] AC-1: a quiz item is sent as one anonymous Telegram quiz with the right answer, its explanation and a button to its chapter.
- [ ] AC-2: a quiz is never sent on a Sunday and a Sunday poll never on another day; a missed day moves nothing onto the wrong weekday.
- [ ] AC-3: a failed or unclear send pauses the job and is never retried, as in the old-book broadcast.
- [ ] AC-4: a poll older than three days is closed and its number of voters is stored; a failed close never blocks the next post. An item without a message id is shown as not counted.
- [ ] AC-5: `init` refuses a question over Telegram's limits (question 300, option 100, explanation 200 characters), a premium book, an unknown reference, and a question that changed after the approval.
- [ ] AC-6: every old-book broadcast test still passes.
- [ ] AC-7: an empty queue notifies once and sends nothing more.
- [ ] AC-8: sections 28 and 33 of `GEMINI.md` state the exception and the kill switch.
- [ ] AC-9: one quiz and one poll are seen in a private chat before the group gets any.

**Traceability:**

| AC | Task | Check | Evidence |
|---|---|---|---|
| AC-1, AC-3, AC-4 | T1 | `bun test tests/scripts/broadcast/poll.test.ts` | request body, pause and close cases |
| AC-6 | T1 | `bun test tests/scripts/broadcast` | existing cases unchanged |
| AC-2, AC-5, AC-7 | T2 | `bun test tests/scripts/telegram-quiz.test.ts` | weekday, limit and empty-queue cases |
| AC-8 | T3 | `git diff origin/main -- GEMINI.md` | rule text |
| AC-9 | T4 | `bun run scripts/telegram-quiz.ts status` | owner sees both messages |

**Assumptions & Open Questions:** questions stay private on the website (section 33), but the group may show those named in `data/telegram-quiz.json`; the owner accepted this when choosing the plan. `data/quiz` is already readable in this public repository, which is reported to the owner and not changed here. The private chat for T4 is asked for at T4.

The button opens a chapter that needs a sign-in for 10 of the 12 quizzes, so the link check reads the open book page (found by a live check on 2026-12-30).

**Dependencies & Impact:** `scripts/broadcast/{state,run}.ts` gain optional fields; the old broadcast is finished and its timer disabled.

**Risks & Rollback:** kill switch `systemctl --user disable --now dawnbook-kuis.timer`; revert is the kill switch, removing both unit files, and reverting the pull request.

**Security & Compatibility:** the token is read from `~/cloudflare/.env` and redacted from errors.

**Operations & Rollout:** state in `~/.local/state/dawnbook-kuis/`. The healthchecks.io project is full (20 of 20), so the unit pings the paused check `dawnbook-broadcast`, which has the same daily schedule. After 2027-01-17 the stored voter counts decide whether to go on.

**Documentation:** `GEMINI.md` sections 28 and 33, `docs/rules/telegram-announcements.md`, `~/.config/systemd/user/TIMERS-NOTES.md`.

### Task T1: Send and close polls

- [x] Step 1: write failing tests for the `sendPoll` body, `stopPoll`, the pause on failure and the close after three days
- [x] Step 2: extend `QueueItem` and `SentItem`, add `poll.ts`, and let `runOnce` send a poll item
- [x] Step 3: run the broadcast tests

### Task T2: Frozen queue and command

- [x] Step 1: write failing tests for the weekday choice, the limits, premium books and the empty queue
- [x] Step 2: write `data/telegram-quiz.json` with the approved 12 questions and 2 polls
- [x] Step 3: write `scripts/telegram-quiz.ts` with init, run, status, pause and resume
- [x] Step 4: run the tests and the typecheck

### Task T3: Units and rules

- [x] Step 1: write the service and the timer, and verify them
- [x] Step 2: update sections 28 and 33 and the detail file

### Task T4: Proof in private chat

- [ ] Step 1: send one quiz and one poll to the owner's private chat with the bot, and get approval

### Task T5: Enable the timer (terminal)

- [ ] Step 1: after the merge and the owner's approval, run init, install the units with the local healthchecks.io drop-in, resume that check, and enable the timer
- [ ] Step 2: check the first post on 2027-01-04
