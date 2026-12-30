# Dawnbook agent guidelines (GEMINI.md)

Rules for any AI agent working on Dawnbook. `AGENTS.md` and `CLAUDE.md` are symlinks to this file, so Gemini, Claude Code and OpenCode read the same text. Keep them symlinks; an editor that saves by atomic rename can turn one into a plain file (fix: `ln -sf GEMINI.md AGENTS.md && ln -sf GEMINI.md CLAUDE.md`). `.agents/AGENTS.md` is a separate, older file.

- Section numbers are cited in code, tests and docs: never renumber. Retired numbers (17, 22, 23) are not reused.
- Detail lives in `docs/rules/*.md` (each section names its file; open it before the work it covers), `MDBOOK_SYSTEM_RULES.md` (book lifecycle, Phases A to I) and `CONTRIBUTING.md`.
- Machine-wide rules (`cf` versus `wrangler`, commit identity, heavy jobs and `ma-run`, code search, credentials) live in `~/AGENTS.md`; this file holds only Dawnbook's own facts.

## 0. Commands

Toolchain: Bun 1.5.0, mdBook v0.5.4 at `~/.cargo/bin/mdbook`, TypeScript run directly by Bun. Heavy jobs follow global A47; section 19 names the ones that stay local.

| Task | Command |
|---|---|
| Full build into `output/` | `HEAVY_LOCAL=build bun run build` (internal-disk checkout only, section 19) |
| Typecheck (`scripts/`, `tests/`, `functions/`) | `bun run typecheck` |
| One test file / one test | `HEAVY_LOCAL=tests bun test tests/<path>.test.ts`, add `-t '<name>'` |
| Whole suite (ask the owner first) | `bun run test:audit` |
| Content gates, one book | `bun run scripts/check-book-structure.ts <slug>`, `check:covers --book <slug>`, `check:diagrams --book <slug>` |
| Content gates, all books | `check:structure`, `check:voice`, `check:headings`, `check:covers`, `check:front-covers`, `check:synopsis`, `check:embeds`, `check:diagrams` |
| Front cover, one book (section 27) | `HEAVY_LOCAL=one-cover bun run check:front-covers --book <slug>`, `bun run covers:preview <slug>` |
| Diagrams and share cards | `diagrams:render [--book <slug>]` (section 25), `og:preview <slug>` (section 27) |
| Local Pages + Functions + D1 | `npx wrangler pages dev output` after `npx wrangler d1 migrations apply dawnbook-db --local` |
| Deploy (owner asks only) | `scripts/deploy-website.sh` with creds sourced (section 19), then `scripts/migrate-to-d1.ts` |

Bindings (`wrangler.toml`): `DB` = D1 `dawnbook-db` (migrations `db/migrations/`, seed `db/seed.sql`), `LMS_DB` = `bcbacademy-lms` (read-only here, owned by the bcb repo), `PREMIUM_MEDIA` = R2. Registries: `data/premium-books.json` (section 30), `release-dates.json` (section 12). Build order: `scripts/build.ts`.

## 1. Centralized mdBook templating
`books/_template/book.toml` is the only `book.toml` you edit; `scripts/sync-template.ts` copies its settings (`additional-css`, `additional-js`, `mathjax-support`) into every book during the build. Never edit a single book's `book.toml` (the one-time title exception of 2026-10-11 is in `docs/rules/headings.md`).

## 2. Typography and theme
Fonts: Syne (display) and Epilogue (body) from `apps/hub/src/styles/typography.css`; books load them in `books/_template/theme/head.hbs`. Never add `tokens.css` to the mdBook templates: it belongs to the hub and admin dashboard, and inside a book it forces black and white over mdBook's themes (Light, Rust, Coal, Ayu, Navy). The `.menu-bar` header is never transparent; it takes the theme's `var(--bg)`.

## 3. Caching disabled
The platform needs real-time updates, so `_headers` sends `no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0`. Do not version shared asset names (keep `shared-header.css` and `shared-script.js`), and any service worker is network-first, never cache-first. One exception (owner, 2026-12-22): `/covers/*` is cached for a year, because each cover's file name carries a hash of its content.

## 4. Spacing
The gap between the floating header and a chapter's first title is 1cm (`margin-top: 0.8cm`, `padding-top: 0.2cm`); change it only with the owner's consent.

