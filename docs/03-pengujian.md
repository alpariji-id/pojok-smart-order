# Dokumentasi Pengujian

Dokumen ini menjawab Output Wajib 9 (beberapa test case beserta hasilnya) dan Bagian G rubrik (kondisi normal, data tidak ditemukan, input tidak valid, data duplikat, dan kondisi batas).

## 1. Cara menjalankan pengujian

```bash
npm run uji
```

Tabel di bawah dibuat otomatis dari program yang sama dengan perintah `npx tsx src/uji.ts --md`, jadi isinya adalah hasil sebenarnya, bukan ketikan tangan.

Lingkungan pengujian: Node.js v22.23.5, TypeScript lewat `tsx`, tanggal 2 Desember 2026.

## 2. Pengujian fungsi otomatis (31 test case)

Jenis test case: **Normal**, **Batas** (nilai tepat di perbatasan), **Tidak ditemukan** (menu, bahan, atau data tidak ada), **Input tidak valid**, dan **Duplikat** (data atau aksi berulang).

| ID | Jenis | Skenario | Hasil diharapkan | Hasil sebenarnya | Status |
|---|---|---|---|---|---|
| T01 | Normal | Stok cukup untuk 1 porsi Lalapan Ayam Goreng | `true` | `true` | LULUS |
| T02 | Normal | Total harga: 1 ayam (18.000) + 1 lele (15.000) + 2 es teh (8.000) | `41000` | `41000` | LULUS |
| T03 | Normal | Status pesanan baru -> diproses (urutan benar) | `[true,"diproses"]` | `[true,"diproses"]` | LULUS |
| T04 | Normal | Estimasi tunggu: 3 pesanan (baru, diproses, siap) x 10 menit, yang siap tidak dihitung | `20` | `20` | LULUS |
| T05 | Normal | Saran belanja Selasa: rata-rata (2+4)/2 = 3 ayam + cadangan 10% dibulatkan ke atas = 4; stok 1 -> saran 3 | `[{"bahan":"ayam","stokSekarang":1,"prediksiPakai":4,"saran":3},{"bahan":"lalapan","stokSekarang":0.1,"prediksiPakai":0.2,"saran":0.1}]` | `[{"bahan":"ayam","stokSekarang":1,"prediksiPakai":4,"saran":3},{"bahan":"lalapan","stokSekarang":0.1,"prediksiPakai":0.2,"saran":0.1}]` | LULUS |
| T06 | Normal | Jam ramai: jam 12 rata-rata 20 (ramai), jam 13 rata-rata 5 (sepi), jam 14 rata-rata 10 (sedang) | `[{"jam":12,"rataPesanan":20,"kategori":"ramai"},{"jam":13,"rataPesanan":5,"kategori":"sepi"},{"jam":14,"rataPesanan":10,"kategori":"sedang"}]` | `[{"jam":12,"rataPesanan":20,"kategori":"ramai"},{"jam":13,"rataPesanan":5,"kategori":"sepi"},{"jam":14,"rataPesanan":10,"kategori":"sedang"}]` | LULUS |
| T07 | Normal | Pesanan 2 item dijadikan 2 baris riwayat penjualan | `[{"tanggal":"2026-12-01","hari":"Selasa","jam":12,"menuId":"ayam","jumlah":2},{"tanggal":"2026-12-01","hari":"Selasa","jam":12,"menuId":"esteh","jumlah":1}]` | `[{"tanggal":"2026-12-01","hari":"Selasa","jam":12,"menuId":"ayam","jumlah":2},{"tanggal":"2026-12-01","hari":"Selasa","jam":12,"menuId":"esteh","jumlah":1}]` | LULUS |
| T08 | Normal | Stok berkurang sesuai resep; lele 6 -> 5 mencapai batas minimal sehingga menipis | `{"menipis":["lele"],"stok":{"lele":5,"lalapan":2.95}}` | `{"menipis":["lele"],"stok":{"lele":5,"lalapan":2.95}}` | LULUS |
| T09 | Normal | Catat belanja: stok ayam 30 ditambah 10 | `[true,40]` | `[true,40]` | LULUS |
| T10 | Batas | Stok lele 12: pesan 12 porsi (pas habis) boleh, pesan 13 porsi ditolak | `[true,false]` | `[true,false]` | LULUS |
| T11 | Batas | Kategori jam di batas: 18 ramai, 17.9 sedang, 6 sepi, 6.1 sedang | `["ramai","sedang","sepi","sedang"]` | `["ramai","sedang","sepi","sedang"]` | LULUS |
| T12 | Batas | Promo: 4 pesanan (di bawah 5) perlu promo, 5 pesanan tidak, 0 pesanan perlu | `[true,false,true]` | `[true,false,true]` | LULUS |
| T13 | Batas | Stok tidak boleh negatif: ayam 1, dikurangi pesanan 3 porsi -> 0 | `0` | `0` | LULUS |
| T14 | Batas | Pembulatan desimal: 0.1+0.2 -> 0.3, naik ke atas 0.165 (1 desimal) -> 0.2, bilangan bulat 3 tetap 3 | `[0.3,0.2,3]` | `[0.3,0.2,3]` | LULUS |
| T15 | Tidak ditemukan | Menu tidak dikenal: stok dianggap tidak cukup, dan pencarian menu tidak menemukan apa-apa | `[false,true]` | `[false,true]` | LULUS |
| T16 | Tidak ditemukan | Bahan habis (ati ampela stok 0) tidak bisa dipesan | `false` | `false` | LULUS |
| T17 | Tidak ditemukan | Menu tidak dikenal di keranjang diabaikan saat menghitung total; keranjang kosong = 0 | `[18000,0]` | `[18000,0]` | LULUS |
| T18 | Tidak ditemukan | Saran belanja untuk hari tanpa riwayat (Kamis): prediksi 0 dan saran 0 | `[{"bahan":"ayam","stokSekarang":1,"prediksiPakai":0,"saran":0},{"bahan":"lalapan","stokSekarang":0.1,"prediksiPakai":0,"saran":0}]` | `[{"bahan":"ayam","stokSekarang":1,"prediksiPakai":0,"saran":0},{"bahan":"lalapan","stokSekarang":0.1,"prediksiPakai":0,"saran":0}]` | LULUS |
| T19 | Tidak ditemukan | Riwayat kosong: semua jam rata-rata 0 dan berkategori sepi | `[{"jam":10,"rataPesanan":0,"kategori":"sepi"},{"jam":11,"rataPesanan":0,"kategori":"sepi"}]` | `[{"jam":10,"rataPesanan":0,"kategori":"sepi"},{"jam":11,"rataPesanan":0,"kategori":"sepi"}]` | LULUS |
| T20 | Tidak ditemukan | Catat belanja gagal: bahan tidak dikenal, jumlah 0, dan jumlah negatif | `[false,false,false]` | `[false,false,false]` | LULUS |
| T21 | Input tidak valid | Input kosong, huruf, 0 (min 1), 21 (maks 20), desimal untuk angka bulat, dan negatif semuanya ditolak | `[null,null,null,null,null,null]` | `[null,null,null,null,null,null]` | LULUS |
| T22 | Input valid | Input valid diterima: '5', ' 7 ' (ada spasi), dan '2,5' (koma desimal) | `[5,7,2.5]` | `[5,7,2.5]` | LULUS |
| T23 | Input tidak valid | Status tidak boleh loncat (baru -> siap) dan tidak boleh mundur (siap -> diproses) | `[false,"baru",false,"siap"]` | `[false,"baru",false,"siap"]` | LULUS |
| T24 | Duplikat | Menu yang sama dipesan dua kali di keranjang dengan stok ayam 1: item kedua ditolak | `["ayam"]` | `["ayam"]` | LULUS |
| T25 | Duplikat | Dua menu memakai lalapan yang sama (stok 0.1): ayam, lele, lalu ayam lagi -> hanya ayam ketiga ditolak | `["ayam"]` | `["ayam"]` | LULUS |
| T26 | Duplikat | Tombol 'proses' ditekan dua kali: pertama sah, kedua ditolak karena status sudah diproses | `[true,false,"diproses"]` | `[true,false,"diproses"]` | LULUS |
| T27 | Duplikat | Data hari ini ikut ada di riwayat tetapi dikecualikan: prediksi ayam tetap 4 (bukan terpengaruh 100 porsi hari ini) | `4` | `4` | LULUS |
| T28 | Normal | Stok sudah banyak (50) sehingga saran belanja 0 walau prediksi 4 | `0` | `0` | LULUS |
| T29 | Normal | Status berikutnya: selesai tidak punya status lanjutan (null) | `["diproses",null]` | `["diproses",null]` | LULUS |
| T30 | Normal | Format tanggal, nama hari (24 November 2026 = Selasa), dan format rupiah | `["2026-11-24","Selasa","Rp 41.000"]` | `["2026-11-24","Selasa","Rp 41.000"]` | LULUS |
| T31 | Normal | Riwayat contoh 28 hari: 3528 baris, dan tiap nama hari punya 4 tanggal | `[3528,4]` | `[3528,4]` | LULUS |

