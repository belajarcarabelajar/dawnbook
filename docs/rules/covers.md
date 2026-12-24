# Book covers and share cards

Two files per book, with different jobs:

| File | What it is | Where readers see it |
|---|---|---|
| `books/<slug>/front-cover.svg` | The book cover: 1000x1500, with title, subtitle and author | Homepage grid, the book's main page, its share card, and the homepage share card |
| `books/<slug>/cover.svg` | A 630x630 illustration without text | Share cards of the chapters |

## Front covers (added 2026-12-22)

Every listed book has one. Premium books (section 30 of `GEMINI.md`) are not listed and have none. The owner's rule: a cover follows the title and content of its own book, never the look of the website, and no two books look alike.

### Steps for one book

Start when the chapters and `SUMMARY.md` are final.

1. **Read the book:** `book.toml`, `SUMMARY.md`, chapter 1 and the chapters that hold its strongest image or comparison.
2. **Write the brief,** `books/<slug>/front-cover.json` (fields below). Compare it with the other books, so that type, background colour and first font are not all the same as in one of them:
   ```bash
   jq -r '[input_filename, .type, .palette[0], .fonts[0]] | @tsv' books/*/front-cover.json
   ```
3. **Check it:** `HEAVY_LOCAL=one-cover bun run check:front-covers --book <slug> --briefs-only`.
4. **Draw** `books/<slug>/front-cover.svg` (format and design rules below).
5. **Look at it:** `bun run covers:preview <slug> --out <dir>` writes `<slug>.png` (1000 px wide) and `shelf.png` (as small as on a phone). Open both, name the weakest part, fix it, and look again; at least two rounds. Then pass two or three other slugs too: `sheet.png` and `shelf.png` show the covers side by side.
6. **Check it:** `HEAVY_LOCAL=one-cover bun run check:front-covers --book <slug>` exits 0, and so does the run without `--book`, which also counts how often each type is used.
7. **Show the owner** the subtitle and the cover (on this PC: `gwenview <dir>/<slug>.png`) and wait for approval before the book ships.

### The brief

```json
{
  "type": "object-metaphor",
  "subtitle": "Kenapa bensin tetap dibeli walau harganya naik",
  "concept": "What the cover shows, why it fits this book, and why these colours.",
  "palette": ["#f8f0b2", "#cf2330", "#2a1519"],
  "fonts": ["dm-sans-800", "dm-sans-600"],
  "motifs": [{ "what": "rubber band pulled out of shape", "chapter": "content/01_example.md" }]
}
```

- `palette` starts with the background colour. `fonts` lists exactly the fonts the text slots use, the main title font first (ids in `scripts/covers/fonts.ts`).
- `motifs` names the chapter each drawn thing comes from, relative to `src/`. A motif the book does not mention does not belong on the cover.
- **Subtitle:** one everyday Indonesian phrase of about 32 to 60 characters that says what the reader gets. It claims nothing the chapters do not say. No colon, em dash, hyperbole or literal translation of an English term, and a sentence shape that other subtitles have not worn out. The check refuses a colon and an em dash; the rest is judged by eye, like the order of the fonts and whether the palette matches the drawing.

| Type | The cover is carried by | Suits |
|---|---|---|
| `scene` | a place with one small figure or event | stories, history, feelings |
| `object-metaphor` | one object that stands for the idea | economics, habits, technology |
| `typographic` | the title words, arranged so that they show the idea | language, logic, crises |
| `geometric` | shapes, optical patterns, tiles | theory, perception, systems |
| `texture` | a material that fills the page (stone, clay, paper, canvas) | philosophy, culture, resilience |
| `comic` | panels, balloons, halftone dots, thick outlines | pop culture, everyday traps |
| `diagram` | a drawing that explains, without labels | methods, processes, organisations |
| `handwritten` | marker, brush or crayon lettering with loose drawings | personal advice, learning, children |

No type may cover more than 25% of the books.

### File format

