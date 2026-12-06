"use strict";
(function () {
  const $ = (id) => document.getElementById(id);
  const AKSI = {
    baru: { teks: "Mulai masak", jenis: "mulai", garis: false },
    diproses: { teks: "Tandai siap", jenis: "siap", garis: false },
    siap: { teks: "Sudah diantar", jenis: "selesai", garis: true },
  };

  function tampilGalat(pesan) { const g = $("galat"); g.textContent = pesan; g.hidden = false; }

  const idSebelumnya = { baru: new Set(), diproses: new Set(), siap: new Set() };

  async function lakukan(id, jenis) {
    try {
      await api("/api/dapur/" + encodeURIComponent(id) + "/" + jenis, { method: "POST" });
      await muat();
    } catch (e) {
      tampilGalat(e.message);
    }
  }

  function kartu(p, status) {
    const aksi = AKSI[status];
    const lama = p.menitMenunggu >= 10;
    return el("article", { class: "kartu pesanan" },
      el("div", { class: "baris-atas" },
        el("strong", { class: "no", text: "#" + p.id }),
        el("span", { class: "badge hijau", text: "Meja " + p.meja }),
        el("span", {
          class: "badge kanan " + (lama ? "merah" : "kuning"),
          text: (lama ? "Lama · " : "") + p.menitMenunggu + " mnt",
        })),
      el("span", {
        class: "badge " + (p.metodeBayar === "TUNAI" ? "kuning" : "hijau"),
        text: p.metodeBayar === "TUNAI" ? "Bayar tunai di kasir" : "QRIS lunas",
      }),
      el("ul", { class: "item" }, p.item.map((it) =>
        el("li", {},
          el("span", { text: it.jumlah + "× " + it.nama }),
          it.catatan ? el("span", { class: "badge kuning", text: it.catatan }) : null))),
      el("button", {
        class: "tombol" + (aksi.garis ? " garis" : ""), type: "button", text: aksi.teks,
        onclick: () => lakukan(p.id, aksi.jenis),
      }));
  }

  function isiKolom(status, daftar) {
    $("hitung-" + status).textContent = String(daftar.length);
    const kotak = $("kol-" + status);
    if (daftar.length === 0) {
      kotak.replaceChildren(el("p", { class: "kosong", text: "Belum ada pesanan" }));
    } else {
      const baru = [];
      const kartuKartu = daftar.map((p) => {
        const k = kartu(p, status);
        if (!idSebelumnya[status].has(p.id)) baru.push(k);
        return k;
      });
      kotak.replaceChildren(...kartuKartu);
      if (baru.length) animasiBertahap(baru, { opacity: [0, 1], y: [-12, 0] }, { duration: 0.35 });
    }
    idSebelumnya[status] = new Set(daftar.map((p) => p.id));
  }

  async function muat() {
    const d = await api("/api/dapur");
    isiKolom("baru", d.baru);
    isiKolom("diproses", d.diproses);
    isiKolom("siap", d.siap);

    $("ringkas").textContent = "Antrean aktif: " + (d.baru.length + d.diproses.length) + " pesanan";
    $("peringatan").replaceChildren(...d.stokPerhatian.map((s) =>
      el("span", {
        class: "badge " + (s.status === "habis" ? "merah" : "kuning"),
        text: (s.status === "habis" ? "Habis: " : "Menipis: ") + s.bahanId + " (" + s.jumlah + ")",
      })));
  }

  mulaiStaf(muat, 3000);
})();
