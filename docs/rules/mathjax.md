# MathJax and LaTeX: measurements

Moved verbatim from `GEMINI.md` on 2026-11-15, when the always-loaded instruction files were compacted under the 150k-character limit. `GEMINI.md` keeps the binding summary of each rule and points here; each heading below names the `GEMINI.md` section the text belongs to. Read this file before the work its pointer in `GEMINI.md` names. In the moved text, "this section" and "this file" mean the `GEMINI.md` section named in the heading.

## From section 9 (Mandatory AI Brain Model Line-by-Line File Inspection (No Script-Only Formalities for LaTeX))

- **`<div>` Wrapping Does NOT Stop Escape Processing (measured 2026-10-12, mdBook v0.5.4):** The HTML block opened by `<div>` ends at the first blank line, so the `$$` lines are parsed as a normal Markdown paragraph, where a backslash before ASCII punctuation is removed: `\,` renders as a comma, `\\` becomes a single backslash (so `\begin{cases}` rows collapse), and `\{` becomes `{`. `\text{\%}` still works only because it becomes `\text{%}`, which MathJax shows as a literal percent.
  - **Rule:** Never write `\,` `\;` `\!` `\\` `\{` `\}` `\|` inside math, not even in a protected block (below), so a formula stays correct if a blank line is ever added inside its block; use `\quad`, `\times`, or separate equations instead of `cases`. Existing books may contain these macros and need a manual line-by-line audit (no batch LaTeX scripts, per the rule above).

## From section 10 (MathJax Loading & Navigation Rendering (Learned from Production Bug))

- **Wide display math scrolls on its own (measured 2026-10-21):** `books/shared-header.css` sets `.content .MathJax_Display { overflow-x: auto; overflow-y: hidden; padding: 3px 0; }`. Before that rule, at a 390 px phone viewport (350 px column), formulas wider than the column made the whole `.content` column scroll sideways on 193 chapters in 46 books, and the rest of the formula was cut off at the screen edge. Do not remove the rule or move `overflow` onto `.content`.
  - The padding is required: without it `overflow-y: hidden` cut the bottom pixel row of the descenders in `\text{... hingga ... bintang}` (multiple-intelligences 10). Keep it in whole pixels: 0.15em changed the rendering of 6 of 15 formulas in a screenshot test. The padding adds 3 px of space above and below every display formula.
  - Verification: a before/after screenshot of all 583 display formulas at 1280 px (each crop follows the formula, with a clip-path control that must show differences) showed 0 changed with `3px`.
  - After the rule, at 390 px, 206 display formulas scroll inside their own box. This rule does not cover inline `$...$` math: a long inline formula still widens its paragraph and shifts the whole column (33 chapters at 390 px and 39 at 360 px before they were converted on 2026-10-21; 0 after). Keep inline math well under 275 px rendered (the narrowest one that overflowed, inside a list item at 360 px); write anything longer as a protected display block, or for a "symbol = words" definition put only the symbol in math (`$D$ = durasi interupsi`).
  - Some display boxes report 2 to 5 px of hidden vertical overflow (`scrollHeight` above `clientHeight`). The amount is the same at 390 and 1280 px, and at 1280 px the screenshot test shows no visible change, so no visible ink is lost there.

## Moved from section 9 on 2026-12-18 (LaTeX rules, protected block, checklist)

Moved verbatim (one em dash replaced for the copy rules) from `GEMINI.md` when it was cut to a summary per section; "this section" and "this file" mean that `GEMINI.md` section.

