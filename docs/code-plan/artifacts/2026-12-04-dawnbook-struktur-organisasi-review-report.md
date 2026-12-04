# Review report: Struktur dan Desain Organisasi (2026-12-04)

Plan: docs/code-plan/plans/2026-12-04-dawnbook-struktur-organisasi.md (task V3). Three independent staid reviewers, read-only, each with a 35-call budget.

| Reviewer | Scope | Verdict | Findings |
|---|---|---|---|
| A | facts, ch01-06, against research notes K1-K6 | correct | 0 blocker, 5 should, 9 nits |
| B | facts, ch07-13 and Referensi, against K7-K12 and two primary pages | not correct | 0 blocker, 5 should, 5 nits |
| C | voice and rules (sections 9, 14, 16, 21, 24, 29), all 13 files | correct with fixes | 0 blocker, 19 should, about 30 nits |

## Resolved

- Lewin's own terms: ch12 said Lewin used only "moving" and "freezing"; Burnes (2019) quotes Lewin's 1947 sentence with "unfreezing", "moving" and "freezing". Fixed in ch12 and in research notes K12-1. The ch12 state diagram now uses Lewin's labels (Unfreezing, Moving, Freezing); re-rendered, the orphan pruned.
- Boeing 787: the 35 percent Japanese work share now cites the MHI page (S21), and the delay and Charleston sentence cites SCMP (S19). Both were added to Referensi (33 entries).
- Hedges and attributions: "banyak ditinggalkan" became "tidak lagi sepopuler dulu" (ch05, K5-7). The author's readings are now labelled: RACI in the ch06 recap, Apple as the exception in ch04, the informal-network inference in ch10, the lean core stepping in in ch07, and internal competition in ch05. A universal claim about Apple's SVPs was cut, "berbulan-bulan" in ch12 was cut, and an unsourced guild gloss in ch07 was replaced with the plain mention.
- Section 21: the ch09 example duplicated the ch02 customer-exchange case and was replaced by a different announced example. The ch11 example was no longer an approval queue. Bridge scenes with a person (ch02, ch05) became plain sentences.
- Section 29: the ch05, ch08 and ch10 recaps are now paragraphs. The "kamu siap" bridges (ch03, ch10) were reshaped, and the ch08 and ch09 question bridges became statements. The repeated hedge "tanpa angka ..." was cut to one per chapter. ch11 disclaimers went from five to two, including the unverifiable "belum pernah diterbitkan atau diuji". The ch11 H3 was renamed so it no longer echoed ch10.
- Language: Pokoknya became Intinya, "tingginya perputaran karyawan", "organisasimu", "memberimu", "Rapormu", the quoted RACI summary and "ahli memimpin ahli", a parse fix in ch06, and the orchestra image is used once in ch07.

## Accepted without change

- ch01 and ch06 open with a question, not a scene (section 21 allows it).
- The ch11 closing image of an office moving house: an image without a named or acting person, and ch11's announced example is separate.
- Chandler is linked in ch01, ch05, ch08 and ch11. Each chapter is a separate page reached on its own, so the link stays.
- The ch03 McDonald's sentence keeps K3-6 wording and adds one hedged sentence ("bisa menjadi tulang punggung") as the author's reading.

## Evidence after fixes (logs in ~/.cache/tmp/dawnbook-struktur-organisasi/v1/)

- `DAWNBOOK_SDO_SOURCE=<notes> HEAVY_LOCAL=new-book-tests timeout 300 bun test --timeout 60000` over the book test, referensi-links, referensi-presence, known-misattributions and icon-unique: exit 0, 31 pass, 0 fail. The first run without `--timeout` exit 1: the all-books archive.org case timed out at 5 s on the USB HDD, then passed.
- `check-book-structure.ts <slug>` exit 0. `check:headings` exit 0. `check-repeated-headings.ts` exit 0. `check:voice` exit 0 (all books and `<slug>`). `check:diagrams` exit 0. `check:covers --book <slug>` exit 0. `typecheck` exit 0.
- NVMe build at HEAD plus the book: `bun run build` exit 0, SEO validation passed, indexing check passed. built-stats.ts is identical to the committed copy (`cmp` exit 0). This build ran before the final guild wording change, which is text only.
