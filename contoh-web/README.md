> **Catatan:** folder ini adalah versi web tambahan (opsional), bukan program utama untuk penilaian. Program utama ada di `../src` (terminal).

# Pojok Smart Order

Sistem pemesanan digital berbasis QR code untuk **Lalapan Pojok TMP**, Jl. Veteran, Kota Malang. Pelanggan memesan sendiri dari meja lewat HP, pesanan langsung tampil di layar dapur, dan stok bahan berkurang otomatis. Pemilik mendapat saran belanja serta analisis jam ramai dan sepi.

Proyek Akhir Semester, D4 Teknologi Rekayasa Perangkat Lunak, Kelas R1A, Universitas Brawijaya (Kelompok 13).

## Latar belakang

Berdasarkan survei dan wawancara dengan Bu Yunita Tri Wulandari (pemilik usaha, berjalan sejak 2021), ditemukan tiga masalah:

| Masalah di lapangan | Solusi di sistem |
|---|---|
| Pemantauan stok dan kapasitas produksi masih manual (buku dan perkiraan) | Stok berkurang otomatis sesuai resep, peringatan stok menipis, saran belanja besok |
| Pemilik sering lupa jumlah pesanan dan detail menu pelanggan | Pesanan dicatat digital lengkap dengan catatan, tampil di layar dapur |
| Karyawan kurang saat ramai sehingga penyajian terlambat | Pelanggan memesan mandiri, antrean dan estimasi tunggu diatur sistem, jam ramai dianalisis untuk jadwal karyawan |

## Tampilan

