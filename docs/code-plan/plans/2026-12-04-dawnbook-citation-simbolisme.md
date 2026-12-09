---
schema: ultra-plan/v1
plan_id: 2026-12-04-dawnbook-citation-simbolisme
status: Complete
version: 1
runner_contract: true
skill: "vivera (vivera-rules, vivera-plan, vivera-tdd)"
session: "dawnbook-citation-simbolisme (pr-registry branch 2026-12-04-dawnbook-citation-simbolisme/dawnbook-citation-simbolisme)"
worktree: /mnt/belajarcarabelajar/wt/dawnbook-wt/dawnbook-citation-simbolisme
author: "Iwan Kurniawan <110369962+belajarcarabelajar@users.noreply.github.com>"
coauthor_trailer: none
defaults:
  retry_transient_max: 1
  step_timeout_s: 300
  on_precondition_fail: stop-task-continue-independent
  allow_loose_skip_if: []
  require_impacts: true
  allow_no_impacts: []
  retry_if: any
  require_traceability: true
tasks:
  - id: T0
    depends_on: []
    impacts: ["voice gate grandfather set - scripts/check-voice.ts","four book tests size floors - tests/books/"]
    files: { create: [], modify: ["scripts/check-voice.ts","tests/scripts/check-voice.test.ts","tests/books/simbolisme-alam-dalam-sastra.test.ts","tests/books/soft-power-jepang-lewat-manga-dan-anime.test.ts","tests/books/saat-dia-suka-tapi-kamu-tidak.test.ts","tests/books/pelajaran-hidup-dari-harvest-moon-back-to-nature.test.ts"], test: ["tests/scripts/check-voice.test.ts","tests/books/simbolisme-alam-dalam-sastra.test.ts","tests/books/soft-power-jepang-lewat-manga-dan-anime.test.ts","tests/books/saat-dia-suka-tapi-kamu-tidak.test.ts","tests/books/pelajaran-hidup-dari-harvest-moon-back-to-nature.test.ts"] }
    idempotency_key: "T0:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: S1
    depends_on: []
    impacts: ["chapters 01-07 - books/simbolisme-alam-dalam-sastra/src/content/"]
    files: { create: [], modify: ["books/simbolisme-alam-dalam-sastra/src/content/01_ketika-alam-menjadi-bahasa-batin.md","books/simbolisme-alam-dalam-sastra/src/content/02_pathetic-fallacy-dan-langit-yang-ikut-berduka.md","books/simbolisme-alam-dalam-sastra/src/content/03_empat-musim-sebagai-perjalanan-usia.md","books/simbolisme-alam-dalam-sastra/src/content/04_matahari-kesadaran-dan-bahaya-terlalu-dekat.md","books/simbolisme-alam-dalam-sastra/src/content/05_bulan-dan-sisi-batin-yang-tersembunyi.md","books/simbolisme-alam-dalam-sastra/src/content/06_air-yang-membasuh-dan-menenggelamkan.md","books/simbolisme-alam-dalam-sastra/src/content/07_pohon-hutan-dan-labirin-batin.md"], test: ["tests/books/simbolisme-alam-dalam-sastra.test.ts"] }
    idempotency_key: "S1:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: S2
    depends_on: []
    impacts: ["chapters 08-13 - books/simbolisme-alam-dalam-sastra/src/content/"]
    files: { create: [], modify: ["books/simbolisme-alam-dalam-sastra/src/content/08_badai-petir-dan-angin-dalam-dada-tokoh.md","books/simbolisme-alam-dalam-sastra/src/content/09_puncak-gunung-dan-dasar-lembah.md","books/simbolisme-alam-dalam-sastra/src/content/10_bunga-kecantikan-dan-kerapuhan.md","books/simbolisme-alam-dalam-sastra/src/content/11_lanskap-batin-dan-korelatif-objektif.md","books/simbolisme-alam-dalam-sastra/src/content/12_membaca-alam-dalam-tiga-novel.md","books/simbolisme-alam-dalam-sastra/src/content/13_dari-keagungan-ke-kecemasan-ekologis.md"], test: ["tests/books/simbolisme-alam-dalam-sastra.test.ts"] }
    idempotency_key: "S2:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: SR
    depends_on: []
    impacts: ["Referensi - books/simbolisme-alam-dalam-sastra/src/content/14_referensi.md"]
    files: { create: [], modify: ["books/simbolisme-alam-dalam-sastra/src/content/14_referensi.md"], test: ["tests/books/simbolisme-alam-dalam-sastra.test.ts","tests/books/referensi-links.test.ts","tests/books/referensi-presence.test.ts"] }
    idempotency_key: "SR:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: P1
    depends_on: []
    impacts: ["chapters 01-06 - books/soft-power-jepang-lewat-manga-dan-anime/src/content/"]
    files: { create: [], modify: ["books/soft-power-jepang-lewat-manga-dan-anime/src/content/01_dari-kekalahan-perang-menuju-kekuatan-budaya.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/02_astro-boy-dan-lahirnya-anime-televisi.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/03_media-mix-dan-komite-produksi.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/04_akira-pokemon-dan-gelombang-pertama-ke-barat.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/05_penggemar-sebagai-duta-tak-resmi.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/06_diplomasi-pop-kementerian-luar-negeri.md"], test: ["tests/books/soft-power-jepang-lewat-manga-dan-anime.test.ts"] }
    idempotency_key: "P1:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: P2
    depends_on: []
    impacts: ["chapters 07-12 - books/soft-power-jepang-lewat-manga-dan-anime/src/content/"]
    files: { create: [], modify: ["books/soft-power-jepang-lewat-manga-dan-anime/src/content/07_cool-japan-dan-uang-negara.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/08_saat-pasar-luar-negeri-melampaui-domestik.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/09_manga-digital-dan-perang-melawan-pembajakan.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/10_dari-layar-ke-perjalanan.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/11_doraemon-elex-dan-penggemar-indonesia.md","books/soft-power-jepang-lewat-manga-dan-anime/src/content/12_harga-di-balik-kesuksesan.md"], test: ["tests/books/soft-power-jepang-lewat-manga-dan-anime.test.ts"] }
    idempotency_key: "P2:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: PR
    depends_on: []
    impacts: ["Referensi - books/soft-power-jepang-lewat-manga-dan-anime/src/content/13_referensi.md"]
    files: { create: [], modify: ["books/soft-power-jepang-lewat-manga-dan-anime/src/content/13_referensi.md"], test: ["tests/books/soft-power-jepang-lewat-manga-dan-anime.test.ts","tests/books/referensi-links.test.ts","tests/books/referensi-presence.test.ts"] }
    idempotency_key: "PR:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: J1
    depends_on: []
    impacts: ["chapters 01-06 - books/saat-dia-suka-tapi-kamu-tidak/src/content/"]
    files: { create: [], modify: ["books/saat-dia-suka-tapi-kamu-tidak/src/content/01_perasaan-yang-tidak-berbalas-itu-umum.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/02_pertanyaan-yang-sebenarnya-bukan-pertanyaan.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/03_ramah-tidak-sama-dengan-tertarik.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/04_pujian-yang-membuat-canggung.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/05_kenalan-dari-layar-dan-batas-percaya.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/06_kenapa-menolak-terasa-berat.md"], test: ["tests/books/saat-dia-suka-tapi-kamu-tidak.test.ts"] }
    idempotency_key: "J1:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: J2
    depends_on: []
    impacts: ["chapters 07-12 - books/saat-dia-suka-tapi-kamu-tidak/src/content/"]
    files: { create: [], modify: ["books/saat-dia-suka-tapi-kamu-tidak/src/content/07_menolak-dengan-jelas-dan-tetap-hangat.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/08_diam-sebagai-jawaban.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/09_dari-sisi-yang-tidak-dipilih.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/10_cinta-masa-sekolah-dan-kedewasaan-emosi.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/11_siulan-yang-dianggap-biasa.md","books/saat-dia-suka-tapi-kamu-tidak/src/content/12_mencari-orang-yang-sejalan.md"], test: ["tests/books/saat-dia-suka-tapi-kamu-tidak.test.ts"] }
    idempotency_key: "J2:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: JR
    depends_on: []
    impacts: ["Referensi - books/saat-dia-suka-tapi-kamu-tidak/src/content/13_referensi.md"]
    files: { create: [], modify: ["books/saat-dia-suka-tapi-kamu-tidak/src/content/13_referensi.md"], test: ["tests/books/saat-dia-suka-tapi-kamu-tidak.test.ts","tests/books/referensi-links.test.ts","tests/books/referensi-presence.test.ts"] }
    idempotency_key: "JR:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: H1
    depends_on: []
    impacts: ["chapters 01-07 - books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/"]
    files: { create: [], modify: ["books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/01_ladang-warisan-yang-penuh-batu.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/02_stamina-bukan-sumber-daya-tak-terbatas.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/03_urutan-kerja-yang-menghemat-waktu.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/04_benih-yang-sesuai-dengan-musimnya.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/05_rezeki-kecil-saat-menunggu-panen.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/06_tiga-hari-tanpa-cangkul.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/07_ayam-dulu-sapi-kemudian.md"], test: ["tests/books/pelajaran-hidup-dari-harvest-moon-back-to-nature.test.ts"] }
    idempotency_key: "H1:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: H2
    depends_on: []
    impacts: ["chapters 08-13 - books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/"]
    files: { create: [], modify: ["books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/08_sapaan-dan-sikat-setiap-hari.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/09_festival-yang-sayang-dilewatkan.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/10_setiap-orang-di-desa-punya-cerita.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/11_hati-yang-berubah-warna-perlahan.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/12_menyerahkan-pekerjaan-kepada-harvest-sprites.md","books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/13_tambang-yang-tidak-bisa-didaki-kembali.md"], test: ["tests/books/pelajaran-hidup-dari-harvest-moon-back-to-nature.test.ts"] }
    idempotency_key: "H2:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: HR
    depends_on: []
    impacts: ["Referensi - books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/14_referensi.md"]
    files: { create: [], modify: ["books/pelajaran-hidup-dari-harvest-moon-back-to-nature/src/content/14_referensi.md"], test: ["tests/books/pelajaran-hidup-dari-harvest-moon-back-to-nature.test.ts","tests/books/referensi-links.test.ts","tests/books/referensi-presence.test.ts"] }
    idempotency_key: "HR:citation-four-books"
    skip_if: "false"
    verify_exit: 0
  - id: V1
    depends_on: [T0, S1, S2, SR, P1, P2, PR, J1, J2, JR, H1, H2, HR]
    impacts: ["book gates - bun run check:voice, check-book-structure"]
    files: { create: [], modify: [], test: ["tests/books/simbolisme-alam-dalam-sastra.test.ts","tests/books/soft-power-jepang-lewat-manga-dan-anime.test.ts","tests/books/saat-dia-suka-tapi-kamu-tidak.test.ts","tests/books/pelajaran-hidup-dari-harvest-moon-back-to-nature.test.ts"] }
    idempotency_key: "V1:citation-four-books-gates"
    verify_exit: 0
    run:
      - cmd: "HEAVY_LOCAL=book-test timeout 600 bun test --timeout 60000 tests/books/simbolisme-alam-dalam-sastra.test.ts tests/books/soft-power-jepang-lewat-manga-dan-anime.test.ts tests/books/saat-dia-suka-tapi-kamu-tidak.test.ts tests/books/pelajaran-hidup-dari-harvest-moon-back-to-nature.test.ts tests/books/referensi-links.test.ts tests/books/referensi-presence.test.ts tests/scripts/check-voice.test.ts"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts simbolisme-alam-dalam-sastra"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts soft-power-jepang-lewat-manga-dan-anime"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts saat-dia-suka-tapi-kamu-tidak"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-structure bun run scripts/check-book-structure.ts pelajaran-hidup-dari-harvest-moon-back-to-nature"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-voice bun run check:voice"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-headings bun run check:headings"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-diagrams bun run check:diagrams --book simbolisme-alam-dalam-sastra"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-diagrams bun run check:diagrams --book soft-power-jepang-lewat-manga-dan-anime"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-diagrams bun run check:diagrams --book saat-dia-suka-tapi-kamu-tidak"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=check-diagrams bun run check:diagrams --book pelajaran-hidup-dari-harvest-moon-back-to-nature"
        expect_exit: 0
        retry: 0
      - cmd: "HEAVY_LOCAL=typecheck bun run typecheck"
        expect_exit: 0
        retry: 0
  - id: D1
    depends_on: [V1]
    impacts: ["pull request - gh pr list --head 2026-12-04-dawnbook-citation-simbolisme/dawnbook-citation-simbolisme"]
    files: { create: [], modify: [], test: [] }
    idempotency_key: "D1:citation-four-books-pr"
    skip_if: "false"
    verify_exit: 0
