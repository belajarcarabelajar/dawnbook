# Spec: book covers for every listed Dawnbook

- **Status:** Approved (`Spec` gate, 2026-12-22)
- **Date:** 2026-12-22
- **Path:** Architectural (a new cover pipeline, a new homepage card, a caching exception and changed repository rules)
- **Related:** [spike report](../spikes/2026-12-22-book-covers/report.md)

## Problem Statement

A visitor on the homepage sees 63 cards that share one layout: an emoji, a title and small details. Nothing shows what a book feels like, 11 books use the same brain emoji, and a phone fits one card per row. When a new book is written, no process gives it a designed cover.

## Solution

Every listed book gets a portrait cover whose type, colours, lettering and motif come from its own subject. The homepage becomes a grid of covers with a short caption: 2 columns on a phone, 4 on a tablet, 5 on a laptop. A link to a book's main page shows the same cover in chat previews. Each later book follows the same steps: a brief, a drawing, automatic checks and the owner's review.

## User Stories

1. As a reader, I want to recognise a book by its cover, so that I can choose by interest instead of reading 63 titles.
2. As a phone reader, I want two covers per row with readable titles, so that I can browse without endless scrolling.
3. As a tablet or laptop reader, I want more columns, so that the screen width is used.
4. As a reader in the light or dark theme, I want every cover to keep a visible edge, so that a white or black cover does not melt into the page.
5. As a reader, I want the author, date, chapter count, views and subject near the cover, so that no current information is lost.
6. As a reader, I want search, subject filter, sorting and pinning to work as before.
7. As a screen reader user, I want each book announced by its title, so that the picture is not the only carrier of the name.
8. As a keyboard user, I want the book link and the pin button to be separate stops with a visible focus.
9. As a returning reader, I want covers to come from my browser's storage, so that the homepage opens quickly on mobile data.
10. As a reader, I want an updated cover to appear at once, so that caching never shows an old one.
11. As a person receiving a shared book link, I want the preview to show the cover I will see on the homepage.
12. As the owner, I want to approve every subtitle before it is drawn.
13. As the owner, I want to review covers in Gwenview in batches of about 16, so that my notes improve the next batch.
14. As the owner, I want covers of different types, so that the homepage does not look like one template.
15. As an authoring agent, I want a written brief format and a type catalogue, so that I can design a cover without guessing.
16. As an authoring agent, I want a failed check to name the book, the rule and the fix.
17. As the owner, I want a book without a valid cover to stop the build, so that it cannot be deployed.
18. As the owner of the premium books, I want them left as they are, with the checks passing whether or not their folders are present.

## Implementation Decisions

- **Two files per book.** The cover brief records the cover type, subtitle, concept, colours, fonts and the chapter each motif comes from. The front cover is a 1000 x 1500 SVG. The existing square art stays, because chapter share cards use it.
- **Text stays text in the source.** The front cover holds text slots marked as title, subtitle or author. The build turns them into outlines with fonts from a fixed list. A title may be split over several slots with different sizes; joined in order, they must equal the book title.
- **Cover types (8):** scene illustration, object metaphor, typographic, rigid geometric, texture, comic or pop, diagram, and casual handwritten. Photographs are excluded.
- **Colour:** each palette is argued from the book's content in the brief. There is no fixed colour per subject.
- **Renderer:** the same resvg and opentype.js libraries as the share cards. WebP files at 320 and 640 px come from Bun's built-in image encoder, so no encoder dependency is added. The new dependencies are font packages, all under the SIL Open Font License, listed in the third-party notices.
- **Homepage card:** a container with one link around the cover and a separate pin button. The title is real text, hidden visually. The caption shows author, release time, chapter count, views, subject and pin. The eye and pin emoji become SVG icons; the book emoji and the FREE label leave the homepage. Cards are built newest first, so the browser does not fetch covers that are about to be sorted away.
- **Grid:** column width follows the viewport and never stretches, so a search with one result shows a normal-sized cover. Covers below the first rows load lazily, with reserved space to prevent layout shift.
- **Caching exception (owner, 2026-12-22):** only the covers folder may be stored by browsers. File names carry a content hash, so a changed cover has a new address. Cover requests pass through the middleware like every other path (changed after review: an excluded folder would let requests go around the access gate), so each cover file counts as one Function request the first time a browser loads it. Everything else keeps the no-caching rule.
- **Share cards:** the card for a book's main page shows the front cover. Chapter cards do not change.
- **Checks:** they run in the first build step, beside the current cover check.

