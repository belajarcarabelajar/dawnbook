## Struktur Tim dan Jaringan

Orkestra klasik memainkan partitur yang sama persis setiap malam, sedangkan band jazz menyusun lagunya sambil saling mendengarkan di atas panggung. Di orkestra, konduktor memegang tempo dan setiap pemain menunggu isyaratnya. Di band jazz, tiap musisi menguasai alatnya, mereka sepakat soal kunci dan pola dasar, lalu sisanya diputuskan saat itu juga oleh orang yang sedang bermain. Perbandingan ini hanya kiasan, tetapi ia menangkap pergeseran yang dibahas di sini. Sebagian organisasi mencoba memindahkan keputusan dari meja konduktor ke tangan para pemain, dan sebagian lagi bahkan melepas separuh pemainnya ke perusahaan lain.

## Tim yang Memegang Keputusan

Dalam struktur berbasis tim, satuan kerja utamanya adalah kelompok kecil yang diberi wewenang atas satu tugas inti. Anggotanya berasal dari keahlian berbeda, misalnya pemasaran, teknik, dan keuangan, sehingga satu produk atau satu proyek bisa dikerjakan tanpa dioper dari departemen ke departemen. Lapisan manajer di tengah menipis karena tim itu sendiri yang memutuskan banyak hal.

Bentuk ini menjanjikan keputusan yang lebih cepat dan rasa memiliki yang lebih besar. Harganya juga nyata. Tim yang mengatur dirinya sendiri menanggung tekanan untuk berhasil, gesekan antarpribadi lebih mudah muncul ketika tidak ada atasan yang menengahi, dan anggotanya perlu belajar mengelola pekerjaan tanpa dituntun. Deskripsi ini berasal dari buku teks manajemen pada umumnya, jadi anggaplah sebagai gambaran pola, tanpa angka yang bisa kamu pegang.

## Squad dan Tribe di Spotify