- `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1500" width="1000" height="1500">`, at most 100 KB, with an opaque background up to every edge. The same elements are allowed as in `cover.svg` below; filters, gradients, masks and patterns work.
- Text is written only as slots, directly under `<svg>` and never inside a group. The renderer turns them into outlines, so no font is needed where the cover is shown:
  ```xml
  <text data-slot="title" data-font="dm-sans-800" x="60" y="220" font-size="150" fill="#2a1519">Elastisitas</text>
  ```
- Required: `data-slot` (`title`, `subtitle` or `author`), `data-font`, `x`, `y`, `font-size` and `fill` (`#rrggbb`), with the values in double quotes. The fonts hold Latin letters only. Optional: `text-anchor`, `letter-spacing`, `transform="rotate(angle x y)"`, `stroke` with `stroke-width`, `data-case="upper"`, `data-shadow="dx dy #rrggbb"`. Any other attribute fails.
- The title slots, joined with a space in document order, equal the `book.toml` title; the subtitle slots equal the brief's subtitle; one author slot equals the author (several authors are joined with a comma and a space). With `data-case="upper"` the text is still typed as in `book.toml`. Break lines between words, never inside one.
- Largest title slot at least 90 units (better 120 or more), other title slots at least 44. Text stays 30 units inside the edge, better 55 to 70.

### Design rules

- One idea with one focal point that reads at 154 px wide. Big silhouettes, few parts, clear light and dark.
- Title and artwork share the composition (aligned edges, overlap, a shape that makes room for the words). A picture under a text panel is the thing to avoid.
- Colour, typeface and mood come from the subject: strict or loose, formal or playful, as the book is.
- Objects have believable proportions; simplify a clumsy shape until it looks deliberate. People are simple figures without facial likeness.
- Never: letters or digits drawn as shapes, logos, national flags, brand marks, known characters, recognizable people, a copy of an existing cover, gore, gradients as filler, stock ornaments, a frame around the cover.

### What the check covers

`check:front-covers` [`--book <slug>`] [`--books-file <file>`] [`--briefs-only`] [`--root <dir>`]. Without `--book` and `--books-file` it reads all listed books. Rules: `missing-brief`, `brief`, `motif-chapter`, `missing-cover`, `title`, `subtitle`, `author`, `brief-fonts`, `slot`, `title-size`, `bounds`, `contrast` (3:1 for the title, 4.5:1 for subtitle and author, measured on the drawn pixels), `covered` (artwork over the text), `background` (a see-through spot), `similar` (average colour distance between two 16x24 thumbnails below 18; the closest approved pair is at 20.3), `variety`, and the safety rules of the square illustration. It cannot judge whether a cover is good or true to the book; step 5 and the owner do.

### How the build uses it

- `scripts/covers/images.ts` writes each cover as WebP, 320 and 640 px wide, to `output/covers/<slug>-<hash>-<width>.webp`. The hash comes from the content, so browsers may keep these files for a year; everything else stays uncached (`GEMINI.md` section 3). The folder is emptied before each build. Covers go through `functions/_middleware.ts` like every other path: never add a `_routes.json` that excludes a folder, because the gate must see every path as the static server will read it.
- `scripts/builder/book-grid.ts` builds the homepage grid and fails when a listed book has no cover image. `scripts/render-og-cards.ts` puts the cover on the main page's share card.
- `scripts/builder/book-info.ts` adds the cover block to the main page of each listed book (next part). It uses the same `/covers/` files as the homepage, so Google sees one image URL per size.
- `renderHomeCardFile` in `scripts/render-og-cards.ts` writes the homepage share card, `output/og/home.png`, from the five books in `HOME_COVER_SLUGS`. The build fails when one of them has no front cover; replace the slug when such a book is removed.

### The cover block on a book's main page (added 2026-12-23)

The owner chose this layout from mockups (`docs/code-plan/artifacts/2026-12-23-dawnbook-cover-seo/`). The earlier versions had three short lines beside a tall cover, and the owner found them unbalanced. So the text column is filled. Since 2026-12-24 the synopsis fills it down to the foot of the cover (see "Synopsis" below) and the data table runs over the full width under both.

