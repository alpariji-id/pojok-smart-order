//server pojok smart order
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buatAplikasi } from "./seed";
import type { ItemPesanan, Pesanan } from "./pojok-smart-order";

const PORT = Number(process.env.PORT ?? 3000);
const PIN_STAF = process.env.PIN_STAF ?? "admin123";
const FOLDER_PUBLIK = resolve(fileURLToPath(new URL("./public", import.meta.url)));
const MAKS_PESANAN_AKTIF = 100;
const MAKS_UKURAN_BODY = 10_000;

const app = buatAplikasi();
const namaMenu = new Map(app.daftarMenu().map((m) => [m.id, m.nama]));
const hargaMenu = new Map(app.daftarMenu().map((m) => [m.id, m.harga]));

// Promo diatur pemilik dari dasbor. Teks sengaja kosong sampai pemilik mengisinya.
let promo = { aktif: false, teks: "" };

// Galat dan fungsi bantu HTTP
class GalatHttp extends Error {
  status: number;
  constructor(status: number, pesan: string) {
    super(pesan);
    this.status = status;
  }
}

function kirimJson(res: ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(JSON.stringify(data));
}

async function bacaJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const potongan: Buffer[] = [];
  let total = 0;
  for await (const bagian of req) {
    const b = bagian as Buffer;
    total += b.length;
    if (total > MAKS_UKURAN_BODY) throw new GalatHttp(413, "Data terlalu besar");
    potongan.push(b);
  }
  if (total === 0) return {};
  try {
    const hasil: unknown = JSON.parse(Buffer.concat(potongan).toString("utf8"));
    if (typeof hasil !== "object" || hasil === null || Array.isArray(hasil)) throw new Error();
    return hasil as Record<string, unknown>;
  } catch {
    throw new GalatHttp(400, "Format data tidak valid");
  }
}

/** Galat aturan bisnis dari logika inti (status salah, bahan tidak dikenal) menjadi 400. */
function jalankan<T>(fn: () => T): T {
  try {
    return fn();
  } catch (e) {
    const galatProgram = e instanceof TypeError || e instanceof RangeError || e instanceof ReferenceError;
    if (e instanceof Error && !galatProgram && !(e instanceof GalatHttp)) {
      throw new GalatHttp(400, e.message);
    }
    throw e;
  }
}

// PIN staf (dapur dan pemilik) dengan pembatasan percobaan
const percobaanGagal = new Map<string, { jumlah: number; reset: number }>();

