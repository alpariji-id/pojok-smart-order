# Checklist Kesesuaian dengan Rubrik UAS

Dokumen ini mencocokkan proyek dengan *Rubrik UAS Project Based Learning, Dasar Pemrograman TRPL*. Kolom status membedakan apa yang sudah ada di repository dan apa yang harus dikerjakan kelompok sendiri.

Keterangan: **Ada** = sudah tersedia di proyek. **Kerjakan** = hanya kelompok yang bisa melakukannya. **Lengkapi** = sudah ada kerangkanya, perlu dilengkapi.

## 1. Komponen penilaian

| No | Komponen (bobot) | Yang dibutuhkan | Bukti di proyek | Status |
|---|---|---|---|---|
| 1 | Identifikasi masalah dan kebutuhan mitra (15%) | Survei onsite, masalah dari mitra, dokumentasi wawancara, input-proses-output, batasan masalah | `Laporan_Survei_Bu_Yunita.pdf` (survei, foto, wawancara), `docs/01-analisis-kebutuhan.md` (IPO dan batasan masalah) | Ada. Periksa tanggal survei (lihat bagian 4) |
| 2 | Desain logika solusi (20%) | Flowchart atau pseudocode, alur logis, struktur data tepat, kondisi dan perulangan, alasan desain | `docs/02-desain-logika.md` (flowchart, pseudocode, alasan struktur data) | Ada |
| 3 | Implementasi TypeScript, function, Git/GitHub (20%) | Berjalan di VS Code, array/object, function bermakna, repository dan riwayat commit | `src/` (kode), `package.json` | Kode **Ada**. Repository dan commit **Kerjakan** (`docs/05-panduan-git.md`) |
| 4 | Pemahaman dan penguasaan individu (25%) | Tiap anggota bisa menjelaskan kode, memprediksi output, memodifikasi program | `docs/06-panduan-pemahaman.md` (penjelasan, latihan, tanya jawab) | **Kerjakan**: tiap anggota belajar dan berlatih sendiri |
| 5 | Pengujian, validasi mitra, presentasi (10%) | Beberapa test case (normal dan khusus), demo ke mitra, presentasi runtut, kontribusi anggota | `docs/03-pengujian.md` (31 test case), `src/uji.ts`, `docs/04-validasi-mitra.md` | Pengujian **Ada**. Validasi mitra **Lengkapi**, presentasi **Kerjakan** |
| 6 | Penilaian sejawat (10%) | Menilai kinerja anggota lain | Tidak ada | **Kerjakan** (diisi pribadi) |

## 2. Ketentuan minimum implementasi (Bagian D)

| Syarat | Status | Letak |
|---|---|---|
| Variabel dan tipe data | Ada | `src/tipe.ts`, `src/data.ts` |
| Operator dan ekspresi | Ada | `src/logika.ts` |
| Seleksi kondisi | Ada | `if`, `else if`, `switch` di `src/logika.ts` dan `src/main.ts` |
| Perulangan | Ada | `for`, `for...of`, `while` |
| Array, Object, atau collection | Ada | `daftarMenu`, `stok`, `resepMenu`, `antrean`, `riwayat` |
| Minimal 3 function dengan tanggung jawab berbeda | Ada | 20-an fungsi di `src/logika.ts` |
| Parameter pada function | Ada | Semua fungsi di `src/logika.ts` |
| Minimal satu function dengan return | Ada | `hitungTotal`, `cekStok`, `hitungSaranBelanja`, dan lainnya |
| Pengujian beberapa kondisi | Ada | `src/uji.ts` |
| Dijalankan di VS Code melalui Terminal | Ada | `npm start`, lihat README |

## 3. Output wajib kelompok (Bagian E)

| No | Output | Status | Letak atau tindakan |
|---|---|---|---|
| 1 | Bukti kunjungan onsite (foto dan identitas mitra) | Ada | Lampiran foto di laporan survei, identitas mitra di `docs/01` |
| 2 | Ringkasan observasi dan permasalahan | Ada | `docs/01-analisis-kebutuhan.md` |
| 3 | Problem statement, input, proses, output, batasan masalah | Ada | `docs/01-analisis-kebutuhan.md` |
| 4 | Flowchart atau pseudocode | Ada | `docs/02-desain-logika.md` |
| 5 | Source code TypeScript yang bisa dijalankan di VS Code dan Terminal | Ada | `src/` |
| 6 | Repository GitHub kelompok | **Kerjakan** | `docs/05-panduan-git.md` |
| 7 | README.md (identitas, profil mitra, masalah, solusi, cara menjalankan) | Ada | `README.md` |
| 8 | Riwayat commit dan kontribusi tiap anggota | **Kerjakan** | Commit sesuai pekerjaan nyata masing-masing |
| 9 | Dokumentasi pengujian | Ada | `docs/03-pengujian.md`. Tambahkan tangkapan layar uji manual |
| 10 | Bukti demo atau validasi ke mitra | **Lengkapi** | `docs/04-validasi-mitra.md` (template kosong) |
| 11 | Presentasi dan demo saat UAS | **Kerjakan** | Siapkan slide. Latihan pada `docs/06` |

Catatan rubrik: teknis pengumpulan output akan diumumkan kemudian.

## 4. Hal yang perlu diperiksa kelompok

- **Tanggal survei.** Laporan Survey menulis "Selasa, 6 November 2026", padahal 6 November 2026 jatuh pada hari **Jumat**. Cek tanggal dan hari yang benar, lalu samakan di laporan dan di `docs/01-analisis-kebutuhan.md`.
- **Data contoh.** Menu, harga, resep, stok, dan riwayat di `src/data.ts` masih contoh. Ganti dengan data asli dari Bu Yunita sebelum demo.
- **Batasan masalah** di `docs/01` adalah usulan. Sesuaikan dengan kesepakatan kelompok.
- **Pemahaman individu** tidak bisa digantikan dokumen. Tiap anggota sebaiknya sudah menjalankan program, menjawab latihan di `docs/06`, dan mencoba minimal dua modifikasi sendiri.
- **Aturan penggunaan AI.** Cek ketentuan mata kuliah tentang bantuan AI dalam pengerjaan proyek dan penyampaiannya, supaya sesuai aturan dosen.

## 5. Tentang versi web (`bonus-web/`)

Rubrik tidak mewajibkan GUI atau web, dan fokus penilaian adalah logika yang bisa dijelaskan tiap anggota. Versi web memakai bagian TypeScript yang lebih rumit (class, `Map`, `async`, server HTTP) sehingga lebih sulit dijelaskan. Karena itu program utama adalah versi terminal di `src/`. Versi web disimpan sebagai pengembangan tambahan dan hanya perlu dipakai jika kelompok memang memahami dan ingin menampilkannya.
