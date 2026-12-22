# Rules Enforcement Priority

When a project explicitly mandates strict architectural guidelines (such as `MDBOOK_SYSTEM_RULES.md` for dawnbook), those local rules supersede the global token optimization rules in `GEMINI.md`.

Specifically:
- **Strict Architecture Compliance**: If a rule mandates a 1:1 Subagent-to-File ratio (e.g., Rule 7.7), you MUST NOT bypass this with a consolidated Node.js script or batch shell command, even if doing so saves tokens.
- **Role Discipline**: You must operate strictly in the capacity of the OrchestratorAgent, delegating execution to subagents via `invoke_subagent` for each file as explicitly required by the pipeline.

- **Mandatory 1:1 Subagent Delegation Rule (Rule R16)**: OrchestratorAgent MUST spawn a separate subagent via `invoke_subagent` for EVERY single chapter file (1:1 ratio). Bypassing this with batch scripts is strictly forbidden.
- **Mandatory Meta Description Rule**: Every book's `book.toml` MUST explicitly define a `description` field under `[book]` (100–160 characters). Never leave `description` missing when authoring or scaffolding any book.
- **No Em-Dash (—) Rule**: The character em-dash (`—`) is strictly forbidden in the final book output. All subagents or operations must remove it entirely, replacing it with a comma (`,`), parentheses `( )` for parenthetical explanations, a colon (`:`) for definition clauses, or a regular hyphen (`-`) for quotation attributions, or rephrasing the sentence.
- **Mandatory AI Brain Model Line-by-Line Inspection Rule (Rule R14)**: For any LaTeX task, agents MUST use the AI Agent's cognitive brain model to inspect files line-by-line. Relying on scripts (like `check-latex-support.ts`) as a formality or lazy shortcut is STRICTLY FORBIDDEN. Agents MUST follow a mandatory two-phase workflow: (1) First call `view_file` to read the file, detect all LaTeX formulas on the page, and count the total number of LaTeX instances using AI reasoning; (2) Once all instances and counts are identified, proceed with line-by-line edits directly using agentic coding tools (`view_file` and `replace_file_content`). Using automation scripts, Node batch converters, or mass search-and-replace scripts for LaTeX tasks is STRICTLY FORBIDDEN. All LaTeX formatting, fixes, and verification MUST be performed directly by the AI agent using generative AI tools. Check all inline math `$ ... $`, display math `$$ ... $$`, list item indentations, multi-letter `\text{...}` variables, underscore escaping (`_`), and context accuracy manually. Automated check scripts are ONLY post-flight verification tools, never a replacement for manual file reading with the AI brain model.
- **Zero-Failure LaTeX Decision Tree (Rule R15)**: Follow rigid IF-ELSE matrix for LaTeX rendering:
  - **Inline Math:** `$ ... $` in `.md`, never `\( ... \)` (mdBook strips the backslash). Write `$math$` with no spaces inside `$` (e.g. `$P_e$`); the build passes it to MathJax unchanged.
  - **Display Math:** every display formula is a protected block: `<div>`, `$$`, formula, `$$`, `</div>`, with no blank line inside and a blank line before and after the whole block (`GEMINI.md` section 9).
    - **Display Math Inside List Items:** indent all five lines to the item's text column (3 spaces) to keep the list hierarchy without triggering CommonMark 4-space code-block traps.
  - **Blank lines around display math:** without the blank line before and after the block, pulldown-cmark wraps the formula inside a `<p>` tag and it renders inline and scrambled.
  - **Variables:** Wrap multi-letter variables in `\text{...}` (e.g. `\text{MR}`, `\text{MC}`, `\text{PED}`, `\text{PES}`).
  - **Percentage Signs `%`:** `%` starts a TeX comment and hides the rest of the line. In ordinary Markdown math (inline `$ ... $`, or a `$$` block that is not protected) write `\text{\%}`; inside a protected display block write `\%` (`GEMINI.md` section 9).
    - ✅ CORRECT: `$ 50 \text{\%} $` inline, and `E_d = \frac{\% \Delta Q}{\% \Delta P}` as the formula line of a protected block
    - ❌ WRONG: `$ 50\% $` inline (mdBook strips the backslash, so `%` becomes a TeX comment)
    - ❌ WRONG: `\text{\%}` inside a protected block (prints a literal `\%`)
  - **Cloudflare Rocket Loader Bypass:** Ensure `theme/head.hbs` contains `data-cfasync="false"` on MathJax script tags. Set `mathjax-support = false` in `book.toml`.
  - **CDN Edge Cache:** Ensure `output/_headers` contains `Cache-Control: no-store`. Verify edge HTML via `fetch`.