---

# Links only in Referensi: the four remaining books

## Checklist

- [x] Design gate (owner): "Approve as planned", one wave, one PR, 2026-12-04.
- [x] Intent: owner, 2026-12-04. Series = the link-heavy books minus memahami-algoritma-x-untuk-pembaca; the Anthropos pilot (#306) set the pattern. Next book = Simbolisme Alam; the owner then asked to speed up with one parallel wave, so this plan takes all four remaining books in one PR.
- [x] T0, writers, V1, D1 (below).

## 1. Intent and Scope

PR #304 made section 29 say "links only in Referensi"; #306 applied it to Anthropos. Four grandfathered books remain:

| Book | Chapters with links | Inline links | Referensi (bytes, cap) |
|---|---|---|---|
| simbolisme-alam-dalam-sastra | 13 | 34 | 9,211 of 10,500; 3 chapter URLs missing from it |
| soft-power-jepang-lewat-manga-dan-anime | 12 | 29 | 11,999 of 12,000 |
| saat-dia-suka-tapi-kamu-tidak | 12 | 60 | 12,026 of 12,500 |
| pelajaran-hidup-dari-harvest-moon-back-to-nature | 13 | 26 | 7,604 of 10,500 |

- AC-1: every prose chapter of the four books has 0 inline links and 0 narrated-source phrases; the four slugs leave `CITATION_GRANDFATHERED`; `check:voice` exits 0.
- AC-2: rewriting adds nothing. Every number and capitalised token of a new chapter occurs in the old one (`additions.py`, then a parent read of every added fragment). A fact may be dropped only when it existed to point at a link; each drop is listed in the PR.
- AC-3: Referensi is APA, alphabetical, one paragraph per entry, each URL as `[URL](URL)`. Its URL set equals the union of the old Referensi URLs and every chapter URL (Simbolisme gains its 3 missing ones). Authors and years come from the page, never memory; "t.t." for undated pages, explained once in the intro.
- AC-4: each book test's chapter floor is 4,500 bytes and its Referensi ceiling the new size plus 10 percent, with a dated reason (owner pattern "raise caps to fit", #306).
- Non-goals: headings, diagrams, structure, new sources, algoritma-x.

**Traceability:**

| AC | Task | Check |
|---|---|---|
| AC-1 | T0, S1-H2 | check:voice exit 0 |
| AC-2 | S1, S2, P1, P2, J1, J2, H1, H2 | additions.py plus parent read |
| AC-3 | SR, PR, JR, HR | URL-set script; referensi-links and referensi-presence tests |
| AC-4 | T0 | four book tests exit 0 |

## 2. Visual Implementation Map

```mermaid
flowchart TD
    accTitle: Four-book citation wave
    accDescr: Twelve writers and the parent's gate change run in parallel, then the gates, then one pull request for the owner.
    T0["T0"] --> V1
    S1["S1"] --> V1
    S2["S2"] --> V1
    SR["SR"] --> V1
    P1["P1"] --> V1
    P2["P2"] --> V1
    PR["PR"] --> V1
    J1["J1"] --> V1
    J2["J2"] --> V1
    JR["JR"] --> V1
    H1["H1"] --> V1
    H2["H2"] --> V1
    HR["HR"] --> V1
    V1["V1 gates"] --> D1{{"D1 PR, owner decides merge and deploy"}}
```

## 4. Tasks

### Task T0: un-grandfather and size limits (parent, after the writers report)
- [x] Step 1: remove the four slugs from `CITATION_GRANDFATHERED` and the pinned list in `tests/scripts/check-voice.test.ts`; set each book test chapter floor to 4,500 bytes and its Referensi ceiling to the new size plus 10 percent, each with a dated reason.

### Task S1: chapters 01-07, simbolisme-alam-dalam-sastra
- [x] Step 1: rewrite per the writer contract (AC-1, AC-2).

### Task S2: chapters 08-13, simbolisme-alam-dalam-sastra
- [x] Step 1: rewrite per the writer contract (AC-1, AC-2).

### Task SR: Referensi APA, simbolisme-alam-dalam-sastra
- [x] Step 1: APA conversion per AC-3.

### Task P1: chapters 01-06, soft-power-jepang-lewat-manga-dan-anime
- [x] Step 1: rewrite per the writer contract (AC-1, AC-2).

### Task P2: chapters 07-12, soft-power-jepang-lewat-manga-dan-anime
- [x] Step 1: rewrite per the writer contract (AC-1, AC-2).

### Task PR: Referensi APA, soft-power-jepang-lewat-manga-dan-anime
- [x] Step 1: APA conversion per AC-3.

### Task J1: chapters 01-06, saat-dia-suka-tapi-kamu-tidak
- [x] Step 1: rewrite per the writer contract (AC-1, AC-2).

### Task J2: chapters 07-12, saat-dia-suka-tapi-kamu-tidak
- [x] Step 1: rewrite per the writer contract (AC-1, AC-2).

### Task JR: Referensi APA, saat-dia-suka-tapi-kamu-tidak
- [x] Step 1: APA conversion per AC-3.

### Task H1: chapters 01-07, pelajaran-hidup-dari-harvest-moon-back-to-nature
- [x] Step 1: rewrite per the writer contract (AC-1, AC-2).

### Task H2: chapters 08-13, pelajaran-hidup-dari-harvest-moon-back-to-nature
- [x] Step 1: rewrite per the writer contract (AC-1, AC-2).

### Task HR: Referensi APA, pelajaran-hidup-dari-harvest-moon-back-to-nature
- [x] Step 1: APA conversion per AC-3.

### Task V1: gates
- [x] Step 1: `additions.py` and the URL-set check per book, then every command in `run[]`; each must exit 0.

### Task D1: deliver
- [x] Step 1: commit by explicit path, `pr-registry open`, ask the merge question, then the deploy question. Carry the close-out of plans `2026-12-04-dawnbook-citation-anthropos` (tick D1, owner kept it open) and `2026-12-04-dawnbook-citation-rules` (Close plan question) into this PR.

## 8. Backlog (LATER)

- Referensi years in struktur-dan-desain-organisasi taken from URL dates (Cross & Parker 2004, Only Dead Fish 2014, Boeing 2005) are unverified against the sources.

## Closeout status

- 2026-12-04: kept open (owner, "Keep them open"). Delivered as PR #308; V1 gates each exit 0 (see the PR). Readiness is NOT-READY because every tick is asserted (`skip_if: false`), and D1 waits for the merge and deploy.
- Open items carried from the writers: the Rastati DOI returns 404 (the working journal page is not in the owner's source table), `elexmedia.id/about-us` serves spam to curl, and three outlet attributions remain in Soft Power.
- Reopens: the owner answers a `Close plan` question for this plan.
- 2026-12-09: closed on the owner's word (GitHub issue audit session, AskUserQuestion "Close plans"). PR #308 and #309 merged; D1 ticked. Live proof (curl, 2026-12-09): chapter 1 of all four books (the only public chapter; later chapters answer 401) carries every added line of #308 (3/3, 3/3, 1/1, 3/3) and none of the removed inline citation URLs (0 of 10). The carried writer items stay open as notes, not as plan work.
