# Desain Logika Solusi

Dokumen ini menjawab Output Wajib 4 (flowchart atau pseudocode). Isinya flowchart, pseudocode tiap fungsi, dan alasan pemilihan struktur data.

## 1. Flowchart alur utama

Diagram di bawah ditulis dengan Mermaid. GitHub menampilkannya otomatis. Di VS Code, pasang ekstensi *Markdown Preview Mermaid Support* lalu buka pratinjau (Ctrl+Shift+V).

```mermaid
flowchart TD
    A(["Mulai"]) --> B["Pelanggan memilih menu, jumlah, dan catatan"]
    B --> C{"Stok cukup untuk seluruh keranjang?"}
    C -- Tidak --> B2["Tampilkan: stok tidak cukup"]
    B2 --> B
    C -- Ya --> D["Pilih pembayaran: QRIS atau tunai"]
    D --> E["Kirim pesanan, status baru, tampilkan estimasi tunggu"]
    E --> F["Dapur memilih pesanan untuk diproses"]
    F --> G{"Bahan masih cukup?"}
    G -- Tidak --> G2["Tolak, catat belanja bahan dulu"]
    G2 --> F
    G -- Ya --> H["Status diproses, stok dikurangi otomatis"]
    H --> I["Dapur menandai siap: notifikasi ke pelanggan"]
    I --> J["Pesanan diantar, status selesai"]
    J --> K["Catat ke riwayat penjualan"]
    K --> L["Akhir hari: hitung saran belanja dan jam ramai atau sepi"]
    L --> M{"Pesanan jam ini di bawah batas promo?"}
    M -- Ya --> N["Sarankan promo"]
    M -- Tidak --> O(["Selesai"])
    N --> O
```

## 2. Pseudocode per fungsi

Nama fungsi sama dengan yang ada di `src/logika.ts`. Fungsi di berkas itu tidak membaca keyboard dan tidak mencetak, supaya mudah diuji.

### Fungsi stok dan keranjang

```
FUNGSI cekStok(menuId, jumlah, resep, stok) -> boolean
    bahanResep <- resep[menuId]
    JIKA bahanResep tidak ada MAKA KEMBALIKAN salah          { menu tidak dikenal }
    UNTUK SETIAP takaran DALAM bahanResep
        sisa <- stok[takaran.bahan]  (0 jika tidak ada)
        JIKA sisa < takaran.jumlah x jumlah MAKA KEMBALIKAN salah
    AKHIR UNTUK
    KEMBALIKAN benar

FUNGSI validasiKeranjang(item, resep, stok) -> daftar menuId bermasalah
    sisa <- SALINAN stok                                     { stok asli tidak berubah }
    bermasalah <- daftar kosong
    UNTUK SETIAP it DALAM item
        JIKA cekStok(it.menuId, it.jumlah, resep, sisa) MAKA
            kurangi sisa sesuai resep dan jumlah it
        SELAIN ITU
            tambahkan it.menuId ke bermasalah
    AKHIR UNTUK
    KEMBALIKAN bermasalah

FUNGSI hitungTotal(item, daftarMenu) -> angka
    total <- 0
    UNTUK SETIAP it DALAM item
        menu <- cariMenu(it.menuId, daftarMenu)
        JIKA menu ada MAKA total <- total + menu.harga x it.jumlah
    KEMBALIKAN total

FUNGSI kurangiStok(item, resep, stok, batasMinimal) -> daftar bahan menipis
    menipis <- daftar kosong
    UNTUK SETIAP it DALAM item
        UNTUK SETIAP takaran DALAM resep[it.menuId]
            stok[takaran.bahan] <- MAKSIMUM(0, stok[takaran.bahan] - takaran.jumlah x it.jumlah)
            JIKA stok[takaran.bahan] <= batasMinimal[takaran.bahan] MAKA
                tambahkan takaran.bahan ke menipis (jika belum ada)
    KEMBALIKAN menipis
```

### Fungsi pesanan dan antrean

```
FUNGSI statusBerikutnya(status) -> status atau kosong
    urutan <- [baru, diproses, siap, selesai]
    JIKA status adalah yang terakhir MAKA KEMBALIKAN kosong
    KEMBALIKAN status setelahnya pada urutan

FUNGSI ubahStatus(pesanan, statusBaru) -> boolean
    JIKA statusBaru BUKAN statusBerikutnya(pesanan.status) MAKA KEMBALIKAN salah
    pesanan.status <- statusBaru
    KEMBALIKAN benar

FUNGSI estimasiTunggu(antrean, menitPerPesanan) -> menit
    aktif <- 0
    UNTUK SETIAP p DALAM antrean
        JIKA p.status adalah baru ATAU diproses MAKA aktif <- aktif + 1
    KEMBALIKAN aktif x menitPerPesanan
```

### Fungsi analisis akhir hari