## 5. Progress tracking
- The D1 `reading_progress` table and `/api/progress` know nothing about book slugs or chapter counts; never hardcode them.
- `books/shared-script.js` reads the chapter list from the sidebar (`.sidebar-scrollbox .chapter li > a`); never inject chapter maps into books.
- A book's main page never redirects a reader to the saved chapter; its cover block offers a "Lanjut baca" button instead (`docs/rules/covers.md`). Premium books have no block and keep the redirect.
- Cloudflare Pages strips `.html` from URLs, so `shared-script.js` and the hub append `.html` before comparing `location.pathname` with stored `completed_paths`. The hub's progress bars read `manifest.json`, built from the `SUMMARY.md` files.

## 6. No stray files in `src/`
mdBook compiles every markdown file under a book's `src/`, so raw import files (`1.md`, `2.md`, ...) left there become duplicate pages. Only `src/SUMMARY.md` and the zero-padded kebab-case chapters in `src/content/` stay; `check:structure` fails stray markdown.

## 7. Remote database seeding (SQLITE_TOOBIG)
- D1 limits one SQL statement to 100 KB, so seeding a large chapter in one statement fails with `statement too long: SQLITE_TOOBIG`.
- `scripts/migrate-to-d1.ts` therefore inserts book metadata with an empty `content_md` first, then appends the content in 30 KB chunks (`content_md = content_md || 'chunk'`).
- A SQL file holding large multiline markdown fails silently when applied as one file, so the seeder runs each statement on its own (`cf d1 query <db-id> --sql "..."`), never as a file.

## 8. SEO meta descriptions
Every `book.toml` has a `[book]` `description` of 100 to 160 characters, used on the book root. A chapter page uses the chapter's first sentence without repeating the page or book title, passed through `formatSerpDescription(text, maxLen = 155)` in `scripts/inject-gating.ts`, so an opener's first sentence is at most 155 characters or it gets cut with `...`. A description never cuts a word in half and has no space before punctuation. `check:structure` enforces both lengths.

## 9. LaTeX in chapters (detail: `docs/rules/mathjax.md`)
- Audit and fix math by reading the file line by line and checking each formula against its paragraph; `check-latex-support.ts` is an optional post-flight check, never a substitute. Edit formulas one at a time: batch find-replace over math corrupts subscripts and nests `\text{\%}` twice.
- Display math is always a protected block (`<div>`, `$$`, formula, `$$`, `</div>`, no blank line inside, a blank line before and after). Percent is `\%` inside it and `\text{\%}` in ordinary Markdown math such as inline `$...$`, where mdBook strips the backslash. Never write `\,` `\;` `\!` `\\` `\{` `\}` `\|` or `\(`/`\[` delimiters; write `\_` when a paragraph holds more than one subscript; wrap multi-letter variables in `\text{...}`; no bare `$` amounts in prose.
- Read `docs/rules/mathjax.md` before writing or auditing a formula: it holds the measured rules, examples and the checklist (`tests/books/display-math-protected.test.ts` guards the block form).

## 10. MathJax loading (detail: `docs/rules/mathjax.md`)
- The MathJax `<script>` in `books/_template/theme/head.hbs` uses `defer`, never `async` (a cached copy run with `async` scans a half-parsed page and misses formulas), plus `data-cfasync="false"` (section 26). Propagate `head.hbs` edits with `bun run scripts/sync-template.ts`.
- `books/shared-script.js` keeps its `pageshow` (`e.persisted`, iOS back-forward cache) and `window.load` re-typeset calls. "Math works on chapter 1, breaks on chapter 2 until refresh" means `async` or bfcache.
- `books/shared-header.css` keeps `.content .MathJax_Display { overflow-x: auto; overflow-y: hidden; padding: 3px 0; }`, and inline math stays well under 275 px. Read the detail file before changing math CSS or the MathJax tags.