- **Read the formulas yourself:** every LaTeX audit and fix is done by reading the file line by line and checking each formula against its paragraph. `check-latex-support.ts` is an optional post-flight check and not a build gate; a clean run never replaces that reading.
- **Order of work:** read the whole file and find every formula in it first, then fix them with targeted edits, then read the edited lines again.
- **No batch tools for LaTeX:** do not run automation scripts, Node batch converters, or mass search-and-replace over formulas; edit each formula by hand. Batch passes corrupt subscripts and nest `\text{\%}` twice (see "Double-Nesting Forbidden" below).
- **Pulldown-cmark `<em>` Tag Prevention:** Ensure all underscores (`_`) inside math delimiters are handled cleanly so that `pulldown-cmark` never injects `<em>...</em>` emphasis HTML tags inside MathJax/KaTeX expressions.
- **Protected display block (measured 2026-10-21, mdBook v0.5.4 and MathJax 2.7.9 in Chromium):** with NO blank line between `<div>` and `</div>` (`<div>`, `$$`, formula, `$$`, `</div>`, with a blank line before and after the whole block), the block is raw HTML and reaches MathJax exactly as written. Write every display formula this way; inside a list item, indent all five lines to the item's text column. Because nothing is stripped there, MathJax prints some escapes literally:
  - percent is `\%` in math mode (`100\%`); `\text{\%}` shows a literal "\%" in this block;
  - `\&`, `\_` and `\%` inside `\text{...}` show their backslash; write `\text{A } \& \text{ B}` and words with spaces instead of underscores;
  - `\lbrace` `\rbrace` `\Vert` `\$` work;
  - MathJax 2 does not wrap display math, and the reading column is 750 px wide on desktop: a longer formula (often a chain of `\text{...} \rightarrow` steps) does not fit and the reader has to scroll it sideways (section 10). Split it into two protected blocks, the second starting with `\quad +` or with the arrow;
  - the `\text{\%}` rule in item 5 below applies only to math in ordinary Markdown (inline `$...$` in paragraphs, list items and table cells, or an old `$$` block that is not protected), where mdBook removes the backslash before MathJax runs.