Salah satu contoh yang banyak dibicarakan datang dari Spotify. Pada 2012, [Henrik Kniberg dan Anders Ivarsson](https://onlydeadfish.co.uk/2014/01/31/scaling-agile-at-spotify/) menggambarkan cara tim teknik di sana disusun. Tim dasarnya disebut *squad*. Beberapa squad dikelompokkan dalam satu *tribe* yang ukurannya dijaga tetap di bawah sekitar seratus orang. Orang dengan keahlian sejenis di seluruh tribe berkumpul dalam *chapter*, dan susunan itu masih dilengkapi satuan lain bernama *guild*.

Kisah di baliknya lebih rumit daripada bagannya. [Jeremiah Lee (2020)](https://jeremiahlee.com/posts/failed-squad-goals), yang bergabung dengan Spotify pada 2017, menulis bahwa model squad itu lebih merupakan cita-cita yang tidak pernah sepenuhnya dijalankan, dan bahwa Ivarsson sendiri mengingatkan agar model itu tidak disalin sebagai kerangka kerja. Jadi, bacalah squad dan tribe sebagai rancangan yang ingin dicapai Spotify sekitar 2012. Bagan yang indah di atas kertas belum tentu sama dengan cara orang bekerja setiap hari.

## Inti Kecil dengan Banyak Mitra

Struktur jaringan melangkah lebih jauh. Perusahaan menyimpan inti yang ramping, biasanya pekerjaan yang paling ia kuasai, lalu menyerahkan fungsi lain kepada mitra lewat *outsourcing* atau kerja sama. Bentuk yang berdekatan punya nama sendiri. Organisasi modular merakit komponen buatan pemasok luar, dan organisasi tanpa batas (*boundaryless*) sengaja mengaburkan garis antara orang dalam dan orang luar. Keuntungannya terletak pada aset tetap yang lebih kecil dan kebebasan berganti pemasok. Risikonya adalah kendali atas mutu ikut berpindah ke tangan orang lain.

Gary Hamel melihat pergeseran ini sebagai kelanjutan sejarah. Dalam [Strategy and structure redux](https://www.london.edu/think/strategy-and-structure-redux), ia berpendapat bahwa dorongan yang dulu melahirkan perusahaan berdivisi (di bab 5), yakni ukuran, kerumitan, dan komunikasi yang makin baik, kini mendorong organisasi ke arah bentuk federasi dan virtual.

## Dreamliner yang Dirakit Banyak Tangan

Boeing 787 memperlihatkan jaringan dalam skala besar. Menurut [The Dreamliner: It Was Too Big To Fail](https://designnews.com/assembly/the-dreamliner-it-was-too-big-to-fail), Boeing menyerahkan sekitar 70 persen produksi pesawat ini kepada mitra di Jepang, Korea, Italia, dan negara lain, dengan lebih dari 50 pemasok, 28 di antaranya di luar Amerika Serikat. Halaman [Boeing 787](https://www.mhi.com/business/products-services/aviation/civil-aircraft/boeing-787) milik Mitsubishi Heavy Industries mencatat bagian kerja Jepang sekitar 35 persen dari seluruh pesawat. Sesuai [kesepakatan Boeing dengan Japan Aircraft Development Corporation](https://boeing.mediaroom.com/2005-05-26-Boeing-Japan-Aircraft-Development-Corporation-Finalize-787-Agreements), Mitsubishi Heavy Industries membuat kotak sayap komposit, Fuji membuat kotak sayap tengah, dan Kawasaki membuat sebagian badan pesawat depan.

Bagan di bawah menggambar Boeing sebagai pusat dengan para mitra yang disebut di atas.

```mermaid
flowchart LR
    accTitle: Boeing 787 sebagai inti jaringan
    accDescr: Boeing berada di tengah, dihubungkan dengan Mitsubishi Heavy Industries untuk kotak sayap komposit, Fuji untuk kotak sayap tengah, Kawasaki untuk sebagian badan pesawat depan, serta mitra di Korea, Italia, dan negara lain.
    B["Boeing"]
    M["Mitsubishi Heavy Industries"]
    F["Fuji"]
    K["Kawasaki"]
    L["Mitra di Korea, Italia, dan negara lain"]
    B ---|"kotak sayap komposit"| M
    B ---|"kotak sayap tengah"| F
    B ---|"sebagian badan depan"| K
    B ---|"bagian produksi lain"| L
```

Rencana sebesar itu tidak berjalan mulus. Seperti dicatat [787 grounding puts Boeing's outsourcing in focus](https://scmp.com/business/companies/article/1130840/787-grounding-puts-boeings-outsourcing-focus), pengiriman 787 mundur sekitar tiga tahun setelah tujuh kali penundaan, dan Boeing akhirnya mengambil alih pabrik milik seorang mitra di Charleston. Menurut pembacaan penulis, inti yang ramping dalam kasus ini tetap harus turun tangan sendiri.

## Harga Setiap Jalur Percakapan

Struktur yang lebih cair memindahkan beban dari bagan ke percakapan. Dalam tim berisi n orang yang semuanya saling berbicara, jumlah jalurnya adalah n dikali (n dikurangi satu), lalu dibagi dua. Lima orang punya 10 jalur. Sepuluh orang punya 45 jalur. Jumlah orang hanya naik dua kali lipat, sedangkan jalurnya naik lebih dari empat kali, karena jalur tumbuh mengikuti kuadrat ukuran tim.

[Fred Brooks (1975)](https://pmport.ca/resources/nine-women-one-month-brooks-law) memakai hitungan ini untuk menjelaskan mengapa menambah orang ke proyek perangkat lunak yang sudah terlambat justru membuatnya makin terlambat. Setiap orang baru membawa jalur baru yang harus dirawat. Hitungan yang sama kemungkinan juga berlaku setiap kali tim bertambah anggota atau jaringan bertambah mitra, karena setiap sambungan baru memakan waktu seseorang.

## Kesimpulan Bab

- Struktur tim memindahkan keputusan ke kelompok kecil lintas keahlian, yang menjanjikan kecepatan sekaligus membebani anggotanya dengan tekanan.
- Struktur jaringan menyimpan inti yang ramping dan menyerahkan sisanya kepada mitra, seperti Boeing pada 787, dengan kendali yang ikut tersebar.
- Model squad Spotify paling tepat dibaca sebagai cita-cita sekitar 2012, dan jalur komunikasi yang tumbuh mengikuti kuadrat ukuran tim membuat kedua bentuk ini menuntut koordinasi yang serius.

Partitur yang ketat dan improvisasi sama-sama bisa menghasilkan musik yang bagus. Pertanyaannya, panggung seperti apa yang membuat salah satunya lebih cocok untuk perusahaan tertentu?
