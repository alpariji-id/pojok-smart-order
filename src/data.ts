// data.ts
import type { Menu, Penjualan, Resep, Stok } from "./tipe";
import { formatTanggal, namaHari } from "./logika";

//Pengaturan
export const CADANGAN = 0.1; // tambahan 10% di atas prediksi pemakaian bahan
export const BATAS_RAMAI = 13; // rata-rata pesanan per jam: sama atau lebih = ramai
export const BATAS_SEPI = 3; // rata-rata pesanan per jam: sama atau kurang = sepi
export const BATAS_PROMO = 5; // pesanan pada jam ini di bawah angka ini = tawarkan promo
export const JAM_BUKA = 17;
export const JAM_TUTUP = 22;
export const MENIT_PER_PESANAN = 10; // perkiraan lama memasak satu pesanan

//Daftar menu (array berisi object)
export const daftarMenu: Menu[] = [
  { id: "ayam", nama: "Lalapan Ayam Goreng", harga: 18000 },
  { id: "lele", nama: "Lalapan Lele", harga: 15000 },
  { id: "ati", nama: "Lalapan Ati Ampela", harga: 14000 },
  { id: "esteh", nama: "Teh Manis", harga: 3000 },
  { id: "jeruk", nama: "Jeruk", harga: 4000, },
  { id: "mineral", nama: "Air Mineral", harga: 3000, },
];

//Resep: bahan yang dipakai untuk 1 porsi tiap menu 
export const resepMenu: Resep = {
  ayam: [
    { bahan: "ayam", jumlah: 1 },
    { bahan: "lalapan", jumlah: 0.05 },
  ],
  lele: [
    { bahan: "lele", jumlah: 1 },
    { bahan: "lalapan", jumlah: 0.05 },
  ],
  ati: [
    { bahan: "ati", jumlah: 1 },
    { bahan: "lalapan", jumlah: 0.05 },
  ],
  esteh: [
    { bahan: "teh", jumlah: 0.005 },
    { bahan: "gula", jumlah: 0.02 },
  ],
  jeruk: [
    { bahan: "jeruk", jumlah: 0.1 },
    { bahan: "gula", jumlah: 0.02 },
  ],
  mineral: [
    { bahan: "mineral", jumlah: 0.5 },
  ],
};

//Stok bahan saat program mulai
export function buatStokAwal(): Stok {
  return {
    ayam: 30, // potong
    lele: 12, // ekor
    ati: 13, // porsi 
    lalapan: 3, // kg
    teh: 0.5, // kg
    jeruk: 20, // buah
    gula: 1, // kg
  };
}

// Batas stok dianggap menipis 
export const batasMinimal: Stok = {
  ayam: 5,
  lele: 5,
  ati: 3,
  lalapan: 0.5,
  teh: 0.1,
  jeruk: 3,
  mineral: 3,
  gula: 0.2,
};

// Jumlah angka di belakang koma saat membulatkan saran belanja tiap bahan
export const digitBahan: Record<string, number> = {
  ayam: 0,
  lele: 0,
  ati: 0,
  lalapan: 1,
  teh: 2,
  jeruk: 1,
  mineral: 1,
  gula: 1,
};

// Jumlah pesanan tiap jam pada satu hari contoh (jam -> jumlah)
const pesananPerJam: Record<number, number> = {
  11: 11,
  12: 24,
  13: 20,
  15: 5,
  17: 12,
  18: 18,
  19: 22,
  20: 14,
};

// Membuat riwayat penjualan contoh untuk 4 minggu (28 hari) sebelum tanggal acuan.
export function buatRiwayatContoh(tanggalAcuan: Date): Penjualan[] {
  const hasil: Penjualan[] = [];

  for (let mundur = 1; mundur <= 28; mundur++) {
    const hari = new Date(tanggalAcuan);
    hari.setDate(hari.getDate() - mundur);

    for (const jamTeks in pesananPerJam) {
      const jam = Number(jamTeks);
      for (let n = 1; n <= pesananPerJam[jam]; n++) {
        // pola menu contoh: tiap kelipatan 3 lele, kelipatan 5 es teh, sisanya ayam
        let menuId = "ayam";
        if (n % 3 === 0) {
          menuId = "lele";
        } else if (n % 5 === 0) {
          menuId = "esteh";
        }
        hasil.push({
          tanggal: formatTanggal(hari),
          hari: namaHari(hari),
          jam: jam,
          menuId: menuId,
          jumlah: 1,
        });
      }
    }
  }
  return hasil;
}
