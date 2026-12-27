# Review report: Bicarakan Ini Sebelum Menikah (2026-12-27)

Plan: docs/code-plan/plans/2026-12-27-dawnbook-pranikah.md (tasks V1, QZ, V2 and V3). All reviewers were read-only and had not written what they checked.

## Rounds

| Round | Who | Scope | Result |
|---|---|---|---|
| 1 | four fact reviewers, two cold readers | chapters 01 to 13 and Referensi | not correct; facts and wording fixed |
| 2 | fresh cold readers | chapters 01 to 13 | every chapter "can be followed", wording suggestions applied |
| 3 | two blind quiz solvers | 130 questions without the key | 130 of 130 match the key; 41 questions reworded |
| 4 | one blind quiz solver | the 41 reworded questions | 41 of 41 match; three explanations reworded |
| 5 | two final reviewers | every factual sentence against the notes, the seven content safety rules | 0 serious, 34 minor, all settled |

After round 5 five questions were adjusted to follow changed chapter sentences (02 #7, 04 #7, 05 #10, 08 #6, 11 #9). These passed the checker and the quiz tests and were not solved blind again.

## Facts corrected

- Ch02 reversed the reasons singles gave in the 2018 survey. Most went beyond social pressure.
- Ch07 gave a wrong income for one son-in-law, and ch08 a wrong view for one husband.
- Ch08 presented an online poll of volunteers as a survey of the population.
- Ch06 left out how courts treat a house that is still under a loan (decision 296 K/Ag/2025).
- Ch11 did not say that an online registration lapses after 15 working days.
- Ch12 listed fever only after two days as a danger sign. The 2019 ministry chart counts any fever, and the list now follows that chart.
- Ch04 had no line on a medical check after strangulation. It has one now, with its source.
- Ch10 did not say that women aged 36 and over are advised to see a doctor sooner.

## Defect found in the built pages

mdBook writes chapter 1 a second time as the book's index page, one folder higher. Two relative links in chapter 1, one of them to the chapter on unsafe relationships, broke there. A full path is no way out, because `cross-book-links.test.ts` allows it for other books only. Chapter 1 now names those chapters by number and points to the table of contents. A new test case failed before the change (exit 1) and passes after it (exit 0).

## Owner decision after the reviews

The owner looked at the cover and asked for his name alone on it, with Kania Salsabila credited on GitHub (2026-12-27, 23:30). `book.toml`, the cover, the test and the sentences written as "kami" (we) follow that. Only the voice of those sentences changed, no fact.

## Known limits

- No notary, health worker, psychologist, penghulu or registrar has read the book. Referensi says so.
- Several studies were read as an abstract, a press release or a science news item. Referensi names them.
- Not opened directly: Kepdirjen Bimas Islam 1221/2025, the full text of MK 69/PUU-XIII/2015, and the Kompilasi Hukum Islam on an official site (a copy at UIN Antasari was used).
- The book test was written while the chapters were being written, so it was not strictly test-first.
- The built pages were checked as HTML (titles, metas, links, the author name) and through the share-card previews. No browser view at desktop and phone width was possible on this machine, so AC-6 is met only in part.
- Chapters 2 to 13 need a sign-in, like every other book. That includes chapter 4 with its help numbers. Chapter 1, which is open to everyone, therefore names SAPA 129 and the police number 110 (added after round 5; book and quiz tests exit 0).
