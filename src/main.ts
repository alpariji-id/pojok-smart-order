// main.ts
// Program utama: menu di terminal. Bagian ini mengurus tampilan dan input pengguna,
// sedangkan perhitungannya dikerjakan fungsi-fungsi di logika.ts.
//
// Jalankan: npm start

import * as readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

import type { ItemPesanan, MetodeBayar, Penjualan, Pesanan, Stok } from "./tipe";
import {
  BATAS_PROMO,
  BATAS_RAMAI,
  BATAS_SEPI,
  CADANGAN,
  JAM_BUKA,
  JAM_TUTUP,
  MENIT_PER_PESANAN,
  batasMinimal,
  buatRiwayatContoh,
  buatStokAwal,
  daftarMenu,
  digitBahan,
  resepMenu,
} from "./data";
import {
  buatPesanan,
  catatPenjualan,
  cariMenu,
  cekStok,
  estimasiTunggu,
  formatRupiah,
  formatTanggal,
  hitungJamRamai,
  hitungSaranBelanja,
  hitungTotal,
  kurangiStok,
  namaHari,
  parseAngka,
  perluPromo,
  statusBerikutnya,
  tambahStok,
  ubahStatus,
  validasiKeranjang,
} from "./logika";

const rl = readline.createInterface({ input: stdin, output: stdout });

// ----- Keadaan program (disimpan di memori selama program berjalan) -----
const stok: Stok = buatStokAwal();
const antrean: Pesanan[] = []; // pesanan yang belum selesai
const riwayat: Penjualan[] = buatRiwayatContoh(new Date());
let nomorBerikutnya = 1;

// =====================================================================
// Fungsi input (membaca keyboard)
// =====================================================================

// Menanyakan angka terus-menerus sampai pengguna mengisi dengan benar.
async function bacaAngka(
  pertanyaan: string,
  min: number,
  maks: number,
  harusBulat: boolean,
): Promise<number> {
  while (true) {
    const jawaban = await rl.question(pertanyaan);
    const angka = parseAngka(jawaban, min, maks, harusBulat);
    if (angka !== null) {
      return angka;
    }
    console.log(`  Input tidak valid. Isi angka ${harusBulat ? "bulat " : ""}antara ${min} sampai ${maks}.`);
  }
}

async function bacaYaTidak(pertanyaan: string): Promise<boolean> {
  while (true) {
    const jawaban = (await rl.question(pertanyaan + " (y/n): ")).trim().toLowerCase();
    if (jawaban === "y" || jawaban === "ya") {
      return true;
    }
    if (jawaban === "n" || jawaban === "tidak") {
      return false;
    }
    console.log("  Jawab dengan y atau n.");
  }
}

// =====================================================================
// Fungsi tampilan (mencetak ke layar)
// =====================================================================

function tampilkanMenuUtama(): void {
  console.log("\n=========== POJOK SMART ORDER ===========");
  console.log("1. Buat pesanan baru (pelanggan)");
  console.log("2. Lihat antrean dapur");
  console.log("3. Proses pesanan (dapur)");
  console.log("4. Lihat stok bahan");
  console.log("5. Catat belanja bahan");
  console.log("6. Laporan akhir hari (saran belanja dan jam ramai)");
  console.log("7. Cek promo jam ini");
  console.log("0. Keluar");
}

function tampilkanDaftarMenu(): void {
  console.log("\nDaftar menu:");
  for (let i = 0; i < daftarMenu.length; i++) {
    const menu = daftarMenu[i];
    const tersedia = cekStok(menu.id, 1, resepMenu, stok);
    console.log(`  ${i + 1}. ${menu.nama} - ${formatRupiah(menu.harga)}${tersedia ? "" : "  [HABIS]"}`);
  }
}

function tampilkanAntrean(): void {
  console.log("\n--- Antrean dapur ---");
  if (antrean.length === 0) {
    console.log("  (belum ada pesanan)");
    return;
  }
  for (const p of antrean) {
    console.log(`  Pesanan #${p.id} | Meja ${p.meja} | Status: ${p.status} | Bayar: ${p.metodeBayar}`);
    for (const it of p.item) {
      const menu = cariMenu(it.menuId, daftarMenu);
      const catatan = it.catatan !== "" ? `  (catatan: ${it.catatan})` : "";
      console.log(`      ${it.jumlah}x ${menu ? menu.nama : it.menuId}${catatan}`);
    }
  }
}

function tampilkanStok(): void {
  console.log("\n--- Stok bahan ---");
  for (const bahan in stok) {
    let keterangan = "aman";
    if (stok[bahan] <= 0) {
      keterangan = "HABIS";
    } else if (stok[bahan] <= (batasMinimal[bahan] ?? 0)) {
      keterangan = "menipis";
    }
    console.log(`  ${bahan.padEnd(10)} ${String(stok[bahan]).padStart(7)}   ${keterangan}`);
  }
}

