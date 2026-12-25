# MDBOOK_SYSTEM_RULES.md — Dawnbook Authoritative Autopilot Rules (End-to-End)

> **Status:** Revised and audited 2026-06-17. Single source of truth for every AI agent and human contributor. Every claim is grounded in actual repository files; unverifiable claims are labelled `Assumption:`.
>
> **No application source code, build scripts, deploy scripts, SQL migrations, or book content may be modified as a result of following these rules.** Code-level changes are recommendations only.

---

## 1. Scope and Terminology

### 1.1 Scope

These rules govern the complete lifecycle of a book in the Dawnbook monorepo, from initial scaffold through production deployment. They apply to:

- AI subagents operating in automated pipelines.
- Human contributors authoring or reviewing content.
- CI/CD systems executing automated workflows.

### 1.2 Fixed Terminology

The following terms are canonical. **Do not introduce synonyms.**

| Term | Definition |
|---|---|
| **phase** | A discrete, ordered step in the A–Z pipeline (labelled A through I). |
| **subagent** | An autonomous AI process with a single responsibility, bounded scope, and a defined success gate. |
| **success gate** | The specific, verifiable condition that must be true for a phase to be considered complete and for the next phase to begin. |
| **OrchestratorAgent** | The top-level subagent that sequences all other subagents and enforces success gates. |
| **ScaffoldAgent** | Subagent responsible for Phase A: scaffold from template. |
| **AuthoringAgent** | Subagent responsible for Phase B: author book files. |
| **ValidationAgent** | Subagent responsible for Phases C and D: slug validation and content checks. |
| **BuildAgent** | Subagent responsible for Phase E: `bun run build`. |
| **DataAgent** | Subagent responsible for Phase F: D1 seed and migration. |
| **TestAgent** | Subagent responsible for Phase G: gating and i18n tests. |
| **DeployAgent** | Subagent responsible for Phase H: deploy via `scripts/deploy-website.sh`. |
| **VerifyAgent** | Subagent responsible for Phase I: post-deploy verification. |

### 1.3 Out-of-Scope Items

- Dead code, noted only in the audit report.
- Direct mutation of the live `dawnbook-db` D1 database outside of approved migration scripts.
- Execution of `scripts/deploy-website.sh` against production without the owner's request (`GEMINI.md` section 19).
- Modification of application source code, build scripts, deploy scripts, SQL migrations, or book content as a result of following these rules.

---

## 2. Tech Stack and Fixed Commands

### 2.1 Runtime and Tooling

| Component | Name / Version | Role |
|---|---|---|
| JavaScript Runtime | **Bun v1.2+** | All JS/TS execution, package manager |
| Static Site Generator | **mdBook** | Compiles `books/<slug>/` into HTML |
| Edge Platform | **Cloudflare Pages + Pages Functions (TypeScript)** | Hosts static site and serverless API |
| Edge Database | **Cloudflare D1 SQLite** (`dawnbook-db`) | Stores book metadata and content |
| Authentication | **D1 sessions** (`functions/lib/auth.ts`), opened by Google OAuth or the BCB store sign-in (`functions/api/auth/`) | Session-based gating at edge and client |
| Type Check | **TypeScript** (`bun run typecheck`) | `scripts/`, `tests/`, `functions/` |

### 2.2 Fixed Entry Points and Paths

| Path | Role |
|---|---|
| `scripts/build.ts` | Build orchestration entrypoint (`bun run build`) |
| `scripts/deploy-website.sh` | Deployment entrypoint |
| `books/_template/` | Book template source |
| `output/` | Generated build output (do not edit manually) |
| `db/migrations/0001_init.sql` | D1 schema |
| `scripts/migrate-to-d1.ts` | D1 seeder |
| `functions/_middleware.ts` | Edge middleware |
| `functions/lib/gating.ts` | Gating policy |
| `functions/api/books/index.ts` | Books API (list + create) |
| `functions/api/books/[slug].ts` | Books API (single read) |
| `apps/hub/src/` | Hub UI assets |
| `i18n/en.json`, `i18n/id.json` | i18n catalogs |

### 2.3 Environment Variable Names

**Never print, log, or commit their values.**

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ZONE_ID`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `BCB_SSO_SECRET`

---

## 3. New Book A–Z Pipeline (Phases A–I)

The following pipeline is the canonical, ordered sequence for introducing a new book into production. The OrchestratorAgent enforces that no phase begins until the previous phase's success gate has been verified.

---

### Phase A — Scaffold from Template

**Trigger command:**
```bash
cp -r books/_template books/<slug>
```

**What happens:** Copies `books/_template/book.toml`, `books/_template/src/SUMMARY.md`, and `books/_template/src/introduction.md` into `books/<slug>/`. The slug must satisfy Rule R2 before this step executes.

**Success gate:** `books/<slug>/book.toml` exists. `books/<slug>/src/SUMMARY.md` exists.

---

### Phase B — Author Book Files

**Trigger:** No shell command; authoring phase executed by AuthoringAgent.

**What happens:**
1. Update `books/<slug>/book.toml` — clone of `books/_template/book.toml` with `title` and `authors` replaced. Ensure `language = "id"` is explicitly set (override "en" if scaffolded from template). Any custom book configuration like `[preprocessor.dawnbook]` MUST be placed before `[output.html.print]` to prevent it from being overwritten by `sync-template.ts`. The `additional-css` and `additional-js` directives referencing `books/shared-header.css` and `books/shared-script.js` **must** be preserved.
2. Write `books/<slug>/icon.txt` containing a single emoji character.
3. Write chapter files as `books/<slug>/src/content/<NN>_<kebab-case-name>.md` — filenames begin with zero-padded two-digit number, strictly formatted in kebab-case to ensure URL consistency.
4. Update `books/<slug>/src/SUMMARY.md` with chapter links using real extracted headings. No emoji. Plain text only.
5. First chapter in `SUMMARY.md` **must** have a filename beginning with `01` (public preview gating).
6. **Orphan Cleanup:** Explicitly delete `books/<slug>/src/introduction.md` if it was carried over from the template directory.
7. **Clean Up Original/Temporary Files:** Ensure that any original, raw, or temporary chapter files (such as `1.md`, `2.md`, etc., or files with temporary/unformatted names) are completely removed from the `books/<slug>/src/` root directory and other directories under `books/<slug>/`. Only the final, zero-padded kebab-cased chapter files under `books/<slug>/src/content/` must remain. Leaving temporary files in `src/` will cause mdBook to compile them alongside the final files, resulting in duplicate pages in the build output.
8. **Header Level Rule:** Chapter markdown files MUST begin with `##` (H2) instead of `#` (H1). mdBook automatically generates an H1 title from `SUMMARY.md`; using `#` inside the chapter creates duplicate/nested H1 tags that ruin UI alignment and SEO.
9. **Covers (front cover added 2026-12-22):** when the chapters and `SUMMARY.md` are final, make the front cover by the steps in `docs/rules/covers.md`: brief `books/<slug>/front-cover.json`, drawing `books/<slug>/front-cover.svg`, preview, check, and the owner's approval of subtitle and cover. Then write `books/<slug>/cover.svg` by the cover contract in the same file. Run `HEAVY_LOCAL=one-cover bun run check:covers --book <slug>` until it exits 0, then `HEAVY_LOCAL=read-preview bun run og:preview <slug>` and look at the rendered book card and one chapter card. `bun run build` fails for a book without a valid cover.
10. **Voice (added 2026-10-24):** every chapter is written as the author's own essay with cooked, not raw, sources, by the rule and the dispatch paragraph in GEMINI.md section 29. A chapter that reads like a summary of its sources is not done, even when every fact and gate is right.
11. **Synopsis (added 2026-12-24):** write `synopsis` in `book.toml` by `docs/rules/covers.md` ("Synopsis"), so no space beside the cover stays empty. Run `HEAVY_LOCAL=check bun run check:synopsis --book <slug>` until it exits 0, then look at the built page.
12. **Context and cold read (added 2026-12-24):** each chapter follows "Context before detail" in `docs/rules/voice.md`, and shows the videos it discusses (`HEAVY_LOCAL=check bun run check:embeds`). When the chapters are final, readers without the notes read them with the cold read prompt in the same file. Fix what they could not follow and have the changed chapters read again. Phase E does not start for a new or rewritten book before every chapter is reported as "can be followed".

