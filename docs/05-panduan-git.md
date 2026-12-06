# Panduan Git dan GitHub untuk Kelompok

Rubrik meminta repository GitHub dengan **riwayat commit yang menunjukkan proses pengerjaan** dan **kontribusi tiap anggota yang dapat ditelusuri**. Jumlah commit bukan dasar penilaian utama, yang dinilai adalah penggunaan version control secara wajar.

## Aturan penting

- **Commit sesuai pekerjaan yang benar-benar dilakukan**, atas nama masing-masing anggota. Jangan memecah kode yang sudah jadi menjadi commit-commit palsu, jangan mengubah tanggal commit, dan jangan satu orang commit atas nama orang lain. Dosen dapat melihat riwayatnya, dan pada sesi presentasi tiap anggota bisa ditanya kontribusinya.
- Pesan commit singkat dan menjelaskan perubahan, misalnya: `menambahkan fungsi pencarian barang` atau `memperbaiki validasi input`.
- Jangan commit folder `node_modules` (sudah diabaikan oleh `.gitignore`).

## A. Persiapan (sekali per anggota)

1. Pasang Git dari git-scm.com.
2. Buat akun GitHub.
3. Atur identitas di terminal (harus sama dengan akun GitHub supaya kontribusi tercatat atas nama Anda):

```bash
git config --global user.name "Nama Anda"
git config --global user.email "email-akun-github@contoh.com"
```

## B. Membuat repository (dikerjakan satu orang)

1. Di GitHub: **New repository**, beri nama (misalnya `pojok-smart-order`), jangan centang "Add a README".
2. Undang anggota lain: **Settings, Collaborators, Add people**.
3. Di folder proyek pada komputer:

```bash
git init
git add .
git commit -m "menambahkan struktur awal proyek"
git branch -M main
git remote add origin https://github.com/NAMA-AKUN/pojok-smart-order.git
git push -u origin main
```

## C. Anggota lain mengambil proyek

```bash
git clone https://github.com/NAMA-AKUN/pojok-smart-order.git
cd pojok-smart-order
npm install
```

## D. Cara kerja sehari-hari

Sebelum mulai bekerja, ambil perubahan terbaru:

```bash
git pull
```

Setelah menyelesaikan satu bagian kecil:

```bash
git add .
git commit -m "memperbaiki validasi input jumlah menu"
git push
```

Jika dua orang mengubah berkas yang sama dan muncul *conflict*, buka berkas yang ditandai di VS Code, pilih isi yang benar, lalu `git add` dan `git commit` lagi. Supaya jarang konflik, bagi pekerjaan per berkas atau per fungsi.

## E. Pekerjaan nyata yang bisa dibagi anggota

Kode awal sudah tersedia. Ini pekerjaan yang masih perlu dikerjakan dan wajar menjadi commit masing-masing anggota:

| Pekerjaan | Berkas | Contoh pesan commit |
|---|---|---|
| Mengganti menu, harga, resep, dan stok contoh dengan data asli dari Bu Yunita | `src/data.ts` | `mengganti data menu dengan data asli mitra` |
| Menyesuaikan batas ramai, sepi, promo, dan cadangan dengan kondisi warung | `src/data.ts` | `menyesuaikan batas jam ramai sesuai warung` |
| Menambah test case dari kondisi yang ditemui saat demo | `src/uji.ts` | `menambahkan test case stok desimal` |
| Memperbaiki kekurangan yang ditemukan saat demo kepada mitra | `src/logika.ts`, `src/main.ts` | `memperbaiki pesan saat stok tidak cukup` |
| Melengkapi dokumen validasi mitra dan hasil pengujian manual | `docs/` | `melengkapi dokumentasi validasi mitra` |
| Menambah fitur kecil, misalnya laporan penjualan per menu atau batalkan pesanan | `src/logika.ts`, `src/main.ts` | `menambahkan fungsi batalkan pesanan` |

Setiap anggota sebaiknya punya beberapa commit pada bagian berbeda, dan memahami seluruh program (lihat `06-panduan-pemahaman.md`).

## F. Memeriksa riwayat

```bash
git log --oneline --author="Nama Anda"
```

Di GitHub: tab **Commits** dan **Insights, Contributors** menampilkan kontribusi tiap anggota.