- **Where:** only `/books/<slug>/`. The chapter 1 file, premium books, `404.html`, `toc.html` and `print.html` have no block.
- **Order in the build:** after `inject-gating`, which takes the meta description from the first paragraphs of the page. Moving the block earlier would change the descriptions.
- **Data:** nothing is typed by hand.

| Cell | Source |
|---|---|
| Bidang | `subject_label` in `book.toml` |
| Isi, Daftar bab | `SUMMARY.md` |
| Waktu baca | words in the chapters divided by 200, rounded to 5 minutes (a chapter: to 1 minute) |
| Rujukan | lines with a link in the Referensi chapter |
| Diagram | `mermaid` blocks in the chapters |
| Terbit | the release date of the homepage card (`GEMINI.md` section 12) |
| Akses | "Gratis, pakai akun", because chapter 2 and later need a sign-in |

  A cell without data is left out, and Bahasa goes with it when the pairs would become uneven.
- **Start and resume button (owner, 2026-12-23):** the main page never opens a chapter by itself. The strip under the cover starts as "Mulai baca" (chapter 1). For a signed-in reader with saved progress, `showReadingPlace` in `books/shared-script.js` turns it into "Lanjut baca": the last chapter read, or the next one when that chapter is finished. It also shows how many chapters are finished and marks them in the list. The main page holds the text of chapter 1, so scrolling to its end counts as finishing chapter 1 and never moves the saved place. Premium books have no cover block and still open the last chapter read. Test: `tests/books/shared-script-book-page.test.ts`.
- **CSS:** `.dawnbook-buku-*` in `books/shared-header.css`. The layout follows the width of the text column through container queries: side by side from 740 px with the data table below in four columns of two rows, stacked below that, and label over value in the table up to 479 px. The block keeps the 1 cm gap of `GEMINI.md` section 4.
- **Check:** `scripts/check-indexing-output.ts` fails the build when a book with a cover has no block on its main page, or when the homepage share image is missing.

### Synopsis, the text beside the cover (owner, 2026-12-24)

- **What went wrong:** the block showed the search engine `description` (100 to 160 characters), so 43 to 123 px beside every cover stayed empty (measured at 1440 px on 64 books). The owner called it far too short and asked for a rule and a guard, so that it never happens again.
- **What it is:** `synopsis = "..."` in `book.toml` under `[preprocessor.dawnbook]`, before `[output.html.print]`. One paragraph a visitor who knows nothing about the subject understands: a concrete sentence about the subject itself with its term explained, then what the book walks through with two to four concrete things from the chapters, then what the reader can understand or do afterwards. Everything in it is in the book. "kamu", no colon, emoji, em dash, link, Markdown, double quote or contrast framing.
- **Length:** it ends within 18 px of the foot of the cover at the desktop width. That is 10 to 12 lines of about 50 characters, depending on the height of the title and subtitle, so roughly 480 to 620 characters. `description` keeps its own job and length (GEMINI.md section 8).
- **Gate:** `scripts/check-synopsis.ts` (in the build; alone `HEAVY_LOCAL=check bun run check:synopsis [--book <slug>]`) counts the lines with the fonts of the site (`scripts/builder/synopsis-fit.ts`) and says how many are missing or too many. Its title heights matched Chromium within 1.5 px on all 64 books on 2026-12-24. The numbers in that file mirror `.dawnbook-buku` in `books/shared-header.css`: change both together and measure again in a browser.
- **Look at it:** after writing a synopsis or changing the block, build the book and look at a screenshot at 1440 px and at phone width.
- **Revert:** remove `synopsis` from the book.toml files, `dawnbook-buku-lengkap` from `book-info.ts` and `shared-header.css`, and the gate with its call in `scripts/build.ts`; the block then shows `description` again.

### Dispatch paragraph

Every dispatch that creates a front cover carries this text:

