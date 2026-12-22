# Spike: portrait book covers (2026-12-22)

## 1. Objective

- **Question this prototype answers:** can hand-composed SVG covers with real text slots, drawn without a browser, look varied and stay readable at phone size?
- **Approval:** `Probe` gate, 2026-12-22 (6 books, 3 directions).
- **Deliverable:** this report, the prototype and two preview images.

## 1b. Flow

```mermaid
flowchart LR
    accTitle: Book cover spike flow
    accDescr: The question leads to eighteen sample covers in three directions, which are measured and shown to the owner, who picks a mix of two directions.
    Q["Question: varied and readable covers without a browser?"] --> D["18 covers: 6 books x 3 directions"]
    D --> M["Measure size, similarity, readability"]
    D --> O{{"Owner picks a direction"}}
    M --> R["Decision: mix of B and C per book"]
    O --> R
```

## 2. Findings

| # | Hypothesis | Probe | Outcome |
|---|---|---|---|
| H1 | resvg and opentype.js can draw finished covers | 18 covers rendered at 1000 x 1500 in 4.0 s on the owner's laptop | Confirmed |
| H2 | A title stays readable in a two-column phone grid | Cover drawn 154 px wide at a 360 px viewport | Confirmed for titles, including the 64-character one. Subtitle and author are too small there, so the caption carries the author |
| H3 | A thumbnail comparison can detect covers that look alike | Mean Lab distance at 16 x 24 px over 19 covers | Confirmed on this sample: two versions of the relief book cover scored 17.7, the closest pair from different books 29.1, the median 59.8 |
| H4 | WebP can be produced without a new dependency | `Bun.Image` in Bun 1.5.0 | Confirmed: one cover is 15 KB at 320 px and 34 KB at 640 px, and two runs gave the same bytes |
| H5 | Covers outside `/books/` are cached by browsers | `curl -sI` on a share card, a favicon and a stylesheet on the live site | Disproven: every one was sent with `no-store` |

## 3. Directions shown to the owner

![Three directions](directions.webp)

- **A:** the current square art under a title panel. Fast, but one layout repeated for every book.
- **B:** a new illustration joined with the title.
- **C:** concept, type, pattern or texture.

The owner chose a mix of B and C, picked per book. Homepage mock at 360 and 1440 px:

![Homepage mock](homepage-mock.webp)

## 4. Limits

- The mock used sample dates, view counts and repeated covers.
- The similarity numbers come from 19 covers, so the threshold is checked again on the full set.
- AVIF was not evaluated properly; the build uses WebP.

## 5. Prototype

- `render.mjs` outlines the text slots and rasterises `src/*.svg` into `out/`. It needs `@resvg/resvg-js`, `opentype.js` and the `@fontsource` packages named in the SVG files, installed beside it.
- `similar.mjs` prints the closest pairs.