- **MANDATORY GENERATIVE AI AUDIT GATE (Rule R17):** Automated check scripts (such as `check-latex-support.ts`) are REMOVED from mandatory build blocking gates. All LaTeX inspection, formatting, and verification MUST be performed 100% by the Generative AI Agent using cognitive reasoning and line-by-line file reading (`view_file` + `replace_file_content`).
- **MathJax Navigation & Defer Execution (Rule R18):**
  - **`defer` Script Loading:** MathJax `<script>` in `theme/head.hbs` MUST use `defer` (never `async`) to guarantee execution only after the full DOM body is parsed.
  - **Automatic Sync:** Run `bun run scripts/sync-template.ts` after any change to `books/_template/theme/head.hbs`.
  - **Navigation Safety Nets:** `shared-script.js` MUST maintain `load` and `pageshow` (with `e.persisted` check for bfcache restoration) event listeners to ensure MathJax re-typesets automatically when users navigate or swipe between chapters.
- **Search Engine Bot Edge Bypass & GSC API Rule (Rule R19)**:
  - Edge middleware (`functions/_middleware.ts` & `functions/lib/gating.ts`) MUST detect Search Engine Bots via `isSearchEngineBot(userAgent)` and bypass D1 session gating with HTTP 200 OK and `Vary: User-Agent, Cookie` headers.
  - Gated chapter pages MUST include Schema.org JSON-LD with `"isAccessibleForFree": "false"` and `"hasPart": { "@type": "WebPageElement", "isAccessibleForFree": "false", "cssSelector": ".content" }` injected via `scripts/inject-gating.ts`.
  - Post-deployment workflow MUST trigger `python3 scripts/gsc_trigger_reindex.py` or `bun run scripts/seo-request-reindex.ts` to push `sitemap.xml` directly to Google Search Console API v3.