Antarmuka memakai font Plus Jakarta Sans, warna hijau-krem khas warung lalapan, bayangan dan transisi halus di kartu/tombol, scroll halus lewat [Lenis](https://github.com/darkroomengineering/lenis), dan animasi masuk/transisi halaman lewat [Motion](https://motion.dev). Ketiganya dimuat dari CDN dan dibungkus try/catch: jika gagal dimuat (mis. tanpa internet), halaman tetap berfungsi penuh tanpa animasi, hanya lebih kaku. Animasi otomatis nonaktif jika pengaturan sistem pengguna meminta "kurangi gerakan" (reduced motion).

## Fitur

- Pesan lewat QR di meja, tanpa instal aplikasi (cukup browser HP)
- Cek stok otomatis: menu yang bahannya habis ditandai "Habis"
- Catatan per item, misalnya "sambal dipisah"
- Layar dapur dengan status baru, diproses, siap, selesai
- Halaman status pelanggan yang berubah otomatis, lengkap dengan estimasi tunggu
- Dasbor pemilik: penjualan hari ini, menu terlaris, jam ramai dan sepi, stok, saran belanja besok
- Promo otomatis saat penjualan sepi (teks diisi pemilik)
- Catat belanja bahan, dan halaman cetak QR untuk tiap meja

## Cara menjalankan

Prasyarat: [Node.js](https://nodejs.org) versi 18 atau lebih baru (cek dengan `node --version`).

1. Ekstrak folder ini, lalu buka terminal di dalamnya.
2. Pasang dependensi (sekali saja, perlu internet):
   ```bash
   npm install
   ```
3. Nyalakan server:
   ```bash
   npm start
   ```
4. Buka alamat yang tertulis di terminal.

| Halaman | Alamat | Untuk |
|---|---|---|
| Pelanggan | `/?meja=4` | Memesan dari meja 4 |
| Dapur | `/dapur` | Karyawan dapur (perlu PIN) |
| Pemilik | `/pemilik` | Bu Yunita (perlu PIN) |
| QR tiap meja | `/qr` | Mencetak QR untuk semua meja |

**PIN bawaan adalah `1234`.** Ganti sebelum dipakai sungguhan:

```bash
PIN_STAF=4821 npm start          # macOS / Linux
$env:PIN_STAF=4821; npm start    # Windows PowerShell
```

Port juga bisa diganti dengan `PORT=8080`.

### Mencoba dari HP

1. Komputer dan HP harus tersambung ke **Wi-Fi yang sama**.
2. Saat server menyala, terminal menampilkan baris `HP (satu Wi-Fi): http://192.168.x.x:3000`. Buka alamat itu di HP.
3. Untuk membuat QR, buka `http://192.168.x.x:3000/qr` **dari alamat jaringan itu, bukan `localhost`**, supaya QR yang tercetak bisa dipindai HP. Halaman QR memuat pembuat QR dari internet.
4. Jika HP tidak bisa membuka alamatnya, periksa firewall komputer (izinkan Node.js) dan pastikan Wi-Fi tidak memakai isolasi antar perangkat.

### Contoh alur uji

1. Buka `/?meja=4` di HP, tambah menu, tulis catatan, kirim pesanan.
2. Buka `/dapur` di komputer, masukkan PIN, tekan **Mulai masak**, lalu **Tandai siap**.
3. Lihat HP pelanggan: statusnya berubah sendiri menjadi "Pesanan siap!".
4. Buka `/pemilik` untuk melihat penjualan dan stok yang ikut berubah.

## Struktur berkas

```
.
├── server.ts                          Server HTTP dan API (modul bawaan Node)
├── pojok-smart-order.ts               Logika inti: pesanan, stok, prediksi, jam ramai
├── seed.ts                            Data contoh: menu, resep, stok, riwayat
├── demo.ts                            Demo logika inti di terminal (npm run demo)
├── pseudocode_pojok_smart_order.txt   Pseudocode sesuai flowchart
├── public/
│   ├── index.html, pelanggan.js       Halaman pelanggan
│   ├── dapur.html, dapur.js           Layar dapur
│   ├── pemilik.html, pemilik.js       Dasbor pemilik
│   ├── qr.html, qr.js                 Cetak QR tiap meja
│   ├── umum.js, gaya.css              Kode dan gaya bersama
├── package.json, tsconfig.json
└── README.md
```

## API

Semua respons berupa JSON. Rute dapur dan pemilik memakai header `x-pin`.

| Metode | Alamat | Akses | Fungsi |
|---|---|---|---|
| GET | `/api/menu` | Publik | Daftar menu dan ketersediaan |
| GET | `/api/promo` | Publik | Banner promo yang sedang tampil |
| POST | `/api/pesanan` | Publik | Kirim pesanan |
| GET | `/api/pesanan/:id` | Publik | Status, posisi antrean, estimasi |
| GET | `/api/dapur` | PIN | Pesanan per status dan stok yang perlu perhatian |
| POST | `/api/dapur/:id/mulai` | PIN | Mulai masak (stok berkurang) |
| POST | `/api/dapur/:id/siap` | PIN | Tandai siap |
| POST | `/api/dapur/:id/selesai` | PIN | Sudah diantar |
| GET | `/api/pemilik/laporan` | PIN | Ringkasan, stok, saran belanja, jam ramai |
| POST | `/api/pemilik/promo` | PIN | Atur promo |
| POST | `/api/pemilik/stok` | PIN | Tambah stok setelah belanja |

## Mengganti data contoh

Menu, harga, resep, dan stok awal ada di `seed.ts`. **Semuanya data contoh**, ganti dengan data asli Lalapan Pojok TMP. Riwayat penjualan 4 minggu di `seed.ts` juga hanya contoh supaya prediksi dan grafik langsung terisi. Hapus pemanggilan `muatRiwayat` jika ingin mulai dari kosong.

Angka pengaturan (cadangan 10%, batas ramai dan sepi, jam buka) ada di bagian atas `pojok-smart-order.ts`.

## Yang masih disimulasikan atau belum ada

Berikut kondisi saat ini, supaya tidak salah paham saat presentasi:

- **QRIS hanya simulasi.** Memilih QRIS dianggap langsung lunas. Pembayaran sungguhan perlu payment gateway.
- **Notifikasi "pesanan siap" berupa pembaruan otomatis halaman** (cek ke server tiap 3 detik), bukan push notification. HP bergetar dan judul tab berubah, tetapi hanya jika halamannya sedang terbuka.
- **Data disimpan di memori.** Pesanan, stok, dan promo kembali ke data contoh setiap server dimatikan. Untuk dipakai sungguhan, ganti penyimpanan dengan database (misalnya Supabase atau SQLite).
- **Pengurangan stok terjadi saat "Mulai masak"**, sesuai flowchart. Dua pelanggan bisa memesan bahan terakhir bersamaan, dan pesanan kedua baru ketahuan kurang saat dimasak. Pindahkan pengurangan stok ke saat pesanan diterima jika ingin dicegah.
- **Keamanan dasar saja.** PIN staf dikirim lewat HTTP biasa dan hanya aman di jaringan Wi-Fi sendiri. Jika dipublikasikan ke internet, wajib memakai HTTPS, PIN yang kuat, dan akun staf yang proper.
- **Belum ada pre-order lewat WhatsApp** dan belum ada riwayat pesanan per pelanggan.

## Rencana pengembangan

- [x] Logika inti (TypeScript)
- [x] Server dan API
- [x] Halaman pelanggan, dapur, pemilik, dan QR
- [ ] Database (Supabase atau SQLite)
- [ ] Integrasi pembayaran QRIS asli
- [ ] Push notification atau WhatsApp
- [ ] Login staf per akun
- [ ] Pre-order untuk mahasiswa di sekitar Jl. Veteran
- [ ] Dipasang di hosting agar bisa diakses dari internet (butuh HTTPS)

## Tim (Kelompok 13)

| Nama | NIM |
|---|---|
| Mohammad Faiz Al Farizi | 264140807111010 |
| Muhammad Raihan Dalimunthe | 264140807111025 |
| Shinta Fazna | 264140807111018 |

Narasumber: Bu Yunita Tri Wulandari, Lalapan Pojok TMP, Kota Malang.