```text
Front cover (Dawnbook docs/rules/covers.md, "Front covers"; read that part first). Write books/<slug>/front-cover.json and books/<slug>/front-cover.svg, and touch nothing else.
The cover follows this book's title and content, not the website, and looks like no other cover: read SUMMARY.md, chapter 1 and the chapters with the strongest image, then compare type, main colour and first font with the other front-cover.json files.
One idea, one focal point, readable at 154 px wide. Title and artwork share the composition. Text only as data-slot text directly under svg; title and author exactly as in book.toml.
No letters drawn as shapes, logos, flags, brand marks, known characters, recognizable people or existing covers.
After each drawing run bun run covers:preview <slug> --out <scratch dir>, Read <slug>.png and shelf.png, name the weakest part and fix it; at least two rounds. Finish with HEAVY_LOCAL=one-cover bun run check:front-covers --book <slug> at exit 0.
Report the subtitle, one line on what the cover shows, its weakest part, and the path of the preview. The parent shows subtitle and cover to the owner before the book ships.
```

### Revert

Revert the pull request of plan `2026-12-22-dawnbook-book-covers`. The homepage returns to text cards and the main page's share card to the square illustration; no database or square art changes.

## Square illustration and share cards

Moved verbatim from `GEMINI.md` on 2026-11-15, when the always-loaded instruction files were compacted under the 150k-character limit. `GEMINI.md` keeps the binding summary of each rule and points here; each heading below names the `GEMINI.md` section the text belongs to. Read this file before the work its pointer in `GEMINI.md` names. In the moved text, "this section" and "this file" mean the `GEMINI.md` section named in the heading.

### From section 27 (Book Covers and Share Cards (Added 2026-10-21))

- **Renderer:** `scripts/og/cards.ts` and `scripts/render-og-cards.ts`, run inside `bun run build` with satori and `@resvg/resvg-js` (pinned devDependencies, fonts from `@fontsource`), so CI needs no browser and the same inputs give the same bytes. The title size is the largest of 58 to 30 px at which every word fits the 466 px panel and the title wraps into at most 4 lines (widths measured with `opentype.js`, with a line break allowed after a hyphen as satori does): Syne is wide, and at weight 800 the word "Perkembangan" alone was 721 px at 58 px. Every `new Resvg(...)` MUST pass `font: { loadSystemFonts: false }`: the SVGs hold no text (satori outlines it), and the default system-font scan made each card about 90 ms slower. Measured 2026-10-21 on this laptop: 809 cards for 59 books in 46 s of a 53 s `bun run build` (107 s for the cards before the fix), 93 MB under `output/og/`.
- **Gate:** `HEAVY_LOCAL=check-covers bun run check:covers [--book <slug>]`, also the first step of `bun run build`, so a book without a valid cover fails the build and therefore the deploy. Rule ids: `missing-cover`, `no-svg-root`, `bad-viewbox` (must be `0 0 630 630`), `too-large` (40 KB), `forbidden-element` (`text`, `tspan`, `textPath`, `style`, `script`, `foreignObject`, `image`, `a`, `iframe`, `video`, `audio`), `external-ref` (only `#id` references), `event-attr`, `emoji`, `render-error`, and `missing-glyph` (a title or author character the card fonts cannot draw; satori would drop it silently. Syne covers latin, latin-ext and greek; Epilogue, used for the book title above a chapter title and for the author, has no greek).
- **Telegram caches link previews per URL.** A link shared before its card existed keeps the old preview; Telegram's `@WebpageBot` refreshes it when sent the URL (from Telegram's documentation, not tested here).
- **Revert:** remove this section and Phase B step 9 in `MDBOOK_SYSTEM_RULES.md`; delete `scripts/og/`, `scripts/check-covers.ts`, `scripts/render-og-cards.ts`, their tests, the cover check and the render step in `scripts/build.ts`, the `ogImage`/`ogImageAlt` options, `shareCardUrl` and the missing-card check in `scripts/inject-gating.ts`, the `check:covers` and `og:preview` scripts and the five devDependencies (`satori`, `@resvg/resvg-js`, `@fontsource/syne`, `@fontsource/epilogue`, `opentype.js`) in `package.json`, and run `bun install` to update `bun.lock`; the `cover.svg` files can stay.

