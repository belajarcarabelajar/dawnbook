## Perhitungan Skor Berbobot (Weighted Score)

Di sinilah inti dari matriks keputusan (decision matrix) bekerja. Setelah menentukan kriteria penilaian dan menetapkan bobot pada langkah sebelumnya, **Langkah 5** adalah proses integrasinya. Kita mengubah penilaian subjektif maupun objektif menjadi skor berbobot (*weighted score*) untuk memandu kamu menuju pilihan terbaik.

### 1. Apa Itu Skor Berbobot?

**Skor Berbobot (Weighted Score)** adalah hasil kali antara skor mentah yang diberikan pada suatu alternatif dengan bobot kepentingan kriteria tersebut.

Mengapa kita tidak bisa hanya menjumlahkan skor mentah saja? Bayangkan kamu sedang memilih tempat tinggal baru. Kamu memberikan skor 10 untuk "Warna Cat Tembok" dan skor 5 untuk "Keamanan Lingkungan". Jika kamu hanya menjumlahkan kedua nilai tersebut begitu saja, warna cat akan terlihat seolah jauh lebih penting. Namun, dengan **pemberian bobot**, kita bisa memastikan bahwa keamanan, yang berbobot lebih tinggi, tetap memberikan pengaruh lebih besar pada keputusan akhir daripada estetika warna cat semata.

> **Prinsip Utama:** Tanpa perhitungan skor berbobot, setiap kriteria dianggap memiliki tingkat kepentingan yang sama. Padahal, realitas pengambilan keputusan yang kompleks selalu melibatkan kriteria dengan prioritas yang berbeda.

### 2. Rumus Matematis

Kalkulasi ini menggunakan operasi perkalian dasar dan penjumlahan sederhana.

Untuk satu kriteria pada satu alternatif:

<div>
$$
\text{WS} = S \times W
$$
</div>

Keterangan:
- $\text{WS}$ mewakili *Weighted Score* (Skor Berbobot).
- $S$ adalah *Raw Score*, yaitu skor mentah yang diberikan pada Langkah 4.
- $W$ adalah *Weight*, yaitu bobot tingkat kepentingan kriteria yang ditentukan pada Langkah 3.

Untuk mendapatkan **Total Skor** dari sebuah alternatif, jumlahkan seluruh skor berbobot dari setiap kriteria yang ada:

<div>
$$
\text{Total Score} = \sum_{i=1}^{n} (S_i \times W_i)
$$
</div>

### 3. Panduan Langkah Demi Langkah Kalkulasi

Proses perhitungan dapat dilakukan secara sistematis melalui langkah berikut:

1. **Siapkan Tabel Matriks:** Pastikan semua skor mentah ($S$) dan bobot ($W$) sudah terisi dengan lengkap di sel masing-masing.
2. **Kalikan Secara Horizontal:** Untuk setiap alternatif (baris), kalikan skor mentah dengan bobot kriteria pada kolom yang sesuai.
3. **Jumlahkan:** Tambahkan hasil perkalian kriteria tersebut untuk mendapatkan total nilai akhir per alternatif.
4. **Ulangi dan Urutkan:** Lakukan kalkulasi yang sama untuk semua alternatif lain, lalu urutkan hasilnya dari nilai tertinggi ke terendah.

Keempat langkah itu, termasuk pengulangannya untuk setiap alternatif, terangkum dalam alur di bawah ini.

```mermaid
flowchart TD
    accTitle: Alur kalkulasi skor berbobot
    accDescr: Siapkan tabel matriks, kalikan skor mentah dengan bobot, jumlahkan hasilnya per alternatif, ulangi untuk alternatif lain, lalu urutkan dari nilai tertinggi ke terendah.
    A["Siapkan tabel matriks"] --> B["Kalikan skor mentah dengan bobot"]
    B --> C["Jumlahkan hasil perkalian per alternatif"]
    C --> D{"Semua alternatif sudah dihitung?"}
    D -->|"belum, ulangi untuk alternatif lain"| B
    D -->|"sudah"| E["Urutkan dari nilai tertinggi ke terendah"]
```

