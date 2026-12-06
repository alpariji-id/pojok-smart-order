/**
 * Pojok Smart Order: logika inti (TypeScript)
 * Lalapan Pojok TMP
 *
 * Mengikuti flowchart: pemesanan -> dapur -> pengolahan akhir hari.
 * Tanpa dependensi luar. Penyimpanan masih in-memory; saat dipasang ke
 * aplikasi, ganti Map dan array di bawah dengan database (misalnya Supabase).
 */

// ---------------------------------------------------------------------------
// Konstanta (nilai awal, sesuaikan dengan data asli warung)
// ---------------------------------------------------------------------------
const CADANGAN = 0.1; // cadangan 10 persen dari prediksi pemakaian
const MINGGU_RIWAYAT = 4; // pakai 4 hari yang sama dalam 4 minggu terakhir
const BATAS_RAMAI = 18; // pesanan per jam, dari rata-rata
const BATAS_SEPI = 6;
const JAM_BUKA = 10;
const JAM_TUTUP = 21;
const BATAS_PROMO_PER_JAM = 5;
const MENIT_JENDELA_PROMO = 30;

// ---------------------------------------------------------------------------
// Tipe data
// ---------------------------------------------------------------------------
export type StatusPesanan = "baru" | "diproses" | "siap" | "selesai";
export type MetodeBayar = "QRIS" | "TUNAI";
export type KategoriJam = "ramai" | "sedang" | "sepi";

export interface Menu {
  id: string;
  nama: string;
  harga: number;
  tersedia: boolean;
}

export interface Bahan {
  jumlah: number;
  batasMinimal: number;
}

export interface Takaran {
  bahanId: string;
  jumlah: number; // per porsi
}

export interface ItemPesanan {
  menuId: string;
  jumlah: number;
  catatan?: string;
}

export interface Pesanan {
  id: string;
  meja: string;
  item: ItemPesanan[];
  metodeBayar: MetodeBayar;
  status: StatusPesanan;
  waktuMasuk: Date;
  waktuMulaiMasak?: Date;
  waktuSiap?: Date;
}

export interface SaranBelanja {
  bahanId: string;
  stokSekarang: number;
  prediksiPakai: number;
  saranBelanja: number;
}

export interface RataJam {
  jam: number;
  rataPesanan: number;
  kategori: KategoriJam;
}

export interface HasilAkhirHari {
  saranBelanja: SaranBelanja[];
  jamRamaiSepi: RataJam[];
}

export type StatusStok = "aman" | "menipis" | "habis";

export interface InfoStok {
  bahanId: string;
  jumlah: number;
  batasMinimal: number;
  status: StatusStok;
}

export interface RingkasanHari {
  jumlahPesanan: number;
  pendapatan: number;
  perMetode: Record<MetodeBayar, number>;
  menuTerlaris: { nama: string; jumlah: number } | null;
  rataTungguMenit: number | null;
}

/** Pintu keluar notifikasi. Sambungkan ke push notification atau WhatsApp. */
export interface Notifier {
  stokMenipis(bahanId: string, sisa: number): void;
  pesananSiap(pesanan: Pesanan): void;
}

export const notifierKonsol: Notifier = {
  stokMenipis: (bahanId, sisa) =>
    console.log(`[PERINGATAN] Stok ${bahanId} menipis, sisa ${sisa}`),
  pesananSiap: (pesanan) =>
    console.log(`[NOTIFIKASI] Pesanan ${pesanan.id} (meja ${pesanan.meja}) siap`),
};

