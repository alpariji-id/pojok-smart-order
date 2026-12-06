# Panduan Pemahaman Program

Komponen "Pemahaman dan Penguasaan Individu" bernilai 25%. Setiap anggota dapat diminta menjelaskan kode, memprediksi output, menjawab pertanyaan dosen, dan **mengubah program secara langsung di VS Code**. Dokumen ini membantu belajar, tetapi yang dinilai adalah pemahaman Anda sendiri. Disarankan membuka kodenya dan mencoba semua latihan di bawah.

## 1. Peta program

| Berkas | Isi | Dibaca saat ingin tahu |
|---|---|---|
| `src/tipe.ts` | Bentuk data: Menu, Pesanan, Penjualan, dan lain-lain | Data apa saja yang ada |
| `src/data.ts` | Pengaturan, daftar menu, resep, stok awal, riwayat contoh | Dari mana data awal berasal |
| `src/logika.ts` | Semua fungsi perhitungan (tanpa input dan cetak) | Bagaimana aturan bekerja |
| `src/main.ts` | Menu terminal, membaca input, mencetak hasil | Bagaimana pengguna memakai program |
| `src/uji.ts` | Test case | Bagaimana kebenaran fungsi diperiksa |

Aliran data: `main.ts` membaca input, memanggil fungsi di `logika.ts` dengan data dari `data.ts`, lalu mencetak hasilnya.

## 2. Syarat minimum rubrik dan letaknya di program

| Syarat (Bagian D rubrik) | Contoh di program |
|---|---|
| Variabel dan tipe data | `let nomorBerikutnya = 1;` di `main.ts`, `const CADANGAN = 0.1;` di `data.ts`, tipe `Pesanan` di `tipe.ts` |
| Operator dan ekspresi | `takaran.jumlah * jumlah` dan `sisa < ...` di `cekStok`; `aktif * menitPerPesanan` di `estimasiTunggu` |
| Seleksi kondisi | `if`, `else if` di `kategoriJam`, `perluPromo`, `ubahStatus`; `switch` di `main()` |
| Perulangan | `for...of` di `hitungTotal`; `for` dengan penghitung di `hitungJamRamai`; `while` di `bacaAngka` dan `main()` |
| Array, Object, collection | `daftarMenu` (array of object), `stok` dan `resepMenu` (object), `antrean` dan `riwayat` (array) |
| Minimal 3 function dengan tanggung jawab berbeda | 20-an fungsi di `logika.ts`, misalnya `cekStok`, `kurangiStok`, `hitungSaranBelanja`, `kategoriJam` |
| Parameter pada function | `cekStok(menuId, jumlah, resep, stok)` |
| Minimal satu function memakai return | `hitungTotal` mengembalikan angka, `cekStok` mengembalikan boolean |
| Pengujian beberapa kondisi | `src/uji.ts` (31 test case) |

## 3. Penjelasan fungsi penting (dengan kata sendiri)

**`cekStok`**: untuk satu menu, memeriksa tiap bahan di resepnya. Jika ada satu bahan yang sisanya kurang dari kebutuhan (kebutuhan per porsi dikali jumlah porsi), hasilnya `false`. Jika semua cukup, `true`.

**`validasiKeranjang`**: sama seperti `cekStok`, tetapi untuk seluruh isi keranjang. Ia memakai **salinan** stok (`{ ...stok }`) dan mengurangi salinan itu setiap item lolos. Tujuannya supaya dua menu yang memakai bahan sama, misalnya lalapan, dihitung bersama dan stok asli tidak ikut berubah.

**`kurangiStok`**: mengurangi stok asli sesuai resep, tidak pernah di bawah 0 (`Math.max(0, ...)`), dan mengembalikan daftar bahan yang sudah menipis.

**`ubahStatus`**: hanya mengizinkan pindah ke status yang tepat setelah status sekarang. Karena itu loncat (baru ke siap), mundur, dan menekan dua kali sama-sama ditolak.

**`hitungSaranBelanja`**: (1) ambil riwayat pada hari yang sama, tanpa hari ini; (2) hitung rata-rata pemakaian tiap bahan per hari; (3) tambah cadangan 10% dan bulatkan ke atas; (4) kurangi stok sekarang. Hasil negatif diubah jadi 0.

**`hitungJamRamai`**: untuk tiap jam buka sampai tutup, menghitung rata-rata pesanan per hari, lalu `kategoriJam` memberi label ramai (>= 18), sepi (<= 6), atau sedang.

**`parseAngka`**: memeriksa teks dari keyboard dengan pola `^\d+(\.\d+)?$`, mengganti koma menjadi titik, lalu memeriksa bulat dan batas. Jika tidak valid hasilnya `null`, dan `bacaAngka` di `main.ts` menanyakan ulang.

## 4. Mengapa dirancang seperti ini (pertanyaan "kenapa")

| Pertanyaan | Jawaban singkat |
|---|---|
| Kenapa stok dan resep berupa object, bukan array? | Dicari berdasarkan nama (`stok["ayam"]`), jadi tidak perlu mengulang seluruh array untuk menemukannya |
| Kenapa daftar menu berupa array? | Ditampilkan berurutan dengan nomor, dan tiap menu punya beberapa atribut |
| Kenapa fungsi menerima `stok` lewat parameter, bukan variabel global? | Hasilnya hanya bergantung pada input sehingga mudah diuji dan tidak mengubah data tanpa sengaja |
| Kenapa logika dipisah dari `main.ts`? | Fungsi bisa diuji tanpa mengetik di terminal, dan tiap berkas punya satu tugas |
| Kenapa ada `bulatkan`? | `0.1 + 0.2` di komputer menjadi `0.30000000000000004`, jadi angka desimal stok perlu dibulatkan |
| Kenapa data hari ini dikecualikan dari prediksi? | Hari ini belum selesai sehingga datanya belum lengkap dan menurunkan rata-rata |
| Kenapa stok dikurangi saat diproses, bukan saat dipesan? | Mengikuti alur di warung: bahan dipakai saat dimasak. Konsekuensinya stok diperiksa ulang sebelum memasak |