- **Mandatory PUEBI Indonesian Timestamps & Authentic Release Dates (Rule R20)**: Every mdBook card MUST display an Indonesian release timestamp formatted as `D MMMM YYYY, HH.mm WIB` (24-hour notation, dot separator, WIB suffix). Timestamps MUST prioritize ground-truth timestamps in `release-dates.json` at root, falling back to initial Git commit (`git log --reverse --format=%ct books/<slug>/src | head -n 1`) and `stat` timestamps. Maintenance scripts modifying `book.toml` or `head.hbs` MUST preserve `mtime` via `utimes()`.
- **Hub Card Author Typography & Spacing Hierarchy (Rule R21)**: Author name font size MUST be `1.0rem` (16px), exactly 1/3 (33.3%) larger than the date & chapter line (`0.75rem` / 12px). Author names MUST feature a clean underline with `text-underline-offset: 4px` (homepage caption under the book cover: `GEMINI.md` section 13).
- **Strict Zero-Emoji Content Rule (Rule R22)**: All book output content (all chapter Markdown files in `src/content/*.md` and `SUMMARY.md`) MUST be 100% clean and free of emoji characters. The ONLY file permitted to contain an emoji is `icon.txt` (which stores the single cover emoji for the book card). Subagents and agents MUST actively inspect for, strip, and remove any emoji characters found in source input or chapter content during authoring, editing, and pre-flight checks.
- **Mandatory Hyperlinks and DOIs for Reference Citations (Rule R23)**: Every citation entry in a book's dedicated `Referensi` chapter MUST be 100% authentic, relevant, and verified via `search_web`. Subagents and agents are STRICTLY FORBIDDEN from guessing, hallucinating, or fabricating titles, authors, DOIs, or generic homepage URLs (such as `https://brill.com/` or `https://jstor.org/`). Subagents MUST execute `search_web` for EVERY single cited work and explicitly include an authentic, clickable deep-link markdown hyperlink `[Judul/Nama Karya](URL)` or direct DOI resolution link `https://doi.org/10.xxxx/xxxx` targeting the exact publication landing page (e.g. `peraturan.bpk.go.id`, `eur-lex.europa.eu`, `https://doi.org/...`, UNESCO Digital Library, Leiden Digital Collections, Internet Archive, JSTOR, or publisher book page). Plain-text reference entries without markdown hyperlinks are STRICTLY FORBIDDEN.
- **Strict Anti-Batch Transformation & Manual Line-by-Line AI Reading Rule (Rule R24)**: Agents are STRICTLY FORBIDDEN from running automated regular-expression batch replacement scripts, Node batch converters, or mass text manipulators on book Markdown files. All content authoring, editing, and quality checks MUST be performed line-by-line by the AI Agent using `view_file`, `write_to_file`, and `replace_file_content`. Agents MUST verify 0 second-person pronouns ("Anda"/"kamu"), 0 em-dashes (`—`), 0 emojis (Rule R22), and clean `<div>\n$$ ... $$\n</div>` display math blocks for every chapter before declaring completion.
- **Context Mode vs Native Tool Routing Rule (Rule R25)**: Agents MUST strictly enforce tool routing boundaries: Use Context Mode (`ctx_*`) for builds, migrations, log audits, and post-flight verification scripts. Use Native Tools (`view_file`, `write_to_file`, `replace_file_content`) ONLY for 1:1 AI cognitive reading, writing, and editing of Markdown book chapters.
- **Google SERP Meta Description Compliance Rule (Rule R26)**: All meta descriptions MUST strictly adhere to Google SERP snippet standards (110–160 characters). On root book pages (`index.html`), the meta description MUST use the exact `description` from `book.toml`. On chapter pages (`content/*.html`), the description MUST extract the lead opening sentence cleanly WITHOUT prepending or repeating the page or book title. Meta descriptions MUST NEVER truncate words mid-way (e.g. `m...`); they must prioritize complete, grammatically sound sentence boundaries (`.`, `!`, `?`), falling back to clean word-boundary truncation before appending `...`. All stray spaces before punctuation (e.g. ` .`) must be stripped.
- **Mandatory Author Git Commit & Push Identity Rule (Rule R27)**:
  - **Iwan Kurniawan Identity (Default):**
    - Full Name: `Iwan Kurniawan`
    - Commit/Push Email: `iwan@belajarcarabelajar.com`
  - **Kania Salsabila Identity:**
    - Full Name: `Kania Salsabila`
    - GitHub account: `kaniasalsabila639-ops`
    - Commit/Push Email: kept out of this public repo. Read it from the environment variable `KANIA_GIT_EMAIL`; when that is unset, take it from her latest commit with `git log -1 --author='Kania Salsabila' --format='%ae'`.
  - **Enforcement:** Whenever authoring, committing, or pushing changes specifically for books authored by Kania Salsabila, the Git author and committer identity MUST be explicitly set to `Kania Salsabila <$KANIA_GIT_EMAIL>` (via `git commit --author="Kania Salsabila <$KANIA_GIT_EMAIL>"` or environment variables `GIT_AUTHOR_NAME`/`GIT_AUTHOR_EMAIL` & `GIT_COMMITTER_NAME`/`GIT_COMMITTER_EMAIL`). For all other changes or books by Iwan Kurniawan, use `Iwan Kurniawan <iwan@belajarcarabelajar.com>`.

## Cloudflare CLI — `cf`, bukan `wrangler`

Untuk setiap operasi Cloudflare (D1, KV, R2, Workers, Pages, zones, DNS,
cache, Access), **wajib pakai `cf`**. Jangan pakai `wrangler` / `npx wrangler`
/ `bunx wrangler`, kecuali empat kondisi yang tercantum di `AGENTS.md`:
CI/GitHub Actions, `wrangler pages dev`, worker esbuild/Rust/Python, dan
`scripts/deploy-website.sh` (`bunx wrangler d1 migrations apply` dan `pages deploy`).

Aturan lengkap, jebakan yang sudah terukur, dan cara revert ada di
`AGENTS.md`, bagian "Cloudflare — WAJIB pakai `cf`".

Revert blok ini: hapus bagian ini, atau `cp -p <file>.bak-cf-20260929 <file>`.