function samaAman(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function pastikanStaf(req: IncomingMessage): void {
  const ip = req.socket.remoteAddress ?? "?";
  const sekarang = Date.now();
  const catatan = percobaanGagal.get(ip);

  if (catatan && catatan.reset > sekarang && catatan.jumlah >= 10) {
    throw new GalatHttp(429, "Terlalu banyak percobaan PIN. Coba lagi sebentar lagi.");
  }

  const pin = req.headers["x-pin"];
  if (typeof pin === "string" && samaAman(pin, PIN_STAF)) return;

  if (!catatan || catatan.reset <= sekarang) {
    percobaanGagal.set(ip, { jumlah: 1, reset: sekarang + 60_000 });
  } else {
    catatan.jumlah += 1;
  }
  throw new GalatHttp(401, "PIN salah");
}

// Validasi input dan bentuk data keluar
function validasiItem(mentah: unknown): ItemPesanan[] {
  if (!Array.isArray(mentah) || mentah.length === 0 || mentah.length > 30) {
    throw new GalatHttp(400, "Keranjang kosong atau terlalu banyak item");
  }
  return mentah.map((baris: unknown) => {
    const o = (baris ?? {}) as Record<string, unknown>;
    const menuId = typeof o.menuId === "string" ? o.menuId : "";
    const jumlah = o.jumlah;
    if (!namaMenu.has(menuId)) throw new GalatHttp(400, "Ada menu yang tidak dikenal");
    if (typeof jumlah !== "number" || !Number.isInteger(jumlah) || jumlah < 1 || jumlah > 20) {
      throw new GalatHttp(400, "Jumlah per menu harus 1 sampai 20");
    }
    const catatan = typeof o.catatan === "string" ? o.catatan.trim().slice(0, 100) : "";
    return catatan ? { menuId, jumlah, catatan } : { menuId, jumlah };
  });
}

function tampilkan(p: Pesanan) {
  return {
    id: p.id,
    meja: p.meja,
    status: p.status,
    metodeBayar: p.metodeBayar,
    item: p.item.map((it) => ({
      menuId: it.menuId,
      nama: namaMenu.get(it.menuId) ?? it.menuId,
      jumlah: it.jumlah,
      catatan: it.catatan ?? "",
    })),
    total: p.item.reduce((s, it) => s + (hargaMenu.get(it.menuId) ?? 0) * it.jumlah, 0),
    menitMenunggu: Math.floor((Date.now() - p.waktuMasuk.getTime()) / 60000),
  };
}

function infoStatus(p: Pesanan) {
  const aktif = p.status === "baru" || p.status === "diproses";
  const posisiAntrean = app.posisiAntrean(p.id);
  return {
    ...tampilkan(p),
    posisiAntrean,
    estimasiMenit: aktif ? Math.ceil((posisiAntrean + 1) * app.rataMasakMenit()) : 0,
  };
}

function angkaPositif(nilai: unknown, nama: string): number {
  if (typeof nilai !== "number" || !Number.isFinite(nilai) || nilai <= 0 || nilai > 10_000) {
    throw new GalatHttp(400, `${nama} harus angka lebih dari 0`);
  }
  return nilai;
}

// Rute API
async function tanganiApi(req: IncomingMessage, res: ServerResponse, jalur: string): Promise<void> {
  const metode = req.method ?? "GET";

  // ----- publik (pelanggan) -----
  if (metode === "GET" && jalur === "/api/menu") {
    return kirimJson(res, 200, app.daftarMenu());
  }

  if (metode === "GET" && jalur === "/api/promo") {
    const tampil = promo.aktif && promo.teks !== "" && app.promoPerluTampil(true);
    return kirimJson(res, 200, { tampil, teks: promo.teks });
  }

  if (metode === "POST" && jalur === "/api/pesanan") {
    const body = await bacaJson(req);

    const meja = String(body.meja ?? "").trim();
    if (!/^[A-Za-z0-9 -]{1,10}$/.test(meja)) {
      throw new GalatHttp(400, "Nomor meja tidak valid (maksimal 10 huruf atau angka)");
    }
    const metodeBayar = body.metodeBayar;
    if (metodeBayar !== "QRIS" && metodeBayar !== "TUNAI") {
      throw new GalatHttp(400, "Pilih metode bayar QRIS atau tunai");
    }
    const item = validasiItem(body.item);

    if (app.jumlahPesananAktif() >= MAKS_PESANAN_AKTIF) {
      throw new GalatHttp(429, "Antrean sedang penuh, coba lagi sebentar");
    }

    const bermasalah = [...new Set(app.validasiKeranjang(item))];
    if (bermasalah.length > 0) {
      const nama = bermasalah.map((id) => namaMenu.get(id) ?? id).join(", ");
      throw new GalatHttp(409, `Stok tidak cukup untuk: ${nama}. Kurangi jumlah atau pilih menu lain.`);
    }

    // MODE DEMO: pembayaran QRIS dianggap berhasil. Ganti dengan konfirmasi dari payment gateway.
    const pesanan = jalankan(() => app.buatPesanan(meja, item, metodeBayar, true));
    return kirimJson(res, 201, infoStatus(pesanan));
  }

  const cocokPesanan = /^\/api\/pesanan\/([A-Za-z0-9-]{1,20})$/.exec(jalur);
  if (metode === "GET" && cocokPesanan) {
    const pesanan = app.cariPesanan(cocokPesanan[1]);
    if (!pesanan) throw new GalatHttp(404, "Pesanan tidak ditemukan");
    return kirimJson(res, 200, infoStatus(pesanan));
  }

  // ----- staf (butuh PIN) -----
  if (jalur.startsWith("/api/dapur") || jalur.startsWith("/api/pemilik")) {
    pastikanStaf(req);
  }

  if (metode === "GET" && jalur === "/api/dapur") {
    const ambil = (s: "baru" | "diproses" | "siap") => app.daftarPesanan(s).map(tampilkan);
    return kirimJson(res, 200, {
      baru: ambil("baru"),
      diproses: ambil("diproses"),
      siap: ambil("siap"),
      stokPerhatian: app.lihatStok().filter((s) => s.status !== "aman"),
    });
  }

  const cocokDapur = /^\/api\/dapur\/([A-Za-z0-9-]{1,20})\/(mulai|siap|selesai)$/.exec(jalur);
  if (metode === "POST" && cocokDapur) {
    const [, id, aksi] = cocokDapur;
    const pesanan = jalankan(() =>
      aksi === "mulai" ? app.mulaiMasak(id) : aksi === "siap" ? app.tandaiSiap(id) : app.selesaikan(id),
    );
    return kirimJson(res, 200, tampilkan(pesanan));
  }

  if (metode === "GET" && jalur === "/api/pemilik/laporan") {
    const hasil = app.olahAkhirHari();
    return kirimJson(res, 200, {
      ringkasan: app.ringkasanHari(),
      stok: app.lihatStok(),
      saranBelanja: hasil.saranBelanja,
      jamRamaiSepi: hasil.jamRamaiSepi,
      promo,
    });
  }

  if (metode === "POST" && jalur === "/api/pemilik/promo") {
    const body = await bacaJson(req);
    if (typeof body.aktif !== "boolean") throw new GalatHttp(400, "Status promo tidak valid");
    promo = { aktif: body.aktif, teks: String(body.teks ?? "").trim().slice(0, 80) };
    return kirimJson(res, 200, promo);
  }

  if (metode === "POST" && jalur === "/api/pemilik/stok") {
    const body = await bacaJson(req);
    const bahanId = typeof body.bahanId === "string" ? body.bahanId : "";
    const jumlah = angkaPositif(body.jumlah, "Jumlah belanja");
    jalankan(() => app.tambahStok(bahanId, jumlah));
    return kirimJson(res, 200, { stok: app.lihatStok() });
  }

  throw new GalatHttp(404, "Alamat API tidak ditemukan");
}

// Berkas statis (folder public)
const HALAMAN: Record<string, string> = {
  "/": "index.html",
  "/dapur": "dapur.html",
  "/pemilik": "pemilik.html",
  "/qr": "qr.html",
};

const JENIS_BERKAS: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const CSP =
  "default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; " +
  "style-src 'self' https://fonts.googleapis.com https://cdn.jsdelivr.net; " +
  "font-src 'self' https://fonts.gstatic.com; " +
  "img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'";

async function sajikanBerkas(res: ServerResponse, jalur: string, hanyaKepala: boolean): Promise<void> {
  const tidakAda = () => {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Halaman tidak ditemukan");
  };

  let nama = HALAMAN[jalur];
  if (!nama) {
    try {
      nama = decodeURIComponent(jalur).replace(/^\/+/, "");
    } catch {
      return tidakAda();
    }
  }

  const lengkap = resolve(FOLDER_PUBLIK, nama);
  const jenis = JENIS_BERKAS[extname(lengkap)];
  if (!jenis || !lengkap.startsWith(FOLDER_PUBLIK + sep)) return tidakAda();

  try {
    const isi = await readFile(lengkap);
    res.writeHead(200, {
      "content-type": jenis,
      "x-content-type-options": "nosniff",
      "cache-control": "no-cache",
      ...(jenis.startsWith("text/html") ? { "content-security-policy": CSP } : {}),
    });
    res.end(hanyaKepala ? undefined : isi);
  } catch {
    tidakAda();
  }
}

// Server
const server = createServer(async (req, res) => {
  try {
    const jalur = new URL(req.url ?? "/", "http://localhost").pathname;

    if (jalur.startsWith("/api/")) {
      await tanganiApi(req, res, jalur);
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      throw new GalatHttp(405, "Metode tidak diizinkan");
    }
    await sajikanBerkas(res, jalur, req.method === "HEAD");
  } catch (e) {
    if (e instanceof GalatHttp) {
      kirimJson(res, e.status, { error: e.message });
    } else {
      console.error(e);
      kirimJson(res, 500, { error: "Terjadi kesalahan di server" });
    }
  }
});

server.on("error", (e: NodeJS.ErrnoException) => {
  if (e.code === "EADDRINUSE") {
    console.error(`Port ${PORT} sudah dipakai. Coba: PORT=${PORT + 1} npm start`);
  } else {
    console.error(e);
  }
  process.exit(1);
});

server.listen(PORT, () => {
  const alamatJaringan = Object.values(networkInterfaces())
    .flat()
    .filter((n): n is NonNullable<typeof n> => !!n && n.family === "IPv4" && !n.internal)
    .map((n) => `http://${n.address}:${PORT}`);

  console.log("Pojok Smart Order berjalan\n");
  console.log(`  Komputer ini : http://localhost:${PORT}`);
  for (const a of alamatJaringan) console.log(`  HP (satu Wi-Fi): ${a}`);
  console.log("\n  Pelanggan    : /?meja=4");
  console.log("  Dapur        : /dapur");
  console.log("  Pemilik      : /pemilik");
  console.log("  QR tiap meja : /qr");
  console.log(`\n  PIN staf     : ${PIN_STAF}`);
  if (!process.env.PIN_STAF) {
    console.log("  PERINGATAN   : ini PIN bawaan. Ganti dengan: PIN_STAF=angkaAnda npm start");
  }
});
