## Bias Ketersediaan (Availability Heuristic)

Pernahkah kamu merasa takut berenang di laut lepas setelah menonton film tentang serangan hiu? Padahal, secara statistik, kemungkinan kamu tersambar petir jauh lebih besar daripada digigit hiu. Atau, mengapa setelah melihat berita kecelakaan pesawat yang tragis, banyak orang tiba-tiba merasa bahwa terbang adalah moda transportasi yang sangat berbahaya, meskipun data menunjukkan mobil jauh lebih mematikan?

Inilah yang disebut **Bias Ketersediaan (*Availability Heuristic*)**. Ini adalah pintasan mental yang membuat otak kita menilai pentingnya atau frekuensi suatu peristiwa berdasarkan seberapa mudah contoh peristiwa tersebut muncul dalam ingatan kita.

## 1\. Apa itu Bias Ketersediaan?

Bias Ketersediaan adalah kecenderungan kognitif ketika seseorang mengandalkan informasi yang paling cepat muncul di pikiran saat mengevaluasi topik, konsep, atau keputusan tertentu.

Konsep ini pertama kali diperkenalkan oleh psikolog **Amos Tversky** dan **Daniel Kahneman** pada tahun 1973. Mereka menemukan bahwa manusia sering kali menggunakan "kemudahan pemanggilan memori" sebagai pengganti (proxy) untuk menghitung probabilitas yang sebenarnya.

### Logika Sederhana Otak Kita

> "Jika saya bisa mengingatnya dengan mudah, maka peristiwa itu pasti penting atau sering terjadi."

Secara matematis, otak kita mencoba melakukan estimasi probabilitas ($P$) dengan rumus intuitif yang keliru:

<div>
$$
P(\text{peristiwa}) \approx \text{Kemudahan Retrieval (Pemanggilan Memori)}
$$
</div>

Padahal, probabilitas yang sebenarnya dihitung dengan $P(\text{peristiwa}) = \frac{\text{Jumlah Kejadian}}{\text{Total Peluang}}$

## 2\. Mengapa Ini Terjadi? (Analogi Perpustakaan Pikiran)

Bayangkan pikiran kamu adalah sebuah **perpustakaan besar**.

- Buku-buku (informasi) yang baru saja dikembalikan atau yang memiliki sampul sangat mencolok (emosional/vivid) diletakkan di meja paling depan.
- Buku-buku yang membosankan atau sudah lama tidak dibaca disimpan di gudang bawah tanah yang gelap.

Saat seseorang bertanya, "Buku apa yang paling populer?", kamu cenderung mengambil buku yang ada di meja depan karena itulah yang paling mudah dijangkau, walaupun belum tentu buku itu yang paling banyak dibaca oleh semua orang dalam sejarah perpustakaan tersebut.

### Faktor-faktor yang Memicu "Kemudahan Mengingat"

1. **Kebaruan (*Recency*)**: Peristiwa yang baru saja terjadi (misalnya berita tadi pagi) lebih mudah diingat daripada peristiwa tahun lalu.
2. **Dramatisasi & Visualisasi (*Vividness*)**: Kejadian yang traumatis, dramatis, atau sangat visual (seperti ledakan) lebih membekas daripada statistik angka yang kering.
3. **Paparan Media**: Topik yang terus-menerus diberitakan membuat kita merasa hal tersebut terjadi di mana-mana.

## 3\. Contoh Skenario & Realita Statistik

Mari kita bandingkan persepsi manusia akibat bias ini dengan fakta lapangan:

| Peristiwa | Persepsi (Bias Ketersediaan) | Realita Statistik |
| --- | --- | --- |
| **Penyebab Kematian** | Banyak yang takut terorisme atau serangan hiu. | Penyakit jantung dan stroke jauh lebih mematikan. |
| **Lotere** | Kita merasa punya peluang menang karena sering melihat pemenang di TV. | Peluang menang sangat kecil (1 banding jutaan), tapi kita tidak pernah melihat jutaan orang yang kalah di TV. |
| **Investasi** | Investor takut pasar saham *crash* setelah melihat satu berita negatif. | Secara historis, pasar saham cenderung naik dalam jangka panjang, tetapi harganya bisa jatuh sewaktu-waktu dan untungnya tidak dijamin. |

