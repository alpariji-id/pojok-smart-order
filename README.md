# Pojok Smart Order

Program terminal (CLI) berbasis **TypeScript** untuk membantu **Lalapan Pojok TMP** mencatat pesanan, mengelola stok bahan, dan membaca pola jam ramai serta kebutuhan belanja.

Proyek UAS Project Based Learning, Mata Kuliah Dasar Pemrograman, D4 Teknologi Rekayasa Perangkat Lunak, Kelas R1A, Universitas Brawijaya.

## Identitas kelompok

**Kelompok 13**

| No | Nama | NIM |
|---|---|---|
| 1 | Mohammad Faiz Al Farizi | 264140807111010 |
| 2 | Muhammad Raihan Dalimunthe | 264140807111025 |
| 3 | Shinta Fazna | 264140807111018 |

## Profil mitra

| Aspek | Keterangan |
|---|---|
| Nama usaha | Lalapan Pojok TMP |
| Narasumber | Bu Yunita Tri Wulandari |
| Alamat | Jl. Veteran, Sumberjo, Penanggungan, Kec. Klojen, Kota Malang, Jawa Timur 65145 |
| Jenis usaha | Makanan (lalapan) |
| Lama berjalan | Sekitar 5 tahun (sejak 2021) |

## Permasalahan

Hasil survei dan wawancara langsung menemukan tiga masalah:

1. **Stok dipantau manual.** Stok dan kapasitas produksi hanya diperkirakan dan dicatat di buku, sehingga rawan salah hitung dan bahan habis mendadak.
2. **Karyawan kurang saat ramai.** Penyajian makanan terlambat ketika pembeli banyak.
3. **Pemilik sering lupa pesanan.** Jumlah pesanan dan detail menu pelanggan tidak tercatat dengan baik, berisiko pesanan tertukar atau salah buat.

Rincian lengkap: [`docs/01-analisis-kebutuhan.md`](docs/01-analisis-kebutuhan.md) dan *Laporan Survey Lalapan Pojok TMP*.

## Solusi yang dikembangkan

| Masalah | Fitur program |
|---|---|
| Stok manual | Stok berkurang otomatis sesuai resep, peringatan stok menipis, catat belanja, saran belanja besok |
| Karyawan kurang saat ramai | Estimasi waktu tunggu, grafik jam ramai dan sepi untuk mengatur jadwal, saran promo saat sepi |
| Lupa pesanan | Pesanan dan catatan menu tercatat, antrean dapur, status pesanan berurutan (baru, diproses, siap, selesai) |

Fitur di menu terminal:

1. Buat pesanan baru (cek stok, catatan, total, pembayaran, estimasi tunggu)
2. Lihat antrean dapur
3. Proses pesanan (ubah status, stok berkurang otomatis, notifikasi siap)
4. Lihat stok bahan
5. Catat belanja bahan
6. Laporan akhir hari (saran belanja dan jam ramai/sepi)
7. Cek promo jam ini

## Cara menjalankan program

Prasyarat: [Node.js](https://nodejs.org) 18 atau lebih baru dan [Visual Studio Code](https://code.visualstudio.com).

1. Buka VS Code, pilih **File, Open Folder**, lalu pilih folder proyek ini.
2. Buka terminal: **Terminal, New Terminal** (atau tekan Ctrl+`).
3. Pasang dependensi (sekali saja, perlu internet):
   ```bash
   npm install
   ```
4. Jalankan program:
   ```bash
   npm start
   ```
5. Pilih menu dengan mengetik angka lalu Enter. Ketik `0` untuk keluar.

Perintah lain:

| Perintah | Fungsi |
|---|---|
| `npm run uji` | Menjalankan 31 test case |
| `npm run typecheck` | Memeriksa tipe TypeScript |

### Contoh tampilan

```
=========== POJOK SMART ORDER ===========
1. Buat pesanan baru (pelanggan)
2. Lihat antrean dapur
3. Proses pesanan (dapur)
4. Lihat stok bahan
5. Catat belanja bahan
6. Laporan akhir hari (saran belanja dan jam ramai)
7. Cek promo jam ini
0. Keluar
Pilih menu:
```

## Struktur proyek

```
.
├── src/
│   ├── tipe.ts      Bentuk data (Menu, Pesanan, Penjualan, ...)
│   ├── data.ts      Pengaturan, menu, resep, stok awal, riwayat contoh
│   ├── logika.ts    Semua fungsi perhitungan
│   ├── main.ts      Menu terminal (program utama)
│   └── uji.ts       Test case
├── docs/
│   ├── 01-analisis-kebutuhan.md   Masalah, problem statement, input-proses-output, batasan
│   ├── 02-desain-logika.md        Flowchart, pseudocode, alasan struktur data
│   ├── 03-pengujian.md            Test case dan hasilnya
│   ├── 04-validasi-mitra.md       Template validasi ke mitra
│   ├── 05-panduan-git.md          Panduan Git dan GitHub
│   ├── 06-panduan-pemahaman.md    Penjelasan kode, latihan, tanya jawab
│   └── 07-checklist-rubrik.md     Kesesuaian dengan rubrik
├── bonus-web/       Versi web (pengembangan tambahan, tidak wajib)
├── package.json
└── tsconfig.json
```

## Pengujian

31 test case otomatis mencakup kondisi normal, batas, data tidak ditemukan, input tidak valid, dan data duplikat. Hasil lengkap ada di [`docs/03-pengujian.md`](docs/03-pengujian.md).

## Batasan

- Program berjalan di terminal pada satu komputer, tanpa tampilan web atau HP.
- Data disimpan di memori, jadi kembali ke data awal saat program ditutup.
- Menu, harga, resep, stok, dan riwayat penjualan pada `src/data.ts` adalah **data contoh**, bukan data asli Lalapan Pojok TMP.
- Pembayaran QRIS hanya dicatat, tidak terhubung ke layanan pembayaran.
- Notifikasi "pesanan siap" hanya berupa pesan di terminal.
- Prediksi belanja memakai rata-rata sederhana (hari yang sama, 4 minggu terakhir, cadangan 10%).

Daftar batasan masalah lengkap ada di `docs/01-analisis-kebutuhan.md`.

## Versi web (tambahan)

Folder `bonus-web/` berisi versi berbasis web (halaman pelanggan, layar dapur, dan dasbor pemilik) yang memakai logika serupa. Versi ini bukan bagian utama proyek. Petunjuk menjalankannya ada di `bonus-web/README.md`.
