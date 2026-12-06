/**
 * Demo alur lengkap Pojok Smart Order.
 * Jalankan: npx tsx demo.ts
 * Semua menu, takaran, dan angka di sini hanya contoh.
 */
import { PojokSmartOrder, type Pesanan } from "./pojok-smart-order";

const app = new PojokSmartOrder(
  [
    { id: "ayam", nama: "Lalapan Ayam Goreng", harga: 18000, tersedia: true },
    { id: "lele", nama: "Lalapan Lele", harga: 15000, tersedia: true },
    { id: "esteh", nama: "Es Teh Manis", harga: 4000, tersedia: true },
  ],
  {
    ayam: [
      { bahanId: "ayam", jumlah: 1 },
      { bahanId: "lalapan", jumlah: 0.05 },
    ],
    lele: [
      { bahanId: "lele", jumlah: 1 },
      { bahanId: "lalapan", jumlah: 0.05 },
    ],
    esteh: [
      { bahanId: "teh", jumlah: 0.005 },
      { bahanId: "gula", jumlah: 0.02 },
    ],
  },
  {
    ayam: { jumlah: 20, batasMinimal: 5 },
    lele: { jumlah: 4, batasMinimal: 5 },
    lalapan: { jumlah: 2, batasMinimal: 0.5 },
    teh: { jumlah: 0.5, batasMinimal: 0.1 },
    gula: { jumlah: 1, batasMinimal: 0.2 },
  },
);

// Data riwayat contoh: 4 hari yang sama dengan "besok", pukul 12.00 dan 19.00
const sekarang = new Date();
const besok = new Date(sekarang);
besok.setDate(besok.getDate() + 1);

// jumlah pesanan per jam pada hari yang sama (jam -> jumlah)
const polaPesananPerJam: Record<number, number> = {
  11: 11, 12: 24, 13: 20, 15: 5, 17: 12, 18: 18, 19: 22, 20: 14,
};

const riwayatContoh: Pesanan[] = [];
for (let minggu = 1; minggu <= 4; minggu++) {
  for (const [jam, jumlah] of Object.entries(polaPesananPerJam)) {
    for (let n = 1; n <= jumlah; n++) {
      const waktu = new Date(besok);
      waktu.setDate(waktu.getDate() - 7 * minggu);
      waktu.setHours(Number(jam), n, 0, 0);
      riwayatContoh.push({
        id: `LAMA-${minggu}-${jam}-${n}`,
        meja: "1",
        item: [
          { menuId: "ayam", jumlah: 1 },
          { menuId: "esteh", jumlah: 1 },
        ],
        metodeBayar: "TUNAI",
        status: "selesai",
        waktuMasuk: waktu,
      });
    }
  }
}
app.muatRiwayat(riwayatContoh);

// 1. Pelanggan memilih menu, lalu sistem mengecek stok
const keranjang = [
  { menuId: "ayam", jumlah: 1 },
  { menuId: "lele", jumlah: 1, catatan: "Sambal dipisah" },
  { menuId: "esteh", jumlah: 2 },
];
console.log("Menu bermasalah:", app.validasiKeranjang(keranjang));
console.log(
  "Coba pesan 5 lele:",
  app.validasiKeranjang([{ menuId: "lele", jumlah: 5 }]),
);

// 2. Kirim pesanan (QRIS sudah dibayar), masuk antrean dapur
const pesanan = app.buatPesanan("4", keranjang, "QRIS", true);
console.log(`Pesanan ${pesanan.id} masuk. Estimasi tunggu:`, app.estimasiTunggu(), "menit");

// 3. Dapur memasak, menandai siap, lalu pesanan diantar
app.mulaiMasak(pesanan.id);
app.tandaiSiap(pesanan.id);
app.selesaikan(pesanan.id);

// 4. Akhir hari: saran belanja besok dan jam ramai
const hasil = app.olahAkhirHari(sekarang);
console.log("Saran belanja:");
console.table(hasil.saranBelanja);
console.log("Jam ramai dan sepi:");
console.table(hasil.jamRamaiSepi);

console.log("Promo perlu tampil:", app.promoPerluTampil(true));