*Kapan terakhir kali kamu mengubah keputusan besar hanya karena satu cerita menakutkan yang kamu dengar dari teman, meskipun data menunjukkan hal yang berbeda?*

## 4\. Ketika Data yang Mudah Tersedia Menyesatkan

Dalam dunia data science atau kecerdasan buatan, bias ketersediaan mirip dengan masalah **Sampling Bias**. Jika sebuah model AI dilatih hanya dengan data yang "mudah tersedia" (misalnya data dari pengguna internet yang aktif saja), maka model tersebut akan memiliki bias yang sama dengan manusia.

Tabel berikut membandingkan frekuensi nyata empat peristiwa dengan seberapa sering peristiwa itu muncul di media, yang memengaruhi seberapa mudah ia tersedia di memori kita. Angkanya hanya ilustrasi dengan skala fiktif dan tidak berasal dari data sungguhan:

| Peristiwa | Frekuensi Nyata (Statistik) | Paparan Media (Ketersediaan di Memori) |
| --- | --- | --- |
| Penyakit Jantung | 400 | 20 |
| Kecelakaan Pesawat | 2 | 150 |
| Kanker | 350 | 30 |
| Serangan Hiu | 0,5 | 200 |

Berita yang dramatis mendapat porsi lebih. Kecelakaan pesawat dan serangan hiu, yang paling jarang terjadi, justru paling sering diberitakan, sedangkan penyakit jantung dan kanker yang jauh lebih sering terjadi hanya mendapat sedikit liputan. Kalau penilaian kita bersandar pada apa yang paling mudah diingat, gambaran tentang mana yang paling sering terjadi pun ikut terbalik.

## 5\. Penerapan Dunia Nyata (Real-World Application)

### Dalam Dunia Bisnis & Marketing

Manajer sering kali mengevaluasi kinerja karyawan berdasarkan proyek **paling akhir** yang mereka kerjakan (efek kebaruan) dan mengabaikan keseluruhan kinerja selama setahun. Inilah mengapa banyak karyawan bekerja sangat keras tepat sebelum evaluasi tahunan.

### Dalam Dunia Kesehatan

Seorang dokter yang baru saja mendiagnosis tiga pasien berturut-turut dengan penyakit langka mungkin akan cenderung mendiagnosis pasien keempat dengan penyakit yang sama, meskipun gejalanya sebenarnya menunjukkan penyakit umum.

### Dalam Keuangan & Investasi

Ketika pasar kripto sedang naik (*bull market*) dan media penuh dengan cerita "orang kaya mendadak dari kripto", orang-orang berbondong-bondong membeli karena informasi tersebut sangat tersedia di pikiran mereka, sering kali mengabaikan risiko kerugian.

## 6\. Cara Mengidentifikasi Bias Ketersediaan

Untuk mengetahui apakah kamu sedang terjebak dalam bias ini, ajukan pertanyaan reflektif berikut pada diri sendiri:

1. **"Apakah saya menilai ini berdasarkan data statistik, atau hanya karena saya baru saja mendengar ceritanya?"**
2. **"Jika kejadian ini tidak dramatis/viral, apakah saya akan tetap menganggapnya sepenting ini?"**
3. **"Informasi apa yang TIDAK saya miliki saat ini?"** (Ingatlah bahwa yang tidak terlihat biasanya justru yang paling penting.)

**Penting:** Bias Ketersediaan adalah pintasan mental otak untuk menghemat energi. Menyadari keberadaannya belum cukup untuk menghilangkannya sepenuhnya. Meski begitu, kita bisa belajar untuk berhenti sejenak dan mencari data objektif sebelum mengambil keputusan besar.

> **Insight Utama:** Kemudahan kamu mengingat sesuatu tidak menunjukkan secara akurat seberapa sering atau seberapa mungkin hal itu terjadi di dunia nyata. Jangan biarkan ingatan yang paling mencolok menutupi kenyataan yang tidak terlihat.