```
FUNGSI hitungSaranBelanja(hari, riwayat, resep, stok, cadangan, digitBahan, kecualiTanggal)
    data <- saringRiwayat(riwayat, hari, kecualiTanggal)     { hari yang sama, tanpa hari ini }
    jumlahHari <- banyaknya tanggal berbeda pada data
    UNTUK SETIAP bahan DALAM stok
        totalPakai <- jumlah (takaran bahan x jumlah porsi) untuk semua baris pada data
        rata <- totalPakai / jumlahHari  (0 jika jumlahHari = 0)
        prediksi <- bulatKeAtas(rata x (1 + cadangan), digitBahan[bahan])
        saran <- MAKSIMUM(0, prediksi - stok[bahan])
        simpan (bahan, stok, prediksi, saran)
    KEMBALIKAN semua hasil

FUNGSI kategoriJam(rata, batasRamai, batasSepi) -> "ramai" | "sedang" | "sepi"
    JIKA rata >= batasRamai MAKA KEMBALIKAN "ramai"
    JIKA rata <= batasSepi  MAKA KEMBALIKAN "sepi"
    KEMBALIKAN "sedang"

FUNGSI hitungJamRamai(hari, riwayat, jamBuka, jamTutup, batasRamai, batasSepi, kecualiTanggal)
    data <- saringRiwayat(riwayat, hari, kecualiTanggal)
    jumlahHari <- banyaknya tanggal berbeda pada data
    UNTUK jam DARI jamBuka SAMPAI jamTutup
        jumlah <- banyak baris pada data dengan jam tersebut
        rata <- jumlah / jumlahHari  (0 jika jumlahHari = 0)
        simpan (jam, rata, kategoriJam(rata, batasRamai, batasSepi))
    KEMBALIKAN semua hasil

FUNGSI perluPromo(jumlahPesananJamIni, batasPromo) -> boolean
    KEMBALIKAN jumlahPesananJamIni < batasPromo
```

### Program utama (`src/main.ts`)

```
selesai <- salah
ULANGI SELAMA selesai = salah
    tampilkan menu utama
    pilihan <- bacaAngka(0 sampai 7)          { diulang sampai input valid }
    PILIH pilihan
        1: buat pesanan baru      2: lihat antrean
        3: proses pesanan dapur   4: lihat stok
        5: catat belanja          6: laporan akhir hari
        7: cek promo              0: selesai <- benar
```

## 3. Struktur data dan alasannya

| Data | Struktur | Alasan |
|---|---|---|
| Daftar menu | Array berisi object `{ id, nama, harga }` | Menu bersifat daftar berurutan yang ditampilkan dengan nomor, dan tiap menu punya beberapa atribut |
| Stok bahan | Object `{ nama bahan: jumlah }` | Dicari berdasarkan nama bahan, jadi object lebih cepat dan jelas daripada mencari di array |
| Resep | Object `{ id menu: [ {bahan, jumlah} ] }` | Dari id menu langsung dapat daftar bahannya |
| Keranjang dan item pesanan | Array berisi object `{ menuId, jumlah, catatan }` | Jumlah item tidak tetap dan perlu diulang satu per satu |
| Antrean dapur | Array berisi object Pesanan | Pesanan bertambah dan berkurang, urutan masuk dipertahankan |
| Riwayat penjualan | Array berisi object `{ tanggal, hari, jam, menuId, jumlah }` | Satu baris per penjualan memudahkan disaring per hari dan per jam |
| Urutan status | Array `["baru", "diproses", "siap", "selesai"]` | Status berikutnya cukup diambil dari posisi berikutnya, sehingga mudah dipastikan tidak ada loncat atau mundur |

## 4. Alasan desain yang penting

- **Logika dipisah dari tampilan.** `logika.ts` hanya menghitung, `main.ts` hanya mengurus keyboard dan layar. Dengan begitu fungsi bisa diuji tanpa mengetik di terminal.
- **Fungsi menerima data lewat parameter**, bukan membaca variabel global. Hasilnya bisa diprediksi dari input dan mudah dibuatkan test case.
- **`validasiKeranjang` memakai salinan stok** supaya pemeriksaan tidak mengubah stok asli, dan supaya dua menu yang memakai bahan sama (misalnya lalapan) dihitung bersama.
- **Data hari ini dikecualikan** dari rata-rata saran belanja dan jam ramai karena belum lengkap, sehingga hasilnya tidak miring.
- **Angka desimal dibulatkan** (`bulatkan`, `bulatAtas`) karena komputer menghitung `0.1 + 0.2` sebagai `0.30000000000000004`.
- **Stok dikurangi saat "diproses"**, bukan saat pesanan dibuat. Karena itu stok diperiksa lagi sebelum dimasak. Kelemahannya: dua pesanan bisa sama-sama lolos pemeriksaan awal untuk bahan terakhir, dan yang kedua baru ditolak saat dimasak.
