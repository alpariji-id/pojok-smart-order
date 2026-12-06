// logika.ts
// Semua fungsi logika program. Tiap fungsi punya SATU tanggung jawab,
// menerima data lewat parameter, dan (kebanyakan) mengembalikan hasil lewat return.
// Fungsi di sini tidak membaca keyboard dan tidak mencetak, jadi mudah diuji.

import type {
  InfoJam,
  ItemPesanan,
  KategoriJam,
  Menu,
  MetodeBayar,
  Penjualan,
  Pesanan,
  Resep,
  SaranBelanja,
  StatusPesanan,
  Stok,
} from "./tipe";

const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const URUTAN_STATUS: StatusPesanan[] = ["baru", "diproses", "siap", "selesai"];

// =====================================================================
// A. Fungsi bantu: angka, tanggal, dan input
// =====================================================================

// Membulatkan ke `digit` angka di belakang koma (menghindari 0.1000000000000009)
export function bulatkan(angka: number, digit: number): number {
  const faktor = 10 ** digit;
  return Math.round(angka * faktor) / faktor;
}

// Membulatkan KE ATAS ke `digit` angka di belakang koma. 0.165 dengan digit 1 -> 0.2
export function bulatAtas(angka: number, digit: number): number {
  const faktor = 10 ** digit;
  return Math.ceil(bulatkan(angka * faktor, 6)) / faktor;
}

export function formatTanggal(tanggal: Date): string {
  const bulan = String(tanggal.getMonth() + 1).padStart(2, "0");
  const hari = String(tanggal.getDate()).padStart(2, "0");
  return `${tanggal.getFullYear()}-${bulan}-${hari}`;
}

export function namaHari(tanggal: Date): string {
  return NAMA_HARI[tanggal.getDay()];
}

export function formatRupiah(angka: number): string {
  return "Rp " + Math.round(angka).toLocaleString("id-ID");
}

// Mengubah teks yang diketik pengguna menjadi angka.
// Mengembalikan null jika input tidak valid (kosong, bukan angka, di luar batas, atau tidak bulat).
export function parseAngka(
  teks: string,
  min: number,
  maks: number,
  harusBulat: boolean,
): number | null {
  const bersih = teks.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(bersih)) {
    return null;
  }
  const angka = Number(bersih);
  if (harusBulat && !Number.isInteger(angka)) {
    return null;
  }
  if (angka < min || angka > maks) {
    return null;
  }
  return angka;
}

// =====================================================================
// B. Menu, keranjang, dan stok
// =====================================================================

export function cariMenu(menuId: string, daftar: Menu[]): Menu | undefined {
  for (const menu of daftar) {
    if (menu.id === menuId) {
      return menu;
    }
  }
  return undefined;
}

// Apakah stok cukup untuk membuat `jumlah` porsi satu menu?
export function cekStok(menuId: string, jumlah: number, resep: Resep, stok: Stok): boolean {
  const bahanResep = resep[menuId];
  if (bahanResep === undefined) {
    return false; // menu tidak dikenal
  }
  for (const takaran of bahanResep) {
    const sisa = stok[takaran.bahan] ?? 0;
    if (sisa < takaran.jumlah * jumlah) {
      return false;
    }
  }
  return true;
}

// Memeriksa SELURUH keranjang sekaligus. Kebutuhan bahan dijumlahkan antar item,
// jadi dua menu yang memakai bahan sama tidak bisa sama-sama mengambil bahan terakhir.
// Mengembalikan daftar id menu yang stoknya tidak cukup (kosong = semua aman).
export function validasiKeranjang(item: ItemPesanan[], resep: Resep, stok: Stok): string[] {
  const sisa: Stok = { ...stok }; // salinan, supaya stok asli tidak berubah
  const bermasalah: string[] = [];

  for (const it of item) {
    if (cekStok(it.menuId, it.jumlah, resep, sisa)) {
      for (const takaran of resep[it.menuId]) {
        sisa[takaran.bahan] = bulatkan((sisa[takaran.bahan] ?? 0) - takaran.jumlah * it.jumlah, 3);
      }
    } else {
      bermasalah.push(it.menuId);
    }
  }
  return bermasalah;
}

export function hitungTotal(item: ItemPesanan[], daftar: Menu[]): number {
  let total = 0;
  for (const it of item) {
    const menu = cariMenu(it.menuId, daftar);
    if (menu !== undefined) {
      total += menu.harga * it.jumlah;
    }
  }
  return total;
}

// Mengurangi stok sesuai resep. UBAH `stok` langsung.
// Mengembalikan daftar bahan yang menjadi menipis (<= batas minimal).
export function kurangiStok(
  item: ItemPesanan[],
  resep: Resep,
  stok: Stok,
  batasMinimal: Stok,
): string[] {
  const menipis: string[] = [];

  for (const it of item) {
    for (const takaran of resep[it.menuId] ?? []) {
      const sisa = (stok[takaran.bahan] ?? 0) - takaran.jumlah * it.jumlah;
      stok[takaran.bahan] = bulatkan(Math.max(0, sisa), 3);

      const batas = batasMinimal[takaran.bahan] ?? 0;
      if (stok[takaran.bahan] <= batas && !menipis.includes(takaran.bahan)) {
        menipis.push(takaran.bahan);
      }
    }
  }
  return menipis;
}

// Menambah stok setelah belanja. Mengembalikan false jika bahan tidak dikenal atau jumlah <= 0.
export function tambahStok(bahan: string, jumlah: number, stok: Stok): boolean {
  if (stok[bahan] === undefined || jumlah <= 0) {
    return false;
  }
  stok[bahan] = bulatkan(stok[bahan] + jumlah, 3);
  return true;
}