## 11. Search bots, paywall schema, GSC reindex
- `functions/_middleware.ts` and `functions/lib/gating.ts` let verified search-engine bots (`isSearchEngineBot`) past the D1 session gate with 200 and `Vary: User-Agent, Cookie` (Rule R19). Gated chapters carry Schema.org JSON-LD with `"isAccessibleForFree": "false"` and a `hasPart` on `.content`, injected by `scripts/inject-gating.ts`.
- AI crawlers (owner decision 2026-11-01): a verified bot matching `isAiCrawler` gets no pass-through, so gated chapters are not harvested for AI models; it sees only the public pages, like an anonymous visitor. `robots.txt` is unchanged. Revert: remove the `!isAiCrawler(...)` condition in `functions/_middleware.ts`.
- After a deploy, push the sitemap to Search Console with `python3 scripts/gsc_trigger_reindex.py` or `bun run scripts/seo-request-reindex.ts`. `gsc_trigger_reindex.py`, `gsc_seo_insights.py` and `audit-full-gsc-index.ts` use the owner's write token `GSC_OAUTH_REFRESH_TOKEN_TULIS` (then `GSC_OAUTH_REFRESH_TOKEN`, then the service account) and exit 1 on failure since 2026-11-07; `seo-request-reindex.ts` uses only the service account. Repo scripts have printed a 403 and still exited 0, so judge by output, and before calling a step blocked check how an earlier session did it in `docs/code-plan/artifacts/`.

## 12. Release timestamps
Hub cards show the release time as `D MMMM YYYY, HH.mm WIB` (PUEBI, for example `18 Juni 2026, 14.55 WIB`). It comes from `pinnedMs` in `release-dates.json` (survives shallow clones), else the first git commit of `books/<slug>/src`, else the birth or modification time of `book.toml`. Scripts that rewrite `book.toml` or `head.hbs` across books (such as `sync-template.ts`) restore atime and mtime with `utimes()`.

## 13. Homepage book grid
The homepage shows book covers (section 27) with a short caption, built by `scripts/builder/book-grid.ts`: 2 columns on a phone, 4 on a tablet, 3 or more on a desktop (5 at 1366 and 1440 px), depending on the window. The title is on the cover and in a heading for screen readers. In the caption the author name is `1rem`, a third larger than the `0.75rem` lines below it, underlined with `text-underline-offset: 4px`. The grid keeps its own look out of the covers: no branding, overlay or filter on them.

## 14. No emoji in content
Chapter files and `SUMMARY.md` hold no emoji; strip any that come in with source material. The only emoji is the book's `icon.txt` (not shown on the homepage since 2026-12-22), and (owner rule 2026-11-15) no other book uses it and it is never a stock pick (books, notebooks, brain, target, chart, light bulb, graduation cap, scales, compass): choose a specific object from the book's own subject. `tests/books/icon-unique.test.ts` and `check:structure` enforce this. Verbatim premium books are exempt (section 30).

## 15. References
Every entry in a book's Referensi chapter is a real, relevant work verified by web search and linked as a markdown deep link to its landing page or as `https://doi.org/...`. Never guess titles, authors or DOIs, never link a bare homepage (`https://jstor.org/`), and never write a plain-text citation. `tests/books/referensi-presence.test.ts` checks the links.

## 16. Line-by-line work, "kamu", no em dash
- Read each chapter line by line from its source, and again after writing. Do not author or edit book content with batch find-replace, regex sweeps or converters: they have merged paragraphs, stripped headings and corrupted LaTeX (`\text{\%}` nested twice).
- Address the reader as "kamu", never "Anda" (Rule R7.7.1 in `MDBOOK_SYSTEM_RULES.md`). No em dash (`—`) in book output; use a comma, colon, parentheses or hyphen. `check:structure` enforces both.
- Display math follows section 9. Verbatim premium books are exempt (section 30).

## 18. Commit identity
The default identity is the global rule in `~/AGENTS.md`. Work attributed to Kania Salsabila (GitHub `kaniasalsabila639-ops`) is committed as `Kania Salsabila <$KANIA_GIT_EMAIL>` (author and committer); when the variable is unset, take her address from `git log -1 --author='Kania Salsabila' --format='%ae'`, and keep it out of this public repo. Owner directive 2026-09-28: every Kania-authored commit carries `Co-authored-by: Iwan Kurniawan <110369962+belajarcarabelajar@users.noreply.github.com>` (add it with `git commit --amend --trailer ...` when fixing history); Iwan's own commits carry no trailer.

