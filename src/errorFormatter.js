// src/errorFormatter.js — Formatter error berwarna inline untuk SundaScript

const fs = require("fs");
const path = require("path");

const warna = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  merah: "\x1b[31m",
  merahTerang: "\x1b[91m",
  kuning: "\x1b[33m",
  hijau: "\x1b[32m",
  biru: "\x1b[36m",
  abu: "\x1b[90m",
};

function terjemahkanPesanError(err) {
  const msg = err.message || String(err);

  if (msg.includes("is not defined")) {
    const nama = msg.split(" ")[0];
    return `Variabel atawa fungsi "${nama}" can didefinisikeun.`;
  }
  if (msg.includes("Unexpected token")) {
    return `Aya simbol atawa kecap nu salah tempat (${msg}).`;
  }
  if (msg.includes("Unexpected identifier")) {
    return `Aya kecap nu teu disangka-sangka (${msg}).`;
  }
  if (msg.includes("Cannot read properties of null")) {
    return `Teu bisa maca data tina nilai 'kosong' (null).`;
  }
  if (msg.includes("Cannot read properties of undefined")) {
    return `Teu bisa maca data tina nilai 'teu_aya' (undefined).`;
  }

  return msg;
}

// Cari file dan baris .sunda dari error transpile, sintaks, atau runtime.
function cariPosisiError(err) {
  if (err.sundaLine) return { file: err.sundaFile, baris: err.sundaLine };
  const match = String(err.stack || "").match(/(?:^|\(|at )([^()\n]+\.sunda):(\d+)/m);
  return match ? { file: match[1], baris: Number(match[2]) } : { file: null, baris: null };
}

function cetakError({ err, filePath, judul = "ERROR SUNDASCRIPT" }) {
  const posisi = cariPosisiError(err);
  const file = posisi.file || filePath;
  const nomorBaris = posisi.baris;
  let barisList = [];
  try {
    barisList = fs.readFileSync(file, "utf8").split(/\r?\n/);
  } catch {}
  const pesan = err.sundaMessage || terjemahkanPesanError(err);

  console.error("");
  console.error(
    `${warna.bold}${warna.merahTerang}✖ ${judul}${warna.reset} ${warna.abu}di${warna.reset} ${warna.biru}${path.relative(process.cwd(), file) || file}${
      nomorBaris ? `:${nomorBaris}` : ""
    }${warna.reset}`
  );

  if (barisList.length > 0 && nomorBaris) {
    console.error(`${warna.abu}${"─".repeat(52)}${warna.reset}`);
    const mulai = Math.max(1, nomorBaris - 2);
    const selesai = Math.min(barisList.length, nomorBaris + 2);

    for (let n = mulai; n <= selesai; n++) {
      const label = String(n).padStart(3, " ");
      const isi = barisList[n - 1];

      if (n === nomorBaris) {
        // Baris kode yang error
        console.error(
          `${warna.merahTerang}▸ ${label} │ ${warna.bold}${isi}${warna.reset}`
        );

        // Tentukan posisi & panjang penunjuk ^^^ langsung di bawah baris kode
        const spasiAwal = isi.match(/^\s*/)[0].length;
        const panah = " ".repeat(spasiAwal) + "^".repeat(Math.max(1, isi.trim().length));

        // Tulis pesan error langsung di bawah line of code
        console.error(
          `${warna.abu}      │ ${warna.merahTerang}${panah} ${warna.kuning}← ${pesan}${warna.reset}`
        );
      } else {
        console.error(`${warna.abu}  ${label} │ ${isi}${warna.reset}`);
      }
    }
    console.error(`${warna.abu}${"─".repeat(52)}${warna.reset}`);
  } else {
    console.error(`${warna.kuning}  ← ${pesan}${warna.reset}`);
  }

  if (err.sundaTip) {
    console.error(`${warna.hijau}Tip :${warna.reset} ${err.sundaTip}`);
  }
  console.error("");
}

module.exports = { cetakError, warna };