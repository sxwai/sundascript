// Kata kunci inti: diterjemahkan saat transpile.
const inti = {
  ieu: "let",
  tetep: "const",
  balikkeun: "return",
  bener: "true",
  salah: "false",
  kosong: "null",
  teu_aya: "undefined",
  sarua: "===",
  beda: "!==",
  jeung: "&&",
  atawa: "||",
  lain: "!",
  anyar: "new",
  abdi: "this",
  turunan: "extends",
  indung: "super",
  eureun: "break",
  teruskeun: "continue",
};

// Nama global: hanya diterjemahkan jika BUKAN properti (x.nama) atau kunci objek.
// Alias properti/method (nilai, panjang, teangan, dst.) ada di src/runtime.js.
const global_ = {
  dokumen: "document",
  jandela: "window",
  konsol: "console",
  cokot: "fetch",
  beja: "alert",
  tanya: "prompt",
  pastikeun: "confirm",
  ubah_json: "JSON.stringify",
  baca_json: "JSON.parse",
  itung_bulat: "Math.round",
  itung_turun: "Math.floor",
  itung_naek: "Math.ceil",
  acak: "Math.random",
};

module.exports = { inti, global_ };