## 19. Deploy, credentials, verification
- Deploy credentials live in `~/cloudflare/.env` (global `~/AGENTS.md` 4.1), never in this repo (S3 in `MDBOOK_SYSTEM_RULES.md`). Keys used here: `CLOUDFLARE_ACCOUNT_ID`, `CF_API_TOKEN` (the script maps it to `CLOUDFLARE_API_TOKEN`), and `TELEGRAM_BOT_TOKEN` and `DAWNBOOK_TELEGRAM_CHAT_ID` (section 28). Print key names only; an exposed token is rotated, and the owner enters new credentials.
- `scripts/deploy-website.sh` sources only `/root/.env`, `./.env` and `./.dev.vars`, not `~/cloudflare/.env`, so source it first:
  ```bash
  set -a && source ~/cloudflare/.env && set +a
  export PATH="$HOME/.cargo/bin:$PATH"   # mdBook lives here
  bash scripts/deploy-website.sh
  ```
- The script uses `bunx wrangler` from `bun.lock` for `d1 migrations apply` and the direct-upload `pages deploy`; run the script, never swap in `cf`. Measured `cf` traps and the original notes: `docs/rules/cloudflare-cli.md`.
- It applies schema migrations only. After deploying a new or changed book, run `bun run scripts/migrate-to-d1.ts` (creds sourced) so the book's D1 row, subject label and view counter exist (Phase F).
- GitHub Actions are off (owner decision 2026-10-21, standing): a merge to `main` deploys nothing and no workflow runs. Never re-enable, dispatch or re-run a workflow unless the owner asks in that conversation, not even to prove they are off (a 2026-10-21 dispatch left run 39567924522 queued with no jobs, and the API cannot cancel it). Re-enable: `gh api -X PUT repos/belajarcarabelajar/dawnbook/actions/permissions -F enabled=true -f allowed_actions=all`.
- Before a merge run the build, `bun run typecheck` and the relevant tests, targeted (one test file, one book, one gate) unless the change touches the build. Heavy jobs follow global A47; the `HEAVY_LOCAL=<reason>` commands in this file and in `docs/rules` are its local form. These stay local: `diagrams:render` (writes the SVGs you commit), `og:preview` (you Read its output), and the full build, which needs mdBook v0.5.4 and runs only from a checkout on the internal disk, never from a worktree on the external HDD (A44).

## 20. Length-rewrite budget
Give an authoring subagent a hard size ceiling in the first dispatch (house length is about 6 to 8 KB per chapter) and have it run `wc -c` and trim before returning. Owner directive 2026-09-28: after 3 rewrites aimed at size with no real drop, stop and keep the longer version. Correctness and the content rules (kamu, no emoji, no em dash, valid LaTeX) outrank size.

## 21. Anti-template (detail: `docs/rules/anti-template.md`)
- No structural element repeats verbatim across the chapters of one book: closing titles, opening hooks, bridge sentences. The orchestrator gives each chapter a distinct closing title in the dispatch prompt, because independent writers converge on the same word (11 chapters once all ended in `## Rangkuman`). Vary openers and bridges too; variety never beats an accurate title.
- Invented examples (owner rule 2026-11-15): at most one per chapter, announced in its first sentence ("Sebagai contoh", "Misalnya", "Contohnya"; "Bayangkan" alone does not count), inside one section of at most two paragraphs, speaking to "kamu" or an unnamed person. Never name one, thread one through a chapter, or open a chapter with one.
- Check before pre-flight: `grep -h '^## ' books/<slug>/src/content/*.md | sort | uniq -d` returns only genuinely shared headings; `check:structure` fails a section heading repeated in two chapters.

## 24. Heading anti-colon rule (full rule: `docs/rules/headings.md`)
- No colon in any chapter heading (`##` to `######`, also inside blockquotes and list items), any `SUMMARY.md` title, or a new book's `book.toml` title, trailing colons included; bold-only sub-title paragraphs up to 100 characters follow the same rule. Do not disguise it with a dash, semicolon, parentheses or a hollow "dan": rewrite it into one natural phrase.
- A chapter title keeps the topic named by its old label. A generic label (`Analogi`, `Studi Kasus`, `Kesimpulan`, ...) starts at most 2 headings per book, and one connector word at most max(4, 15%) of rewritten headings. A cited work's own title may keep its colon with `<!-- heading-colon-ok: <reason> -->`.
- Every dispatch that writes headings, `SUMMARY.md` or a `book.toml` title carries the full rule from `docs/rules/headings.md` in the prompt. Gates inside `bun run build`: `check:headings`, `scripts/check-repeated-headings.ts` (3 or more chapters) and `check:structure`. Verbatim premium books are exempt (section 30).

