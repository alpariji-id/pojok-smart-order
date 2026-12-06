"use strict";
(function () {
  const $ = (id) => document.getElementById(id);
  const parameter = new URLSearchParams(location.search);
  const mejaAwal = (parameter.get("meja") || "").replace(/[^A-Za-z0-9 -]/g, "").slice(0, 10);

  const LANGKAH = [
    ["baru", "Pesanan diterima dapur"],
    ["diproses", "Sedang dimasak"],
    ["siap", "Siap, diantar ke mejamu"],
    ["selesai", "Selesai"],
  ];
  const JUDUL_STATUS = {
    baru: "Pesanan diterima",
    diproses: "Sedang dimasak",
    siap: "Pesanan siap!",
    selesai: "Selesai, selamat menikmati",
  };

  let menu = [];
  let tandaMenu = "";
  const keranjang = new Map(); // menuId -> { jumlah, catatan }
  const referensi = new Map(); // menuId -> { angka, kurang }
  let idPesanan = bacaSimpanan("localStorage", "idPesanan");
  let pemantau = null;
  let sudahGetar = false;
  let barTampilSebelumnya = false;
  let statusSebelumnya = null;

  function tampilGalat(pesan) { const g = $("galat"); g.textContent = pesan; g.hidden = false; }
  function bersihGalat() { $("galat").hidden = true; }

  function totalItem() {
    let n = 0;
    for (const d of keranjang.values()) n += d.jumlah;
    return n;
  }

  function totalHarga() {
    let t = 0;
    for (const [id, d] of keranjang) {
      const m = menu.find((x) => x.id === id);
      if (m) t += m.harga * d.jumlah;
    }
    return t;
  }

  function tampilLayar(nama) {
    for (const id of ["menu", "keranjang", "status"]) $("layar-" + id).hidden = id !== nama;
    $("tagline").hidden = nama === "status";
    perbaruiBar(nama);
    window.scrollTo(0, 0);
    animasi($("layar-" + nama), { opacity: [0, 1], y: [12, 0] }, { duration: 0.35 });
  }

  function layarAktif() {
    for (const id of ["menu", "keranjang", "status"]) if (!$("layar-" + id).hidden) return id;
    return "menu";
  }

  function perbaruiBar(layar) {
    const n = totalItem();
    const tampil = (layar || layarAktif()) === "menu" && n > 0;
    const bar = $("bar-keranjang");
    bar.hidden = !tampil;
    $("btn-lihat-keranjang").replaceChildren(
      el("span", { text: "Lihat keranjang · " + n + " item" }),
      el("span", { text: rupiah(totalHarga()) }),
    );
    if (tampil && !barTampilSebelumnya) animasi(bar, { y: [48, 0], opacity: [0, 1] }, { duration: 0.3 });
    barTampilSebelumnya = tampil;
  }

  // ------------------------------ Menu --------------------------------------
  function ubah(id, delta) {
    const sekarang = keranjang.get(id) || { jumlah: 0, catatan: "" };
    const baru = Math.max(0, Math.min(20, sekarang.jumlah + delta));
    if (baru === 0) keranjang.delete(id);
    else keranjang.set(id, { jumlah: baru, catatan: sekarang.catatan });

    const ref = referensi.get(id);
    if (ref) {
      ref.angka.textContent = String(baru);
      ref.kurang.disabled = baru === 0;
      animasi(ref.angka, { scale: [1.35, 1] }, { duration: 0.25 });
    }
    perbaruiBar();
  }

  function renderMenu() {
    const daftar = $("daftar-menu");
    daftar.replaceChildren();
    referensi.clear();

    for (const m of menu) {
      if (!m.tersedia) keranjang.delete(m.id);
      const jumlah = keranjang.has(m.id) ? keranjang.get(m.id).jumlah : 0;

      let aksi;
      if (m.tersedia) {
        const angka = el("span", { class: "jumlah", text: String(jumlah) });
        const kurang = el("button", {
          class: "tombol-kotak", type: "button", "aria-label": "Kurangi " + m.nama,
          disabled: jumlah === 0, onclick: () => ubah(m.id, -1),
        }, "−");
        const tambah = el("button", {
          class: "tombol-kotak utama", type: "button", "aria-label": "Tambah " + m.nama,
          onclick: () => ubah(m.id, 1),
        }, "+");
        referensi.set(m.id, { angka, kurang });
        aksi = el("div", { class: "stepper" }, kurang, angka, tambah);
      } else {
        aksi = el("span", { class: "badge merah", text: "Habis" });
      }

      daftar.append(el("li", { class: "kartu menu" + (m.tersedia ? "" : " habis") },
        el("div", { class: "info-menu" },
          el("strong", { text: m.nama }),
          el("span", { class: "harga", text: rupiah(m.harga) })),
        aksi));
    }
    perbaruiBar();
    animasiBertahap(daftar.children, { opacity: [0, 1], y: [10, 0] }, { duration: 0.35 });
  }

  async function muatMenu() {
    try {
      menu = await api("/api/menu");
      bersihGalat();
      const tanda = JSON.stringify(menu.map((m) => [m.id, m.tersedia]));
      if (tanda !== tandaMenu) { tandaMenu = tanda; renderMenu(); }
    } catch (e) {
      tampilGalat(e.message);
    }
  }

  async function muatPromo() {
    try {
      const p = await api("/api/promo");
      $("banner-promo").hidden = !p.tampil;
      if (p.tampil) $("banner-promo").textContent = p.teks;
    } catch (_) { /* promo opsional */ }
  }

  // ---------------------------- Keranjang -----------------------------------
  function renderKeranjang() {
    bersihGalat();
    const kotak = $("daftar-keranjang");
    kotak.replaceChildren();

    for (const [id, dalam] of keranjang) {
      const m = menu.find((x) => x.id === id);
      if (!m) continue;
      const kolomCatatan = el("input", {
        type: "text", id: "catatan-" + id, maxlength: "100", autocomplete: "off",
        placeholder: "mis. sambal dipisah", value: dalam.catatan,
        oninput: (e) => { dalam.catatan = e.target.value; },
      });
      kotak.append(el("li", { class: "baris-keranjang" },
        el("div", { class: "baris-atas" },
          el("strong", { text: dalam.jumlah + "× " + m.nama }),
          el("span", { text: rupiah(m.harga * dalam.jumlah) })),
        el("label", { class: "label-kecil", for: "catatan-" + id, text: "Catatan untuk dapur (opsional)" }),
        kolomCatatan));
    }
    $("total").textContent = rupiah(totalHarga());
    if (!$("meja").value) $("meja").value = mejaAwal;
  }

  async function kirim() {
    bersihGalat();
    const meja = $("meja").value.trim();
    if (!meja) { tampilGalat("Isi nomor meja dulu."); $("meja").focus(); return; }

    const metode = document.querySelector('input[name="bayar"]:checked').value;
    const tombol = $("btn-kirim");
    tombol.disabled = true;
    try {
      const hasil = await api("/api/pesanan", {
        method: "POST",
        body: {
          meja,
          metodeBayar: metode,
          item: [...keranjang].map(([menuId, d]) => ({ menuId, jumlah: d.jumlah, catatan: d.catatan.trim() })),
        },
      });
      idPesanan = hasil.id;
      tulisSimpanan("localStorage", "idPesanan", idPesanan);
      keranjang.clear();
      renderMenu();
      sudahGetar = false;
      renderStatus(hasil);
      tampilLayar("status");
      pantau();
    } catch (e) {
      tampilGalat(e.message);
      if (e.status === 409) muatMenu();
    } finally {
      tombol.disabled = false;
    }
  }

  // ------------------------------ Status ------------------------------------
  function renderStatus(p) {
    $("judul-status").textContent = "Pesanan #" + p.id;
    $("chip-status-meja").textContent = "Meja " + p.meja;
    $("kartu-status").className = "kartu-status " + p.status;
    $("status-judul").textContent = JUDUL_STATUS[p.status] || p.status;
    if (p.status !== statusSebelumnya) {
      animasi($("kartu-status"), { opacity: [0.4, 1], scale: [0.97, 1] }, { duration: 0.4 });
      statusSebelumnya = p.status;
    }

    let rinci = "";
    if (p.status === "baru" || p.status === "diproses") {
      rinci = "Perkiraan ±" + p.estimasiMenit + " menit lagi · " + p.posisiAntrean + " pesanan sebelum pesananmu";
    } else if (p.status === "siap") {
      rinci = "Pesanan sedang diantar ke mejamu.";
    }
    $("status-rinci").textContent = rinci;

    const idx = LANGKAH.findIndex((l) => l[0] === p.status);
    $("linimasa").replaceChildren(...LANGKAH.map((l, i) =>
      el("li", { class: i < idx ? "selesai" : i === idx ? "sekarang" : "", "aria-current": i === idx ? "step" : false }, l[1])));

    const baris = p.item.map((it) => el("div", { class: "ringkasan-baris" },
      el("span", {}, it.jumlah + "× " + it.nama,
        it.catatan ? el("span", { class: "catatan-item", text: it.catatan }) : null),
      el("span", { text: rupiah(hargaItem(it)) })));
    $("ringkasan").replaceChildren(...baris,
      el("div", { class: "ringkasan-baris" },
        el("span", { class: "badge hijau", text: p.metodeBayar === "QRIS" ? "QRIS (simulasi)" : "Tunai di kasir" }),
        el("strong", { text: rupiah(p.total) })));

    $("btn-pesan-lagi").hidden = p.status !== "selesai" && p.status !== "siap";

    if (p.status === "siap") {
      document.title = "Pesanan siap! · Lalapan Pojok TMP";
      if (!sudahGetar) {
        sudahGetar = true;
        if (navigator.vibrate) navigator.vibrate(200);
      }
    }
  }

  function hargaItem(it) {
    const m = menu.find((x) => x.id === it.menuId);
    return (m ? m.harga : 0) * it.jumlah;
  }

  function pantau() {
    clearTimeout(pemantau);
    async function putar() {
      try {
        const p = await api("/api/pesanan/" + encodeURIComponent(idPesanan));
        bersihGalat();
        renderStatus(p);
        if (p.status === "selesai") return;
      } catch (e) {
        if (e.status === 404) {
          tampilGalat("Pesanan tidak ditemukan. Server mungkin dimulai ulang, silakan pesan lagi.");
          tulisSimpanan("localStorage", "idPesanan", null);
          idPesanan = null;
          $("btn-pesan-lagi").hidden = false;
          return;
        }
        tampilGalat(e.message);
      }
      pemantau = setTimeout(putar, 3000);
    }
    putar();
  }

  function pesanLagi() {
    clearTimeout(pemantau);
    tulisSimpanan("localStorage", "idPesanan", null);
    idPesanan = null;
    document.title = "Pesan · Lalapan Pojok TMP";
    bersihGalat();
    tampilLayar("menu");
    muatMenu();
  }

  // ------------------------------ Mulai -------------------------------------
  async function pesananMasihBerlaku() {
    if (!idPesanan) return false;
    try {
      const p = await api("/api/pesanan/" + encodeURIComponent(idPesanan));
      if (!mejaAwal) return true;
      const samaMeja = String(p.meja).trim().toLowerCase() === mejaAwal.trim().toLowerCase();
      return samaMeja && p.status !== "selesai";
    } catch (e) {
      return e.status !== 404; // 404: pesanan sudah tidak ada. Galat lain (jaringan): coba lanjutkan saja.
    }
  }
  async function mulai() {
    $("chip-meja").textContent = mejaAwal ? "Meja " + mejaAwal : "Pilih meja nanti";
    $("btn-lihat-keranjang").addEventListener("click", () => { renderKeranjang(); tampilLayar("keranjang"); });
    $("btn-kembali").addEventListener("click", () => tampilLayar("menu"));
    $("btn-kirim").addEventListener("click", kirim);
    $("btn-pesan-lagi").addEventListener("click", pesanLagi);

    await muatMenu();
    muatPromo();
    setInterval(() => { if (layarAktif() === "menu") { muatMenu(); muatPromo(); } }, 20000);

     if (await pesananMasihBerlaku()) { tampilLayar("status"); pantau(); }
    else {
      tulisSimpanan("localStorage", "idPesanan", null);
      idPesanan = null;
      tampilLayar("menu");
    }
  }

  mulai();
})();