| Check | Fails when |
|---|---|
| Files | the brief or front cover is missing, or a required brief field is empty |
| Text | joined title, subtitle or author differs from the book data |
| Size | the largest title slot is under 90 units (13.9 px in a 154 px cover) or any other title slot is under 44 |
| Bounds | a slot leaves the 30-unit margin |
| Contrast | measured on rendered pixels, a title is under 3:1 or a subtitle or author under 4.5:1 |
| Similarity | the thumbnail distance to another book is under 18 (set on the full set of 63 covers; the closest pair is at 20.3) |
| Variety | one type is used by more than 25% of the listed books |
| Grounding | the brief names no existing chapter of the book |
| Safety | scripts, external references, embedded images, emoji, or a font outside the list |

- **Premium books:** the checks cover listed books only and give the same result with or without the private folders present.

**Alternatives scored** (weights set first: variety 35, checkable 30, no heavy dependency 20, repeatable 15; scores are the author's judgment)

| Approach | Variety | Checkable | Dependency | Repeatable | Total |
|---|---|---|---|---|---|
| SVG drawn per book with text slots | 5 | 5 | 4 | 4 | 4.65 |
| Layout templates filled from data | 2 | 5 | 5 | 5 | 3.95 |
| Finished images made in a browser | 5 | 2 | 2 | 3 | 3.20 |

Variety decided it.

## Testing Decisions

- **What a good test is here:** it feeds a cover or a book folder to a public function or command and checks the reported rule, the produced file or the generated HTML. Each check has a fixture that must fail.

| Seam | What it catches | What it misses |
|---|---|---|
| Cover check command | every rule in the table above | whether a cover is beautiful or fits the topic; the owner's review covers it |
| Cover renderer | wrong size, unstable output, missing files | how the grid looks |
| Generated homepage HTML | missing cover, title, link or caption, wrong order, inline scripts | layout |
| Hub runtime functions | broken search, filter, sorting or pinning | layout |
| Generated headers and routes, then a local Pages server | caching applied to the wrong path | Cloudflare's production behaviour, checked after a deploy |
| Browser at 360, 820 and 1440 px, both themes (owner approved, 2026-12-22) | overflow, clipped text, lost cover edges | other browsers |

- **Prior art:** the current cover check, share card and hub page tests.

## Glossary

- **Front cover:** the portrait cover of a book, with its title, subtitle and author.
- **Cover art:** the existing square illustration without text, used on share cards.
- **Cover brief:** the per-book record of type, subtitle, concept, colours, fonts and motif sources, approved before drawing.
- **Cover type:** one of the eight visual approaches a front cover can take.
- **Text slot:** a text element in a front cover marked as title, subtitle or author.

## Out of Scope

- The three premium books: they are not listed on the homepage and their files live in the private repository.
- Showing the cover inside a book, and chapter share cards: the owner chose the homepage and main page card.
- Printed or store covers.
- Merge and deploy: each waits for the owner's explicit request.

## Outcome Check

N/A. The request is about how the homepage looks, and no click-through measurement exists today to compare with.

## Further Notes

- **Rules that change:** `GEMINI.md` sections 3 (caching exception), 13 (author line in the caption), 14 (the emoji is no longer shown on the homepage) and 27 (front covers), the cover rules document with a dispatch paragraph, and Phase B of the system rules.
- **Risk:** covers drawn in batches can drift toward one look. The variety and similarity checks run on every batch, and the owner sees each batch.
- **Risk:** Telegram keeps an old link preview until it is refreshed, as the cover rules already note.
- **Rollback:** revert the pull request. The square art, emoji files and database are untouched.

## Visual Map

```mermaid
flowchart LR
    accTitle: Book cover pipeline
    accDescr: Book content becomes a brief, the owner approves the subtitle, the cover is drawn and checked, the owner reviews it, and the build produces the homepage images and the main page share card.
    Content["Book content"] --> Brief["Cover brief"]
    Brief --> G1{{"Owner approves subtitles"}}
    G1 --> Draw["Front cover SVG with text slots"]
    Draw --> Check{"Automatic checks"}
    Check -- fail --> Draw
    Check -- pass --> G2{{"Owner reviews the batch"}}
    G2 -- revise --> Draw
    G2 -- approve --> Build["Build: outlines and WebP"]
    Build --> Home["Homepage grid"]
    Build --> Share["Main page share card"]
```

## Approval

| Gate | Answer | Date |
|---|---|---|
| Round 1 | All 63 listed books; cover plus short caption; one subtitle per book; colours per book, led by topic; browser check allowed; probe allowed | 2026-12-22 |
| Round 2 | Mix of directions B and C; update the main page share card; review in batches of about 16 | 2026-12-22 |
| `Intent` | Approve | 2026-12-22 |
| `Section` (homepage) | Approve | 2026-12-22 |
| `System` | Approve | 2026-12-22 |
| `Caching` | Yes, only the covers folder | 2026-12-22 |
| `Spec` | Approve | 2026-12-22 |
