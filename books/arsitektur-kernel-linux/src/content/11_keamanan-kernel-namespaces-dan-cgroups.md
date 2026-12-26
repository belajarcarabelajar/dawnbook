## Keamanan Kernel melalui Namespaces dan Cgroups

Inti teknologi containerization modern ada di dalam Kernel Linux. Jika kamu pernah bertanya-tanya bagaimana Docker atau Kubernetes dapat menjalankan ratusan aplikasi pada satu mesin tanpa saling mengganggu, jawabannya ada pada dua fitur fundamental dalam Kernel Linux, yaitu **Namespaces** dan **Control Groups (Cgroups)**.

Dalam arsitektur kernel, keamanan mencakup enkripsi dan password, juga **isolasi** dan **pembatasan**. Mari kita bedah bagaimana kernel membangun dinding virtual serta mengatur alokasi resource untuk menciptakan lingkungan yang aman dan efisien.

## 1. Peran Namespaces dan Cgroups

Untuk memahami perbedaan peran keduanya, bayangkan sebuah gedung apartemen:

- **Namespaces (Si Dinding):** Memastikan penghuni Kamar A tidak bisa mengintip isi Kamar B. Dengan demikian, mereka seolah berada di dunia terpisah meskipun menempati gedung yang sama.
- **Cgroups (Si Akuntan):** Menjaga agar penghuni Kamar A tidak memakai semua jatah air atau listrik gedung, sehingga penghuni lain tidak kehabisan daya.

> **Insight Utama:** Namespaces menentukan **apa yang bisa dilihat** oleh sebuah proses, sedangkan Cgroups menentukan **seberapa banyak resource** yang bisa digunakan oleh proses tersebut.

## 2. Namespaces Mengisolasi Pandangan

Namespaces membungkus resource sistem global ke dalam abstraksi yang membuatnya tampak eksklusif bagi proses di dalamnya. Saat ini, ada beberapa jenis namespace utama di Kernel Linux:

### A. PID Namespace (Process ID)

Menyediakan isolasi untuk process ID. Di dalam namespace ini, sebuah aplikasi merasa menjadi proses nomor 1 (PID 1 atau `init`), padahal di host system, ia mungkin memiliki PID 4502.

- **Manfaat Keamanan:** Proses di dalam container tidak dapat melihat atau mengirim sinyal (`kill`) ke proses di luar lingkungannya.

### B. Network Namespace (NET)

Mengisolasi networking stack, termasuk network interface, IP address, routing table, dan port.

- **Penerapan:** Kamu bisa menjalankan dua web server yang keduanya mendengarkan pada port 80 di mesin yang sama tanpa konflik, asalkan berada di NET namespace yang berbeda.

### C. Mount Namespace (MNT)

Mengisolasi mount point dari file system. Setiap namespace punya daftar mount sendiri.

- **Analogi:** Seperti memberikan salinan peta mount kepada proses; isinya awalnya sama dengan milik induknya, dan perubahan mount di dalamnya tidak terlihat oleh namespace lain.

### D. User Namespace (USER)

Jenis yang paling penting untuk keamanan. Ini memungkinkan sebuah proses memiliki hak akses `root` di dalam namespace, tetapi hanya menjadi non-privileged user di host system.

- Sebagai ilustrasi, bayangkan jika aplikasimu diretas. Dengan User Namespace, peretas yang mendapatkan akses "root" di dalam container tidak otomatis memiliki hak root di host system.
- Di Docker, perlindungan ini tersedia tetapi tidak aktif dari awal. Kamu perlu menyalakannya sendiri, misalnya lewat opsi `userns-remap` atau mode *rootless*.

### E. UTS Namespace

Memungkinkan isolasi hostname dan domain name.

## 3. Control Groups Membatasi Resource

Jika Namespaces mencegah proses mengintip tetangganya, Cgroups mencegah proses menggunakan seluruh memori atau CPU sistem. Cgroups bekerja melalui mekanisme **Controllers**.

### Controller Utama dalam Cgroups

1. **Memory Controller:** Membatasi alokasi RAM. Ketika proses melewati batas tersebut, kernel akan menghentikannya (lewat OOM killer) demi menjaga kestabilan sistem.
2. **CPU Controller:** Mengatur pembagian waktu CPU untuk sekelompok proses.
3. **IO Controller:** Membatasi bandwidth saat mengakses disk (Input/Output).
4. **PIDs Controller:** Membatasi jumlah maksimal proses baru yang bisa dibuat untuk mencegah *fork bomb*.

