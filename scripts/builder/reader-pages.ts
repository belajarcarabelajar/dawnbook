import { READ_POINTS, QUIZ_POINTS } from "../../functions/lib/points";
import type { BuiltBook } from "./metadata";

/** Titles and chapter counts for profile.js. "<" is escaped so a title cannot close the block. */
function bookData(books: BuiltBook[]): string {
  const entries = books.map((b) => [b.slug, { title: b.title, chapters: b.chapters.length }]);
  return JSON.stringify(Object.fromEntries(entries)).replace(/</g, "\\u003c");
}

const statCard = (id: string, key: string, label: string) => `
                <div class="stat-card">
                    <div class="stat-value" id="${id}">0</div>
                    <div class="stat-label" data-i18n="${key}">${label}</div>
                </div>`;

/** The /profil page; profile.js fills it. `books` leaves out the premium books, which stay unlisted. */
export function profileContent(books: BuiltBook[]): string {
  return `
    <div class="content-panel">
        <h2 class="panel-title" data-i18n="profil.title">Profil dan Poin</h2>
        <div id="profil-status" aria-live="polite"><p data-i18n="profil.loading">Memuat profil...</p></div>
        <div id="profil-isi" hidden>
            <div class="profil-pembaca">
                <img id="profil-foto" alt="" width="56" height="56" referrerpolicy="no-referrer" hidden>
                <strong id="profil-nama"></strong>
            </div>
            <div class="stats-grid profil-angka">${[
              statCard("profil-poin", "profil.points", "Total poin"),
              statCard("profil-bulan", "profil.month", "Poin bulan ini"),
              statCard("profil-bab", "profil.chapters", "Bab selesai dibaca"),
              statCard("profil-kuis", "profil.quizzes", "Kuis dikerjakan"),
            ].join("")}
            </div>
            <h3 class="panel-subtitle" data-i18n="profil.books">Buku yang kamu baca</h3>
            <ul id="profil-buku" class="profil-daftar"></ul>
            <p><a href="/kuis" data-i18n="profil.scores">Lihat skor setiap kuis</a></p>
            <h3 class="panel-subtitle" data-i18n="profil.recent">Poin terbaru</h3>
            <ul id="profil-riwayat" class="profil-daftar"></ul>
        </div>
        <h3 class="panel-subtitle" data-i18n="profil.how">Cara mendapat poin</h3>
        <ul class="profil-aturan">
            <li><strong>${READ_POINTS}</strong> <span data-i18n="profil.how.read">poin untuk setiap bab yang kamu baca sampai akhir. Satu bab dihitung sekali, dan paling banyak satu bab per menit.</span></li>
            <li><strong>${QUIZ_POINTS}</strong> <span data-i18n="profil.how.quiz">poin untuk kuis bab yang semua jawabannya benar di percobaan pertama. Delapan dari sepuluh benar berarti 80 poin.</span></li>
            <li><span data-i18n="profil.how.retake">Mengulang kuis menambah separuh dari kenaikan skor terbaikmu.</span></li>
        </ul>
        <p class="panel-note" data-i18n="profil.privacy">Pengelola Dawnbook dapat melihat nama, email, dan poinmu, misalnya untuk memilih pemenang campaign. Pembaca lain tidak melihatnya.</p>
    </div>
    <script type="application/json" id="profil-data-buku">${bookData(books)}</script>
    <script src="/hub-scripts/profile.js"></script>
  `;
}

/** The /admin/pembaca page; the data comes from /api/admin/readers, which only answers an admin. */
export const adminReadersContent = `
    <div class="content-panel">
        <h2 class="panel-title" data-i18n="pembaca.title">Pembaca Paling Rajin</h2>
        <form id="pembaca-periode" class="pembaca-periode">
            <label><span data-i18n="pembaca.from">Dari tanggal</span><input type="date" id="pembaca-dari"></label>
            <label><span data-i18n="pembaca.to">Sampai tanggal</span><input type="date" id="pembaca-sampai"></label>
            <button type="submit" class="btn-primary" data-i18n="pembaca.show">Tampilkan</button>
        </form>
        <p class="panel-note" data-i18n="pembaca.note">Kosongkan kedua tanggal untuk semua waktu. Poin dari sebelum sistem poin ada hanya masuk hitungan semua waktu, karena tanggal pastinya tidak tercatat.</p>
        <div id="pembaca-status" aria-live="polite"><p data-i18n="pembaca.loading">Memuat daftar...</p></div>
        <div class="pembaca-gulir">
            <table id="pembaca-tabel" class="pembaca-tabel" hidden>
                <thead><tr>
                    <th scope="col">#</th>
                    <th scope="col" data-i18n="pembaca.reader">Pembaca</th>
                    <th scope="col" data-i18n="pembaca.points">Poin</th>
                    <th scope="col" data-i18n="pembaca.chapters">Bab</th>
                    <th scope="col" data-i18n="pembaca.quizzes">Kuis</th>
                </tr></thead>
                <tbody></tbody>
            </table>
        </div>
    </div>
    <script src="/hub-scripts/admin-readers.js"></script>
  `;