// =====================================================================
// C. Pesanan dan antrean dapur
// =====================================================================

export function buatPesanan(
  id: number,
  meja: string,
  item: ItemPesanan[],
  metodeBayar: MetodeBayar,
  jamMasuk: number,
): Pesanan {
  return { id, meja, item, metodeBayar, status: "baru", jamMasuk };
}

// Status setelah `status`: baru -> diproses -> siap -> selesai. Setelah selesai = null.
export function statusBerikutnya(status: StatusPesanan): StatusPesanan | null {
  const posisi = URUTAN_STATUS.indexOf(status);
  if (posisi === URUTAN_STATUS.length - 1) {
    return null;
  }
  return URUTAN_STATUS[posisi + 1];
}

// Mengubah status pesanan HANYA ke status berikutnya yang sah (tidak boleh loncat atau mundur).
export function ubahStatus(pesanan: Pesanan, statusBaru: StatusPesanan): boolean {
  if (statusBaru !== statusBerikutnya(pesanan.status)) {
    return false;
  }
  pesanan.status = statusBaru;
  return true;
}

// Estimasi menit tunggu = jumlah pesanan yang masih baru/diproses x menit per pesanan.
export function estimasiTunggu(antrean: Pesanan[], menitPerPesanan: number): number {
  let aktif = 0;
  for (const p of antrean) {
    if (p.status === "baru" || p.status === "diproses") {
      aktif++;
    }
  }
  return aktif * menitPerPesanan;
}

// Mengubah satu pesanan selesai menjadi baris-baris riwayat penjualan.
export function catatPenjualan(pesanan: Pesanan, tanggal: string, hari: string): Penjualan[] {
  const baris: Penjualan[] = [];
  for (const it of pesanan.item) {
    baris.push({
      tanggal: tanggal,
      hari: hari,
      jam: pesanan.jamMasuk,
      menuId: it.menuId,
      jumlah: it.jumlah,
    });
  }
  return baris;
}

// =====================================================================
// D. Analisis akhir hari: saran belanja, jam ramai/sepi, promo
// =====================================================================

// Mengambil riwayat pada nama hari tertentu, TANPA data tanggal `kecualiTanggal`
// (data hari ini belum lengkap sehingga tidak dipakai untuk rata-rata).
export function saringRiwayat(
  riwayat: Penjualan[],
  hari: string,
  kecualiTanggal: string,
): Penjualan[] {
  const hasil: Penjualan[] = [];
  for (const p of riwayat) {
    if (p.hari === hari && p.tanggal !== kecualiTanggal) {
      hasil.push(p);
    }
  }
  return hasil;
}

// Berapa tanggal berbeda yang ada di riwayat
export function hitungTanggalUnik(riwayat: Penjualan[]): number {
  const daftar: string[] = [];
  for (const p of riwayat) {
    if (!daftar.includes(p.tanggal)) {
      daftar.push(p.tanggal);
    }
  }
  return daftar.length;
}

// Saran belanja = prediksi pemakaian (rata-rata hari yang sama + cadangan) dikurangi stok.
export function hitungSaranBelanja(
  hari: string,
  riwayat: Penjualan[],
  resep: Resep,
  stok: Stok,
  cadangan: number,
  digitBahan: Record<string, number>,
  kecualiTanggal: string,
): SaranBelanja[] {
  const data = saringRiwayat(riwayat, hari, kecualiTanggal);
  const jumlahHari = hitungTanggalUnik(data);
  const hasil: SaranBelanja[] = [];

  for (const bahan in stok) {
    let totalPakai = 0;
    for (const p of data) {
      for (const takaran of resep[p.menuId] ?? []) {
        if (takaran.bahan === bahan) {
          totalPakai += takaran.jumlah * p.jumlah;
        }
      }
    }

    const rata = jumlahHari > 0 ? totalPakai / jumlahHari : 0;
    const prediksi = bulatAtas(rata * (1 + cadangan), digitBahan[bahan] ?? 0);
    const saran = bulatkan(Math.max(0, prediksi - stok[bahan]), 3);
    hasil.push({ bahan, stokSekarang: stok[bahan], prediksiPakai: prediksi, saran });
  }
  return hasil;
}

export function kategoriJam(rataPesanan: number, batasRamai: number, batasSepi: number): KategoriJam {
  if (rataPesanan >= batasRamai) {
    return "ramai";
  }
  if (rataPesanan <= batasSepi) {
    return "sepi";
  }
  return "sedang";
}

// Rata-rata pesanan tiap jam (dari jamBuka sampai jamTutup) pada hari tertentu.
export function hitungJamRamai(
  hari: string,
  riwayat: Penjualan[],
  jamBuka: number,
  jamTutup: number,
  batasRamai: number,
  batasSepi: number,
  kecualiTanggal: string,
): InfoJam[] {
  const data = saringRiwayat(riwayat, hari, kecualiTanggal);
  const jumlahHari = hitungTanggalUnik(data);
  const hasil: InfoJam[] = [];

  for (let jam = jamBuka; jam <= jamTutup; jam++) {
    let jumlah = 0;
    for (const p of data) {
      if (p.jam === jam) {
        jumlah++;
      }
    }
    const rata = jumlahHari > 0 ? jumlah / jumlahHari : 0;
    hasil.push({ jam, rataPesanan: rata, kategori: kategoriJam(rata, batasRamai, batasSepi) });
  }
  return hasil;
}

// Promo perlu ditawarkan jika pesanan pada jam ini masih di bawah batas.
export function perluPromo(jumlahPesananJamIni: number, batasPromo: number): boolean {
  return jumlahPesananJamIni < batasPromo;
}