### Rumus Pembagian CPU Sederhana

Jika kita memiliki dua grup (A dan B) dengan bobot CPU ($w$):

<div>
$$
\text{Share untuk Grup A} = \frac{w_A}{w_A + w_B}
$$
</div>

Dengan Cgroups, kernel membagi waktu CPU secara proporsional sesuai bobot tersebut ketika terjadi perebutan CPU.

## 4. Praktik Langsung

Mari kita lihat bagaimana kernel mengeksekusi isolasi ini menggunakan perintah tingkat rendah.

### Membuat Namespace Baru

Di Linux, kita bisa menggunakan command `unshare` untuk membuat namespace secara manual:

```bash
# Membuat shell baru dengan PID dan Mount namespace terisolasi
# --fork memastikan shell baru menjadi child process
# --mount-proc secara otomatis melakukan mount direktori /proc baru
sudo unshare --fork --pid --mount-proc bash

# Di dalam shell baru, cek PID
ps aux
```

*Kamu akan melihat bahwa shell tersebut memiliki PID 1, seolah-olah sistem baru saja booting.*

### Mengatur Cgroups (v2)

Cgroups diatur melalui virtual file system di `/sys/fs/cgroup`. Berikut cara membatasi memori secara manual:

```bash
# Membuat group baru bernama 'limit_edukasi'
sudo mkdir /sys/fs/cgroup/limit_edukasi

# Mengatur batas memori maksimum 100MB
echo "100M" | sudo tee /sys/fs/cgroup/limit_edukasi/memory.max

# Memasukkan shell process saat ini ke dalam group tersebut
echo $$ | sudo tee /sys/fs/cgroup/limit_edukasi/cgroup.procs
```

Sekarang, apa pun yang kamu jalankan di shell tersebut tidak akan bisa menggunakan memori lebih dari 100MB.

## 5. Bagaimana Docker Menggunakannya?

Teknologi container seperti Docker sebenarnya merupakan wrapper di atas Namespaces dan Cgroups.

Skenario: Kamu menjalankan sebuah aplikasi microservice berbasis Node.js.

1. **Docker Engine** meminta kernel membuat **Namespaces** (PID, NET, MNT) agar aplikasi merasa berjalan sendirian.
2. **Docker Engine** membuat direktori di **Cgroups** untuk membatasi RAM aplikasi tersebut agar tidak mengganggu database yang berjalan di sebelahnya.
3. **Kernel Linux** bertindak sebagai polisi yang menegakkan aturan isolasi dan pembatasan tersebut secara real-time.

> **Penting:** Tanpa kedua fitur ini, biaya menjalankan cloud computing akan sangat mahal karena setiap aplikasi harus berjalan di atas Virtual Machine (VM) yang berat.

## 6. Cgroups v1 vs Cgroups v2

Kernel Linux terus berkembang. Saat ini, industri sedang beralih ke **Cgroups v2**.

- **Cgroups v1:** Memiliki hierarchy terpisah untuk setiap controller (CPU sendiri, Memory sendiri), yang sering kali menyebabkan inkonsistensi.
- **Cgroups v2:** Menggunakan "Unified Hierarchy". Semua controller berada dalam satu struktur tree yang sama. Ini lebih sederhana, lebih aman, dan memungkinkan koordinasi yang lebih baik antara pembatasan memori dan I/O.

## Benang Merah

| Fitur | Fungsi Utama | Fokus Keamanan |
| --- | --- | --- |
| **Namespaces** | Isolasi Pandangan | Mencegah akses data atau proses antarlingkungan |
| **Cgroups** | Resource Management | Mencegah serangan *Denial of Service* (DoS) lokal |

Perlu dicatat bahwa jika sebuah proses di dalam container berhasil mengeksploitasi kernel bug, Namespaces tidak selalu dapat melindungi host system. Oleh karena itu, keamanan kernel dirancang sebagai pertahanan berlapis, di mana Namespaces dan Cgroups bekerja bersama fitur lain seperti seccomp dan AppArmor untuk menjaga integritas sistem.

Dengan memahami Namespaces dan Cgroups, kamu kini memahami fondasi dari infrastruktur cloud modern. Setiap kali menjalankan container, kamu kini mengerti cara kerja kernel dalam menjaga ketertiban di tengah ribuan proses yang berjalan bersamaan.