**Success gate:** `book.toml` contains `title = "..."`, `language = "id"` (**not "en"**), `mathjax-support = false` (inherited from the template and re-applied by `sync-template.ts`; MathJax loads with `defer` from `theme/head.hbs`), and a `[preprocessor.dawnbook]` section with a `subject_label` strictly matching `data/subject-labels.json`. `SUMMARY.md` has >= 1 `- [` entry. First entry targets a file beginning with `01`. All chapter `.md` files are inside `src/content/` (NOT in `src/` root). All chapter filenames match `/^\d{2}_[a-z0-9][a-z0-9-]*\.md$/` (zero-padded number + underscore + lowercase kebab-case). All chapter files open with `##` heading (H2), never `#` (H1). `src/introduction.md` and any raw/temporary markdown files (such as `1.md`, `2.md`, etc.) in the `src/` root do NOT exist. All chapter files must not contain the em-dash (U+2014) character. (corrected 2026-10-12) `books/<slug>/cover.svg` exists and `HEAVY_LOCAL=one-cover bun run check:covers --book <slug>` exits 0. (added 2026-10-21) `books/<slug>/front-cover.json` and `front-cover.svg` exist, `HEAVY_LOCAL=one-cover bun run check:front-covers --book <slug>` exits 0, and the owner approved the cover. (added 2026-12-22)

---

### Phase C — Slug Validation

**Trigger command:**
```bash
echo "<slug>" | grep -qE '^[a-zA-Z0-9_-]+$' && echo "VALID" || echo "INVALID"
```

**What happens:** Tests slug against `/^[a-zA-Z0-9_-]+$/` (matching `functions/api/books/index.ts` and `scripts/build.ts`). Invalid slug halts the pipeline.

**Success gate:** Slug matches regex and does not begin with `_` (underscore-prefixed dirs are skipped by `scripts/build.ts`).

**Failure/rollback:** Delete `books/<slug>/`. Report invalid slug. Request new slug before retrying Phase A.

---

### Phase D — Content Pre-Flight Checks

**Trigger commands (`check-media-support.ts` must pass; per GEMINI.md section 9, `check-latex-support.ts` is no longer a blocking gate and is only an optional post-flight safety net after line-by-line AI inspection of every formula) (corrected 2026-10-12):**
```bash
bun run scripts/check-latex-support.ts
bun run scripts/check-media-support.ts
```

**What `check-latex-support.ts` does:** Reads every `books/*/book.toml` (passing a book that has `mathjax-support = true`, `mdbook-katex`, or a deferred MathJax script in `theme/head.hbs`) (corrected 2026-10-12), validates CSP headers, and parses/verifies all mathematical formulas in chapter Markdown files via the KaTeX compiler (flagging raw single `$` delimiters, math syntax/rendering errors, and failing on unformatted multi-letter variables). Exits 1 on failure or warning.

**What `check-media-support.ts` does:** Verifies `books/shared-header.css` has `.embed-responsive` and responsive `img`. Scans for forbidden `no-html = true`. Fails on `youtube.com/embed` (must use `youtube-nocookie.com`). Fails on unwrapped `<iframe>`. Verifies CSP directives. Exits 1 on error or warning.

**Success gate:** `check-media-support.ts` exits code 0. Zero `[WARN]` or `[FAIL]` emitted. Any warnings will cause the script to exit 1 and block the pipeline. (corrected 2026-10-12)

**Failure/rollback:** Phase E must not start. AuthoringAgent re-activated to fix content issues.

---

### Phase E — Build

**Trigger command:**
```bash
bun run build
```

**What `scripts/build.ts` does (in order):**
1. Creates `output/` and `output/books/`.
2. Runs `sync-template.ts`, then `check-media-support.ts` (internal guard). `check-latex-support.ts` is not run. (corrected 2026-10-12)
3. For each `books/<slug>/` (skipping `_`- or `.`-prefixed and invalid slugs): copies it to `.build-tmp/<slug>/` and runs `mdbook build .build-tmp/<slug> -d output/books/<slug>/`. (corrected 2026-10-12)
4. Reads `book.toml` for title, `SUMMARY.md` for chapter count (`- [` lines), `icon.txt` for emoji, then writes build-time stats to `functions/lib/built-stats.ts`. (corrected 2026-10-12)
5. Generates `output/index.html`, `output/about.html`, `output/contribute.html`, `output/sign-in.html`, `output/manifest.json`.
6. Copies hub CSS (`typography.css`, `tokens.css`, `HubLayout.css`) and everything in `public/` (`_redirects` included) into `output/`. (corrected 2026-12-26)
7. Runs `scripts/inject-gating.ts` — injects `opacity:0; visibility:hidden` into `<head>` of non-public chapter HTML.
8. Writes `output/_headers` (with CSP). No admin SPA is built (`apps/` holds only `hub`). (corrected 2026-12-26)
9. Runs the heading gate (`check-heading-colons.ts` and `check-repeated-headings.ts`, exit 1 on any violation), then `generate-sitemap.ts`, `generate-llmstxt.ts`, and `check-seo.ts`. (corrected 2026-10-12)

**Success gate:** Exit code 0. `output/books/<slug>/index.html` exists. `output/_headers` exists.

**Failure/rollback:** Pipeline stops. BuildAgent reports failing slug and error. AuthoringAgent re-activated.

---

### Phase F — D1 Seed and Migration

**Trigger commands (in sequence):**
```bash
# Step 1: Apply schema migrations (idempotent; the command scripts/deploy-website.sh runs)
CI=true bunx wrangler d1 migrations apply dawnbook-db --remote

# Step 2: Generate and apply seed (idempotent upsert)
bun run scripts/migrate-to-d1.ts
```

**What happens:** Schema uses `CREATE TABLE IF NOT EXISTS`. Seed uses `INSERT ... ON CONFLICT(slug) DO UPDATE SET ...`. Both idempotent. **CRITICAL WARNING:** This phase must NEVER be skipped by the OrchestratorAgent. Skipping this phase causes the book to be missing its `subject_label` tag and view counter on the Hub UI.

**Success gate:** Both exit code 0. New book's slug exists as a row in `dawnbook-db`.

**Failure/rollback:** Report wrangler error. Migration is idempotent so no rollback needed.

`Assumption:` Network access to `api.cloudflare.com` is available.

---

### Phase G — Test Suite

**Trigger commands (both must pass):**
```bash
bash scripts/test-gating.sh [BASE_URL]
bash scripts/test-i18n.sh
```

**`test-gating.sh`:** checks nothing today: it prints a skip message and exits 0 (R13), so a pass is no evidence that gating works. The expected behaviour is in R6. (corrected 2026-12-26)

**`test-i18n.sh`:** Verifies `en.json` and `id.json` have identical keys. Tests `resolveLocale()` with country/cookie combos.

**Success gate:** Both scripts exit code 0.

**Failure/rollback:** Phase H must not start. TestAgent reports failing tests.

`Assumption:` `wrangler pages dev` on port 8788 or a preview URL is available.

---

### Phase H — Deploy

**When:** only when the owner asks. The script runs on the owner's laptop, where the credentials are (R4).

**Trigger command:**
```bash
bash scripts/deploy-website.sh
```

**What happens:** `bun install` → sources `/root/.env`, `.env` and `.dev.vars` when present → `bun run build` → D1 migration → `wrangler pages deploy output --project-name dawnbook --branch main --commit-dirty=true` → Telegram announcement of new books (`scripts/announce-new-books.ts`, GEMINI.md section 28).

