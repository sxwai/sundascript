// Runtime Frontend SundaUI v0.4 — Ringkas & Ramah Pemula
const sundaUIRuntime = `
  function pilih(x) {
    return typeof x === "string" ? document.querySelector(x) : x;
  }

  function pilih_kabeh(x) {
    return Array.from(document.querySelectorAll(x));
  }

  // jieun("button", "Hapus", "btn-hapus") atau jieun("input", "", { type: "text", placeholder: "..." })
  function jieun(tag, isi, opsi) {
    const el = document.createElement(tag);
    if (isi !== undefined && isi !== null && isi !== "") {
      el.textContent = String(isi);
    }
    if (typeof opsi === "string") {
      el.className = opsi;
    } else if (opsi && typeof opsi === "object") {
      for (const k in opsi) {
        if (k === "kelas") el.className = opsi[k];
        else if (k === "gaya") hias(el, opsi[k]);
        else el.setAttribute(k, opsi[k]);
      }
    }
    return el;
  }

  // Bisa masukin banyak anak sekaligus: taroh(induk, anak1, anak2, "teks")
  function taroh(induk) {
    const parent = pilih(induk);
    if (!parent) return;
    for (let i = 1; i < arguments.length; i++) {
      const anak = arguments[i];
      if (anak === undefined || anak === null) continue;
      parent.appendChild(
        typeof anak === "string" || typeof anak === "number"
          ? document.createTextNode(String(anak))
          : anak
      );
    }
  }

  function piceun(x) {
    const el = pilih(x);
    if (el) el.remove();
  }

  function kosongkeun(x) {
    const el = pilih(x);
    if (el) el.innerHTML = "";
  }

  // Baca kalau 1 argumen, ubah kalau 2 argumen
  function teks(x, isi) {
    const el = pilih(x);
    if (!el) return "";
    if (isi === undefined) return el.textContent;
    el.textContent = isi;
  }

  function html(x, isi) {
    const el = pilih(x);
    if (!el) return "";
    if (isi === undefined) return el.innerHTML;
    el.innerHTML = isi;
  }

  function eusi(x, isi) {
    const el = pilih(x);
    if (!el) return "";
    if (isi === undefined) return el.value;
    el.value = isi;
  }

  function atribut(x, nama, isi) {
    const el = pilih(x);
    if (!el) return null;
    if (isi === undefined) return el.getAttribute(nama);
    el.setAttribute(nama, isi);
  }

  function kelas_tambah(x, nama) {
    const el = pilih(x);
    if (el) el.classList.add(nama);
  }

  function kelas_hapus(x, nama) {
    const el = pilih(x);
    if (el) el.classList.remove(nama);
  }

  function kelas_ganti(x, nama) {
    const el = pilih(x);
    if (el) el.classList.toggle(nama);
  }

  function boga_kelas(x, nama) {
    const el = pilih(x);
    return el ? el.classList.contains(nama) : false;
  }

  function hias(x, gayaObj) {
    const el = pilih(x);
    if (!el || !gayaObj) return;
    const peta = {
      warna: "color",
      latar: "backgroundColor",
      ukuran: "fontSize",
      bunder: "borderRadius",
      jarak: "margin",
      spasi: "padding",
      lebar: "width",
      luhur: "height",
    };
    for (const k in gayaObj) {
      el.style[peta[k] || k] = gayaObj[k];
    }
  }

  function muncul(x, mode) {
    const el = pilih(x);
    if (el) el.style.display = mode || "";
  }

  function sumput(x) {
    const el = pilih(x);
    if (el) el.style.display = "none";
  }

  function fokus(x) {
    const el = pilih(x);
    if (el) el.focus();
  }

  // Event super pendek
  function pas(x, acara, aksi) {
    const el = pilih(x);
    if (el) el.addEventListener(acara, aksi);
  }

  function klik(x, aksi) {
    pas(x, "click", aksi);
  }

  function pas_ketik(x, aksi) {
    const el = pilih(x);
    if (el) el.addEventListener("input", function (e) { aksi(el.value, e); });
  }

  function pas_enter(x, aksi) {
    const el = pilih(x);
    if (el) {
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          aksi(el.value, e);
        }
      });
    }
  }

  function pas_kirim(x, aksi) {
    const el = pilih(x);
    if (el) {
      el.addEventListener("submit", function (e) {
        e.preventDefault();
        aksi(e);
      });
    }
  }

  function pas_siap(aksi) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", aksi);
    } else {
      aksi();
    }
  }

  // Fetch API 1 baris (GET & POST JSON)
  function tarik_json(url, aksi) {
    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (data) { if (aksi) aksi(data); })
      .catch(function (err) { console.error("Gagal nyokot data:", err); });
  }

  function kirim_json(url, data, aksi) {
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
      .then(function (r) { return r.json(); })
      .then(function (hasil) { if (aksi) aksi(hasil); })
      .catch(function (err) { console.error("Gagal ngirim data:", err); });
  }

  // Simpan lokal (otomatis JSON)
  function simpen(kunci, nilai) {
    localStorage.setItem(kunci, JSON.stringify(nilai));
  }

  function buka(kunci, standar) {
    try {
      const mentah = localStorage.getItem(kunci);
      return mentah === null ? (standar === undefined ? null : standar) : JSON.parse(mentah);
    } catch {
      return standar === undefined ? null : standar;
    }
  }

  function piceun_data(kunci) {
    localStorage.removeItem(kunci);
  }

  // Timer mudah dibaca
  function tunggu(ms, aksi) {
    return setTimeout(aksi, ms);
  }

  function ulangi(ms, aksi) {
    return setInterval(aksi, ms);
  }

  function eureun_ulangi(id) {
    clearInterval(id);
  }

  // Shortcut elemen praktis (ramah non-programmer)
  function kotak(isi, opsi) { return jieun("div", isi, opsi); }
  function judul(isi, opsi) { return jieun("h2", isi, opsi); }
  function paragraf(isi, opsi) { return jieun("p", isi, opsi); }
  function tombol(label, aksi, kelas) {
    const el = jieun("button", label, kelas);
    if (aksi) klik(el, aksi);
    return el;
  }
  function baris_list(isi, opsi) { return jieun("li", isi, opsi); }
  function tulis(x, isi) { return teks(x, isi); }
  function hapus(x) { piceun(x); }
  function itung(x) { return pilih_kabeh(x).length; }

  // Kompatibilitas fungsi lama
  function ambil(x) { return pilih(x); }
  function jieun_elemen(tag, isi) { return jieun(tag, isi); }
  function robah_teks(x, isi) { teks(x, isi); }
  function tambahkan(induk, anak) { taroh(induk, anak); }
  function lamun_diklik(x, aksi) { klik(x, aksi); }
  function cokot_data(url, aksi) { tarik_json(url, aksi); }
`;

module.exports = { sundaUIRuntime };