// ---------------------------------------------------------------------------
// Fungsi bantu tanggal
// ---------------------------------------------------------------------------
function kunciTanggal(d: Date): string {
  const bulan = String(d.getMonth() + 1).padStart(2, "0");
  const hari = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${bulan}-${hari}`;
}

/** Hindari hasil seperti 0.1000000000000009 pada bahan berpecahan (kg, liter). */
function bulatkan(angka: number, digit = 3): number {
  const faktor = 10 ** digit;
  return Math.round(angka * faktor) / faktor;
}

function geserHari(d: Date, jumlahHari: number): Date {
  const hasil = new Date(d);
  hasil.setDate(hasil.getDate() + jumlahHari);
  return hasil;
}

/** Tanggal-tanggal dengan nama hari yang sama sebelum target. */
function hariSamaSebelumnya(target: Date, jumlah: number): string[] {
  return Array.from({ length: jumlah }, (_, i) =>
    kunciTanggal(geserHari(target, -7 * (i + 1))),
  );
}

// ---------------------------------------------------------------------------
// Layanan utama
// ---------------------------------------------------------------------------
export class PojokSmartOrder {
  private menu: Map<string, Menu>;
  private resep: Map<string, Takaran[]>;
  private stok: Map<string, Bahan>;
  private notifier: Notifier;

  private pesananAktif = new Map<string, Pesanan>();
  private riwayat: Pesanan[] = []; // pesanan berstatus "selesai"
  private urutan = 0;

  constructor(
    menu: Menu[],
    resep: Record<string, Takaran[]>,
    stok: Record<string, Bahan>,
    notifier: Notifier = notifierKonsol,
  ) {
    this.menu = new Map(menu.map((m) => [m.id, { ...m }]));
    this.resep = new Map(Object.entries(resep));
    this.stok = new Map(
      Object.entries(stok).map(([id, b]) => [id, { ...b }]),
    );
    this.notifier = notifier;
    this.segarkanKetersediaan();
  }

  // ------------------------- Modul 1: pemesanan -----------------------------

  /** Menu yang tampil di halaman pelanggan. */
  daftarMenu(): Menu[] {
    return [...this.menu.values()];
  }

  /** Cek satu menu. Setara FUNGSI CekStok pada pseudocode. */
  cekStok(menuId: string, jumlah = 1): boolean {
    const resepMenu = this.resep.get(menuId);
    if (!resepMenu || resepMenu.length === 0) return false;
    return resepMenu.every(
      (t) => (this.stok.get(t.bahanId)?.jumlah ?? 0) >= t.jumlah * jumlah,
    );
  }

  /**
   * Cek seluruh keranjang sekaligus. Kebutuhan bahan dijumlahkan lintas item,
   * jadi dua menu yang memakai bahan sama tidak bisa sama-sama "mengambil"
   * bahan terakhir. Mengembalikan daftar menuId yang bermasalah.
   */
  validasiKeranjang(item: ItemPesanan[]): string[] {
    const sisa = new Map<string, number>();
    for (const [id, b] of this.stok) sisa.set(id, b.jumlah);

    const bermasalah: string[] = [];
    for (const it of item) {
      const resepMenu = this.resep.get(it.menuId) ?? [];
      const cukup =
        this.menu.get(it.menuId)?.tersedia === true &&
        resepMenu.length > 0 &&
        resepMenu.every(
          (t) => (sisa.get(t.bahanId) ?? 0) >= t.jumlah * it.jumlah,
        );

      if (!cukup) {
        bermasalah.push(it.menuId);
        continue;
      }
      for (const t of resepMenu) {
        sisa.set(t.bahanId, (sisa.get(t.bahanId) ?? 0) - t.jumlah * it.jumlah);
      }
    }
    return bermasalah;
  }

  /** Pelanggan menekan "Kirim pesanan". Pesanan masuk ke layar dapur. */
  buatPesanan(
    meja: string,
    item: ItemPesanan[],
    metodeBayar: MetodeBayar,
    pembayaranTerkonfirmasi = false,
    waktu: Date = new Date(),
  ): Pesanan {
    if (item.length === 0) throw new Error("Keranjang masih kosong");

    const bermasalah = this.validasiKeranjang(item);
    if (bermasalah.length > 0) {
      throw new Error(`Menu tidak tersedia: ${bermasalah.join(", ")}`);
    }
    if (metodeBayar === "QRIS" && !pembayaranTerkonfirmasi) {
      throw new Error("Pembayaran QRIS belum dikonfirmasi");
    }

    this.urutan += 1;
    const pesanan: Pesanan = {
      id: `A-${String(this.urutan).padStart(3, "0")}`,
      meja,
      item,
      metodeBayar,
      status: "baru",
      waktuMasuk: waktu,
    };
    this.pesananAktif.set(pesanan.id, pesanan);
    return pesanan;
  }

  /** Rata-rata lama memasak (menit) dari riwayat; pakai nilai awal bila belum ada data. */
  rataMasakMenit(menitDefault = 10): number {
    const durasi = this.riwayat
      .filter((p) => p.waktuMulaiMasak && p.waktuSiap)
      .map(
        (p) => (p.waktuSiap!.getTime() - p.waktuMulaiMasak!.getTime()) / 60000,
      );
    return durasi.length
      ? durasi.reduce((a, b) => a + b, 0) / durasi.length
      : menitDefault;
  }

  /** Estimasi tunggu (menit) untuk pesanan yang baru masuk. */
  estimasiTunggu(menitDefault = 10): number {
    const antrean = [...this.pesananAktif.values()].filter(
      (p) => p.status === "baru" || p.status === "diproses",
    ).length;

    return Math.ceil(antrean * this.rataMasakMenit(menitDefault));
  }

  // --------------------------- Modul 2: dapur -------------------------------

  /** Isi kolom di layar dapur, urut dari yang paling lama menunggu. */
  daftarPesanan(status: StatusPesanan): Pesanan[] {
    return [...this.pesananAktif.values()]
      .filter((p) => p.status === status)
      .sort((a, b) => a.waktuMasuk.getTime() - b.waktuMasuk.getTime());
  }

  mulaiMasak(id: string, waktu: Date = new Date()): Pesanan {
    const pesanan = this.ambil(id);
    this.pastikanStatus(pesanan, "baru");
    pesanan.status = "diproses";
    pesanan.waktuMulaiMasak = waktu;
    this.kurangiStok(pesanan);
    return pesanan;
  }

  tandaiSiap(id: string, waktu: Date = new Date()): Pesanan {
    const pesanan = this.ambil(id);
    this.pastikanStatus(pesanan, "diproses");
    pesanan.status = "siap";
    pesanan.waktuSiap = waktu;
    this.notifier.pesananSiap(pesanan);
    return pesanan;
  }

  selesaikan(id: string): Pesanan {
    const pesanan = this.ambil(id);
    this.pastikanStatus(pesanan, "siap");
    pesanan.status = "selesai";
    this.pesananAktif.delete(id);
    this.riwayat.push(pesanan);
    return pesanan;
  }

  /** Pemilik mencatat belanja bahan. */
  tambahStok(bahanId: string, jumlah: number): void {
    const bahan = this.stok.get(bahanId);
    if (!bahan) throw new Error(`Bahan ${bahanId} tidak dikenal`);
    bahan.jumlah = bulatkan(bahan.jumlah + jumlah);
    this.segarkanKetersediaan();
  }

  private kurangiStok(pesanan: Pesanan): void {
    for (const it of pesanan.item) {
      for (const t of this.resep.get(it.menuId) ?? []) {
        const bahan = this.stok.get(t.bahanId);
        if (!bahan) continue;

        bahan.jumlah = bulatkan(
          Math.max(0, bahan.jumlah - t.jumlah * it.jumlah),
        );
        if (bahan.jumlah <= bahan.batasMinimal) {
          this.notifier.stokMenipis(t.bahanId, bahan.jumlah);
        }
      }
    }
    this.segarkanKetersediaan(); // menu yang bahannya habis otomatis ditutup
  }

  private segarkanKetersediaan(): void {
    for (const m of this.menu.values()) m.tersedia = this.cekStok(m.id, 1);
  }

  private ambil(id: string): Pesanan {
    const pesanan = this.pesananAktif.get(id);
    if (!pesanan) throw new Error(`Pesanan ${id} tidak ditemukan`);
    return pesanan;
  }

  private pastikanStatus(pesanan: Pesanan, seharusnya: StatusPesanan): void {
    if (pesanan.status !== seharusnya) {
      throw new Error(
        `Pesanan ${pesanan.id} berstatus "${pesanan.status}", seharusnya "${seharusnya}"`,
      );
    }
  }

  // ----------------------- Modul 3: akhir hari ------------------------------

  /** Memuat data lama, misalnya dari database saat server menyala. */
  muatRiwayat(data: Pesanan[]): void {
    this.riwayat.push(...data);
  }

  /** Dipanggil setiap akhir hari. */
  olahAkhirHari(tanggal: Date = new Date()): HasilAkhirHari {
    return {
      saranBelanja: this.hitungSaranBelanja(geserHari(tanggal, 1)),
      jamRamaiSepi: this.hitungJamRamaiSepi(tanggal),
    };
  }

  private pemakaianBahan(bahanId: string, kunci: string): number {
    let total = 0;
    for (const p of this.riwayat) {
      if (kunciTanggal(p.waktuMasuk) !== kunci) continue;
      for (const it of p.item) {
        for (const t of this.resep.get(it.menuId) ?? []) {
          if (t.bahanId === bahanId) total += t.jumlah * it.jumlah;
        }
      }
    }
    return total;
  }

  /** Rata-rata pemakaian hari yang sama + cadangan, dikurangi stok sekarang. */
  private hitungSaranBelanja(besok: Date): SaranBelanja[] {
    const kunciHari = hariSamaSebelumnya(besok, MINGGU_RIWAYAT);

    return [...this.stok.entries()].map(([bahanId, bahan]) => {
      const pemakaian = kunciHari.map((k) => this.pemakaianBahan(bahanId, k));
      const rata = pemakaian.reduce((a, b) => a + b, 0) / MINGGU_RIWAYAT;
      const prediksiPakai = Math.ceil(rata * (1 + CADANGAN));

      return {
        bahanId,
        stokSekarang: bahan.jumlah,
        prediksiPakai,
        saranBelanja: bulatkan(Math.max(0, prediksiPakai - bahan.jumlah)),
      };
    });
  }

  private hitungJamRamaiSepi(tanggal: Date): RataJam[] {
    const batasAwal = geserHari(tanggal, -7 * MINGGU_RIWAYAT);
    const hasil: RataJam[] = [];

    for (let jam = JAM_BUKA; jam <= JAM_TUTUP; jam++) {
      const jumlah = this.riwayat.filter(
        (p) => p.waktuMasuk >= batasAwal && p.waktuMasuk.getHours() === jam,
      ).length;
      const rataPesanan = jumlah / MINGGU_RIWAYAT;

      let kategori: KategoriJam = "sedang";
      if (rataPesanan >= BATAS_RAMAI) kategori = "ramai";
      else if (rataPesanan <= BATAS_SEPI) kategori = "sepi";

      hasil.push({ jam, rataPesanan, kategori });
    }
    return hasil;
  }

  /** Banner promo tampil saat pesanan di bawah 5 per jam selama 30 menit. */
  promoPerluTampil(promoAktif: boolean, sekarang: Date = new Date()): boolean {
    if (!promoAktif) return false;

    const batas = sekarang.getTime() - MENIT_JENDELA_PROMO * 60000;
    const pesananTerbaru = [...this.pesananAktif.values(), ...this.riwayat]
      .filter((p) => p.waktuMasuk.getTime() >= batas).length;

    const lajuPerJam = pesananTerbaru * (60 / MENIT_JENDELA_PROMO);
    return lajuPerJam < BATAS_PROMO_PER_JAM;
  }

  // ------------------- Tambahan untuk antarmuka web -------------------------

  /** Cari pesanan yang masih aktif maupun yang sudah selesai. */
  cariPesanan(id: string): Pesanan | undefined {
    return this.pesananAktif.get(id) ?? this.riwayat.find((p) => p.id === id);
  }

  /** Jumlah pesanan di depan pesanan ini (0 = giliran berikutnya). */
  posisiAntrean(id: string): number {
    const pesanan = this.pesananAktif.get(id);
    if (!pesanan) return 0;
    if (pesanan.status !== "baru" && pesanan.status !== "diproses") return 0;

    return [...this.pesananAktif.values()].filter(
      (p) =>
        (p.status === "baru" || p.status === "diproses") &&
        p.waktuMasuk.getTime() < pesanan.waktuMasuk.getTime(),
    ).length;
  }

  jumlahPesananAktif(): number {
    return this.pesananAktif.size;
  }

  /** Kondisi stok semua bahan, untuk dapur dan dasbor pemilik. */
  lihatStok(): InfoStok[] {
    return [...this.stok.entries()].map(([bahanId, b]) => ({
      bahanId,
      jumlah: b.jumlah,
      batasMinimal: b.batasMinimal,
      status: b.jumlah <= 0 ? "habis" : b.jumlah <= b.batasMinimal ? "menipis" : "aman",
    }));
  }

  /** Ringkasan penjualan dari pesanan yang masuk pada tanggal tertentu. */
  ringkasanHari(tanggal: Date = new Date()): RingkasanHari {
    const kunci = kunciTanggal(tanggal);
    const hariIni = [...this.pesananAktif.values(), ...this.riwayat].filter(
      (p) => kunciTanggal(p.waktuMasuk) === kunci,
    );

    const perMetode: Record<MetodeBayar, number> = { QRIS: 0, TUNAI: 0 };
    const terjual = new Map<string, number>();
    let pendapatan = 0;

    for (const p of hariIni) {
      for (const it of p.item) {
        const nilai = (this.menu.get(it.menuId)?.harga ?? 0) * it.jumlah;
        pendapatan += nilai;
        perMetode[p.metodeBayar] += nilai;
        terjual.set(it.menuId, (terjual.get(it.menuId) ?? 0) + it.jumlah);
      }
    }

    const teratas = [...terjual.entries()].sort((a, b) => b[1] - a[1])[0];
    const menunggu = hariIni
      .filter((p) => p.waktuSiap)
      .map((p) => (p.waktuSiap!.getTime() - p.waktuMasuk.getTime()) / 60000);

    return {
      jumlahPesanan: hariIni.length,
      pendapatan,
      perMetode,
      menuTerlaris: teratas
        ? { nama: this.menu.get(teratas[0])?.nama ?? teratas[0], jumlah: teratas[1] }
        : null,
      rataTungguMenit: menunggu.length
        ? Math.round(menunggu.reduce((a, b) => a + b, 0) / menunggu.length)
        : null,
    };
  }
}