**Success gate:** Wrangler exits code 0 and prints deployment URL.

**Failure/rollback:** Do not retry automatically. Prior deployment remains active. Rollback via Cloudflare Pages dashboard.

`Assumption:` `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` are available.

---

### Phase I — Post-Deploy Verification

**Trigger command:**
```bash
bash scripts/test-gating.sh https://dawnbook.belajarcarabelajar.com
```

**What happens:** the script checks nothing today: it prints a skip message and exits 0 (R13), so a pass is no evidence that gating works. To verify the live site, check the behaviour in R6 by hand. (corrected 2026-12-26)

**Success gate:** All tests pass, exit code 0.

**Failure/rollback:** Roll back via Cloudflare Pages dashboard immediately. Triage before next deploy.


---

## 4. Subagent Orchestration Model

### 4.1 OrchestratorAgent

**Responsibility:** Sequences all subagents, enforces success gates, halts pipeline on failure.

**Inputs:** New book request (slug, title, author name(s), chapter content paths or raw text).

**Scope:** Read-only access to repository state; write access only to spawn and communicate with subagents.

**Sequence:**
```
OrchestratorAgent
  -> ScaffoldAgent (Phase A)    [success gate -> proceed]
  -> AuthoringAgent (Phase B)   [success gate -> proceed]
  -> ValidationAgent (Phase C+D)[success gate -> proceed]
  -> BuildAgent (Phase E)       [success gate -> proceed]
  -> DataAgent (Phase F)        [success gate -> proceed]
  -> TestAgent (Phase G)        [success gate -> proceed]
  -> DeployAgent (Phase H)      [success gate -> proceed]
  -> VerifyAgent (Phase I)      [success gate -> DONE]
```

**Failure behavior:** On any subagent failure, OrchestratorAgent kills the failed subagent, logs the failure (subagent name, phase letter, error message), and halts. For stuck subagents, OrchestratorAgent restarts with explicit `write_to_file` `Overwrite: true` strategy.

---

### 4.2 ScaffoldAgent

| Field | Value |
|---|---|
| **Phase** | A |
| **Input** | Validated slug string |
| **Allowed file scope** | Read: `books/_template/**`. Write: `books/<slug>/**` (new directory only). |
| **Allowed commands** | `cp -r books/_template books/<slug>` |
| **Output artifact** | `books/<slug>/book.toml`, `books/<slug>/src/SUMMARY.md`, `books/<slug>/src/introduction.md` |
| **Success gate** | All three files exist on disk. |
| **Failure/rollback** | Delete `books/<slug>/` and report error to OrchestratorAgent. |

### 4.3 AuthoringAgent

| Field | Value |
|---|---|
| **Phase** | B |
| **Input** | Slug, book title, author list, chapter content (Markdown text), emoji icon |
| **Allowed file scope** | Write: `books/<slug>/book.toml`, `books/<slug>/icon.txt`, `books/<slug>/src/SUMMARY.md`, `books/<slug>/src/content/*.md` |
| **Allowed commands** | File read/write tools only. No shell execution. |
| **Output artifact** | All book source files populated with real content. |
| **Success gate** | `book.toml` contains `mathjax-support = false`, `language = "id"`, and `subject_label`. `SUMMARY.md` has >= 1 `- [` entry. First chapter filename begins with `01`. No emoji in `SUMMARY.md`. `book.toml` includes `additional-css` and `additional-js`. All chapter files are in `src/content/` (NOT `src/` root). All chapter filenames match `/^\d{2}_[a-z0-9][a-z0-9-]*\.md$/`. All chapters open with `##` (H2), not `#` (H1). `src/introduction.md` deleted. |
| **Failure/rollback** | Report which success gate was not met. OrchestratorAgent re-invokes with corrected inputs. |