// =====================================================================
// Fitur-fitur (dipanggil dari menu utama)
// =====================================================================

async function buatPesananBaru(): Promise<void> {
  console.log("\n--- PESANAN BARU ---");

  let meja = "";
  while (meja === "") {
    const jawaban = (await rl.question("Nomor meja: ")).trim();
    if (jawaban.length >= 1 && jawaban.length <= 10) {
      meja = jawaban;
    } else {
      console.log("  Nomor meja wajib diisi (maksimal 10 karakter).");
    }
  }

  const keranjang: ItemPesanan[] = [];
  let selesaiMemilih = false;

  while (!selesaiMemilih) {
    tampilkanDaftarMenu();
    const pilihan = await bacaAngka(
      `Pilih menu (1-${daftarMenu.length}), 0 = selesai memilih: `,
      0,
      daftarMenu.length,
      true,
    );

    if (pilihan === 0) {
      selesaiMemilih = true;
    } else {
      const menu = daftarMenu[pilihan - 1];
      const jumlah = await bacaAngka("Jumlah (1-20): ", 1, 20, true);
      const catatan = (await rl.question("Catatan (kosongkan jika tidak ada): ")).trim().slice(0, 100);

      // Periksa stok untuk keranjang BESERTA item baru ini
      const calon: ItemPesanan[] = [...keranjang, { menuId: menu.id, jumlah, catatan }];
      if (validasiKeranjang(calon, resepMenu, stok).length > 0) {
        console.log(`  Stok tidak cukup untuk ${jumlah}x ${menu.nama}. Kurangi jumlah atau pilih menu lain.`);
      } else {
        keranjang.push({ menuId: menu.id, jumlah, catatan });
        console.log(`  Ditambahkan: ${jumlah}x ${menu.nama}`);
      }
    }
  }

  if (keranjang.length === 0) {
    console.log("Keranjang kosong, pesanan dibatalkan.");
    return;
  }

  console.log("\nRingkasan pesanan:");
  for (const it of keranjang) {
    const menu = cariMenu(it.menuId, daftarMenu);
    console.log(`  ${it.jumlah}x ${menu ? menu.nama : it.menuId}${it.catatan !== "" ? "  (" + it.catatan + ")" : ""}`);
  }
  console.log(`  Total: ${formatRupiah(hitungTotal(keranjang, daftarMenu))}`);

  const bayar = await bacaAngka("Pembayaran (1 = QRIS, 2 = Tunai): ", 1, 2, true);
  const metode: MetodeBayar = bayar === 1 ? "QRIS" : "TUNAI";

  if (!(await bacaYaTidak("Kirim pesanan ke dapur?"))) {
    console.log("Pesanan dibatalkan.");
    return;
  }

  const pesanan = buatPesanan(nomorBerikutnya, meja, keranjang, metode, new Date().getHours());
  nomorBerikutnya++;
  antrean.push(pesanan);

  console.log(`\nPesanan #${pesanan.id} diterima dapur.`);
  console.log(`Perkiraan tunggu: ${estimasiTunggu(antrean, MENIT_PER_PESANAN)} menit.`);
}

async function prosesDapur(): Promise<void> {
  tampilkanAntrean();
  if (antrean.length === 0) {
    return;
  }

  const id = await bacaAngka("Nomor pesanan yang diproses (0 = batal): ", 0, nomorBerikutnya - 1, true);
  if (id === 0) {
    return;
  }

  const pesanan = antrean.find((p) => p.id === id);
  if (pesanan === undefined) {
    console.log("  Pesanan tidak ditemukan atau sudah selesai.");
    return;
  }

  const berikutnya = statusBerikutnya(pesanan.status);
  if (berikutnya === null) {
    return;
  }
  if (!(await bacaYaTidak(`Ubah status #${pesanan.id} dari "${pesanan.status}" ke "${berikutnya}"?`))) {
    return;
  }

  // Sebelum mulai masak, pastikan bahan benar-benar masih cukup
  if (berikutnya === "diproses") {
    const kurang = validasiKeranjang(pesanan.item, resepMenu, stok);
    if (kurang.length > 0) {
      console.log("  Bahan tidak cukup untuk memasak pesanan ini. Catat belanja bahan dulu (menu 5).");
      return;
    }
  }

  if (!ubahStatus(pesanan, berikutnya)) {
    console.log("  Perubahan status tidak sah.");
    return;
  }
  console.log(`  Status pesanan #${pesanan.id} sekarang: ${pesanan.status}`);

  if (berikutnya === "diproses") {
    const menipis = kurangiStok(pesanan.item, resepMenu, stok, batasMinimal);
    console.log("  Stok bahan sudah dikurangi otomatis.");
    for (const bahan of menipis) {
      console.log(`  PERINGATAN: stok ${bahan} menipis (sisa ${stok[bahan]}).`);
    }
  } else if (berikutnya === "siap") {
    console.log(`  NOTIFIKASI ke pelanggan meja ${pesanan.meja}: pesanan #${pesanan.id} siap!`);
  } else if (berikutnya === "selesai") {
    const sekarang = new Date();
    riwayat.push(...catatPenjualan(pesanan, formatTanggal(sekarang), namaHari(sekarang)));
    antrean.splice(antrean.indexOf(pesanan), 1);
    console.log("  Pesanan selesai dan dicatat di riwayat penjualan.");
  }
}

