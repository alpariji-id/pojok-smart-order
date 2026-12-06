// uji.ts
// Pengujian fungsi-fungsi di logika.ts dengan beberapa test case:
// kondisi normal, kondisi batas, data tidak ditemukan, input tidak valid, dan data duplikat.
//
// Jalankan: npm run uji
// Tabel markdown untuk laporan: npx tsx src/uji.ts --md

import type { Penjualan, Pesanan, Resep, Stok } from "./tipe";
import { batasMinimal, buatRiwayatContoh, buatStokAwal, daftarMenu, resepMenu } from "./data";
import {
  bulatAtas,
  bulatkan,
  buatPesanan,
  cariMenu,
  catatPenjualan,
  cekStok,
  estimasiTunggu,
  formatRupiah,
  formatTanggal,
  hitungJamRamai,
  hitungSaranBelanja,
  hitungTanggalUnik,
  hitungTotal,
  kategoriJam,
  kurangiStok,
  namaHari,
  parseAngka,
  perluPromo,
  saringRiwayat,
  statusBerikutnya,
  tambahStok,
  ubahStatus,
  validasiKeranjang,
} from "./logika";

interface KasusUji {
  id: string;
  jenis: string;
  skenario: string;
  harapan: unknown;
  hasil: () => unknown;
}

// ----- Data bantu untuk pengujian -----
// Pesanan contoh berstatus "baru"
function buatPesananUji(): Pesanan {
  return buatPesanan(1, "4", [{ menuId: "ayam", jumlah: 1, catatan: "" }], "TUNAI", 12);
}

function buatBaris(tanggal: string, hari: string, jam: number, jumlahBaris: number): Penjualan[] {
  const baris: Penjualan[] = [];
  for (let i = 0; i < jumlahBaris; i++) {
    baris.push({ tanggal, hari, jam, menuId: "ayam", jumlah: 1 });
  }
  return baris;
}

// Riwayat kecil yang hasilnya mudah dihitung dengan tangan:
// Selasa 17 Nov: ayam 2 porsi, Selasa 24 Nov: ayam 4 porsi, Rabu 18 Nov: ayam 100 porsi (harus diabaikan untuk Selasa)
const riwayatKecil: Penjualan[] = [
  { tanggal: "2026-11-17", hari: "Selasa", jam: 12, menuId: "ayam", jumlah: 2 },
  { tanggal: "2026-11-24", hari: "Selasa", jam: 12, menuId: "ayam", jumlah: 4 },
  { tanggal: "2026-11-18", hari: "Rabu", jam: 12, menuId: "ayam", jumlah: 100 },
];
const resepKecil: Resep = {
  ayam: [
    { bahan: "ayam", jumlah: 1 },
    { bahan: "lalapan", jumlah: 0.05 },
  ],
};
const digitKecil = { ayam: 0, lalapan: 1 };
const stokKecil = (): Stok => ({ ayam: 1, lalapan: 0.1 });