**Ringkasan: 31 test case lulus, 0 gagal.**

## 3. Pemeriksaan bahwa test benar-benar mendeteksi kesalahan

Test yang selalu lulus belum tentu berguna. Karena itu, pada salinan kode, tiga kondisi batas sengaja dirusak:

| Perubahan sengaja | Test yang gagal |
|---|---|
| `>=` menjadi `>` pada batas jam ramai | T11 |
| `<` menjadi `<=` pada pemeriksaan stok | T10, T24, T25 |
| `<` menjadi `<=` pada batas promo | T12 |

Hasilnya 5 dari 31 test case gagal, jadi test memang peka terhadap kesalahan pada kondisi batas.

## 4. Pengujian manual lewat menu terminal

Skenario ini dijalankan dengan `npm start` dan hasilnya sesuai harapan. **Ulangi sendiri dan lampirkan tangkapan layar terminal** sebagai bukti untuk laporan.

| ID | Langkah | Hasil yang diharapkan | Hasil |
|---|---|---|---|
| M01 | Menu 1, pilih Lalapan Ati Ampela (stok 0) | Ditolak dengan pesan "Stok tidak cukup", dan menu tertulis `[HABIS]` | Sesuai |
| M02 | Pada pilihan menu, ketik `abc` | Muncul "Input tidak valid", pertanyaan diulang | Sesuai |
| M03 | Pada menu utama, ketik `99` | Muncul "Input tidak valid", menu utama diulang | Sesuai |
| M04 | Pesan 2 ayam + 1 lele (catatan "sambal dipisah"), bayar QRIS | Total Rp 51.000, pesanan #1 diterima, perkiraan tunggu 10 menit | Sesuai |
| M05 | Menu 3: ubah status #1 dari baru, ke diproses, ke siap, ke selesai | Tiap langkah berhasil, saat siap muncul notifikasi, saat selesai dicatat ke riwayat | Sesuai |
| M06 | Menu 4 setelah M05 | ayam 30 menjadi 28, lele 12 menjadi 11, lalapan 3 menjadi 2,85 | Sesuai |
| M07 | Menu 5: tambah stok ati ampela 5 | Stok ati menjadi 5 | Sesuai |
| M08 | Menu 6 | Muncul tabel saran belanja dan grafik teks jam ramai/sepi untuk besok | Sesuai |
| M09 | Menu 7 | Muncul jumlah pesanan jam ini dan saran promo atau tidak | Sesuai |

## 5. Cek tipe

Seluruh berkas di `src/` lolos `tsc --strict` tanpa galat. Anda bisa menjalankannya dengan `npm run typecheck` setelah `npm install`.

## 6. Hal yang belum diuji

- Pengujian dengan data asli Lalapan Pojok TMP (menu dan resep masih contoh).
- Pengujian oleh pengguna sebenarnya (Bu Yunita dan karyawan). Lihat `04-validasi-mitra.md`.
