# Learning ledger: dawnbook-pranikah (2026-12-27)

## Mistake log

| # | What happened | Cost | Caught by |
|---|---|---|---|
| 1 | Chapter 1 linked to other chapters with a relative path, which breaks on the book's index page | one rebuild | link check over the built HTML |
| 2 | A danger-sign list in chapter 12 was credited to a ministry book without a row in the notes, and the list told readers to wait two days with a fever | list rewritten from another ministry source | final reviewer |
| 3 | Sentences added after the fact review had no row in the notes | five facts read again | final reviewer |
| 4 | A shallow clone made the full build fail at the sitemap check | one rebuild | `bun run build` exit 1 |
| 5 | The synopsis grew past the cover height after a correction | one rebuild | `check:synopsis` |

## Candidate rules

| Rule | Class | Destination |
|---|---|---|
| WHEN chapter 1 links to another chapter of the same book → DO name it by number, NOT link it: a relative link breaks on the index page and `cross-book-links.test.ts` refuses the full path | mechanical | the book test of this change; could become a repository-wide gate |
| WHEN a health or legal sentence is added after the fact review → DO add its row to the notes in the same edit | judgement | project memory |
| WHEN the build runs on a cloud clone → DO fetch the full history first | mechanical | project memory |