## 5. Latihan: prediksi output

Cobalah menjawab sendiri sebelum melihat jawaban. Stok awal dan menu mengikuti `src/data.ts`.

1. `kategoriJam(18, 18, 6)` menghasilkan apa?
2. `cekStok("lele", 13, resepMenu, buatStokAwal())` menghasilkan apa? (stok lele awal 12)
3. `hitungTotal` untuk 2 ayam dan 3 es teh menghasilkan berapa? (ayam 18.000, es teh 4.000)
4. Pesanan berstatus `baru`, lalu `ubahStatus(pesanan, "siap")`. Apa hasil dan status pesanan setelahnya?
5. `parseAngka("2,5", 0, 10, false)` dan `parseAngka("abc", 0, 10, false)` menghasilkan apa?
6. `bulatAtas(0.165, 1)` menghasilkan apa?
7. Tiga pesanan berstatus baru, diproses, siap. `estimasiTunggu(ketiganya, 15)` menghasilkan berapa?
8. `validasiKeranjang` untuk dua item ayam (masing-masing 1) dengan stok ayam 1 menghasilkan apa?

<details>
<summary>Jawaban (hasil dari program sebenarnya)</summary>

1. `"ramai"` (karena 18 sama dengan batas ramai)
2. `false`
3. `48000` (2 x 18.000 + 3 x 4.000)
4. `false`, dan status tetap `"baru"` (tidak boleh loncat)
5. `2.5` dan `null`
6. `0.2` (dibulatkan ke atas pada 1 angka di belakang koma)
7. `30` (hanya baru dan diproses yang dihitung, 2 x 15)
8. `["ayam"]` (item kedua ditolak karena stok sudah terpakai oleh item pertama)

</details>

## 6. Latihan: modifikasi sederhana di VS Code

Dosen bisa meminta perubahan kecil langsung. Cobalah ini, lalu jalankan `npm run uji` dan `npm start` untuk memastikan tetap benar.

| Permintaan | Letak perubahan | Hal yang perlu dicek |
|---|---|---|
| Naikkan cadangan belanja dari 10% menjadi 20% | `CADANGAN` di `src/data.ts` | Saran belanja di menu 6 menjadi lebih besar. Test T05 tidak terpengaruh karena memakai cadangan sendiri. |
| Ubah batas ramai dari 18 menjadi 20 | `BATAS_RAMAI` di `src/data.ts` | Jam yang rata-ratanya 18 dan 19 berubah dari ramai menjadi sedang di menu 6 |
| Tambah menu baru "Lalapan Tahu Tempe" Rp 10.000 | Tambah ke `daftarMenu`, `resepMenu`, serta bahan barunya ke `buatStokAwal`, `batasMinimal`, `digitBahan` di `src/data.ts` | Menu tampil bernomor 5 di menu pesanan. Bahan baru harus ada di keempat tempat itu. |
| Ubah estimasi memasak dari 10 menjadi 15 menit | `MENIT_PER_PESANAN` di `src/data.ts` | Perkiraan tunggu pada pesanan baru menjadi kelipatan 15 |
| Batasi jumlah per menu maksimal 10 | Angka `20` pada `bacaAngka("Jumlah (1-20): ", 1, 20, true)` di `buatPesananBaru` | Mengetik 11 ditolak |
| Tambah test case baru | Tambah satu objek pada `semuaKasus` di `src/uji.ts` | Ringkasan menjadi 32 test case |

## 7. Kemungkinan pertanyaan dosen

- **Apa bedanya `const` dan `let`?** `const` tidak bisa diberi nilai baru, `let` bisa. `nomorBerikutnya` memakai `let` karena bertambah setiap ada pesanan.
- **Apa bedanya `for...of` dan `for` biasa?** `for...of` mengambil isi array satu per satu, `for` dengan penghitung dipakai saat perlu nomor urut (misalnya `jam` dari 10 sampai 21).
- **Apa itu `interface`?** Penjelasan bentuk object (nama dan tipe propertinya) supaya TypeScript bisa memeriksa kesalahan sebelum program jalan.
- **Apa arti `string | null` atau `number | null`?** Hasilnya bisa berupa nilai biasa atau `null` jika tidak ada. `parseAngka` memakainya untuk tanda input tidak valid.
- **Apa itu `async` dan `await` di `main.ts`?** Membaca keyboard membutuhkan waktu menunggu pengguna mengetik. `await` menunggu jawabannya sebelum lanjut ke baris berikutnya.
- **Bagaimana program tahu stok menipis?** `kurangiStok` membandingkan stok setelah dikurangi dengan `batasMinimal` tiap bahan, lalu mengembalikan daftar bahan yang sama atau di bawah batas itu.
- **Apa yang terjadi saat program ditutup?** Data di memori hilang dan kembali ke data awal (lihat batasan masalah).
- **Apa kelemahan program ini?** Tidak menyimpan data permanen, QRIS hanya dicatat, notifikasi hanya di terminal, prediksi berupa rata-rata sederhana. Semua tercatat pada batasan masalah.
