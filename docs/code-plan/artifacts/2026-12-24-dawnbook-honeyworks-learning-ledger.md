# Learning ledger: dawnbook-honeyworks (2026-12-24)

## Mistake log

| # | What happened | Cost | Caught by |
|---|---|---|---|
| 1 | The notes called the 2017 song "that new version" and a writer turned it into "versi kedua"; nobody had looked for versions between 2011 and 2017 | 3 chapters edited | round 1 reviewer A |
| 2 | The notes banned a claim (a couple's ending) because no source had been found yet, and the chapter then told readers the question was open, while a source already in the table answered it | one paragraph rewritten | round 1 reviewer B |
| 3 | The parent dropped source rows from Referensi by hand as "unused" without checking the chapters | 5 entries added back, new test | round 1 reviewer D |
| 4 | Page titles were shortened in the source table while Referensi promised the original titles | 20 titles replaced | round 1 reviewer D |
| 5 | A build was started without awaiting it in the script, so it never ran | one lost start | the late output of the script |

## Candidate rules

| Rule | Class | Destination |
|---|---|---|
| WHEN research notes ban or leave open a story outcome → DO check the sources already in the table for it and write "not found in S1 to Sn", NOT let the chapter say it is open | judgement | project memory new-book-authoring-traps |
| WHEN a song, book or film has a "new version" → DO list every earlier version with its date in the notes, NOT only the two the outline needs | judgement | project memory new-book-authoring-traps |
| WHEN Referensi is built from a source table → DO let a test compare the rows that name a chapter with the entries, NOT a hand-made drop list | mechanical | the book test of this change; project memory |