### Moved from section 27 on 2026-12-18 (what it is, preview, workflow and the dispatch contract paragraph)

Moved verbatim from `GEMINI.md` when it was cut to a summary per section; "this section" and "this file" mean that `GEMINI.md` section.

- **Why:** until 2026-10-21 every shared Dawnbook link showed the same app icon (`/icon-512.png`, a sunrise) in Telegram, WhatsApp and X previews. Owner decisions that day: one card per page, a dark text panel in the hub style, and covers for every existing book.
- **What it is:** each book has `books/<slug>/cover.svg`, a 630x630 illustration the authoring agent designs from the book's own content. The build renders a 1200x630 share card for every page into `output/og/<slug>/<page>.png` (`index.png` for the book root, `content/<chapter>.png` per chapter): a black panel with `DAWNBOOK`, the book title, the chapter title (Syne 700) and `oleh <author>` (Epilogue), next to the illustration. `scripts/inject-gating.ts` points the page's `og:image` and `twitter:image` at its card and adds width, height and alt (the card's own title: the book title on the root page, which mdBook fills with the first chapter). The pages mdBook adds besides the chapters (`toc`, `404`, `print`) keep `/icon-512.png`; a chapter page without its card fails the build, because it means the renderer (page names from `SUMMARY.md` via `summaryPages`) and inject-gating (`shareCardUrl`) disagree on its name.
- **Look before you ship:** `HEAVY_LOCAL=read-preview bun run og:preview <slug>` (on this PC, because you Read its output) writes the book's cards to `$TMPDIR/dawnbook-og-preview/<slug>/`. Read `index.png` and the chapter with the longest title; the gate cannot judge whether the picture is on-topic, balanced, or readable at thumbnail size.
- **Workflow:** a new book is not done until its cover passes the gate and its preview has been looked at (Phase B step 9 in `MDBOOK_SYSTEM_RULES.md`). Write the cover after the chapters and `SUMMARY.md` are final, because the cards carry the chapter titles.
- **Dispatch requirement:** every authoring dispatch that creates a book or its cover MUST carry this contract paragraph in the prompt text itself:
  ```text
  Cover (Dawnbook GEMINI.md section 27). Write books/<slug>/cover.svg: the illustration on the right half (630x630) of a 1200x630 share card whose left half is a black panel with the titles; previews show it at about 300 to 500 px wide, so it must read as a thumbnail.
  File: root <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 630 630" width="630" height="630">, hand-written, under 40 KB (aim for 2 to 8 KB), coordinates with at most 1 decimal, an opaque background over the whole square. Allowed: svg, g, defs, path, rect, circle, ellipse, line, polyline, polygon, linearGradient, radialGradient, stop, clipPath, mask, pattern, filter with fe* primitives, and use with href="#id". Never text, tspan, textPath, style, script, foreignObject, image, a, external href or url(http...), event attributes, or emoji.
  Subject: one clear visual idea grounded in this book. Read book.toml and SUMMARY.md first, and the first chapter if the subject is still unclear; build the image from motifs the book itself discusses.
  Style: a polished modern editorial illustration, flat vector with layered shapes and depth, 3 to 6 colours with strong contrast, the main shape large; no detail thinner than about 3 px or smaller than about 8 px. Not clip-art or a generic stock icon, and not the palette or composition of a recent book's cover.
  Never draw letters, digits, words or symbols that read as text in any script (not even as paths), logos, trademarks, mascots or brand marks, national flags, copyrighted or recognizable characters, recognizable real people or their faces (generic silhouettes are fine), a reproduction of an existing book cover, or gore.
  After writing: run HEAVY_LOCAL=check-covers bun run check:covers --book <slug> until it exits 0, then HEAVY_LOCAL=read-preview bun run og:preview <slug>, Read the printed index.png and the longest-title chapter card, and revise if the subject is off-topic, unbalanced next to the black panel, clipped, or looks like text.
  ```
