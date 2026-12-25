# Spec: Quiz for signed-in readers, reader points and profile

- **Status:** Approved (point rules, owner 2026-12-26: "Pakai ketiga aturan")
- **Date:** 2026-12-26
- **Path:** Architectural (new table, changed quiz API contract, two new hub pages)
- **Related:** `2026-12-09-dawnbook-quiz-design.md`, whose browser grading, `DELETE` rule for changed question counts and signed-out quiz this spec replaces

## Problem Statement

A signed-in reader's quiz score is saved, but it adds up to nothing: there is no profile and no points. The owner wants points that make readers read more, and wants to see which readers read and practise most during a campaign. Three things stand in the way.

- The browser graded the quiz and the API accepted any score, so a ranking could be faked with one request.
- Reading progress holds a list of finished chapters without a time per chapter, so "who read most in this period" has no answer.
- A saved best score shares one total with the latest score. When a chapter goes from 6 to 10 questions, an old 6/6 turns into 6/10.

## Solution

- The quiz is for signed-in readers. A visitor to a free first chapter sees how many questions wait and a sign-in button.
- The server grades. The page never holds an answer, and the browser sends the picked options instead of a score.
- Finishing a chapter and answering its quiz earn points. A reader sees them on `/profil`.
- An admin sees the most active readers on `/admin/pembaca`, for all time or for a period.

## Point rules (owner, 2026-12-26)

| Event | Points |
|---|---|
| A chapter read to the end, once per chapter | 20 |
| First attempt at a chapter quiz | up to 100, the share of right answers |
| A retake that beats the best score | half of the improvement |
| The ranking | admin only, because it holds names and email addresses |

A quiz is worth 100 points whatever its number of questions, so a chapter with 7 questions counts as much as one with 10. A reader who starts at 4 of 10 and retakes with 10 of 10 has 40 + 30 = 70 points, less than one who knew it all the first time.

Rules that follow from a fair ranking:

- A chapter counts as read once per reader, and at most one chapter a minute earns points. A chapter scrolled through faster still counts as progress and earns its points on a later visit.
- Only chapters in the build's `manifest.json` earn points, so an invented path earns nothing.
- Premium books earn no points: a campaign on the free books should not reward a purchase.
- Admin accounts are left out of the ranking.

## Implementation Decisions

### Server grading

Considered: (a) keep browser grading and flag odd scores, (b) answers bundled in the function, (c) answers in D1, (d) answers as a static file only the functions can read. Chosen: (d). It needs no seeding step, always matches the deployed pages, and does not grow the function bundle with every book.

- The build writes `output/quiz-keys/<slug>.json`. The middleware answers 404 for that folder to everyone, admins included, in every spelling. The functions read it through the `ASSETS` binding.
- `GET /api/quiz/questions?bookSlug=&chapterPath=` gives questions and options, the saved score, and a `version` (a hash of the chapter's questions). 401 signed out, 404 without a quiz.
- `POST /api/quiz` takes `{ bookSlug, chapterPath, version, answers }`, where `answers` holds one option index per question. It returns the score, the key and the explanations. 409 when the questions changed since the page loaded them.
- Limit: the repository is public and holds `data/quiz`, so a determined reader can look the answers up on GitHub, as they can in the chapter itself. Server grading stops made-up scores, not looking things up.

### Scores (`0011_quiz_best_total.sql`)

`quiz_scores` gets `best_total`. The best is the higher share of right answers; on a tie the newer question set wins. No row is deleted when a question set changes. The migration is exact when it runs before or together with the 10-question sets. When they were live first, it gives an old best its old total back where the row still shows it.

### Points (`0012_point_events.sql`)

`point_events` is an append-only ledger: `user_id`, `kind` (`read`, `quiz`, `quiz_retake`), `book_slug`, `chapter_path`, `points`, `carried_over`, `created_at`. A total is a sum, a period is a date range, and a later change of the rules does not touch points already earned.

- A partial unique index allows one `read` and one `quiz` event per reader and chapter.
- The quiz event and the score are written in one D1 batch, so two requests at once cannot both count as the first attempt.
- Existing data carries over with `carried_over = 1`: each finished chapter gives its `read` event, each saved best score its `quiz` event. Their dates are the last known ones, so a period leaves them out and "all time" includes them. Scores from before server grading were sent by the browser and cannot be checked, so a campaign uses a period.
- A score the old code saves between the migration and the deploy gets its first-attempt event with the reader's next attempt.

### Pages

- `/profil` (`noindex`): total points, points this month, chapters read, quizzes taken, progress per book, latest points, how points work, and who can see them.
- `/admin/pembaca` (`noindex`): the 200 readers with the most points, with an optional period in Jakarta time. The edge asks for a session, and `GET /api/admin/readers` answers 403 to anyone who is not an admin.
- The site has no privacy text. The profile page states that the managers of Dawnbook can see name, email and points, for example to pick the winners of a campaign.

## Testing Decisions

| Seam | What it catches | What it misses |
|---|---|---|
| API handlers against SQLite with the real migrations | access, validation, grading, point rules, period limits | D1's own limits |
| Migrations applied to a database with rows in it | lost or changed scores, wrong carry-over, both deploy orders | the size of the production tables |
| Middleware with each spelling of the key folder | a leaked answer key | Cloudflare's own routing |
| Quiz and hub scripts in a small DOM | states, focus, what is sent | layout, checked by eye at phone, tablet and desktop width |

## Out of Scope

- A public ranking, levels, badges, streaks and prizes: not asked for.
- Quizzes for the other books: the batches of the quiz task.
- An export of the ranking: added when a campaign needs it.

## Rollout

1. Deploy `0011` and `0012` with the code in one run of `scripts/deploy-website.sh`; it applies migrations before it uploads the pages.
2. Merge the 10-question sets before that same deploy, or deploy them after it. Both keep every saved score exactly.
3. The admin page needs an account with `role = 'admin'` (`CONTRIBUTING.md`).

Rollback: deploy the commit before. The old code keeps working with both migrations applied: it does not read the new table, and the new code recognises a `best_total` that the old code left behind.

## Visual Map

```mermaid
flowchart TD
    accTitle: Quiz grading and reader points
    accDescr: The build writes a question count into each chapter page and the answer keys into a folder only the functions can read. The server grades answers, saves the score and adds point events, which the profile page and the admin list read.
    Data["data/quiz"] --> Build["build"]
    Build --> Page["chapter page: question count only"]
    Build --> Keys["quiz-keys: answers, closed at the edge"]
    Page -->|"questions, answers"| API["quiz API"]
    Keys --> API
    API --> Scores[("quiz_scores")]
    API --> Points[("point_events")]
    Page -->|"chapter finished"| Progress["progress API"]
    Progress --> Points
    Points --> Profile["/profil"]
    Points --> Admin["/admin/pembaca, admin only"]
```
