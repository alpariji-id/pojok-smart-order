"use strict";
(function () {
  const $ = (id) => document.getElementById(id);
  const STATUS = { aman: ["Aman", "hijau"], menipis: ["Menipis", "kuning"], habis: ["Habis", "merah"] };
  let awal = true;
  let kendali = null;

  function pembulatan(n) { return Math.round(n * 10) / 10; }

  function renderKpi(r) {
    $("kpi-penjualan").textContent = rupiah(r.pendapatan);
    $("kpi-penjualan-sub").textContent = "QRIS " + rupiah(r.perMetode.QRIS) + " · Tunai " + rupiah(r.perMetode.TUNAI);
    $("kpi-pesanan").textContent = String(r.jumlahPesanan);
    $("kpi-tunggu").textContent = r.rataTungguMenit === null ? "-" : r.rataTungguMenit + " menit";
    $("kpi-terlaris").textContent = r.menuTerlaris ? r.menuTerlaris.nama : "-";
    $("kpi-terlaris-sub").textContent = r.menuTerlaris ? r.menuTerlaris.jumlah + " porsi hari ini" : "Belum ada pesanan hari ini";
  }

  function renderJam(daftar, animasikan) {
    const maks = Math.max(1, ...daftar.map((j) => j.rataPesanan));
    const batangBaru = [];
    $("grafik-jam").replaceChildren(...daftar.map((j) => {
      const tinggi = Math.max(2, Math.round((j.rataPesanan / maks) * 150));
      const batang = el("div", {
        class: "batang " + j.kategori,
        title: labelJam(j.jam) + ": " + pembulatan(j.rataPesanan) + " pesanan (" + j.kategori + ")",
      });
      if (animasikan) { batang.style.height = "0px"; batang.dataset.tinggi = String(tinggi); batangBaru.push(batang); }
      else batang.style.height = tinggi + "px";
      return el("div", { class: "kolom-jam" },
        el("span", { class: "nilai", text: String(pembulatan(j.rataPesanan)) }),
        batang,
        el("span", { class: "jam", text: String(j.jam) }));
    }));

    if (animasikan && batangBaru.length) {
      requestAnimationFrame(() => {
        for (const b of batangBaru) {
          const tinggi = b.dataset.tinggi + "px";
          if (kurangiGerak || typeof Motion === "undefined") { b.style.height = tinggi; continue; }
          try { Motion.animate(b, { height: ["0px", tinggi] }, { duration: 0.5 }); } catch (_) { b.style.height = tinggi; }
        }
      });
    }

    const ada = daftar.some((j) => j.rataPesanan > 0);
    const sebut = (k) => daftar.filter((j) => j.kategori === k).map((j) => labelJam(j.jam)).join(", ") || "-";
    $("ringkas-jam").textContent = ada
      ? "Ramai: " + sebut("ramai") + ". Sepi: " + sebut("sepi") + ". Tambah karyawan di jam ramai."
      : "Belum ada riwayat penjualan.";
  }

  function renderStok(stok, saran) {
    const peta = new Map(saran.map((s) => [s.bahanId, s]));
    $("isi-stok").replaceChildren(...stok.map((s) => {
      const sar = peta.get(s.bahanId);
      const [label, warna] = STATUS[s.status];
      return el("tr", {},
        el("th", { scope: "row", text: s.bahanId }),
        el("td", { text: String(s.jumlah) }),
        el("td", { text: sar ? String(sar.prediksiPakai) : "-" }),
        el("td", {}, el("strong", { text: sar ? "+" + sar.saranBelanja : "-" })),
        el("td", {}, el("span", { class: "badge " + warna, text: label })));
    }));
  }

  function isiFormAwal(d) {
    $("promo-aktif").checked = d.promo.aktif;
    $("promo-teks").value = d.promo.teks;
    $("belanja-bahan").replaceChildren(...d.stok.map((s) => el("option", { value: s.bahanId, text: s.bahanId })));
  }

  async function muat() {
    const d = await api("/api/pemilik/laporan");
    renderKpi(d.ringkasan);
    renderJam(d.jamRamaiSepi, awal);
    renderStok(d.stok, d.saranBelanja);
    if (awal) {
      isiFormAwal(d);
      animasiBertahap(document.querySelectorAll(".kpi-baris .kpi"), { opacity: [0, 1], y: [14, 0] }, { duration: 0.4 });
      animasiBertahap(document.querySelectorAll(".dua-kolom .kartu"), { opacity: [0, 1], y: [14, 0] }, { duration: 0.4 });
      awal = false;
    }
  }

  $("form-promo").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const status = $("promo-status");
    try {
      const p = await api("/api/pemilik/promo", {
        method: "POST",
        body: { aktif: $("promo-aktif").checked, teks: $("promo-teks").value },
      });
      status.textContent = p.aktif && !p.teks
        ? "Tersimpan, tapi banner baru tampil setelah teks promo diisi."
        : "Promo tersimpan.";
    } catch (e) {
      status.textContent = e.message;
    }
  });

  $("form-belanja").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const status = $("belanja-status");
    const jumlah = Number($("belanja-jumlah").value);
    if (!(jumlah > 0)) { status.textContent = "Isi jumlah lebih dari 0."; return; }
    try {
      const bahanId = $("belanja-bahan").value;
      await api("/api/pemilik/stok", { method: "POST", body: { bahanId, jumlah } });
      status.textContent = "Stok " + bahanId + " bertambah " + jumlah + ".";
      $("belanja-jumlah").value = "";
      if (kendali) kendali.muatUlang();
    } catch (e) {
      status.textContent = e.message;
    }
  });

  kendali = mulaiStaf(muat, 10000);
})();
