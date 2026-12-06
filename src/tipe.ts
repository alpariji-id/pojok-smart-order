// tipe.ts
// Kumpulan tipe data (bentuk data) yang dipakai di seluruh program.

export interface Menu {
  id: string;
  nama: string;
  harga: number;
}

// Kebutuhan bahan untuk 1 porsi menu, contoh: { bahan: "ayam", jumlah: 1 }
export interface Takaran {
  bahan: string;
  jumlah: number;
}

export interface ItemPesanan {
  menuId: string;
  jumlah: number;
  catatan: string;
}

export type StatusPesanan = "baru" | "diproses" | "siap" | "selesai";
export type MetodeBayar = "QRIS" | "TUNAI";
export type KategoriJam = "ramai" | "sedang" | "sepi";

export interface Pesanan {
  id: number;
  meja: string;
  item: ItemPesanan[];
  metodeBayar: MetodeBayar;
  status: StatusPesanan;
  jamMasuk: number; // jam (0-23) saat pesanan dibuat
}

// Satu baris riwayat penjualan: satu menu yang terjual pada tanggal dan jam tertentu
export interface Penjualan {
  tanggal: string; // format "2026-11-24"
  hari: string; // "Senin" sampai "Minggu"
  jam: number;
  menuId: string;
  jumlah: number;
}

// Stok: nama bahan -> jumlah tersisa, contoh: { ayam: 30, lele: 12 }
export type Stok = Record<string, number>;

// Resep: id menu -> daftar bahan yang dibutuhkan
export type Resep = Record<string, Takaran[]>;

export interface SaranBelanja {
  bahan: string;
  stokSekarang: number;
  prediksiPakai: number;
  saran: number;
}

export interface InfoJam {
  jam: number;
  rataPesanan: number;
  kategori: KategoriJam;
}