// =====================================================================
// Daftar test case
// =====================================================================
const semuaKasus: KasusUji[] = [
  // ---------- Kondisi normal ----------
  {
    id: "T01", jenis: "Normal",
    skenario: "Stok cukup untuk 1 porsi Lalapan Ayam Goreng",
    harapan: true,
    hasil: () => cekStok("ayam", 1, resepMenu, buatStokAwal()),
  },
  {
    id: "T02", jenis: "Normal",
    skenario: "Total harga: 1 ayam (18.000) + 1 lele (15.000) + 2 es teh (8.000)",
    harapan: 41000,
    hasil: () =>
      hitungTotal(
        [
          { menuId: "ayam", jumlah: 1, catatan: "" },
          { menuId: "lele", jumlah: 1, catatan: "" },
          { menuId: "esteh", jumlah: 2, catatan: "" },
        ],
        daftarMenu,
      ),
  },
  {
    id: "T03", jenis: "Normal",
    skenario: "Status pesanan baru -> diproses (urutan benar)",
    harapan: [true, "diproses"],
    hasil: () => {
      const p = buatPesananUji();
      return [ubahStatus(p, "diproses"), p.status];
    },
  },
  {
    id: "T04", jenis: "Normal",
    skenario: "Estimasi tunggu: 3 pesanan (baru, diproses, siap) x 10 menit, yang siap tidak dihitung",
    harapan: 20,
    hasil: () => {
      const a = buatPesananUji();
      const b = buatPesananUji();
      b.status = "diproses";
      const c = buatPesananUji();
      c.status = "siap";
      return estimasiTunggu([a, b, c], 10);
    },
  },
  {
    id: "T05", jenis: "Normal",
    skenario: "Saran belanja Selasa: rata-rata (2+4)/2 = 3 ayam + cadangan 10% dibulatkan ke atas = 4; stok 1 -> saran 3",
    harapan: [
      { bahan: "ayam", stokSekarang: 1, prediksiPakai: 4, saran: 3 },
      { bahan: "lalapan", stokSekarang: 0.1, prediksiPakai: 0.2, saran: 0.1 },
    ],
    hasil: () => hitungSaranBelanja("Selasa", riwayatKecil, resepKecil, stokKecil(), 0.1, digitKecil, "2026-12-01"),
  },
  {
    id: "T06", jenis: "Normal",
    skenario: "Jam ramai: jam 12 rata-rata 20 (ramai), jam 13 rata-rata 5 (sepi), jam 14 rata-rata 10 (sedang)",
    harapan: [
      { jam: 12, rataPesanan: 20, kategori: "ramai" },
      { jam: 13, rataPesanan: 5, kategori: "sepi" },
      { jam: 14, rataPesanan: 10, kategori: "sedang" },
    ],
    hasil: () => {
      const data: Penjualan[] = [];
      for (const tanggal of ["2026-11-17", "2026-11-24"]) {
        data.push(...buatBaris(tanggal, "Selasa", 12, 20));
        data.push(...buatBaris(tanggal, "Selasa", 13, 5));
        data.push(...buatBaris(tanggal, "Selasa", 14, 10));
      }
      return hitungJamRamai("Selasa", data, 12, 14, 18, 6, "2026-12-01");
    },
  },
  {
    id: "T07", jenis: "Normal",
    skenario: "Pesanan 2 item dijadikan 2 baris riwayat penjualan",
    harapan: [
      { tanggal: "2026-12-01", hari: "Selasa", jam: 12, menuId: "ayam", jumlah: 2 },
      { tanggal: "2026-12-01", hari: "Selasa", jam: 12, menuId: "esteh", jumlah: 1 },
    ],
    hasil: () => {
      const p = buatPesanan(1, "4", [
        { menuId: "ayam", jumlah: 2, catatan: "" },
        { menuId: "esteh", jumlah: 1, catatan: "" },
      ], "QRIS", 12);
      return catatPenjualan(p, "2026-12-01", "Selasa");
    },
  },
  {
    id: "T08", jenis: "Normal",
    skenario: "Stok berkurang sesuai resep; lele 6 -> 5 mencapai batas minimal sehingga menipis",
    harapan: { menipis: ["lele"], stok: { lele: 5, lalapan: 2.95 } },
    hasil: () => {
      const stok: Stok = { lele: 6, lalapan: 3 };
      const menipis = kurangiStok([{ menuId: "lele", jumlah: 1, catatan: "" }], resepMenu, stok, { lele: 5, lalapan: 0.5 });
      return { menipis, stok };
    },
  },
  {
    id: "T09", jenis: "Normal",
    skenario: "Catat belanja: stok ayam 30 ditambah 10",
    harapan: [true, 40],
    hasil: () => {
      const stok: Stok = { ayam: 30 };
      return [tambahStok("ayam", 10, stok), stok.ayam];
    },
  },

  // ---------- Kondisi batas ----------
  {
    id: "T10", jenis: "Batas",
    skenario: "Stok lele 12: pesan 12 porsi (pas habis) boleh, pesan 13 porsi ditolak",
    harapan: [true, false],
    hasil: () => [cekStok("lele", 12, resepMenu, buatStokAwal()), cekStok("lele", 13, resepMenu, buatStokAwal())],
  },
  {
    id: "T11", jenis: "Batas",
    skenario: "Kategori jam di batas: 18 ramai, 17.9 sedang, 6 sepi, 6.1 sedang",
    harapan: ["ramai", "sedang", "sepi", "sedang"],
    hasil: () => [kategoriJam(18, 18, 6), kategoriJam(17.9, 18, 6), kategoriJam(6, 18, 6), kategoriJam(6.1, 18, 6)],
  },
  {
    id: "T12", jenis: "Batas",
    skenario: "Promo: 4 pesanan (di bawah 5) perlu promo, 5 pesanan tidak, 0 pesanan perlu",
    harapan: [true, false, true],
    hasil: () => [perluPromo(4, 5), perluPromo(5, 5), perluPromo(0, 5)],
  },
  {
    id: "T13", jenis: "Batas",
    skenario: "Stok tidak boleh negatif: ayam 1, dikurangi pesanan 3 porsi -> 0",
    harapan: 0,
    hasil: () => {
      const stok: Stok = { ayam: 1, lalapan: 3 };
      kurangiStok([{ menuId: "ayam", jumlah: 3, catatan: "" }], resepMenu, stok, { ayam: 5 });
      return stok.ayam;
    },
  },
  {
    id: "T14", jenis: "Batas",
    skenario: "Pembulatan desimal: 0.1+0.2 -> 0.3, naik ke atas 0.165 (1 desimal) -> 0.2, bilangan bulat 3 tetap 3",
    harapan: [0.3, 0.2, 3],
    hasil: () => [bulatkan(0.1 + 0.2, 3), bulatAtas(0.165, 1), bulatAtas(3, 0)],
  },

  // ---------- Data tidak ditemukan ----------
  {
    id: "T15", jenis: "Tidak ditemukan",
    skenario: "Menu tidak dikenal: stok dianggap tidak cukup, dan pencarian menu tidak menemukan apa-apa",
    harapan: [false, true],
    hasil: () => [cekStok("sate", 1, resepMenu, buatStokAwal()), cariMenu("sate", daftarMenu) === undefined],
  },
  {
    id: "T16", jenis: "Tidak ditemukan",
    skenario: "Bahan habis (ati ampela stok 0) tidak bisa dipesan",
    harapan: false,
    hasil: () => cekStok("ati", 1, resepMenu, buatStokAwal()),
  },
  {
    id: "T17", jenis: "Tidak ditemukan",
    skenario: "Menu tidak dikenal di keranjang diabaikan saat menghitung total; keranjang kosong = 0",
    harapan: [18000, 0],
    hasil: () => [
      hitungTotal(
        [
          { menuId: "sate", jumlah: 2, catatan: "" },
          { menuId: "ayam", jumlah: 1, catatan: "" },
        ],
        daftarMenu,
      ),
      hitungTotal([], daftarMenu),
    ],
  },
  {
    id: "T18", jenis: "Tidak ditemukan",
    skenario: "Saran belanja untuk hari tanpa riwayat (Kamis): prediksi 0 dan saran 0",
    harapan: [
      { bahan: "ayam", stokSekarang: 1, prediksiPakai: 0, saran: 0 },
      { bahan: "lalapan", stokSekarang: 0.1, prediksiPakai: 0, saran: 0 },
    ],
    hasil: () => hitungSaranBelanja("Kamis", riwayatKecil, resepKecil, stokKecil(), 0.1, digitKecil, "2026-12-01"),
  },
  {
    id: "T19", jenis: "Tidak ditemukan",
    skenario: "Riwayat kosong: semua jam rata-rata 0 dan berkategori sepi",
    harapan: [
      { jam: 10, rataPesanan: 0, kategori: "sepi" },
      { jam: 11, rataPesanan: 0, kategori: "sepi" },
    ],
    hasil: () => hitungJamRamai("Selasa", [], 10, 11, 18, 6, "2026-12-01"),
  },
  {
    id: "T20", jenis: "Tidak ditemukan",
    skenario: "Catat belanja gagal: bahan tidak dikenal, jumlah 0, dan jumlah negatif",
    harapan: [false, false, false],
    hasil: () => {
      const stok: Stok = { ayam: 30 };
      return [tambahStok("sate", 5, stok), tambahStok("ayam", 0, stok), tambahStok("ayam", -2, stok)];
    },
  },

  // ---------- Input tidak valid ----------
  {
    id: "T21", jenis: "Input tidak valid",
    skenario: "Input kosong, huruf, 0 (min 1), 21 (maks 20), desimal untuk angka bulat, dan negatif semuanya ditolak",
    harapan: [null, null, null, null, null, null],
    hasil: () => [
      parseAngka("", 1, 20, true),
      parseAngka("abc", 1, 20, true),
      parseAngka("0", 1, 20, true),
      parseAngka("21", 1, 20, true),
      parseAngka("2.5", 1, 20, true),
      parseAngka("-3", 1, 20, true),
    ],
  },
  {
    id: "T22", jenis: "Input valid",
    skenario: "Input valid diterima: '5', ' 7 ' (ada spasi), dan '2,5' (koma desimal)",
    harapan: [5, 7, 2.5],
    hasil: () => [parseAngka("5", 1, 20, true), parseAngka(" 7 ", 1, 20, true), parseAngka("2,5", 0, 10, false)],
  },
  {
    id: "T23", jenis: "Input tidak valid",
    skenario: "Status tidak boleh loncat (baru -> siap) dan tidak boleh mundur (siap -> diproses)",
    harapan: [false, "baru", false, "siap"],
    hasil: () => {
      const a = buatPesananUji();
      const hasilLoncat = ubahStatus(a, "siap");
      const b = buatPesananUji();
      b.status = "siap";
      const hasilMundur = ubahStatus(b, "diproses");
      return [hasilLoncat, a.status, hasilMundur, b.status];
    },
  },

  // ---------- Data duplikat ----------
  {
    id: "T24", jenis: "Duplikat",
    skenario: "Menu yang sama dipesan dua kali di keranjang dengan stok ayam 1: item kedua ditolak",
    harapan: ["ayam"],
    hasil: () =>
      validasiKeranjang(
        [
          { menuId: "ayam", jumlah: 1, catatan: "" },
          { menuId: "ayam", jumlah: 1, catatan: "" },
        ],
        resepMenu,
        { ayam: 1, lalapan: 3 },
      ),
  },
  {
    id: "T25", jenis: "Duplikat",
    skenario: "Dua menu memakai lalapan yang sama (stok 0.1): ayam, lele, lalu ayam lagi -> hanya ayam ketiga ditolak",
    harapan: ["ayam"],
    hasil: () =>
      validasiKeranjang(
        [
          { menuId: "ayam", jumlah: 1, catatan: "" },
          { menuId: "lele", jumlah: 1, catatan: "" },
          { menuId: "ayam", jumlah: 1, catatan: "" },
        ],
        resepMenu,
        { ayam: 5, lele: 5, lalapan: 0.1 },
      ),
  },
  {
    id: "T26", jenis: "Duplikat",
    skenario: "Tombol 'proses' ditekan dua kali: pertama sah, kedua ditolak karena status sudah diproses",
    harapan: [true, false, "diproses"],
    hasil: () => {
      const p = buatPesananUji();
      return [ubahStatus(p, "diproses"), ubahStatus(p, "diproses"), p.status];
    },
  },
  {
    id: "T27", jenis: "Duplikat",
    skenario: "Data hari ini ikut ada di riwayat tetapi dikecualikan: prediksi ayam tetap 4 (bukan terpengaruh 100 porsi hari ini)",
    harapan: 4,
    hasil: () => {
      const dataTambahan: Penjualan[] = [
        ...riwayatKecil,
        { tanggal: "2026-12-01", hari: "Selasa", jam: 12, menuId: "ayam", jumlah: 100 },
      ];
      return hitungSaranBelanja("Selasa", dataTambahan, resepKecil, stokKecil(), 0.1, digitKecil, "2026-12-01")[0].prediksiPakai;
    },
  },

  // ---------- Lain-lain ----------
  {
    id: "T28", jenis: "Normal",
    skenario: "Stok sudah banyak (50) sehingga saran belanja 0 walau prediksi 4",
    harapan: 0,
    hasil: () => hitungSaranBelanja("Selasa", riwayatKecil, resepKecil, { ayam: 50, lalapan: 5 }, 0.1, digitKecil, "2026-12-01")[0].saran,
  },
  {
    id: "T29", jenis: "Normal",
    skenario: "Status berikutnya: selesai tidak punya status lanjutan (null)",
    harapan: ["diproses", null],
    hasil: () => [statusBerikutnya("baru"), statusBerikutnya("selesai")],
  },
  {
    id: "T30", jenis: "Normal",
    skenario: "Format tanggal, nama hari (24 November 2026 = Selasa), dan format rupiah",
    harapan: ["2026-11-24", "Selasa", "Rp 41.000"],
    hasil: () => [formatTanggal(new Date(2026, 10, 24)), namaHari(new Date(2026, 10, 24)), formatRupiah(41000)],
  },
  {
    id: "T31", jenis: "Normal",
    skenario: "Riwayat contoh 28 hari: 3528 baris, dan tiap nama hari punya 4 tanggal",
    harapan: [3528, 4],
    hasil: () => {
      const data = buatRiwayatContoh(new Date(2026, 11, 1));
      return [data.length, hitungTanggalUnik(saringRiwayat(data, "Selasa", ""))];
    },
  },
];