> **Tips Praktis:** Pastikan satuan bobot yang kamu gunakan konsisten. Jika menggunakan persentase, total dari seluruh bobot kriteria harus berjumlah tepat 100% atau 1.0.

### 4. Menentukan MVP (Most Valuable Player)

Bayangkan kamu adalah juri dalam sebuah liga basket. Tugasmu adalah menentukan siapa pemain terbaik musim ini.

- **Kriteria A:** Jumlah poin yang dicetak (bobot 0.7, sangat penting)
- **Kriteria B:** Gaya rambut pemain (bobot 0.3, kurang penting)

Pemain X mencetak banyak poin (Skor 9) tetapi gaya rambutnya biasa saja (Skor 4). Sebaliknya, Pemain Y hanya mencetak sedikit poin (Skor 3) tetapi memiliki gaya rambut yang sangat keren (Skor 10).

**Perhitungan:**
- **Pemain X:**

  <div>
  $$
  (9 \times 0.7) + (4 \times 0.3) = 6.3 + 1.2 = \mathbf{7.5}
  $$
  </div>

- **Pemain Y:**

  <div>
  $$
  (3 \times 0.7) + (10 \times 0.3) = 2.1 + 3.0 = \mathbf{5.1}
  $$
  </div>

Meskipun Pemain Y memiliki skor sempurna pada satu kategori, bobot yang rendah membuat skor totalnya tidak mampu mengalahkan kontribusi nyata dari Pemain X. Itulah gunanya *Weighted Score*.

### 5. Pemilihan Vendor Software Cloud

Mari kita terapkan metode ini pada skenario bisnis nyata. Sebuah perusahaan sedang memilih antara dua vendor layanan cloud (Vendor A dan Vendor B).

**Bobot Kriteria:**
- Keamanan: 0.50
- Harga: 0.30
- Fitur: 0.20 (Total Bobot = 1.00)

| Alternatif | Kriteria Keamanan (S) | Kriteria Harga (S) | Kriteria Fitur (S) | Perhitungan Total Skor |
| --- | --- | --- | --- | --- |
| **Vendor A** | 8 | 6 | 9 | $(8 \times 0.5) + (6 \times 0.3) + (9 \times 0.2) = 4.0 + 1.8 + 1.8 = \mathbf{7.6}$ |
| **Vendor B** | 6 | 9 | 7 | $(6 \times 0.5) + (9 \times 0.3) + (7 \times 0.2) = 3.0 + 2.7 + 1.4 = \mathbf{7.1}$ |

**Hasil Akhir:** Vendor A terpilih sebagai pemenang meskipun harganya lebih mahal. Hal ini disebabkan oleh keunggulan Vendor A pada kriteria keamanan yang memiliki bobot penilaian paling tinggi.

### 6. Penggunaan di Dunia Nyata

Metode perhitungan ini digunakan secara luas dalam berbagai bidang profesional:

- **Manajemen Proyek:** Menentukan skala prioritas proyek untuk didanai terlebih dahulu menggunakan kombinasi ROI, risiko, dan urgensi.
- **HRD (Recruitment):** Mempermudah penyaringan kandidat dengan menggabungkan skor berbobot dari nilai tes teknis (yang berbobot tinggi) dan hasil wawancara perilaku.
- **Teknik (Engineering):** Membantu pemilihan material konstruksi terbaik dengan menyeimbangkan daya tahan, efisiensi biaya, serta kemudahan instalasi di lapangan.
- **Pembelian Pribadi:** Memilih aset besar seperti mobil atau rumah baru dengan menyesuaikan kebutuhan fungsional terhadap anggaran yang tersedia.

> **Catatan Penting:** Hasil dari perhitungan ini berfungsi sebagai alat bantu pembuat keputusan. Apabila selisih skor antaralternatif sangat tipis (misalnya 7.6 vs 7.5), disarankan untuk melakukan analisis sensitivitas (*sensitivity analysis*) pada tahap berikutnya guna memastikan pilihanmu tetap kokoh.