- **Underscores in inline math (measured 2026-10-21):** two subscripts in one paragraph can pair into `<em>` tags (for example `$\text{A}_{i} + \text{B}_{j}$`), which MathJax cannot typeset. Write the underscore as `\_` in inline math whenever a paragraph holds more than one subscript; mdBook turns `\_` into `_`. Never use `\(`...`\)` or `\[`...`\]` delimiters in Markdown: mdBook strips their backslashes.
- **Currency:** never leave a bare `$` amount in prose when another `$` can follow in the same paragraph; write "USD 700 juta" or "1,78 juta dolar AS". Quoted titles keep their wording.
- **LaTeX & Formula Verification Checklist:**
  1. **Inline Math Delimiters:** Use `$ ... $` in `.md` files (not `\( ... \)`, see "Underscores in inline math" above). Standard `$math$` (with NO spaces inside `$`, e.g., `$P_e$`) is recommended so GitHub renders equations natively in repository view; MathJax, configured in `books/_template/theme/head.hbs`, renders `$ ... $` in the browser, and the build does not rewrite it.
  2. **Display Math Delimiters:** Use `$$ ... $$` in `.md` files, always in the protected block described above.
     - **Standalone Display Math:** `$$` on its own line inside `<div>`, with a blank line before and after the whole block and none inside it.
       ```markdown
       <div>
       $$
       \text{MC} = \frac{d\text{TC}}{dQ} = 10Q + 20
       $$
       </div>
       ```
     - **Display Math Inside List Items:** Indent the whole block by 3 spaces (the item's text column) to keep the ordered list hierarchy without triggering CommonMark 4-space code-block traps:
       ```markdown
       1. Cari $\text{MC}$ (*Marginal Cost*) dari turunan $\text{TC}$:

          <div>
          $$
          \text{MC} = \frac{d\text{TC}}{dQ} = 10Q + 20
          $$
          </div>
       ```
  3. **MANDATORY BLANK LINES AROUND DISPLAY MATH:** Every standalone `$$` block MUST be preceded by a blank line AND followed by a blank line. If a display math block is written without blank lines separating it from surrounding text, pulldown-cmark renders it inside a `<p>` tag, causing the formula to appear **inline and scrambled**.
  4. **Multi-Letter Variables:** All multi-letter variable names (e.g. `TR`, `AR`, `MR`, `PED`, `PES`, `ATC`, `MC`, `DWL`, `HHI`, `WTP`, `FC`, `TC`, `AC`, `Es`, `Ed`) MUST be wrapped in `\text{...}` (e.g. `\text{PED}`).
  5. **Percentage Signs `%` in Math (CRITICAL):** The `%` character is a TeX comment delimiter. Inside ANY math block (`$ ... $` or `$$ ... $$`), a raw `%` or `\%` will cause MathJax/KaTeX to silently discard everything from that point to end-of-line, making the entire formula invisible. **MANDATORY RULE:** Every percentage sign in ordinary Markdown math (inline `$ ... $`, or a `$$` block that is not protected) MUST be written as `\text{\%}`. Inside a protected display block, write `\%` instead (see "Protected display block" above). Examples:
     - ✅ CORRECT: `$ 50 \text{\%} $` (inline)
     - ✅ CORRECT: `E_d = \frac{\% \Delta Q}{\% \Delta P}` as the formula line of a protected block
     - ❌ WRONG: `$ 50\% $` (escaped `\%`: mdBook strips backslash, becomes raw `%`)
     - ❌ WRONG: `\text{\%}` inside a protected block (prints a literal "\%")
  6. **Formula Context:** Verify every formula matches the surrounding paragraph context and economic/mathematical meaning.
- **Double-Nesting Forbidden:** Batch find-replace scripts that target `\text{\%}` WILL produce `\text{\text{\%}}` if the pattern already exists. NEVER run a second pass of `\%` → `\text{\%}` replacement. In ordinary Markdown math the correct form is `\text{\%}`, single nesting only; in a protected block it is `\%`.

## Moved from section 10 on 2026-12-18 (MathJax loading and bfcache)

Moved verbatim (three em dashes replaced for the copy rules) from `GEMINI.md` when it was cut to a summary per section; "this section" and "this file" mean that `GEMINI.md` section.

- **`defer` Not `async` (mandatory):** The MathJax `<script>` in `books/_template/theme/head.hbs` MUST use `defer`, NEVER `async`. With `async`, the browser executes MathJax immediately when its file is served from cache (nearly 0ms). If this happens before the HTML body is fully parsed, MathJax scans an incomplete DOM and misses all formulas that appear later. With `defer`, MathJax is guaranteed to run ONLY after the full HTML is parsed.
  - ✅ CORRECT: `<script data-cfasync="false" defer src="...MathJax.js..."></script>`
  - ❌ WRONG: `<script data-cfasync="false" async src="...MathJax.js..."></script>`
- **sync-template.ts propagates head.hbs:** After editing `books/_template/theme/head.hbs`, ALWAYS run `bun run scripts/sync-template.ts` to propagate the change to all 37+ books. Never manually edit individual books' `head.hbs`.
- **`pageshow` + bfcache Safety Net (mandatory in `shared-script.js`):** `books/shared-script.js` MUST contain a `pageshow` event listener with `e.persisted` check to call `MathJax.Hub.Queue(['Typeset', MathJax.Hub])`. This fixes iOS Safari swipe-gesture navigation (back-forward cache) where scripts do NOT re-execute and MathJax never re-renders the restored DOM.
  ```javascript
  window.addEventListener('pageshow', function(e) {
      if (e.persisted && window.MathJax && window.MathJax.Hub) {
          window.MathJax.Hub.Queue(['Typeset', window.MathJax.Hub]);
      }
  });
  ```
- **`window.load` Re-typeset Safety Net:** `shared-script.js` MUST also call `MathJax.Hub.Queue(['Typeset', MathJax.Hub])` on the `window.load` event as a final safety net for any edge cases.
- **Symptom Check:** If a user reports "LaTeX works on Module 1 but breaks on Module 2, manual refresh fixes it" → root cause is either `async` (race condition) or bfcache. Check `head.hbs` for `async` first.
