---
schema: ultra-plan/v1
plan_id: 2026-12-27-dawnbook-pranikah
status: Approved
version: 1
runner_contract: true
session: "dawnbook-pranikah"
research_notes: docs/code-plan/plans/research-dawnbook-pranikah.md
defaults:
  retry_transient_max: 1
  step_timeout_s: 300
  on_precondition_fail: stop-task-continue-independent
  allow_loose_skip_if: []
  require_impacts: true
  allow_no_impacts: []
  require_traceability: true
  retry_if: any
tasks:
  - id: E0
    depends_on: []
    impacts: ["every later gate needs the pinned tools - bun run typecheck"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "E0:cloud-tools"
    skip_if: "false"
    verify_exit: 0
    run:
      - cmd: "npm install -g bun@1.5.0"
        expect_exit: 0
        retry: 0
        timeout_s: 600
      - cmd: "bun install --frozen-lockfile"
        expect_exit: 0
        retry: 0
        timeout_s: 900
      - cmd: "cargo install mdbook --version 0.5.4 --locked"
        expect_exit: 0
        retry: 0
        timeout_s: 1200
      - cmd: "bun run typecheck"
        expect_exit: 0
        retry: 0
        timeout_s: 600
  - id: R0
    depends_on: [E0]
    impacts: ["chapter facts read by W1 to W4, RF and T0 - rg -l research-dawnbook-pranikah docs/code-plan/plans tests/books"]
    files: { create: ["docs/code-plan/plans/research-dawnbook-pranikah.md"], modify: [], test: [] }
    idempotency_key: "R0:research-notes"
    skip_if: "false"
    verify_exit: 0
  - id: T0
    depends_on: [R0]
    impacts: ["new book test reads the source table of the research notes - bun test tests/books/pendidikan-pranikah.test.ts"]
    files: { create: ["tests/books/pendidikan-pranikah.test.ts"], modify: [], test: [] }
    idempotency_key: "T0:book-test"
    skip_if: "bun test --timeout 60000 tests/books/pendidikan-pranikah.test.ts"
    verify_exit: 0
    run:
      - cmd: "bun test --timeout 60000 tests/books/pendidikan-pranikah.test.ts"
        expect_exit: 1
        retry: 0
      - cmd: "bun run typecheck"
        expect_exit: 0
        retry: 0
        timeout_s: 600
  - id: C1
    depends_on: [R0]
    impacts: ["homepage grid, manifest and book page table - bun run build", "icon uniqueness guard over every book - bun test tests/books/icon-unique.test.ts", "release timestamp read by the hub build - rg -n release-dates scripts/builder"]
    files: { create: ["books/pendidikan-pranikah/book.toml", "books/pendidikan-pranikah/icon.txt", "books/pendidikan-pranikah/src/SUMMARY.md"], modify: ["release-dates.json"], test: [] }
    idempotency_key: "C1:scaffold"
    skip_if: "false"
    verify_exit: 0
  - id: W1
    depends_on: [C1]
    impacts: ["SUMMARY link targets and the shared heading, voice and structure gates - bun run scripts/check-book-structure.ts pendidikan-pranikah"]
    files: { create: ["books/pendidikan-pranikah/src/content/01_apa-gunanya-belajar-sebelum-menikah.md", "books/pendidikan-pranikah/src/content/02_harapan-yang-kalian-bawa-ke-pernikahan.md", "books/pendidikan-pranikah/src/content/03_berbeda-pendapat-tanpa-saling-melukai.md", "books/pendidikan-pranikah/src/content/04_tanda-hubungan-yang-tidak-aman.md"], modify: [], test: [] }
    idempotency_key: "W1:chapters-01-04"
    skip_if: "false"
    verify_exit: 0
  - id: W2
    depends_on: [C1]
    impacts: ["SUMMARY link targets and the shared heading, voice and structure gates - bun run scripts/check-book-structure.ts pendidikan-pranikah"]
    files: { create: ["books/pendidikan-pranikah/src/content/05_membuka-gaji-utang-dan-tabungan.md", "books/pendidikan-pranikah/src/content/06_harta-bersama-dan-perjanjian-perkawinan.md", "books/pendidikan-pranikah/src/content/07_mertua-orang-tua-dan-tempat-tinggal.md", "books/pendidikan-pranikah/src/content/08_siapa-mengerjakan-apa-di-rumah.md"], modify: [], test: [] }
    idempotency_key: "W2:chapters-05-08"
    skip_if: "false"
    verify_exit: 0
  - id: W3
    depends_on: [C1]
    impacts: ["SUMMARY link targets and the shared heading, voice and structure gates - bun run scripts/check-book-structure.ts pendidikan-pranikah"]
    files: { create: ["books/pendidikan-pranikah/src/content/09_pemeriksaan-kesehatan-untuk-calon-pengantin.md", "books/pendidikan-pranikah/src/content/10_seks-kontrasepsi-dan-rencana-punya-anak.md", "books/pendidikan-pranikah/src/content/11_mengurus-surat-di-kua-atau-catatan-sipil.md"], modify: [], test: [] }
    idempotency_key: "W3:chapters-09-11"
    skip_if: "false"
    verify_exit: 0
  - id: W4
    depends_on: [C1]
    impacts: ["SUMMARY link targets and the shared heading, voice and structure gates - bun run scripts/check-book-structure.ts pendidikan-pranikah"]
    files: { create: ["books/pendidikan-pranikah/src/content/12_hubungan-kalian-setelah-bayi-lahir.md", "books/pendidikan-pranikah/src/content/13_menjadi-orang-tua-yang-sepaham.md"], modify: [], test: [] }
    idempotency_key: "W4:chapters-12-13"
    skip_if: "false"
    verify_exit: 0
  - id: RF
    depends_on: [W1, W2, W3, W4]
    impacts: ["repository-wide Referensi guards - bun test tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts"]
    files: { create: ["books/pendidikan-pranikah/src/content/14_referensi.md"], modify: [], test: [] }
    idempotency_key: "RF:referensi"
    skip_if: "false"
    verify_exit: 0
  - id: V1
    depends_on: [T0, RF]
    impacts: ["every chapter of the new book - bun test tests/books/pendidikan-pranikah.test.ts"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "V1:audit-and-cold-read"
    skip_if: "false"
    verify_exit: 0
  - id: CV
    depends_on: [V1]
    impacts: ["homepage grid, book page and share cards - bun run check:front-covers --book pendidikan-pranikah"]
    files: { create: ["books/pendidikan-pranikah/front-cover.svg", "books/pendidikan-pranikah/front-cover.json", "books/pendidikan-pranikah/cover.svg"], modify: [], test: [] }
    idempotency_key: "CV:covers"
    skip_if: "false"
    verify_exit: 0
    run:
      - cmd: "bun run check:front-covers --book pendidikan-pranikah"
        expect_exit: 0
        retry: 0
      - cmd: "bun run check:covers --book pendidikan-pranikah"
        expect_exit: 0
        retry: 0
  - id: OC
    depends_on: [CV]
    impacts: ["subtitle and cover shown on the homepage - bun run covers:preview pendidikan-pranikah --out /tmp/pranikah-cover"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "OC:owner-cover-look"
    skip_if: "false"
    verify_exit: 0
  - id: QZ
    depends_on: [V1]
    impacts: ["quiz keys and page counts written by the build - bun test tests/books/quiz-data.test.ts tests/books/quiz-quality.test.ts"]
    files: { create: ["data/quiz/pendidikan-pranikah.json"], modify: [], test: [] }
    idempotency_key: "QZ:quiz"
    skip_if: "false"
    verify_exit: 0
    run:
      - cmd: "bun test --timeout 60000 tests/books/quiz-data.test.ts tests/books/quiz-quality.test.ts"
        expect_exit: 0
        retry: 0
  - id: V2
    depends_on: [OC, QZ]
    impacts: ["build and deploy gate for all books - bun run build", "built-stats.ts regenerated by the build - git diff --stat functions/lib/built-stats.ts"]
    files: { create: [], modify: ["functions/lib/built-stats.ts"], test: ["tests/books/pendidikan-pranikah.test.ts"] }
    idempotency_key: "V2:gates"
    skip_if: "false"
    verify_exit: 0
    run:
      - cmd: "bun test --timeout 60000 tests/books/pendidikan-pranikah.test.ts tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts tests/books/icon-unique.test.ts"
        expect_exit: 0
        retry: 0
      - cmd: "bun run scripts/check-book-structure.ts pendidikan-pranikah"
        expect_exit: 0
        retry: 0
      - cmd: "bun run check:headings"
        expect_exit: 0
        retry: 0
      - cmd: "bun run scripts/check-repeated-headings.ts"
        expect_exit: 0
        retry: 0
      - cmd: "bun run check:voice"
        expect_exit: 0
        retry: 0
      - cmd: "bun run check:embeds"
        expect_exit: 0
        retry: 0
      - cmd: "bun run check:synopsis --book pendidikan-pranikah"
        expect_exit: 0
        retry: 0
      - cmd: "bun run check:front-covers --book pendidikan-pranikah"
        expect_exit: 0
        retry: 0
      - cmd: "bun run check:front-covers"
        expect_exit: 0
        retry: 0
        timeout_s: 600
      - cmd: "bun run check:covers --book pendidikan-pranikah"
        expect_exit: 0
        retry: 0
      - cmd: "bun run typecheck"
        expect_exit: 0
        retry: 0
        timeout_s: 600
      - cmd: "bun run build"
        expect_exit: 0
        retry: 0
        timeout_s: 1800
  - id: V3
    depends_on: [V2]
    impacts: ["review report - git log --oneline -- docs/code-plan/artifacts/2026-12-27-dawnbook-pranikah-review-report.md"]
    files: { create: ["docs/code-plan/artifacts/2026-12-27-dawnbook-pranikah-review-report.md"], modify: [], test: [] }
    idempotency_key: "V3:independent-review"
    skip_if: "false"
    verify_exit: 0
  - id: D1
    depends_on: [V3]
    impacts: ["pull request against main, no deploy - git log --oneline origin/main..HEAD"]
    files: { create: ["docs/code-plan/artifacts/2026-12-27-dawnbook-pranikah-pr-body.md"], modify: [], test: [] }
    idempotency_key: "D1:pull-request"
    skip_if: "false"
    verify_exit: 0
  - id: S1
    depends_on: [D1]
    impacts: ["learning ledger - git log --oneline -- docs/code-plan/artifacts/2026-12-27-dawnbook-pranikah-learning-ledger.md"]
    files: { create: ["docs/code-plan/artifacts/2026-12-27-dawnbook-pranikah-learning-ledger.md"], modify: [], test: [] }
    idempotency_key: "S1:debt-sweep"
    skip_if: "false"
    verify_exit: 0
---

# Plan: Dawnbook book Bicarakan Ini Sebelum Menikah by Iwan Kurniawan

Status: Approved
Classification: Architectural. As in the earlier new-book plans, the design is held in sections 1 to 3 and approved together with the plan at Gate 2.
Author: Iwan Kurniawan (GEMINI.md section 18, he is the main author). `book.toml` and the cover name him alone; Kania Salsabila is credited as co-author of the commits (owner in chat, 2026-12-27 23:30).
Commit and pull request text carry no tool credit (Vivera rule, set by the owner).

## Checklist

- [x] Intent (Gate 1), owner in chat 2026-12-27: angle = conversations and decisions before marriage with one exercise per chapter; readers of all faiths, separate KUA and civil registry parts; parenting = the last two chapters; no personal stories, a general view based on research.
- [x] Proposal, owner in chat 2026-12-27: "Lanjut dengan usulan ini" (title, 13 chapters, suitcase cover).
- [x] Plan (Gate 2), owner in chat 2026-12-27: "Jalankan rencananya" (this plan and the tools of task E0).
- [x] Cover (gate OC), owner in chat 2026-12-27: the cover names Iwan Kurniawan alone, Kania Salsabila is credited on GitHub. Nothing else was asked to change.
- [ ] Merge: owner asks for it after the pull request is open.

## Active Project Profile

- Repository: public, Bun 1.5.0, mdBook v0.5.4. The work runs in a disposable cloud machine, on one session branch, one pull request.
- Scope: new directory `books/pendidikan-pranikah/`, one `release-dates.json` key, one book test, one quiz file, research notes, session artifacts and the regenerated `functions/lib/built-stats.ts`.
- Protected: other books, templates, CSS, scripts, functions and migrations. GitHub Actions stay off. No merge, deploy, D1 seed or Telegram announcement inside this plan.
- Diagrams: none. The renderer needs a browser this machine does not have, and section 25 makes diagrams optional. Lists and tables carry the two-path chapter.

## 1. Intent and Scope

- Goal: two people who plan to marry talk through ten matters before the wedding, then prepare for parenthood as a team. The book promises discussed decisions. It never promises a happy or lasting marriage.
- Reader: Indonesian couples of any faith, with or without a date. A single reader can use it too.
- Title "Bicarakan Ini Sebelum Menikah". Subtitle "Bekal pranikah untuk kamu dan pasanganmu". Slug `pendidikan-pranikah`. Subject label `Keluarga`. Icon U+1F9F3 (suitcase).
- Description (153 characters) and synopsis draft (516 characters): in the approved proposal, final wording after the chapters.
- Overlap: attachment styles, active listening, budgeting basics, money biases, calming techniques and Piaget's stages belong to their own books. Chapters link to them once with a `/books/<slug>/` link and do not repeat them.
- Voice: `docs/rules/voice.md` asks for the author's essay, which means chosen and cooked sources. It does not ask for the author's experience. No sentence claims that either author is married, a parent, a counsellor or an expert.
- Non-goals: wedding party planning, a full parenting book, legal or medical advice for one person's case, a ruling on any faith's teaching.

Content safety rules, copied into every writing, review and quiz dispatch:

1. Chapter 4 never advises enduring, reconciling or fixing the other person. Responsibility stays with the person who harms. Its checklist is filled in alone. Chapters 3, 5, 7 and 10 say in one sentence that joint exercises are for a safe relationship and point to chapter 4.
2. Chapters 9 and 10 give no diagnosis, no dose and no verdict on whether a couple may marry. A carrier or positive result leads to a doctor, and the decision stays with the couple.
3. Chapter 10 is factual and not explicit. Consent holds inside marriage. Different teachings on contraception are named as different, with no ranking. Not having children is a legitimate answer.
4. Chapter 11 states law as law with the date it was checked, names both paths, and explains interfaith registration as the rules stand, with no way around them.
5. Chapter 12 points to a midwife, doctor or psychologist when low mood continues, for mothers and fathers.
6. A help number appears only after R0 confirms it on an official page.
7. Small studies are told as small, foreign studies name their country, and a correlation stays a correlation.

Acceptance criteria:

- [ ] AC-1: 14 SUMMARY entries equal 14 files, and each first heading equals its SUMMARY title.
- [ ] AC-2: every house rule holds: no em dash, emoji, "Anda", colon heading, contrast framing or inline source link in prose; chapter metas of 110 to 155 characters; no exercise or closing title repeats.
- [ ] AC-3: every fact, number and rule in a chapter has a row in the research notes, and every external URL in the book is in its source table.
- [ ] AC-4: the seven content safety rules hold in every chapter, checked by a reviewer who did not write it.
- [ ] AC-5: a cold reader without the notes reports every chapter as "can be followed".
- [ ] AC-6: the author name appears in the cover slot, book page and homepage card, seen in a preview at desktop and phone width.
- [ ] AC-7: both covers pass their gates and the owner has seen the front cover.
- [ ] AC-8: 130 quiz questions, 10 for each of chapters 1 to 13, each answered blind by a solver without the key.
- [ ] AC-9: the full build exits 0 with the slug in `output/manifest.json`.

**Traceability:**

| AC | Task | Check | Evidence |
|---|---|---|---|
| AC-1 | C1, V2 | `bun run scripts/check-book-structure.ts pendidikan-pranikah` | exit 0 |
| AC-2 | T0, V1, V2 | `bun run check:voice` and `bun test tests/books/pendidikan-pranikah.test.ts` | exit 0 |
| AC-3 | R0, T0, V1 | `bun test --timeout 60000 tests/books/pendidikan-pranikah.test.ts` | URL case exits 0, parent audit in the review report |
| AC-4 | V1, V3 | review of the seven rules per chapter | review report, no open item |
| AC-5 | V1 | cold read prompt of `docs/rules/voice.md` | verdict per chapter in the review report |
| AC-6 | CV, V2 | `bun run og:preview pendidikan-pranikah` and the built pages | screenshots looked at |
| AC-7 | CV, OC | `bun run check:front-covers --book pendidikan-pranikah` | exit 0 and the owner's answer |
| AC-8 | QZ | `bun test tests/books/quiz-data.test.ts tests/books/quiz-quality.test.ts` | exit 0 and the blind answers |
| AC-9 | V2 | `bun run build` | exit 0 |

## 2. Visual Implementation Map

```mermaid
flowchart TD
    accTitle: Authoring plan for the premarital education book
    accDescr: Tools and research come first, four writers work in parallel, then references, audit with a cold read, covers, quiz, gates, review and the pull request. The owner decides at the plan, the cover and the merge.
    G2{{"Gate 2: owner approves this plan"}}
    E0["E0: cloud tools"]
    R0["R0: research notes"]
    T0["T0: book test, RED first"]
    C1["C1: scaffold"]
    W1["W1: chapters 01 to 04"]
    W2["W2: chapters 05 to 08"]
    W3["W3: chapters 09 to 11"]
    W4["W4: chapters 12 to 13"]
    RF["RF: Referensi"]
    V1["V1: audit and cold read"]
    CV["CV: front cover and square cover"]
    OC["OC: owner looks at the cover"]
    QZ["QZ: 130 quiz questions"]
    V2["V2: gates and full build"]
    V3["V3: independent review"]
    D1["D1: pull request"]
    S1["S1: debt sweep"]
    G2 --> E0
    E0 --> R0
    R0 --> T0
    R0 --> C1
    C1 --> W1
    C1 --> W2
    C1 --> W3
    C1 --> W4
    W1 --> RF
    W2 --> RF
    W3 --> RF
    W4 --> RF
    T0 --> V1
    RF --> V1
    V1 --> CV
    CV --> OC
    V1 --> QZ
    OC --> V2
    QZ --> V2
    V2 --> V3
    V3 --> D1
    D1 --> S1
    S1 --> GM{{"Owner asks for the merge"}}
```

## 3. Batch Manifest

| Task | Chapter file | Title | Core facts to verify and use |
|---|---|---|---|
| W1 | 01_apa-gunanya-belajar-sebelum-menikah.md | Apa Gunanya Belajar Sebelum Menikah | 47 studies: communication improves, satisfaction does not (Fawcett 2010); short-term gains, long term unknown (Carroll and Doherty 2003); what this book is and is not |
| W1 | 02_harapan-yang-kalian-bawa-ke-pernikahan.md | Harapan yang Kalian Bawa ke Pernikahan | reasons for marrying, faith and daily practice, expectations from each home; consent of both (UU 1/1974); link to Saat Dia Suka tapi Kamu Tidak |
| W1 | 03_berbeda-pendapat-tanpa-saling-melukai.md | Berbeda Pendapat Tanpa Saling Melukai | directness and softness each fit a different problem (Overall and McNulty 2017); communication does not reliably predict satisfaction, money stress matters (Karney and Bradbury 2020); links to Teori Gaya Kelekatan and Kecerdasan Interpersonal |
| W1 | 04_tanda-hubungan-yang-tidak-aman.md | Tanda Hubungan yang Tidak Aman | SPHPN 2024 figures; four forms of violence and victims' rights (UU 23/2004); control as a form of harm; SAPA 129 |
| W2 | 05_membuka-gaji-utang-dan-tabungan.md | Membuka Gaji, Utang, dan Tabungan | money disagreements and divorce in 4,574 US couples (Dew 2012); hidden spending and debt (Garbinsky 2020); OJK pocket book; links to the two finance books |
| W2 | 06_harta-bersama-dan-perjanjian-perkawinan.md | Harta Bersama dan Perjanjian Perkawinan | joint, brought-in, gifted and inherited property (UU 1/1974 art. 35 to 37); agreement before or during marriage (MK 69/PUU-XIII/2015) |
| W2 | 07_mertua-orang-tua-dan-tempat-tinggal.md | Mertua, Orang Tua, dan Tempat Tinggal | three Javanese daughters-in-law (Fadhilah 2026) and three sons-in-law (Putri and Priadi 2024), told as small studies; husband or wife as the go-between |
| W2 | 08_siapa-mengerjakan-apa-di-rumah.md | Siapa Mengerjakan Apa di Rumah | housework, communication and satisfaction (Carlson 2020); fairness of housework and shared costs (Gillespie 2019); careers |
| W3 | 09_pemeriksaan-kesehatan-untuk-calon-pengantin.md | Pemeriksaan Kesehatan untuk Calon Pengantin | Permenkes 2/2025 art. 27 to 29; Kepmenkes 84/2026 checks for couples; thalassemia is outside that list, 25% per pregnancy for two carriers (Kemenkes 2023) |
| W3 | 10_seks-kontrasepsi-dan-rencana-punya-anak.md | Seks, Kontrasepsi, dan Rencana Punya Anak | consent inside marriage (UU 23/2004 art. 8); contraception and condoms (WHO 2025); wanting, spacing, or not having children; when it is hard to conceive |
| W3 | 11_mengurus-surat-di-kua-atau-catatan-sipil.md | Mengurus Surat di KUA atau Catatan Sipil | two separate paths. KUA: PMA 30/2024, 10 working days, mandatory guidance and its certificate, health letter, fee PP 59/2018. Civil registry: UU 23/2006 art. 34, 60 days, Perpres 96/2018 art. 37, penghayat PP 40/2019 art. 39. Preparation in each faith. Interfaith rules as they stand |
| W4 | 12_hubungan-kalian-setelah-bayi-lahir.md | Hubungan Kalian Setelah Bayi Lahir | satisfaction falls up to 24 months in 49 studies (Bogdan 2022); 218 couples over eight years (Doss 2009); leave in UU 4/2024; perinatal mental health (WHO 2022); link to Mekanisme Koping |
| W4 | 13_menjadi-orang-tua-yang-sepaham.md | Menjadi Orang Tua yang Sepaham | four parts of parenting as a team (Feinberg 2003); five needs of a young child (Nurturing Care 2018); parenting without violence (WHO 2023); link to Piaget; closing agreement sheet for the whole book |
| RF | 14_referensi.md | Referensi | source table rows the chapters use |

| Ch | Opener device | Exercise heading | Closing section title |
|---|---|---|---|
| 01 | a promise the book refuses to make | Janji Temu Pertama | Yang Bisa Kamu Harapkan |
| 02 | a plain question to the reader | Dua Daftar yang Ditukar | Harapan yang Sudah Terucap |
| 03 | a finding that contradicts common advice | Latihan dari Perbedaan Kecil | Kapan Perlu Berhenti Dulu |
| 04 | a figure with its year | Daftar Periksa untuk Dirimu Sendiri (filled in alone) | Tempat Mencari Pertolongan |
| 05 | an everyday object, two payslips | Satu Lembar Keuangan Masing-Masing | Anggaran Bulan Pertama |
| 06 | a common misunderstanding about whose house it is | Mendata Barang Bawaan | Pertanyaan untuk Notaris |
| 07 | a documented case from one of the studies | Batas yang Disepakati Berdua | Siapa yang Bicara kepada Siapa |
| 08 | a list of chores nobody mentions | Catatan Pekerjaan Selama Seminggu | Pembagian yang Bisa Ditinjau Lagi |
| 09 | a visit to a puskesmas, step by step | Jadwal Periksa Kalian | Setelah Hasilnya Keluar |
| 10 | an unspoken assumption | Jawaban Masing-Masing soal Anak | Rencana yang Boleh Berubah |
| 11 | a decision table, which path is yours | Daftar Surat Sesuai Jalurmu | Sebelum Hari Pencatatan |
| 12 | a measured change, told in daily terms | Rencana Empat Puluh Hari | Saat Perlu Bantuan |
| 13 | a small disagreement about a bedtime | Lembar Kesepakatan Kalian | Dibuka Lagi Tahun Depan |

Fan-out: up to three read-only researchers for R0, T0 and C1 together, four writers, two cold readers, two reviewers, and quiz writers with separate blind solvers. Subagents never run git, never message the owner and write only their own files.

Contract in every writing dispatch: the target files and titles, the verified items of those chapters, one owner chapter per fact, the seven content safety rules, the voice and context paragraphs of `docs/rules/voice.md`, the heading rule of `docs/rules/headings.md`, 6 to 8.5 KB per chapter with `wc -c` before returning, a first sentence of 110 to 155 characters, at most one announced and unnamed example, and one exercise with steps the couple can finish in one sitting.

## 4. Tasks

### Task E0

- [ ] Install Bun 1.5.0, the packages in `bun.lock` and mdBook 0.5.4 on the disposable cloud machine. `bun run typecheck` exits 0.

These are the versions the repository pins. Nothing is installed on the owner's computer.

### Task R0

- [ ] Research notes with verified items per chapter, fact owners, banned claims and the source table.

Primary sources first: law from an official legal documentation site, health from Kemenkes and WHO, studies from the journal or PubMed Central. Still open and settled here before writing: the text of Kepdirjen Bimas Islam 1221/2025, the texts of SEMA 2/2023 and MK 212/PUU-XXIII/2025, the BPS divorce table, official premarital guidance for Protestant, Hindu, Buddhist and Khonghucu couples, the current SAPA 129 contact, and whether UU 24/2013 changed article 34 of UU 23/2006.

Known traps: Permenkes 21/2021 was revoked by Permenkes 2/2025. The 2024 divorce figure differs between sources, so no year-on-year comparison. A claim without a source is dropped.

### Task T0

- [ ] Book test written first and failing, on the model of `tests/books/tes-tes-satu-dua-aku-suka-kamu.test.ts`.

Cases: chapter order, byte budget, metas, allowed URLs, the author in `book.toml`, distinct exercise and closing headings, a pointer to chapter 4 in chapters 3, 5, 7 and 10, a help pointer in chapters 4, 9, 10 and 12, banned phrases (claims of the authors' own marriage, "pasti bahagia", "bertahan demi"), and any fenced block.

### Task C1

- [ ] Copy `books/_template`, set title, author, language, description and subject label, write `icon.txt` and 14 SUMMARY titles, add the release date key.

### Task W1

- [ ] Chapters 01 to 04 by the contract above.

### Task W2

- [ ] Chapters 05 to 08 by the contract above.

### Task W3

- [ ] Chapters 09 to 11 by the contract above.

### Task W4

- [ ] Chapters 12 to 13 by the contract above.

### Task RF

- [ ] APA entries for the sources the chapters use, each linked to the exact page.

### Task V1

- [ ] The parent reads every chapter against the notes. Two cold readers without notes use the prompt of `docs/rules/voice.md`. Fix, then a fresh reader reads the changed chapters.

### Task CV

- [ ] Front cover with its brief, and the square cover, by the two dispatch paragraphs of `docs/rules/covers.md`, at least two preview rounds.

Direction: one open suitcase, one half folded neatly and the other half piled freely, on mustard yellow, first font Newsreader. Motifs come from chapters 2 and 6.

### Task OC

- [ ] The owner sees the finished cover and subtitle. A change request returns to CV.

### Task QZ

- [ ] 130 questions by the guide of the earlier quiz batches, medium difficulty, each quoting the final chapter text. A solver without the key answers all of them, and every miss is rewritten.

### Task V2

- [ ] The run steps of the frontmatter in order. The built book page, homepage card and share cards are looked at in desktop and phone width.

### Task V3

- [ ] Two reviewers who wrote nothing: facts against sources, and the seven content safety rules with tone toward all faiths. The parent triages, fixes, runs V2 again and writes the report.

### Task D1

- [ ] Commit by explicit path, push the session branch, open one pull request. Merge and deploy wait for the owner.

### Task S1

- [ ] Debt sweep, learning ledger, closeout question.

## Assumptions

- The book is free and chapter 01 is the public preview.
- Quizzes follow the owner's rule of 10 questions per chapter, 2026-12-26.
- A chapter whose core fact cannot be sourced is narrowed, and the owner hears about it before that chapter is written.

## Risks and rollback

- Rules change: chapter 11 dates its rules, and R0 opens the newest text of each.
- No clinician, religious officer or civil registry officer has read the book. The owner can ask one to read chapters 9 to 11 before the merge. The book says it does not replace them.
- mdBook or the full build may fail on the cloud machine: the pull request then says so, and the build runs on the owner's laptop before the deploy.
- Rollback: the work lives on the session branch. After a merge, a revert commit removes the book directory, quiz file, release date key and built-stats change.

## Follow-up Backlog

- LATER: author names in the structured data of all books, a separate pull request.
- LATER: a full parenting book, the owner's idea to start or drop.
- On the owner's request after the merge: deploy, D1 seed, automatic Telegram announcement, Search Console.
