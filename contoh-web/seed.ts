//Data Website Pojok Smart Order
import { PojokSmartOrder, type Pesanan } from "./pojok-smart-order";

// jumlah pesanan per jam pada hari yang sama (jam -> jumlah), hanya contoh
const POLA_PESANAN_PER_JAM: Record<number, number> = {
  11: 11, 12: 24, 13: 20, 15: 5, 17: 12, 18: 18, 19: 22, 20: 14,
};

/** Riwayat 4 minggu terakhir pada hari yang sama dengan besok, supaya prediksi punya bahan. */
function buatRiwayatContoh(): Pesanan[] {
  const besok = new Date();
  besok.setDate(besok.getDate() + 1);

  const hasil: Pesanan[] = [];
  for (let minggu = 1; minggu <= 4; minggu++) {
    for (const [jam, jumlah] of Object.entries(POLA_PESANAN_PER_JAM)) {
      for (let n = 1; n <= jumlah; n++) {
        const waktu = new Date(besok);
        waktu.setDate(waktu.getDate() - 7 * minggu);
        waktu.setHours(Number(jam), n, 0, 0);
        hasil.push({
          id: `LAMA-${minggu}-${jam}-${n}`,
          meja: "1",
          item: [
            { menuId: n % 3 === 0 ? "lele" : n % 10 === 0 ? "ati" : "ayam", jumlah: 1 },
            { menuId: "teh", jumlah: 1 },
          ],
          metodeBayar: n % 2 === 0 ? "QRIS" : "TUNAI",
          status: "selesai",
          waktuMasuk: waktu,
        });
      }
    }
  }
  return hasil;
}

export function buatAplikasi(): PojokSmartOrder {
  const app = new PojokSmartOrder(
    [
      { id: "ayam", nama: "Lalapan Ayam Goreng", harga: 18000, tersedia: true },
      { id: "lele", nama: "Lalapan Lele", harga: 15000, tersedia: true },
      { id: "ati", nama: "Lalapan Ati Ampela", harga: 14000, tersedia: true },
      { id: "teh", nama: "Teh Manis", harga: 3000, tersedia: true },
      { id: "jeruk", nama: "Jeruk", harga: 4000, tersedia: true },
      { id: "mineral", nama: "Air Mineral", harga: 3000, tersedia: true },
    ],
    {
      ayam: [{ bahanId: "ayam", jumlah: 1 }, { bahanId: "lalapan", jumlah: 0.05 }],
      lele: [{ bahanId: "lele", jumlah: 1 }, { bahanId: "lalapan", jumlah: 0.05 }],
      ati: [{ bahanId: "ati", jumlah: 1 }, { bahanId: "lalapan", jumlah: 0.05 }],
      teh: [{ bahanId: "teh", jumlah: 0.005 }, { bahanId: "gula", jumlah: 0.02 }],
      jeruk: [{ bahanId: "jeruk", jumlah: 1 }, { bahanId: "gula", jumlah: 0.02 }],
      mineral: [{ bahanId: "air", jumlah: 15 }, { bahanId: "air", jumlah: 0.03 }],
    },
    {
      ayam: { jumlah: 30, batasMinimal: 5 },
      lele: { jumlah: 12, batasMinimal: 5 },
      ati: { jumlah: 8, batasMinimal: 3 }, // sengaja habis, untuk contoh menu "Habis"
      lalapan: { jumlah: 3, batasMinimal: 0.5 },
      teh: { jumlah: 0.5, batasMinimal: 0.1 },
      gula: { jumlah: 1, batasMinimal: 0.2 },
      jeruk: { jumlah: 20, batasMinimal: 3 },   // ← contoh bahan baru
      mineral: { jumlah: 15, batasMinimal: 3 },
    },
  );
  app.muatRiwayat(buatRiwayatContoh());
  return app;
}
