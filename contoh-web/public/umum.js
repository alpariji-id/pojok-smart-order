"use strict";

/** Buat elemen DOM tanpa innerHTML, jadi teks dari pengguna (mis. catatan) tidak bisa menyisipkan kode. */
function el(tag, props, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== false && v !== null && v !== undefined) e.setAttribute(k, v === true ? "" : v);
  }
  for (const a of anak.flat()) if (a !== null && a !== undefined) e.append(a);
  return e;
}

function rupiah(n) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

function labelJam(j) {
  return String(j).padStart(2, "0") + ".00";
}

/** Penyimpanan browser bisa gagal (mode privat dll), jadi selalu dibungkus try/catch. */
function bacaSimpanan(nama, kunci) {
  try { return window[nama].getItem(kunci); } catch (_) { return null; }
}
function tulisSimpanan(nama, kunci, nilai) {
  try {
    if (nilai === null) window[nama].removeItem(kunci);
    else window[nama].setItem(kunci, nilai);
  } catch (_) { /* abaikan */ }
}

/** true jika pengguna meminta animasi dikurangi lewat pengaturan sistemnya. */
const kurangiGerak = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

/**
 * Nyalakan scroll halus (Lenis) jika pustakanya termuat dari CDN.
 * Gagal dimuat (mis. tanpa internet) atau pengguna minta animasi dikurangi: halaman tetap
 * jalan dengan scroll bawaan browser, jadi dibungkus try/catch.
 */
function mulaiScrollHalus() {
  try {
    if (kurangiGerak || typeof Lenis === "undefined") return null;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    function bingkai(waktu) {
      lenis.raf(waktu);
      requestAnimationFrame(bingkai);
    }
    requestAnimationFrame(bingkai);
    return lenis;
  } catch (_) {
    return null;
  }
}
document.addEventListener("DOMContentLoaded", mulaiScrollHalus);

/**
 * Animasi halus satu elemen lewat pustaka Motion (CDN). Kosmetik saja: kalau pustakanya
 * gagal dimuat, pengguna minta animasi dikurangi, atau elemen belum ada, dilewati diam-diam.
 * Dijalankan lewat requestAnimationFrame supaya elemen yang baru saja ditampilkan (hidden
 * dihapus) sudah pasti terlihat dulu sebelum animasi dimulai.
 */
function animasi(target, keyframes, opsi) {
  if (kurangiGerak || typeof Motion === "undefined" || !target) return;
  requestAnimationFrame(() => {
    try { Motion.animate(target, keyframes, opsi || {}); } catch (_) { /* kosmetik, aman diabaikan */ }
  });
}

/** Sama seperti animasi(), tapi untuk beberapa elemen sekaligus dengan jeda berurutan (stagger). */
function animasiBertahap(targets, keyframes, opsi) {
  if (kurangiGerak || typeof Motion === "undefined") return;
  requestAnimationFrame(() => {
    try {
      const { animate, stagger } = Motion;
      animate(targets, keyframes, Object.assign({ delay: stagger(0.045) }, opsi || {}));
    } catch (_) { /* kosmetik, aman diabaikan */ }
  });
}

async function api(jalur, opsi) {
  const o = opsi || {};
  const header = { "content-type": "application/json" };
  const pin = bacaSimpanan("sessionStorage", "pin");
  if (pin) header["x-pin"] = pin;

  let res;
  try {
    res = await fetch(jalur, {
      method: o.method || "GET",
      headers: header,
      body: o.body ? JSON.stringify(o.body) : undefined,
    });
  } catch (_) {
    const g = new Error("Tidak bisa terhubung ke server");
    g.status = 0;
    throw g;
  }
  let data = {};
  try { data = await res.json(); } catch (_) { /* tanpa isi */ }
  if (!res.ok) {
    const g = new Error(data.error || "Terjadi kesalahan");
    g.status = res.status;
    throw g;
  }
  return data;
}

/**
 * Kerangka halaman staf: minta PIN, lalu panggil `muat` berulang.
 * Halaman harus punya #gerbang, #form-pin, #pin, #galat-pin, #isi, #galat.
 */
function mulaiStaf(muat, selangMs) {
  const gerbang = document.getElementById("gerbang");
  const isi = document.getElementById("isi");
  const form = document.getElementById("form-pin");
  const kolomPin = document.getElementById("pin");
  const galatPin = document.getElementById("galat-pin");
  const galat = document.getElementById("galat");
  let timer = null;

  function tampilGerbang(pesan) {
    clearTimeout(timer);
    isi.hidden = true;
    gerbang.hidden = false;
    galatPin.textContent = pesan || "";
    kolomPin.focus();
  }

  async function putaran() {
    try {
      await muat();
      galat.hidden = true;
      gerbang.hidden = true;
      isi.hidden = false;
    } catch (e) {
      if (e.status === 401 || e.status === 429) {
        tulisSimpanan("sessionStorage", "pin", null);
        tampilGerbang(e.message);
        return;
      }
      galat.textContent = e.message;
      galat.hidden = false;
    }
    timer = setTimeout(putaran, selangMs);
  }

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const pin = kolomPin.value.trim();
    if (!pin) { galatPin.textContent = "Isi PIN dulu."; return; }
    tulisSimpanan("sessionStorage", "pin", pin);
    kolomPin.value = "";
    galatPin.textContent = "";
    clearTimeout(timer);
    putaran();
  });

  if (bacaSimpanan("sessionStorage", "pin")) putaran();
  else tampilGerbang("");

  return { muatUlang: putaran };
}
