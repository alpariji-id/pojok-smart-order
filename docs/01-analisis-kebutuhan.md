# Analisis Kebutuhan dan Batasan Masalah

Dokumen ini menjawab Output Wajib 2 dan 3 pada rubrik: ringkasan observasi/wawancara, problem statement, serta analisis input, proses, output, dan batasan masalah.

Sumber data: *Laporan Survey Lalapan Pojok TMP* (survei dan wawancara langsung dengan narasumber).

## 1. Identitas mitra

| Aspek | Keterangan |
|---|---|
| Nama usaha | Lalapan Pojok TMP |
| Narasumber | Bu Yunita Tri Wulandari |
| Alamat | Jl. Veteran, Sumberjo, Penanggungan, Kec. Klojen, Kota Malang, Jawa Timur 65145 |
| Jenis usaha | Makanan (lalapan) |
| Lama berjalan | Sekitar 5 tahun (sejak 2021) |
| Tanggal survei | 6 November 2026 (sesuai Laporan Survey) |

## 2. Ringkasan wawancara

Wawancara memakai lima pertanyaan, dikelompokkan menjadi profil, input, proses, proses dan masalah, serta output.

| No | Kelompok | Ringkasan jawaban Bu Yunita |
|---|---|---|
| 1 | Profil | Usaha milik pribadi, berjalan sekitar 5 tahun. |
| 2 | Input | Stok dan kapasitas produksi harian hanya dipantau dengan perkiraan langsung dan catatan di buku. |
| 3 | Proses | Saat penjualan sepi, promosi dilakukan langsung dengan menawarkan ke pembeli. |
| 4 | Proses dan masalah | Saat pembeli ramai, jumlah karyawan kurang sehingga penyajian terlambat. |
| 5 | Output | Membutuhkan bantuan sistem untuk mencatat jumlah pesanan dan menu yang dipilih, karena narasumber kadang lupa pesanan pelanggan. |

## 3. Masalah yang ditemukan

| No | Masalah | Dampak |
|---|---|---|
| 1 | Pemantauan stok dan kapasitas produksi manual (buku dan perkiraan) | Salah hitung stok, bahan habis mendadak, waktu pengelolaan tidak efisien |
| 2 | Karyawan terbatas saat pelanggan ramai | Waktu tunggu lama, pelanggan enggan kembali |
| 3 | Pemilik sering lupa jumlah pesanan dan detail menu pelanggan | Pesanan tertukar atau salah buat, bahan terbuang, komplain |

Masalah utama menurut laporan: sistem pencatatan pesanan yang rentan kesalahan.

## 4. Problem statement

Lalapan Pojok TMP belum memiliki sistem pencatatan pesanan dan stok yang memadai. Akibatnya pemilik sering lupa detail pesanan, stok bahan hanya diperkirakan, dan penyajian terlambat saat pembeli ramai karena jumlah karyawan terbatas.

**Rumusan masalah:** bagaimana membuat program TypeScript berbasis terminal yang (1) mencatat pesanan beserta catatan menunya dengan benar, (2) mengelola stok bahan secara otomatis berdasarkan resep, dan (3) membantu pemilik membaca pola jam ramai dan sepi serta kebutuhan belanja agar penyajian lebih teratur?

## 5. Analisis kebutuhan: input, proses, output

### Input

| Data masuk | Contoh | Diisi oleh |
|---|---|---|
| Daftar menu | Nama, harga | Pemilik (di `src/data.ts`) |
| Resep tiap menu | 1 porsi ayam = 1 potong ayam + 0,05 kg lalapan | Pemilik (di `src/data.ts`) |
| Stok awal bahan dan batas menipis | ayam 30, batas menipis 5 | Pemilik (di `src/data.ts`) |
| Pesanan | Nomor meja, menu, jumlah, catatan, metode bayar | Kasir/pelanggan lewat menu terminal |
| Perubahan status pesanan | baru, diproses, siap, selesai | Karyawan dapur |
| Belanja bahan | Bahan dan jumlah yang ditambah | Pemilik |
| Riwayat penjualan | Tanggal, hari, jam, menu, jumlah | Otomatis dari pesanan selesai (plus data contoh) |