## 25. Mermaid diagrams (full rules and dispatch paragraph: `docs/rules/diagrams.md`)
- A fenced `mermaid` block is rendered on this PC into `books/<slug>/diagrams/<hash>.svg`, committed and kept outside `src/` so it stays behind the paywall (never copy one into `src/`). The build swaps in the cached SVG and fails on a cache miss; CI never renders.
- Optional, at most 3 per chapter, only where the chapter already states a process, cycle, decision, dated chronology, numbers or two-axis classification, or to replace ASCII art. Every node, label and number is stated in the same chapter. Never the first block; remove one by deleting it, never by wrapping it in `<!-- -->`.
- Workflow: `HEAVY_LOCAL=writes-svg-cache bun run diagrams:render [--book <slug>]`, then `HEAVY_LOCAL=check-diagrams bun run check:diagrams`, then commit the chapter with `books/<slug>/diagrams/`. Never edit `scripts/diagrams/render-config.json` or `theme.css` for one book (they key every cache). Every dispatch that may add a diagram carries the contract paragraph from `docs/rules/diagrams.md`.

## 26. Rocket Loader and first-paint scripts (detail: `docs/rules/rocket-loader.md`)
- Rocket Loader is on for the zone (a local build never passes through it) and runs every `<script>` without `data-cfasync="false"` after paint. A script that must run before paint carries the attribute, and so does every script it reads globals from. mdBook's three theme scripts are marked by `markThemeScriptsCfAsync` in `scripts/inject-gating.ts` and the build fails when a page lacks one; MathJax and the analytics tags are marked too.
- Still deferred: the paywall hide and reveal scripts and mdBook's sidebar scripts. Mark a dependent group together or not at all. Check first paint on the live page or a replay with the real `rocket-loader.min.js`, judged by the resolved `--bg` colour, never only on `output/`. Revert: `markThemeScriptsCfAsync` and its call in `injectSeoAndGating`.

## 27. Covers and share cards (detail and dispatch paragraph: `docs/rules/covers.md`)
- **Front cover (owner, 2026-12-22):** each listed book has `books/<slug>/front-cover.svg` (1000x1500, with title, subtitle, author) and its brief `front-cover.json`. The homepage, the book's main page (with a data table and chapter list, `scripts/builder/book-info.ts`) and the share cards show it. Colour, typeface and drawing follow the book's title and content, never the website's branding, and no two covers look alike. `check:front-covers` runs in the build, so a listed book without a valid front cover cannot deploy. Before a new book ships, the owner sees its subtitle and cover (`bun run covers:preview <slug>`).
- **Synopsis, no blank space (owner, 2026-12-24):** the text beside the cover on a book's main page is `synopsis` in `book.toml`, a back cover text of about 480 to 620 characters that fills the height of the cover. The 100 to 160 character `description` is only for search engines. `check:synopsis` runs in the build and counts the lines with the site's fonts, so a missing, short or overlong synopsis cannot deploy, and no book is exempt except the unlisted premium ones. After a change to that block, look at a screenshot of the built page at desktop and phone width before calling it done.
- Each book also has `books/<slug>/cover.svg` (630x630, hand-written, no text) for its chapter share cards. The build renders a 1200x630 share card per page into `output/og/` and points `og:image` at it. `check:covers` is the first build step, so a book without a valid cover cannot deploy.
- A new book is done only when its cover passes the gate and you have looked at `HEAVY_LOCAL=read-preview bun run og:preview <slug>` (`index.png` and the longest-title chapter card). Write the cover after the chapters and `SUMMARY.md` are final. Every dispatch that creates a book or its cover carries the contract paragraph from `docs/rules/covers.md`.