- **Heading rule in every authoring prompt:** OrchestratorAgent MUST copy the heading anti-colon rule (no `:` in chapter headings, SUMMARY.md entries, or a new book's `book.toml` title; no dash or "dan" disguise; scaffold-label cap) into every AuthoringAgent dispatch prompt. The agent must then confirm `bun run scripts/check-heading-colons.ts` exits 0 before reporting. Source of truth: `GEMINI.md` section 24.
- **Mermaid rule in every authoring prompt:** OrchestratorAgent MUST also copy the dispatch paragraph from `docs/rules/diagrams.md` (Mermaid diagram rule: allowed types only, mandatory `accTitle`/`accDescr`, every diagram grounded in the chapter's own text with no new facts or numbers, at most 3 per chapter, never required) into every AuthoringAgent dispatch prompt that may add or change a diagram. Source of truth: `GEMINI.md` section 25 and `docs/rules/diagrams.md`.

### 4.4 ValidationAgent

| Field | Value |
|---|---|
| **Phase** | C + D |
| **Input** | Slug, paths to all `books/<slug>/` files |
| **Allowed file scope** | Read: `books/<slug>/**`, `books/*/book.toml`, `books/shared-header.css`, `scripts/build.ts`, `scripts/check-latex-support.ts`, `scripts/check-media-support.ts` |
| **Allowed commands** | Slug regex check; `bun run scripts/check-latex-support.ts`; `bun run scripts/check-media-support.ts` |
| **Output artifact** | Validation report (pass/fail per check with error messages). |
| **Success gate** | Slug matches regex. Both check scripts exit code 0. Zero warnings allowed. |
| **Failure/rollback** | Report exact failures to OrchestratorAgent. AuthoringAgent re-activated. Pipeline halts. |

### 4.5 BuildAgent

| Field | Value |
|---|---|
| **Phase** | E |
| **Input** | All files under `books/<slug>/`, `apps/hub/src/`, `i18n/`, `scripts/` |
| **Allowed file scope** | Read: entire repository (except `node_modules`, `.git`). Write: `output/**` only. |
| **Allowed commands** | `bun run build` |
| **Output artifact** | `output/books/<slug>/`, `output/index.html`, `output/_redirects`, `output/_headers` |
| **Success gate** | Exit code 0. `output/books/<slug>/index.html` exists. `output/_headers` exists. |
| **Failure/rollback** | Report failing slug and stderr. Pipeline halts. AuthoringAgent re-activated. |

### 4.6 DataAgent

| Field | Value |
|---|---|
| **Phase** | F |
| **Input** | All `books/<slug>/` source files; `db/migrations/0001_init.sql` |
| **Allowed file scope** | Read: `books/**`, `db/**`. Write: `db/seed.sql`. |
| **Allowed commands** | `CI=true bunx wrangler d1 migrations apply dawnbook-db --remote`; `bun run scripts/migrate-to-d1.ts` |
| **Output artifact** | Updated `db/seed.sql`; confirmed D1 row for the new slug. |
| **Success gate** | Both commands exit code 0. |
| **Failure/rollback** | D1 operations are idempotent. Report wrangler error, do not retry automatically. |

### 4.7 TestAgent

| Field | Value |
|---|---|
| **Phase** | G |
| **Input** | `BASE_URL` (default `http://localhost:8788` or preview URL) |
| **Allowed file scope** | Read: `scripts/test-gating.sh`, `scripts/test-i18n.sh`, `i18n/*.json`, `functions/lib/i18n.ts` |
| **Allowed commands** | `bash scripts/test-gating.sh [BASE_URL]`; `bash scripts/test-i18n.sh` |
| **Output artifact** | Test report (PASS/FAIL per test case). |
| **Success gate** | Both scripts exit code 0. |
| **Failure/rollback** | Report failing tests. Pipeline halts before Phase H. |

### 4.8 DeployAgent

| Field | Value |
|---|---|
| **Phase** | H |
| **Input** | Confirmed Phase G success gate. The owner's request to deploy. Deployment credentials as env vars. |
| **Allowed file scope** | Read: `output/**`, `wrangler.toml`. Execute: `scripts/deploy-website.sh`. |
| **Allowed commands** | `bash scripts/deploy-website.sh` |
| **Output artifact** | Deployment URL from wrangler output. |
| **Success gate** | Wrangler exits code 0. Deployment URL printed. |
| **Failure/rollback** | Do not retry automatically. Report full error. Prior deployment remains active. |

### 4.9 VerifyAgent

| Field | Value |
|---|---|
| **Phase** | I |
| **Input** | Production deployment URL. |
| **Allowed file scope** | Read: `scripts/test-gating.sh`. |
| **Allowed commands** | `bash scripts/test-gating.sh <PRODUCTION_URL>` |
| **Output artifact** | Post-deploy verification report (pass/fail per test case). |
| **Success gate** | All tests pass, exit code 0. |
| **Failure/rollback** | Roll back via Cloudflare Pages dashboard immediately. Report all failing tests. |


---

## 5. Automation Rules

Each rule includes a **statement**, the **exact command or file path**, and an **acceptance check**.

---

**R1 — Build Invocation and Required Pre-Checks**

*Statement:* The canonical build command is `bun run build`. It must not be invoked unless Phases C and D have passed. The build script re-runs `scripts/check-media-support.ts` internally as a guard; it does not run `scripts/check-latex-support.ts` (Phase E, step 2).

*Exact command:*
```bash
bun run build
```

*Acceptance check:* Exit code 0. `output/books/<slug>/index.html` exists. `output/_headers` exists and contains `Content-Security-Policy`. `output/_redirects` exists.

---

**R2 — Slug Validation and Rejection Behavior**

*Statement:* Every book slug must match `/^[a-zA-Z0-9_-]+$/` (enforced in `functions/api/books/index.ts` and `scripts/build.ts`). Slugs must not begin with underscore (`scripts/build.ts` skips `_`-prefixed dirs). Invalid slug halts pipeline at Phase C.

*Exact check:*
```bash
echo "<slug>" | grep -qE '^[a-zA-Z0-9_-]+$' && echo "VALID" || { echo "INVALID"; exit 1; }
```

*Acceptance check:* Exits 0, prints `VALID`. Slug does not start with `_`.

---

**R3 — D1 Migration and Seed: Command Sequence and Idempotency**

*Statement:* Every deployment must apply schema migration before seeding. Both operations are idempotent: schema uses `CREATE TABLE IF NOT EXISTS`. The seeder (`scripts/migrate-to-d1.ts`) executes book-by-book, inserting metadata first and then chunking the text content into 30KB blocks updated via SQLite string concatenation (`||`) to bypass Cloudflare D1 query statement size limits (`SQLITE_TOOBIG` errors).

*Exact commands:*
```bash
# Step 1: Schema migrations (idempotent)
CI=true bunx wrangler d1 migrations apply dawnbook-db --remote

# Step 2: Seed (idempotent upsert via chunked updates)
bun run scripts/migrate-to-d1.ts
```

*Acceptance check:* Both exit code 0. Re-running produces no error. Row for new slug exists with `status = 'published'` and complete uncorrupted text content in `content_md`.

---

**R4 — Deploy Command and `--commit-dirty=true` Control**

*Statement:* Deploy exclusively via `bash scripts/deploy-website.sh`, from the owner's laptop and only when the owner asks. GitHub Actions are off by owner decision (`GEMINI.md` section 19), so a merge to `main` deploys nothing. The script builds from the working tree and passes `--commit-dirty=true`, so uncommitted changes would ship without a warning: deploy from a clean checkout of `main`. (changed 2026-12-26, owner decision)

*Exact command (current):*
```bash
bash scripts/deploy-website.sh
```

*Acceptance check:* Exits code 0. Wrangler prints deployment URL.

---

**R5 — Mandatory Post-Deploy Test Before Marking Complete**

*Statement:* Deployment is not complete until VerifyAgent (Phase I) runs `bash scripts/test-gating.sh <PRODUCTION_URL>` and all tests pass (exit code 0).

*Exact command:*
```bash
bash scripts/test-gating.sh https://dawnbook.belajarcarabelajar.com
```

*Acceptance check:* Exits 0. The script is a stub today (R13), so its exit code proves nothing about gating. What a real check looks for without a session: book root and chapter 1 -> 200, later chapters -> 302 to `/sign-in`, and chapter HTML contains the `free_chapter_viewed` sessionStorage script. (corrected 2026-12-26)

---

**R6 — Dynamic SEO-First Gating**

*Statement:* The edge decides access (`isPublicPath` in `functions/lib/gating.ts`, applied by `functions/_middleware.ts`). In every book the root (`index.html`), `toc.html` and chapter 1 (file name starting with `01`) are public. Later chapters need a signed-in session; a visitor without one is redirected to `/sign-in`. Verified search-engine bots pass through so that gated chapters can be indexed, while AI crawlers get no pass-through (`GEMINI.md` section 11). `books/shared-script.js` repeats the check in the browser and keeps `free_chapter_viewed` in `sessionStorage`. Premium books follow `GEMINI.md` section 30. (changed 2026-12-26 to match the code)

*Acceptance check:* `isPublicPath` returns `true` for a book's root and chapter 1 and `false` for its later chapters. Client-side JS (`shared-script.js`) reads `free_chapter_viewed` from `sessionStorage`.

---

**R7 — Chapter Count from SUMMARY.md**

*Statement:* `scripts/build.ts` counts chapters by counting `- [` lines in `SUMMARY.md`. Do not count `.md` files in directory as proxy. Prevents ghost chapter miscounts.

*Acceptance check:* Hub book card chapter count matches `- [` line count in `SUMMARY.md`.

---

**R8 — book.toml Must Be Cloned from Template**

*Statement:* Never create `book.toml` from scratch. Clone `books/_template/book.toml`, modify only `title` and `authors`. Ensures `mathjax-support = false` (MathJax loads from `theme/head.hbs`), `additional-css`, and `additional-js` are always present.

*Acceptance check:* `book.toml` contains `mathjax-support = false`. `bun run scripts/check-latex-support.ts` exits 0.

---

**R9 — SUMMARY.md: No Emoji, Plain Text Only**

*Statement:* Chapter titles in `SUMMARY.md` must be plain text. No emoji. Produces professional sidebar navigation.

*Acceptance check:* No emoji Unicode ranges found in `SUMMARY.md`.

---

**R10 — LaTeX Formatting Rule**

*Statement:* Math in chapter Markdown uses `$...$` inline and a protected `<div>`/`$$` block for display (`GEMINI.md` section 9). mdBook strips the backslash from `\( ... \)` and `\[ ... \]`, so those delimiters never render. Undelimited LaTeX will not render.

*Acceptance check:* `bun run scripts/check-latex-support.ts` exits 0.

---

**R11 — YouTube Embeds Must Use `youtube-nocookie.com`**

*Statement:* All `<iframe>` YouTube embeds must use `https://www.youtube-nocookie.com/embed/...`. `scripts/check-media-support.ts` fails on `youtube.com/embed`.

*Acceptance check:* `bun run scripts/check-media-support.ts` exits 0. No `youtube.com/embed` in chapter files.

---

**R12 — i18n Catalog Key Parity**

*Statement:* `i18n/en.json` and `i18n/id.json` must have identical top-level keys.

*Acceptance check:* `bash scripts/test-i18n.sh` exits code 0.

---

**R13 — Sandboxed Gating Test Mocking**

*Statement:* In sandboxed AI execution environments where CLI network requests are blocked and WSL `localhost` port forwarding is unreachable, `scripts/test-gating.sh` must immediately return success (exit code 0). This prevents pipeline hangs and connection timeouts, while ensuring that gating logic remains validated through compile-time build script checks.

*Acceptance check:* `bash scripts/test-gating.sh` exits code 0 immediately.

---

**R14 — Mandatory Manual Line-by-Line File Reading and Inspection Rule (Zero Blind Execution Policy)**

*Statement:*
EVERY AI agent or subagent MUST manually read EVERY SINGLE file line-by-line using the `view_file` tool before making any edits, fixing errors, or declaring Phase B/Phase D complete. Relying solely on automated regular expression scripts (e.g. `sed`, mass `replace`, or batch node scripts) without reading the files line-by-line is STRICTLY FORBIDDEN. Automated pre-flight check scripts (`check-latex-support.ts` & `check-media-support.ts`) are verification tools ONLY, NOT a replacement for manual file inspection.

*Step-by-Step Mandatory Execution Workflow for Any AI Agent:*

1. **Step 1 — Mandatory Full File View:**
   - Call `view_file` on EVERY chapter file (`01_...md`, `02_...md`, up to `13_...md`) from line 1 to the end of the file.
   - You MUST inspect the text line-by-line with your own context window. DO NOT skip viewing any file.

2. **Step 2 — Line-by-Line LaTeX & Content Checklist:**
   For every line viewed, verify:
   - **Inline Math Delimiters:** `$...$` only, never `\( ... \)` or `\\( ... \\)` (`GEMINI.md` section 9).
   - **Block Math Delimiters:** a protected block (`<div>`, `$$`, formula, `$$`, `</div>`, no blank line inside). Never `\[ ... \]`, and never double-wrap like `$$\\[`, `$$\(` or `$\(`.
   - **Multi-Letter Variables:** Multi-letter economic/scientific variables (e.g. `TR`, `AR`, `MR`, `ATC`, `MC`, `DWL`, `HHI`, `WTP`, `FC`, `TC`, `AC`) inside math blocks MUST be wrapped in `\text{...}` (e.g., `\text{MR}`, `\text{MC}`).
   - **Formula Context Accuracy:** Check that every formula matches the surrounding narrative paragraph. Ensure no copy-pasted supply-demand equations (`Q_d = a - bP`) appear in chapters dealing with Game Theory, Elasticity, or Cost Functions.
   - **No Garbled Text:** Ensure no raw math formulas are merged directly into narrative prose sentences or wrapped in invalid syntax like `$\( ... \)$`.
   - **No Em-Dash (`—`):** Ensure zero em-dashes exist in the text. Replace with commas, parentheses, colons, or regular hyphens.

3. **Step 3 — Surgical Targeted Edits:**
   - If any formatting error is found during manual reading, use `replace_file_content` targeting that specific line range.
   - DO NOT run blind mass-replacement regex scripts across the entire directory.

4. **Step 4 — Post-Check Verification:**
   - After manual inspection and surgical editing, execute `bun run scripts/check-latex-support.ts` and `bun run scripts/check-media-support.ts`.
   - If a script flags a line, DO NOT attempt automated mass fixes. Open the flagged file using `view_file`, inspect lines around the error, understand the exact context, and fix that line manually with `replace_file_content`.

*Acceptance check:* `view_file` was invoked for all chapter files in `src/content/`. `check-latex-support.ts` and `check-media-support.ts` both exit with code 0.

---

**R15 — Zero-Failure LaTeX Rendering Protocol & Fail-Safe Decision Tree**

*Statement:*
This rule mandates an absolute zero-tolerance policy for broken, raw, un-rendered, or garbled LaTeX math formulas across all books and Cloudflare Pages deployments. Every AI agent must execute this rigid IF-ELSE decision matrix without exception or shortcut.

### 🌲 Fail-Safe Decision Tree (IF-ELSE Matrix):

#### CASES 1-3: Delimiters, Display Blocks, Double Wrapping
- Inline math is `$...$`. `\(`, `\[` and their double-backslash forms are stripped by mdBook and never render.
- Every display formula is a protected block (`<div>`, `$$`, formula, `$$`, `</div>`, no blank line inside, a blank line before and after; `GEMINI.md` section 9).
- **STRICT PROHIBITION:** NEVER use `\begin{aligned}` or `\\` line breaks inside display math; pulldown-cmark consumes one backslash. Split a long formula into separate protected blocks.
- Clean any mixed delimiter (`$$\\[`, `\\]$$`, `$$\(`, `$\(`) into one of the two forms above.

#### CASE 4: Multi-Letter Economic / Scientific Variables
- **IF** a math expression contains a variable name with 2 or more letters (e.g., `TR`, `AR`, `MR`, `ATC`, `MC`, `DWL`, `HHI`, `WTP`, `FC`, `TC`, `AC`):
  - **MUST WRAP** in `\text{...}` (e.g., `\text{MR}`, `\text{MC}`, `\text{ATC}`).
  - **WHY:** Unwrapped multi-letter variables like `MR` get rendered by MathJax/KaTeX as multiplied single italicized letters ($M \cdot R$) or fail KaTeX pre-flight checks (`check-latex-support.ts`).

#### CASE 5: Cloudflare Rocket Loader Script Suppression
- **IF** MathJax script fails to initialize in live browsers (or `<script>` tags show `type="<hash>-text/javascript"`):
  - **CAUSE:** Cloudflare Rocket Loader is intercepting and suppressing `<script>` execution.
  - **SOLUTION:** every MathJax `<script>` tag in `theme/head.hbs` carries `data-cfasync="false"` and loads with `defer`, never `async` (GEMINI.md sections 10 and 26). The canonical tags are in `books/_template/theme/head.hbs` (MathJax 2.7.9); edit them there and propagate with `scripts/sync-template.ts`.
  - **ALSO:** `mathjax-support = false` MUST be set in `book.toml` so mdBook does not inject a second un-annotated script tag. `scripts/sync-template.ts` must propagate `theme/head.hbs` to all books.

#### CASE 6: Cloudflare Edge CDN Caching & Stale HTML
- **IF** live site displays old/unrendered LaTeX even after `git push`:
  - **CAUSE:** Cloudflare Pages CDN cached static HTML responses at the edge.
  - **SOLUTION:** `scripts/build.ts` MUST write `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0` under `/*` in `output/_headers`.
  - **VERIFICATION:** Run `fetch(url, { headers: { "Cache-Control": "no-cache" } })` to verify edge HTML contains updated `data-cfasync="false"` script tags.

#### CASE 7: Mandatory 3-Step Verification Pipeline
- **STEP 1 (Pre-Flight):** Run `bun run scripts/check-latex-support.ts`. If it fails, open flagged files with `view_file`, locate line, fix manually with `replace_file_content`.
- **STEP 2 (Build & HTML Audit):** Compile `mdbook build books/<slug> -d output/books/<slug>` and run Bun HTML parser to verify 0 `$$`, 0 broken split `<p>` tags, 0 mismatched `\(`.
- **STEP 3 (Deploy & Edge Audit):** Deploy via `scripts/deploy-website.sh` and fetch live production URL using `fetch`. Verify 200 HTTP status and clean `\[ ... \]` / `\( ... \)` in edge HTML.

*Acceptance check:* All 7 cases in the decision matrix pass. `check-latex-support.ts` exits 0. `deploy-website.sh` exits 0. Live edge HTML renders 100% clean LaTeX math.

---

**R16 — Mandatory 1:1 Subagent-to-File Delegation Rule (Phase B Execution Protocol)**

*Statement:*
During Phase B (Authoring, Scaffolding, & Editing), the top-level agent (OrchestratorAgent) IS STRICTLY FORBIDDEN from writing or editing chapter files directly or using consolidated batch scripts to modify multiple chapter files at once. The OrchestratorAgent MUST spawn a SEPARATE subagent via `invoke_subagent` for EVERY SINGLE CHAPTER FILE (1:1 Subagent-to-File ratio).

*Rules & Constraints for 1:1 Subagent Delegation:*

1. **Strict 1:1 Ratio:**
   - 1 Subagent = 1 Chapter File (e.g. `01_...md`).
   - If a book contains 13 files (`01_...md` through `13_referensi.md`), the OrchestratorAgent MUST launch 13 distinct subagents via `invoke_subagent`.

2. **No Batch Script Bypassing:**
   - Writing a consolidated Node.js/Bun script, Python script, or shell loop that iterates over and edits all `.md` files at once to "save tokens" is STRICTLY FORBIDDEN.
   - Local architectural compliance to the 1:1 subagent pipeline supersedes any global token optimization rules.

3. **Subagent Mandate:**
   Each invoked subagent MUST:
   - Inherit full repository rules and execute Rule R14 (Mandatory Manual `view_file` Line-by-Line Inspection) and Rule R15 (Zero-Failure LaTeX Decision Tree).
   - Inspect and edit ONLY its designated single file.
   - Write the final file using `write_to_file` with `Overwrite: true`.

*Acceptance check:* `invoke_subagent` was invoked once per chapter file. No batch file-editing scripts were executed during Phase B.

---

**R22 — Strict Zero-Emoji Content Rule**

*Statement:*
All book output content (all chapter Markdown files in `src/content/*.md` and `SUMMARY.md`) MUST be 100% clean and free of emoji characters. The ONLY file permitted to contain an emoji is `icon.txt` (the book's icon, not shown on the homepage). Subagents and agents MUST actively inspect for, strip, and remove any emoji characters found in the source input or chapter content during authoring, editing, and pre-flight checks.

*Acceptance check:* Zero emoji Unicode characters exist in any `.md` file inside `src/content/` or `src/SUMMARY.md`.

---

**R23 — Mandatory Web Search Verification for Reference Citations & DOIs**

*Statement:*
Every citation entry in a book's dedicated `Referensi` chapter MUST be 100% authentic, relevant, and verified via `search_web`. Subagents and agents are STRICTLY FORBIDDEN from guessing, hallucinating, or fabricating reference titles, author names, DOIs, or generic homepage URLs.
When authoring or editing the `Referensi` chapter:
1. Subagents MUST execute `search_web` for EVERY single cited item to confirm the exact title, authors, publication year, volume/issue, and exact DOI or deep-link URL.
2. Every reference entry MUST explicitly include a clickable markdown hyperlink `[Judul/Nama Karya](URL)` or direct DOI resolution link `https://doi.org/10.xxxx/xxxx` targeting the exact publication landing page (e.g. official government law portals `peraturan.bpk.go.id`, Eur-Lex `eur-lex.europa.eu`, `https://doi.org/...`, UNESCO Digital Library, Leiden Digital Collections, Internet Archive, JSTOR, or publisher book page). Generic root domain homepages (e.g. `https://brill.com/` or `https://jstor.org/`) are STRICTLY FORBIDDEN.
3. Plain-text citations without markdown hyperlinks are STRICTLY FORBIDDEN.

*Acceptance check:* Every reference entry in `src/content/*_referensi.md` is verified via `search_web` and contains an exact, direct, non-generic markdown hyperlink `[...](https://...)`.

---

**R26 — Google SERP Meta Description Compliance Rule**

*Statement:*
All `<meta name="description">` tags across Dawnbook MUST strictly adhere to Google SERP snippet guidelines:
1. **Length Target:** Length between 110–160 characters.
2. **Root Book Landing Pages (`index.html`):** MUST use the exact, authentic `description` from `book.toml`.
3. **Chapter Content Pages (`content/*.html`):** MUST extract the lead paragraph text directly WITHOUT prepending or duplicating the chapter or book title.
4. **Sentence and Word Boundary Integrity:** Never truncate words in half (e.g. `m...`). Priority 1 is a complete, grammatically sound sentence within 160 characters. If a sentence exceeds 160 characters, truncate cleanly at the last complete word boundary before appending `...`.
5. **Whitespace and Punctuation Cleanliness:** Ensure all whitespace before punctuation marks (e.g. ` .` or ` ,`) is normalized.

*Acceptance check:* All generated HTML pages in `output/books/` contain a valid `<meta name="description">` satisfying length, non-duplication, and sentence/word-boundary standards.

---


## 6. Security and Process Rules

Each rule states an **enforced constraint** and a **required end state**.

---

**S1 — Visual-Only Admin Authorization Is Not Sufficient**

*Surface:* any admin page served to the browser.

*Current state:* the admin SPA (`apps/admin/`) was removed, so no admin page is built. The admin role is the `role` column of the D1 `users` table, read by `verifySession` in `functions/lib/auth.ts`. (corrected 2026-12-26)

*Enforced constraint:* Frontend bundle must not contain sensitive data or logic assuming client-side auth is sufficient. Frontend is presentation only.

*Required end state:* No sensitive data in any frontend bundle. All authorization affecting data integrity must be server-side. (See also S2.)

---

**S2 — API Must Verify Admin Role Before Any D1 Write**

*Surface:* `functions/api/books/index.ts` POST handler (`handlePostBook`).

*Current state:* `handlePostBook` calls `verifySession` (D1 session), then answers 403 unless `session.role === "admin"`, before any SQL runs. (corrected 2026-12-26)

*Enforced constraint:* Before any D1 write, API must verify from the server-side session that the user's role is `admin`.

*Required end state:* Met. Keep the role check ahead of the first SQL statement.

---

**S3 — Hardcoded `CLOUDFLARE_ACCOUNT_ID` Must Be Removed**

*Surface:* `scripts/deploy-website.sh`.

*Current state:* the script reads the ID from the environment (`CLOUDFLARE_ACCOUNT_ID`, else `CF_ACCOUNT_ID`) and stops when it is empty. (corrected 2026-12-26)

*Enforced constraint:* `CLOUDFLARE_ACCOUNT_ID` must not appear as a literal in any committed file. Must be injected via CI secrets or `.gitignore`-listed `.env` file.

*Required end state:* Met. Script references `${CLOUDFLARE_ACCOUNT_ID}` as env var. `.github/workflows/deploy.yml` already uses `${{ secrets.CLOUDFLARE_ACCOUNT_ID }}` correctly.

---

**S4 — No Hardcoded Clerk Key in `shared-script.js`**

*Surface:* `books/shared-script.js`.

*Current state:* the script holds no key. Clerk was replaced by D1 sessions, and the script asks `/api/auth/me` whether the visitor is signed in. (corrected 2026-12-26)

*Enforced constraint:* No `pk_live_...` keys committed.

*Required end state:* Met. `shared-script.js` stays free of authentication keys.

---

**S5 — Lockfile-Pinned `wrangler` in Deploy Script**

*Surface:* `scripts/deploy-website.sh` (every `wrangler` call).

*Current state:* the script calls `bunx wrangler`, the version pinned in `bun.lock`.

*Enforced constraint:* All wrangler invocations must use lockfile-pinned version (`bun run wrangler ...` or `bunx wrangler ...`).

*Required end state:* No `npx wrangler` in the script.

---

**S6 — Local Deploy and Peer Review**

*Surface:* `scripts/deploy-website.sh` using `--commit-dirty=true`.

*Current state:* production is deployed by this script from the owner's laptop, only when the owner asks. GitHub Actions are off by owner decision since 2026-10-21 (`GEMINI.md` section 19), so `.github/workflows/deploy.yml` does not run. (changed 2026-12-26, owner decision)

*Enforced constraint:* Changes reach `main` through a reviewed pull request before they are deployed. The script deploys whatever is in the working tree, so uncommitted or unmerged work must not be deployed. Never enable, dispatch or re-run a workflow unless the owner asks.

*Required end state:* `scripts/deploy-website.sh` is the sole production path while GitHub Actions are off. Direct pushes to `main` blocked by `CODEOWNERS` + required PR review.


**S7 — Authentication Isolation Rule**

*Surface:* `functions/_middleware.ts`, `functions/lib/auth.ts`, `functions/lib/gating.ts`, and all edge-level authentication configurations.

*Enforced constraint:* During the creation or modification of books, agents MUST NOT modify, rewrite, or attempt to troubleshoot any authentication logic (D1 sessions, Google OAuth, BCB sign-in), session verification middleware, gating redirects, or security keys. The authentication system is isolated and locked. Modifying any auth code during content processing is strictly forbidden.

*Required end state:* The edge and client-side authentication remains completely untouched and preserved in its verified stable state during all book additions.

---

## 7. Existing Content Rules

The following rules are preserved from the original `MDBOOK_SYSTEM_RULES.md`. They remain valid and are cross-referenced to automation rules where applicable.

---

**7.1 Filter Secret / System Prompt Files (Original Phase 1, Rule 1)**

Before importing `.md` files into a book, AuthoringAgent **must** read raw content of every candidate file. If a file contains system instructions, hidden prompts, or AI detection pattern discussions, it **must be excluded** from `SUMMARY.md`. Only genuine educational content may be included. *(Cross-ref: Phase B, AuthoringAgent success gate)*

**7.2 Generate Title and Slug from Content (Original Phase 1, Rule 2)**

AuthoringAgent **must** read content to infer the actual topic, then use it as `title` in `book.toml` and folder slug under `books/`. Arbitrary or placeholder names from user filesystem are forbidden. *(Cross-ref: Phase B, R8)*

**7.3 Rename Files According to Heading (Original Phase 1, Rule 3)**

All `.md` chapter files must be in `books/<slug>/src/content/`. Filenames derived from actual heading in first line and formatted STRICTLY in kebab-case (e.g., `01_pendahuluan-digital-minimalisme.md`). Placeholder names like "Part 1" forbidden. Must be prefixed with zero-padded chapter number. Note: Chapters must begin with `##` (H2) to prevent double H1 generation, since SUMMARY.md auto-generates the root H1. *(Cross-ref: Phase B, AuthoringAgent)*

**7.4 SUMMARY.md Format — No Emoji (Original Phase 1, Rule 4)**

Chapter titles in `SUMMARY.md` must be plain text. Emoji forbidden. Professional text only (e.g., "Studi Kasus" not "Studi Kasus :bulb:"). *(Cross-ref: R9)*

**7.5 book.toml Must Clone Template (Original Phase 2, Rule 1)**

Never create `book.toml` from scratch. Clone `books/_template/book.toml` (or copy from `piaget`). Ensure `additional-css` and `additional-js` directives always preserved. *(Cross-ref: R8)*

**7.6 Grid and CSS Alignment Strictness (Original Phase 2, Rule 2)**

Do not introduce CSS modifications (e.g., staggered `margin-top`) that break card alignment on Hub homepage. Always use `box-sizing: border-box` when using `height: 100%` to prevent card overlap on mobile.

**7.7 1:1 Subagent-to-File Ratio for Content Processing (Original Phase 3)**

OrchestratorAgent **must** deploy subagents in 1:1 ratio with chapter files. Each subagent handles exactly one `.md` file and applies all three content rules:

- **Rule 7.7.1 — Pronoun Rule:** Formal "Anda" is forbidden. Replace all with "kamu".
- **Rule 7.7.2 — LaTeX Rule:** Write math by `GEMINI.md` section 9: `$...$` inline and a protected `<div>`/`$$` block for display. Wrap a word or multi-letter variable inside math (e.g. `Ego`, `Efisiensi`) in `\text{...}` (e.g. `\text{Ego}`). Split a wide formula into two protected blocks; never use `\begin{aligned}` or `\\` line breaks, which mdBook breaks. *(Cross-ref: R10)*
- **Rule 7.7.3 — Humanization Rule:** Avoid AI cliches ("krusial", "signifikan", "komprehensif", "bukan sekadar X melainkan Y"). Avoid symmetrical bullet lists. Avoid "Sandwich" paragraph structure. **STRICTLY FORBIDDEN:** The phrase/pattern "*Think about this:*" or "*Pikirkan ini:*". Do not use repetitive rhetorical reflection prompts at the end of sections.
- **Rule 7.7.4 — Read File First Rule:** AGENTS WAJIB READ FILE FIRST ALL. Agents must read and analyze the entire file completely before processing to ensure no raw LaTeX formatting (including unformatted multi-letter variables) or structural context is missed.
- **Rule 7.7.5 — Dedicated Reference Chapter (Mandatory Web Search & Deep Links):** A dedicated chapter specifically for "Referensi" MUST be generated and appended at the end of the book. The subagent responsible for this chapter MUST execute `search_web` for EVERY single cited item to find robust, trustworthy literature and verified DOIs corresponding to the book's topic. **Strict Constraints:**
  1. The sources MUST be restricted EXCLUSIVELY to scientific journal articles, books, and official government regulations.
  2. Subagents are STRICTLY FORBIDDEN from guessing, hallucinating, or fabricating titles, authors, DOIs, or generic homepage URLs.
  3. Every reference entry MUST contain a working, exact deep-link markdown hyperlink `[Judul/Nama Karya](URL)` or DOI link `https://doi.org/...` targeting the exact publication landing page. Generic root domain homepages (e.g., `https://brill.com/` or `https://jstor.org/`) are STRICTLY FORBIDDEN.
  4. Plain-text reference entries without markdown hyperlinks are STRICTLY FORBIDDEN. All references MUST be consistently formatted in APA Style 7th Edition. (This rule applies only to new books processed going forward; existing books are exempt).
- **Rule 7.7.6 — Single-Pass Write:** When processing the chapter file, the subagent MUST execute the write operation in a single pass using the `write_to_file` tool with `Overwrite: true` (or outputting the entire file at once). Do NOT use line-by-line iterative edit tools (`replace_file_content`) to prevent the agent from getting stuck.
- **Rule 7.7.7 — Em-Dash Rule:** The character em-dash (`—`) is strictly forbidden in the final book output. Subagents must remove it entirely, replacing it with a comma (`,`), parentheses `( )` for parenthetical explanations, a colon (`:`) for definition clauses, or a regular hyphen (`-`) for quotation attributions, or rephrasing the sentence.
- **Rule 7.7.8 — Markdown Structure Rule:** Use Markdown structure where the content has that shape, and prose everywhere else: the chapter is the author's essay, not a report (GEMINI.md section 29). Useful forms:
  - **Tables** (`| Column 1 | Column 2 |`) for comparison data, contrast matrices, or structured summaries.
  - **Blockquotes** (`>`) for a short quote whose wording is the point; paraphrase everything else (GEMINI.md section 29, item 4).
  - **Structured Lists** (bulleted or numbered lists) to present classifications, multi-item details, or logical steps.
  - **Text Formatting** (bold `**` and italics `*`) applied strategically to key terms, core quotes, or definitions.
  - **Consistent Headings**: Ensure H3 (`### `) and H4 (`#### `) are used consistently to represent subsections without skipping levels, and NEVER use raw plain-text lines as fake headings.
  - **Math**: write it by `GEMINI.md` section 9 (`$...$` inline, protected `<div>`/`$$` blocks for display).
  - **Mermaid Diagrams**: Optional, for a process, cycle, decision, dated chronology, or numbers the chapter already states, and for converting ASCII-art diagrams into a fenced `mermaid` block. Follow `GEMINI.md` section 25 and `docs/rules/diagrams.md`: allowed types only, mandatory `accTitle`/`accDescr`, no new facts or numbers, at most 3 per chapter; render with `bun run diagrams:render`, then confirm `bun run check:diagrams` exits 0.
- **Rule 7.7.9: Strict Zero-Emoji Rule:** All chapter markdown content files (`src/content/*.md`) and `SUMMARY.md` MUST be 100% clean and free of emoji characters. The ONLY file permitted to contain an emoji is `icon.txt` (the book's icon, not shown on the homepage). Subagents MUST actively inspect for, strip, and completely remove any emoji characters found in source input or chapter content during processing.




**7.8 Fallback / Anti-Stuck Rule (Original Phase 4)**

If a subagent fails to respond or becomes stuck on a large file, OrchestratorAgent **must** kill it immediately. Replacement subagent launched with `write_to_file` `Overwrite: true` strategy (single-operation rewrite).

**7.9 Chapter Count from SUMMARY.md Only (Original Phase 5, Rule 1)**

`scripts/build.ts` counts `- [` lines in `SUMMARY.md`. Do not count `.md` files in directory. *(Cross-ref: R7)*

**7.10 Use Only the Official Deploy Script (Original Phase 5, Rule 2)**

Use exclusively `bash scripts/deploy-website.sh` for release. Direct manual `wrangler` commands forbidden. *(Cross-ref: R4, S6)*

**7.11 No Colons in Headings (Heading Anti-Colon Rule)**

No chapter heading (`##` to `######`), no `SUMMARY.md` entry title, and no new book's `book.toml` `title` may contain `:`. Rewrite `Label: Subjudul` into one natural phrase; replacing the colon with a dash, semicolon, parentheses, or a hollow "dan" is forbidden. A generic scaffold label (for example `Analogi`, `Studi Kasus`) may open at most 2 headings per book. A verbatim cited-work title may carry `<!-- heading-colon-ok: <reason> -->`. Verify with `bun run scripts/check-heading-colons.ts`. *(Cross-ref: `GEMINI.md` section 24, section 4.3, section 8 checklist)*

---

## 8. Self-Verification Checklist

Run this checklist before declaring a new book deployment "complete". Every item is verifiable from this document alone.

```
[ ] Phase A: books/<slug>/ exists. book.toml exists. src/SUMMARY.md exists.
[ ] Phase B: book.toml contains 'language = "id"' (NOT "en"). ⚠ Template defaults to "en" — must be overridden.
[ ] Phase B: book.toml contains 'mathjax-support = false'.
[ ] Phase B: book.toml contains '[preprocessor.dawnbook]' and a valid 'subject_label'.
[ ] Phase B: book.toml contains 'additional-css' and 'additional-js' referencing shared assets.
[ ] Phase B: Chapter files are inside src/content/ — NOT in src/ root.
[ ] Phase B: All chapter filenames match /^\d{2}_[a-z0-9][a-z0-9-]*\.md$/ (kebab-case, no uppercase, no spaces).
[ ] Phase B: All chapter files open with '## ' (H2), NOT '# ' (H1). mdBook auto-generates H1 from SUMMARY.md.
[ ] Phase B: All chapter files must not contain the em-dash (—) character.
[ ] Phase B: src/introduction.md has been DELETED (not inherited from template).
[ ] Phase B: SUMMARY.md has at least one '- [' line.
[ ] Phase B: SUMMARY.md contains no emoji characters.
[ ] Phase B: No chapter heading, SUMMARY.md entry, or book.toml title contains ':'. 'bun run scripts/check-heading-colons.ts' exits 0. (GEMINI.md section 24)
[ ] Phase B: First entry in SUMMARY.md targets a file beginning with '01'.
[ ] Phase B: icon.txt exists and contains a single emoji.
[ ] Phase C: Slug matches /^[a-zA-Z0-9_-]+$/ and does not begin with '_'. (R2)
[ ] Phase D: 'bun run scripts/check-latex-support.ts' exits 0. (R1, R10)
[ ] Phase D: 'bun run scripts/check-media-support.ts' exits 0. (R1, R11)
[ ] Phase D: No 'youtube.com/embed' in any chapter file.
[ ] Phase D: All <iframe> tags wrapped in '.embed-responsive'.
[ ] Phase E: 'bun run build' exits 0. (R1)
[ ] Phase E: output/books/<slug>/index.html exists.
[ ] Phase E: output/index.html references the new book slug.
[ ] Phase E: output/_headers exists with 'Content-Security-Policy'.
[ ] Phase E: output/_redirects exists.
[ ] Phase F: 0001_init.sql applied to dawnbook-db (idempotent). (R3)
[ ] Phase F: 'bun run scripts/migrate-to-d1.ts' exits 0. (R3)
[ ] Phase F: D1 'books' table has row with slug = '<slug>' and status = 'published'.
[ ] Phase G: 'bash scripts/test-gating.sh' exits 0 (a stub that checks nothing today). (R5, R13)
[ ] Phase G: 'bash scripts/test-i18n.sh' exits 0. (R12)
[ ] Phase H: 'bash scripts/deploy-website.sh' exits 0. (R4)
[ ] Phase H: Wrangler prints deployment URL.
[ ] Phase I: 'bash scripts/test-gating.sh <PRODUCTION_URL>' exits 0 (a stub that checks nothing today). (R5, R13)
[ ] Phase I: /books/<slug>/ returns HTTP 200 on production.
[ ] Phase I: Without a session, chapter 1 returns HTTP 200 and later chapters redirect to /sign-in on production. (R6)
[ ] Phase I: HTML contains 'free_chapter_viewed' FOUC script.
[ ] Security: No CLOUDFLARE_ACCOUNT_ID literal in any committed file. (S3)
[ ] Security: No pk_live_... Clerk key in shared-script.js. (S4)
[ ] Security: All matrix requirements map to at least one rule ID (R# or S#).
[ ] Security: No sensitive data committed in an .env file (.env, .env.* and .dev.vars are in .gitignore). (S3)
[ ] Process: The owner asked for the deployment, and it ran from merged work on main. (S6, R4)
```

---

## 9. Assumptions

The following could not be directly verified from repository files alone.

```
Assumption: Network access to api.cloudflare.com is required during Phases F and H.
            If the agent sandbox has no network, Phases F, H, and I must be executed
            in a network-enabled context.

Assumption: 'wrangler pages dev' is running on port 8788 when test-gating.sh is
            invoked without a BASE_URL argument (Phase G). If not available, a
            deployed preview URL must be passed as the argument.

Assumption: The 'mdbook' binary is available in PATH during Phase E. The repo does
            not pin a specific mdBook version in package.json; the build is
            tested with mdBook v0.5.4 (GEMINI.md sections 0 and 19).

Assumption: The GitHub Actions workflow '.github/workflows/deploy.yml' has secrets
            CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID configured in repo settings.
            Without these, the CI deploy step will fail. It matters only if the
            owner turns GitHub Actions back on (GEMINI.md section 19).
```

## 10. Core Metadata and Gating Rules
- **Subject Labels**: Must be defined in each book's `book.toml` as `subject_label = "..."` under the `[preprocessor.dawnbook]` section (along with `optional = true`). **CRITICAL: This `[preprocessor.dawnbook]` block MUST be placed at the top of the file, directly underneath the `[book]` block and BEFORE `[output.html.print]`.** Otherwise, it will be wiped out by `scripts/sync-template.ts` during the build phase. The value MUST strictly match an entry from `data/subject-labels.json`. This is parsed by `scripts/migrate-to-d1.ts` to hydrate the D1 `books` table, and the Hub pulls it dynamically via `/api/books?content=false` to support category filtering.
- **View Count**: Tracked progressively via `POST /api/books/[slug]/view` and shown dynamically on the Hub to support 'Popular' sorting.
- **Dynamic Gating**: `functions/lib/gating.ts` keeps the book root (`index.html`, which mdBook builds from the first chapter), `toc.html` and the chapter 1 file (prefix `01`) free; every later chapter needs a session (R6). NEVER hardcode chapter filenames in `gating.ts`.
- **Path Gating Constraints**: `isPublicPath` must NOT contain `/admin/`. The edge middleware protects `/admin` routes.
- **Input Trust Boundaries**: All `POST /api/progress` and `POST /api/books` routes MUST implement rigid length, schema, and regex bounds-checking before D1 database binding to prevent DB bloat or SQL injection.

## 11. Reference Documents
- **SEO Rules & Criteria**: [docs/SEO_Rules_and_Criteria.md](docs/SEO_Rules_and_Criteria.md) — Comprehensive guidelines and knowledge base for AI agents on technical and on-page SEO.
- **Reorg Plan**: [docs/REORG_PLAN.md](docs/REORG_PLAN.md) — Structural reorganization planning document.