### Proses

1. Memeriksa stok semua item di keranjang sebelum pesanan diterima (kebutuhan bahan antar menu dijumlahkan).
2. Menghitung total harga pesanan.
3. Membuat pesanan berstatus `baru` dan menghitung estimasi waktu tunggu dari jumlah antrean.
4. Mengubah status pesanan secara berurutan (`baru`, `diproses`, `siap`, `selesai`), tidak boleh loncat atau mundur.
5. Mengurangi stok sesuai resep saat pesanan mulai dimasak dan memberi peringatan jika bahan menipis.
6. Mencatat pesanan selesai ke riwayat penjualan.
7. Pada laporan akhir hari: menghitung rata-rata pemakaian bahan pada hari yang sama di minggu-minggu sebelumnya, menambah cadangan 10%, lalu mengurangi dengan stok untuk mendapat saran belanja.
8. Menghitung rata-rata pesanan per jam dan mengelompokkannya menjadi ramai, sedang, atau sepi.
9. Menentukan apakah jam ini perlu promo (pesanan di bawah batas).

### Output

| Hasil | Untuk siapa |
|---|---|
| Ringkasan pesanan, total harga, nomor pesanan, estimasi tunggu | Pelanggan/kasir |
| Antrean dapur lengkap dengan catatan menu | Karyawan dapur |
| Notifikasi "pesanan siap" (ditampilkan di terminal) | Pelanggan/kasir |
| Daftar stok dan status (aman, menipis, habis), peringatan stok menipis | Pemilik dan dapur |
| Saran belanja untuk besok | Pemilik |
| Grafik teks jam ramai dan sepi | Pemilik |
| Saran tawarkan promo saat sepi | Pemilik |

## 6. Batasan masalah

> Bagian ini adalah **usulan** berdasarkan ruang lingkup program saat ini. Sesuaikan dengan kesepakatan kelompok dan mitra.

1. Program berupa aplikasi terminal (CLI) yang dijalankan di satu komputer oleh satu pengguna pada satu waktu, tanpa tampilan web atau HP.
2. Data (pesanan, stok, riwayat) disimpan di memori selama program berjalan. Saat program ditutup, data kembali ke data awal.
3. Menu, harga, resep, stok awal, dan riwayat penjualan pada `src/data.ts` adalah data contoh. Data asli perlu diisi dari mitra.
4. Pembayaran hanya dicatat sebagai QRIS atau tunai. Program tidak terhubung ke layanan pembayaran.
5. Notifikasi "pesanan siap" hanya berupa pesan di terminal, bukan pesan ke HP pelanggan.
6. Prediksi belanja memakai rata-rata sederhana pada hari yang sama selama 4 minggu terakhir ditambah cadangan 10%, bukan model statistik lanjutan.
7. Program tidak menambah karyawan. Untuk masalah karyawan yang kurang, program hanya membantu lewat estimasi tunggu, informasi jam ramai untuk mengatur jadwal, dan antrean dapur yang teratur.
8. Satu outlet, satu jenis pengguna (tanpa login dan hak akses).
9. Satu pesanan hanya berisi menu yang tersedia saat dipesan, dan stok dikurangi saat pesanan mulai dimasak.

## 7. Pemetaan masalah, fitur, dan fungsi

| Masalah | Fitur program | Fungsi utama (`src/logika.ts`) |
|---|---|---|
| 1. Stok manual | Stok berkurang otomatis, peringatan menipis, catat belanja, saran belanja besok | `cekStok`, `kurangiStok`, `tambahStok`, `hitungSaranBelanja` |
| 2. Karyawan kurang saat ramai | Estimasi tunggu, grafik jam ramai dan sepi, saran promo saat sepi | `estimasiTunggu`, `hitungJamRamai`, `kategoriJam`, `perluPromo` |
| 3. Lupa pesanan | Pesanan dan catatan tercatat, antrean dapur, status berurutan | `buatPesanan`, `validasiKeranjang`, `ubahStatus`, `catatPenjualan` |