## 28. Telegram announcement of new books (detail: `docs/rules/telegram-announcements.md`)
- Step 5 of `scripts/deploy-website.sh` runs `scripts/announce-new-books.ts`: one message per slug that is in the built `manifest.json` but not the live one, through `@wansagent002_bot`; premium books are skipped. Without either Telegram key it exits 0 (the kill switch); at most 3 messages per run, no retry, and a failed announcement never fails the deploy. By hand: source the creds, then `bun run scripts/announce-new-books.ts --slug <slug> [--dry-run]`. Never commit the token, chat id or invite link; this repo is public.
- Old-book broadcast: `scripts/broadcast-old-books.ts` from the systemd user timer `dawnbook-broadcast.timer`; finished on 2026-12-30 with all 59 books sent, timer disabled. Read the detail file before running, resuming or changing it.
- Group quiz (owner, 2026-12-30): `scripts/telegram-quiz.ts` from the systemd user timer `dawnbook-kuis.timer` posts one quiz from Monday to Saturday and one poll on Sunday, only from `data/telegram-quiz.json`, whose every line the owner has approved. Kill switch `systemctl --user disable --now dawnbook-kuis.timer`. Read the detail file before running or changing it.

## 29. Cooked prose, not raw sources (owner rule 2026-10-24; full rule and dispatch paragraph: `docs/rules/voice.md`)
A book went live with every fact right and every gate green, and the owner found it stiff and soulless ("gak enak dibaca"). He calls hollow prose fatal: correctness alone is not done. Each chapter is the author's own essay:
1. Choose the two to four details that carry the point; leave the rest out.
2. Name a source once in prose (author and year, or title and year) with no link in the chapter; every link goes in the APA Referensi chapter (owner, 2026-12-04). Never narrate where a fact came from ("bahan ajar", "buku teks", "menurut penulis", "seperti dirangkum", "Panduan menyebut", "Studi itu mencatat").
3. Turn a study into one or two sentences of insight with one compact hedge; a correlation stays a correlation.
4. Paraphrase in Indonesian; quote only when the wording is the point.
5. No stock connectors ("Kalau dipikir-pikir", "Perhatikan", "Di situlah letak", "Ada satu detail/catatan kecil", "Menariknya") or crutch phrases repeated across chapters.
6. A rewrite may drop facts but never adds a fact, number, name, cause, mechanic, generalisation or superlative, and never strengthens a hedge.
7. Vary the seams: not every chapter ends with "Bab berikutnya membahas ...".
8. Write for one reader: "kamu", concrete verbs, varied sentence length; invented scenes follow section 21.
9. No contrast framing ("bukan X, tetapi Y", a trailing "X, bukan Y", "bukan hanya X, tetapi juga Y") and no colon inside a paragraph to reveal, explain or list (owner, 2026-11-02).
10. Evidence lives in the prose where the claim is made, never in a `**Kekuatan bukti:**` or `Rujukan:` label (owner, 2026-11-02).
11. **Context before detail (owner, 2026-12-24).** The reader has seen none of your sources. Say who, what and when in plain words before you refer to it, tell the story of a song, film, game or case before its dates and figures, translate a foreign title at first mention, and keep a fact only when you say what it means here. A heading makes sense to someone who reads only the table of contents. A video the chapter discusses is shown in the chapter at that point (`docs/rules/voice.md`, "Context before detail").
12. **Cold read before shipping (owner, 2026-12-24).** A reader who has not seen the notes, plan or sources reads every new or rewritten chapter and lists what they could not follow. The book ships only when no serious item is left. Fact checks and green gates do not replace this.

`check:voice` (inside `bun run build`) enforces items 2, 5, 9 and 10 mechanically, and `check:embeds` the video part of item 11; the parent audit and reviewers judge the rest. Every authoring or rewriting dispatch carries the contract paragraph from `docs/rules/voice.md`. Verbatim premium books are exempt (section 30).