async function catatBelanja(): Promise<void> {
  tampilkanStok();
  const daftarBahan = Object.keys(stok);

  console.log("\nBahan yang bisa ditambah:");
  for (let i = 0; i < daftarBahan.length; i++) {
    console.log(`  ${i + 1}. ${daftarBahan[i]}`);
  }

  const pilihan = await bacaAngka("Pilih bahan (0 = batal): ", 0, daftarBahan.length, true);
  if (pilihan === 0) {
    return;
  }
  const bahan = daftarBahan[pilihan - 1];
  const jumlah = await bacaAngka(`Jumlah ${bahan} yang ditambah: `, 0.001, 10000, false);

  if (tambahStok(bahan, jumlah, stok)) {
    console.log(`  Stok ${bahan} sekarang ${stok[bahan]}.`);
  } else {
    console.log("  Gagal menambah stok.");
  }
}

function laporanAkhirHari(): void {
  const sekarang = new Date();
  const hariIni = formatTanggal(sekarang);
  const besok = new Date(sekarang.getTime() + 24 * 60 * 60 * 1000);
  const hariBesok = namaHari(besok);

  console.log(`\n=== LAPORAN AKHIR HARI (prediksi untuk besok: ${hariBesok}) ===`);

  const saran = hitungSaranBelanja(hariBesok, riwayat, resepMenu, stok, CADANGAN, digitBahan, hariIni);
  console.log("\nSaran belanja:");
  console.log("  Bahan       Stok  Prediksi pakai  Saran belanja");
  for (const s of saran) {
    console.log(
      `  ${s.bahan.padEnd(10)} ${String(s.stokSekarang).padStart(5)} ${String(s.prediksiPakai).padStart(15)} ${("+" + s.saran).padStart(14)}`,
    );
  }

  const jam = hitungJamRamai(hariBesok, riwayat, JAM_BUKA, JAM_TUTUP, BATAS_RAMAI, BATAS_SEPI, hariIni);
  console.log(`\nRata-rata pesanan per jam pada hari ${hariBesok}:`);
  for (const j of jam) {
    const batang = "#".repeat(Math.round(j.rataPesanan));
    console.log(`  ${String(j.jam).padStart(2, "0")}.00  ${batang.padEnd(25)} ${j.rataPesanan.toFixed(1).padStart(5)}  ${j.kategori}`);
  }
}

function cekPromo(): void {
  const sekarang = new Date();
  const jamIni = sekarang.getHours();
  const hariIni = formatTanggal(sekarang);

  // Hitung pesanan pada jam ini: yang masih di antrean + yang sudah selesai hari ini
  let jumlah = 0;
  for (const p of antrean) {
    if (p.jamMasuk === jamIni) {
      jumlah++;
    }
  }
  for (const r of riwayat) {
    if (r.tanggal === hariIni && r.jam === jamIni) {
      jumlah++;
    }
  }

  console.log(`\nPesanan pada jam ${jamIni}.00 sampai sekarang: ${jumlah}`);
  if (perluPromo(jumlah, BATAS_PROMO)) {
    console.log("Jam ini masih sepi, sebaiknya tawarkan promo ke pembeli.");
  } else {
    console.log("Pesanan sudah cukup ramai, promo belum perlu.");
  }
}

// =====================================================================
// Program utama
// =====================================================================

async function main(): Promise<void> {
  console.log("Selamat datang di Pojok Smart Order - Lalapan Pojok TMP");

  let berjalan = true;
  while (berjalan) {
    tampilkanMenuUtama();
    const pilihan = await bacaAngka("Pilih menu: ", 0, 7, true);

    switch (pilihan) {
      case 1:
        await buatPesananBaru();
        break;
      case 2:
        tampilkanAntrean();
        break;
      case 3:
        await prosesDapur();
        break;
      case 4:
        tampilkanStok();
        break;
      case 5:
        await catatBelanja();
        break;
      case 6:
        laporanAkhirHari();
        break;
      case 7:
        cekPromo();
        break;
      case 0:
        berjalan = false;
        break;
    }
  }

  console.log("\nTerima kasih. Program selesai.");
  rl.close();
}

main();
