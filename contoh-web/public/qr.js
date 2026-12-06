"use strict";
(function () {
  const $ = (id) => document.getElementById(id);
  const awal = parseInt(new URLSearchParams(location.search).get("jumlah"), 10);
  if (awal >= 1 && awal <= 50) $("jumlah-meja").value = String(awal);

  const lokal = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(location.hostname);
  $("peringatan-alamat").hidden = !lokal;

  function gambar() {
    const n = Math.min(50, Math.max(1, parseInt($("jumlah-meja").value, 10) || 10));
    const grid = $("grid-qr");
    grid.replaceChildren();
    let gagal = typeof QRCode === "undefined";

    for (let i = 1; i <= n; i++) {
      const url = location.origin + "/?meja=" + i;
      const kotak = el("div", { class: "kotak-qr" });
      grid.append(el("article", { class: "kartu kartu-qr" },
        el("strong", { text: "Meja " + i }),
        kotak,
        el("span", { class: "url-qr", text: url })));

      if (!gagal) {
        try {
          new QRCode(kotak, { text: url, width: 160, height: 160 });
        } catch (_) {
          gagal = true;
        }
      }
    }
    $("peringatan-qr").hidden = !gagal;
    animasiBertahap(grid.children, { opacity: [0, 1], y: [10, 0] }, { duration: 0.3 });
  }

  $("jumlah-meja").addEventListener("input", gambar);
  $("btn-cetak").addEventListener("click", () => window.print());
  gambar();
})();