## 30. Premium books (detail: `docs/rules/premium-books.md`)
- A premium book is a slug in `data/premium-books.json` (`products`, `productUrl`). Chapter 1 is free; later chapters are gated by `checkPremiumAccess` in `functions/lib/premium.ts` against `entitlements` and `allowlist` in `bcbacademy-lms` (`LMS_DB`). That database belongs to the bcb repo: Dawnbook only runs `SELECT` on it. The premium rule runs before the bot pass-through of section 11 and fails closed. Paid files are also marked at build time and checked again before they are sent (`scripts/premium/mark-pages.ts`).
- Premium text lives only in the private repo `belajarcarabelajar/dawnbook-premium` (`DAWNBOOK_PREMIUM_DIR`, default `../dawnbook-premium`); `scripts/premium-sync.ts` copies it into the gitignored `books/<slug>/`. Never commit premium text to this public repo (books, tests, fixtures, docs, plans, `db/seed.sql`).
- A book without an `edition` is published verbatim: the content rules of sections 14, 16, 21, 24 and 29 do not apply (`contentGateExemptSlugs`), so never edit it to satisfy one, and after any edit to it or to the pipeline `bun run scripts/premium/verbatim-proof.ts --pdf <original.pdf> --book <dawnbook-premium>/books/<slug>` must exit 0. `"edition": 2026` marks a revised edition that follows every content rule.
- Unlisted since 2026-11-27 (owner decision): no hub card, sitemap or `llms.txt` entry, API listing, stats figure or Telegram announcement; readers arrive by direct link only. Revert: the pull request of plan `2026-11-27-hide-premium-listings`.
- Deploy traps: the R2 bucket `dawnbook-premium-media` must exist; `deploy-website.sh` refuses a deploy without a registered premium book's output; a Pages rollback needs that commit's images uploaded again; never deploy an `output/` with `.premium-media` copied back. Read the detail file before touching premium sign-in, images, store PDFs, public surfaces, a rollback or a revert.

## 31. Indexing hygiene (detail: `docs/rules/indexing.md`)
- Never delete `public/404.html`; without it Pages answers every unknown URL with the home page and status 200.
- A renamed or removed chapter gets two lines in `public/_redirects`: `<old path> <new extensionless path> 301`, once with the old path extensionless and once with `.html`.
- Hub links are extensionless and each indexable hub page has one absolute self canonical. Each book's `404.html` carries `noindex`; every `/api/` response carries `X-Robots-Tag: noindex` (never `Disallow` it in `robots.txt`). Chapter 1 canonicals to the book root and stays out of the sitemap; `hreflang` is `id` and `x-default`, never `en`. A page has one robots meta: `max-image-preview:large` when indexable, else `noindex` alone. Sitemap `lastmod` comes from git, so build from a full-history checkout.
- `checkIndexingOutput` runs inside the build. Read the detail file before changing the sitemap, canonicals, hreflang, `_redirects`, `404.html`, hub pages or sidebar links.

## 32. No inline scripts on hub pages
Hub pages (every path outside `/books/`, `offline.html` included) are served with a `script-src` without `'unsafe-inline'` (`functions/lib/security-headers.ts`), so no inline `<script>`, `on*=` attribute or `javascript:` link there; JSON-LD blocks are allowed. A new hub script goes in `scripts/builder/hub-scripts/<name>.js` and loads by `src`; a click handler is a `data-action` attribute plus an entry in the `actions` map of `hub-actions.js`. The offline pages load no script (retry is `<a class="retry" href="">`). Check: `HEAVY_LOCAL=tests bun test tests/scripts/hub-inline-scripts.test.ts`. Revert: the pull request of plan `2026-11-14-securityheaders-a-plus`.

## 33. Chapter quizzes (spec: `docs/code-plan/specs/2026-12-26-poin-pembaca-design.md`)
- Quizzes are for signed-in readers and the server grades them (owner, 2026-12-26). Questions live in `data/quiz/<slug>.json`; the build writes only their number into the chapter page and the answers into `output/quiz-keys/`, which `functions/_middleware.ts` closes to everyone. Never put a question, answer or explanation into a page or any other public file. One exception (owner, 2026-12-30): the questions named in `data/telegram-quiz.json` are shown with their answer in the Telegram group (section 28); adding one needs the owner's approval.
- A chapter's questions may change at any time without touching saved scores: the latest and the best score keep their own totals (`quiz_scores.total`, `best_total`).
- Points (owner, 2026-12-26): 20 for a chapter read to the end, up to 100 for the first attempt at its quiz, half of the improvement for a retake. They are rows in `point_events` (`functions/lib/points.ts`), shown on `/profil`. The ranking on `/admin/pembaca` holds names and emails, so it stays admin only.
