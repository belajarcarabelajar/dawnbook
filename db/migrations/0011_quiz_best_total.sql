-- 0011_quiz_best_total.sql
-- best_score gets its own total. The four pilot books go from 2 to 7 questions
-- a chapter to 10 (7 in one), and one shared total would turn an old best of 6/6 into 6/10.
-- With best_total no saved score has to be deleted: a row can read
-- "latest 8/10, best 6/6".
--
-- Safe in both deploy orders:
--   * before the 10-question sets are live: every row still has its old total,
--     so best_total = total is exact;
--   * after they are live: a row that was saved again has the new total while
--     best_score may come from the old set. The second UPDATE gives such a best
--     its old total back when it is higher than the latest score and fits in the
--     old set. The list holds the question counts before the change.
-- The code of before this migration does not write best_total, so a row it
-- saves later can hold NULL or an old total (BEST_TOTAL in
-- functions/lib/quiz-scores.ts).
-- Revert: ALTER TABLE quiz_scores DROP COLUMN best_total;

ALTER TABLE quiz_scores ADD COLUMN best_total INTEGER;

UPDATE quiz_scores SET best_total = total;

WITH old_set(chapter_path, questions) AS (VALUES
  ('/books/fungsi-manajemen-poac/content/01_pendahuluan-memahami-esensi-manajemen-dan-poac.html', 6),
  ('/books/fungsi-manajemen-poac/content/02_planning-menentukan-arah-dan-tujuan-organisasi.html', 6),
  ('/books/fungsi-manajemen-poac/content/03_teknik-perencanaan-dan-pengambilan-keputusan.html', 5),
  ('/books/fungsi-manajemen-poac/content/04_organizing-membangun-struktur-dan-pembagian-kerja.html', 5),
  ('/books/fungsi-manajemen-poac/content/05_delegasi-wewenang-dan-alokasi-sumber-daya.html', 5),
  ('/books/fungsi-manajemen-poac/content/06_actuating-menggerakkan-roda-organisasi.html', 5),
  ('/books/fungsi-manajemen-poac/content/07_kepemimpinan-dan-motivasi-dalam-pelaksanaan.html', 6),
  ('/books/fungsi-manajemen-poac/content/08_controlling-memastikan-kesesuaian-dengan-rencana.html', 5),
  ('/books/fungsi-manajemen-poac/content/09_tindakan-korektif-dan-evaluasi-kinerja.html', 6),
  ('/books/fungsi-manajemen-poac/content/10_siklus-manajemen-keterkaitan-antar-fungsi-poac.html', 5),
  ('/books/fungsi-manajemen-poac/content/11_poac-di-era-digital-dan-manajemen-modern.html', 5),
  ('/books/fungsi-manajemen-poac/content/12_studi-kasus-penerapan-poac.html', 5),
  ('/books/human-capital-theory/content/01_pengantar-teori-modal-manusia.html', 6),
  ('/books/human-capital-theory/content/02_komponen-utama-investasi-modal-manusia.html', 6),
  ('/books/human-capital-theory/content/03_analisis-biaya-dan-manfaat-pendidikan.html', 5),
  ('/books/human-capital-theory/content/04_pelatihan-di-tempat-kerja.html', 7),
  ('/books/human-capital-theory/content/05_fungsi-upah-mincer.html', 5),
  ('/books/human-capital-theory/content/06_tingkat-pengembalian-investasi-rate-of-return.html', 6),
  ('/books/human-capital-theory/content/07_modal-manusia-dan-pertumbuhan-ekonomi.html', 7),
  ('/books/human-capital-theory/content/08_teori-sinyal-dan-penyaringan.html', 5),
  ('/books/human-capital-theory/content/09_kesenjangan-modal-manusia-dan-ketimpangan-ekonomi.html', 6),
  ('/books/human-capital-theory/content/10_peran-kebijakan-publik-dalam-pengembangan-talenta.html', 7),
  ('/books/human-capital-theory/content/11_modal-manusia-di-era-ekonomi-digital-dan-ai.html', 5),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/01_pengantar-manajemen-stres-dan-koping.html', 5),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/02_memahami-sistem-saraf-fight-or-flight.html', 6),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/03_mindfulness-seni-menyadari-momen-kini.html', 5),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/04_teknik-pernapasan-4-7-8.html', 5),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/05_grounding-teknik-membumi-saat-panik.html', 7),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/06_restrukturisasi-kognitif-dan-manajemen-pikiran.html', 6),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/07_regulasi-emosi-dan-penyaluran-perasaan.html', 4),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/08_pilar-gaya-hidup-untuk-ketahanan-stres.html', 5),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/09_manajemen-waktu-dan-penetapan-batasan.html', 4),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/10_membangun-sistem-dukungan-sosial.html', 6),
  ('/books/mekanisme-koping-dan-manajemen-stres/content/11_menyusun-rencana-manajemen-stres-berkelanjutan.html', 6),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/01_pengantar-relief-karmawibhangga.html', 4),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/02_misteri-kaki-tersembunyi-borobudur.html', 4),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/03_filosofi-karma-dalam-buddhisme.html', 6),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/04_naskah-mahakarmawibhangga.html', 7),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/05_metode-pembacaan-dan-struktur-visual-relief.html', 4),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/06_gambaran-kehidupan-sosial-jawa-kuno.html', 5),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/07_perilaku-buruk-dan-konsekuensi-penderitaan.html', 4),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/08_kebajikan-dan-buah-manis-tindakan-mulia.html', 5),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/09_visualisasi-alam-surga-dan-neraka.html', 5),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/10_simbolisme-flora-dan-fauna.html', 5),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/11_teknik-pemahatan-dan-gaya-seni-shailendra.html', 5),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/12_dokumentasi-kassian-cephas.html', 6),
  ('/books/relief-karmawibhangga-dan-hukum-sebab-akibat/content/13_referensi.html', 2)
)
UPDATE quiz_scores
SET best_total = old_set.questions
FROM old_set
WHERE old_set.chapter_path = quiz_scores.chapter_path
  AND quiz_scores.total > old_set.questions
  AND quiz_scores.best_score > quiz_scores.latest_score
  AND quiz_scores.best_score <= old_set.questions;
