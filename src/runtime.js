// Runtime SundaScript, dipakai di Node dan browser.
// Fungsi ini dikirim ke browser lewat toString(), jadi harus berdiri sendiri.
function pasangRuntime(g) {
  function definisi(target, nama, deskriptor) {
    if (!target || nama in target) return;
    deskriptor.configurable = true; // tidak enumerable
    Object.defineProperty(target, nama, deskriptor);
  }

  // Alias di prototype: properti milik objek pengguna (mis. { nilai: 90 }) tetap menang.
  function alias(tipe, daftar) {
    const target = tipe === "console" ? g.console : g[tipe] && g[tipe].prototype;
    Object.keys(daftar).forEach(function (nama) {
      const asli = daftar[nama];
      definisi(target, nama, {
        get: function () { return this[asli]; },
        set: function (v) { this[asli] = v; },
      });
    });
  }

  alias("Array", { panjang: "length", dorong: "push", tarik: "pop", gabung: "join", potong: "slice" });
  alias("String", { panjang: "length", potong: "slice", huruf_gede: "toUpperCase", huruf_leutik: "toLowerCase" });
  alias("Promise", { teras: "then", gagal: "catch" });
  alias("Response", { jadi_json: "json" });
  alias("console", { catat: "log", peringatan: "warn", salahna: "error" });
  alias("EventTarget", { tambah_acara: "addEventListener" });
  alias("Node", { eusi_teks: "textContent", tambah_anak: "appendChild" });
  alias("Element", { eusi_html: "innerHTML", teangan: "querySelector", teangan_kabeh: "querySelectorAll", hapus_elemen: "remove" });
  alias("Document", { teangan: "querySelector", teangan_kabeh: "querySelectorAll", teangan_id: "getElementById", awak: "body" });
  alias("HTMLElement", { gaya: "style" });
  alias("HTMLInputElement", { nilai: "value" });
  alias("HTMLTextAreaElement", { nilai: "value" });
  alias("HTMLSelectElement", { nilai: "value" });
  alias("CSSStyleDeclaration", { warna: "color", latar: "backgroundColor" });

  if (!g.document) return;

  function cari(x) {
    return typeof x === "string" ? g.document.querySelector(x) : x;
  }
  function jieun_elemen(tag, teks) {
    const el = g.document.createElement(tag);
    if (teks !== undefined) el.textContent = teks;
    return el;
  }
  definisi(g.Document && g.Document.prototype, "jieun_elemen", { value: jieun_elemen, writable: true });

  function tambahkeun(induk, anak) {
    const parent = cari(induk);
    if (parent && anak) parent.appendChild(anak);
  }

  g.ambil = cari;
  g.jieun_elemen = jieun_elemen;
  g.jieun_kotak = jieun_elemen;
  g.tambahkeun = tambahkeun;
  g.tambahkan = tambahkeun;
  g.robah_teks = function (x, teks) {
    const el = cari(x);
    if (el) el.textContent = teks;
  };
  g.lamun_diklik = function (x, aksi) {
    const el = cari(x);
    if (el) el.addEventListener("click", aksi);
  };
  g.cokot_data = function (url, callback) {
    g.fetch(url)
      .then(function (res) { return res.json(); })
      .then(callback)
      .catch(function (err) { g.console.error("Gagal nyokot data:", err); });
  };
}

module.exports = { pasangRuntime };