// =====================================================================
// Menjalankan pengujian
// =====================================================================
function jalankanSemua(): void {
  const modeMarkdown = process.argv.includes("--md");
  let lulus = 0;
  let gagal = 0;

  if (modeMarkdown) {
    console.log("| ID | Jenis | Skenario | Hasil diharapkan | Hasil sebenarnya | Status |");
    console.log("|---|---|---|---|---|---|");
  } else {
    console.log("PENGUJIAN POJOK SMART ORDER\n");
  }

  for (const kasus of semuaKasus) {
    const nyata = kasus.hasil();
    const sama = JSON.stringify(nyata) === JSON.stringify(kasus.harapan);
    if (sama) {
      lulus++;
    } else {
      gagal++;
    }

    if (modeMarkdown) {
      const harapanTeks = "`" + JSON.stringify(kasus.harapan) + "`";
      const nyataTeks = "`" + JSON.stringify(nyata) + "`";
      console.log(`| ${kasus.id} | ${kasus.jenis} | ${kasus.skenario} | ${harapanTeks} | ${nyataTeks} | ${sama ? "LULUS" : "GAGAL"} |`);
    } else {
      console.log(`${sama ? "LULUS" : "GAGAL"}  ${kasus.id} [${kasus.jenis}] ${kasus.skenario}`);
      if (!sama) {
        console.log(`        diharapkan: ${JSON.stringify(kasus.harapan)}`);
        console.log(`        sebenarnya: ${JSON.stringify(nyata)}`);
      }
    }
  }

  if (!modeMarkdown) {
    console.log(`\nRingkasan: ${lulus} lulus, ${gagal} gagal, dari ${semuaKasus.length} test case.`);
  }
  process.exitCode = gagal > 0 ? 1 : 0;
}

jalankanSemua();
