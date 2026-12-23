#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const { jalankeun } = require("../src/loader");
const { bangun, TANDA } = require("../src/build");
const { cetakError, warna } = require("../src/errorFormatter");
const pkg = require("../package.json");
const { jalankeunUpdate } = require("../src/updater");

const [, , perintah, target, ...opsi] = process.argv;

function gagal(pesan) {
  console.error(`${warna.merahTerang}✖ Error:${warna.reset} ${pesan}`);
  process.exit(1);
}

function tampilkanTulungan() {
  console.log(`${warna.bold}${warna.biru}SundaScript v${pkg.version}${warna.reset}`);
  console.log("");
  console.log("Pemakaian:");
  console.log("  sunda anyar <nama-project>     # Jieun template project anyar");
  console.log("  sunda jalankeun <file.sunda>   # Jalankan langsung");
  console.log("  sunda bangun <file.sunda>      # Ubah jadi file .js (--paksa: timpa)");
  console.log("  sunda apdet                    # Update SundaScript ka versi anyar");
  console.log("  sunda -tulungan                # Tampilkeun bantuan ieu");
  console.log("  sunda -v                       # Cek versi SundaScript");
}

// === PERINTAH BANTUAN & VERSI ===
if (perintah === "-v" || perintah === "--version") {
  console.log(`SundaScript v${pkg.version}`);
  process.exit(0);
}
if (["-tulungan", "-h", "--help"].includes(perintah)) {
  tampilkanTulungan();
  process.exit(0);
}
if (perintah === "apdet") {
  jalankeunUpdate(pkg.version).then((ok) => process.exit(ok ? 0 : 1));
  return;
}
if (!perintah || !target) {
  tampilkanTulungan();
  process.exit(1);
}
if (!["anyar", "jalankeun", "bangun"].includes(perintah)) {
  gagal(`Perintah "${perintah}" teu dikenal. Tingali: sunda -tulungan`);
}

// === PERINTAH 1: BIKIN TEMPLATE PROJECT ===
if (perintah === "anyar") {
  const projectDir = path.resolve(process.cwd(), target);
  const publicDir = path.join(projectDir, "public");

  const nama = path.basename(projectDir);
  if (!/^[\w.-]+$/.test(nama)) gagal("Ngaran project ngan meunang huruf, angka, titik, - jeung _.");

  if (fs.existsSync(projectDir)) {
    console.error(`${warna.merahTerang}✖ Error:${warna.reset} Folder "${target}" geus aya.`);
    process.exit(1);
  }

  fs.mkdirSync(publicDir, { recursive: true });

  // Template backend: server.sunda
  fs.writeFileSync(
    path.join(projectDir, "server.sunda"),
    `tetep app = jieun_server()
app.statis("public")

fungsi api_halo(req, res)
  res.kirim_json({ pesan: "Sampurasun ti SundaWeb!", status: "jalan" })
beres

app.rute("/api/halo", api_halo)
app.denger(3000)
`,
    "utf8"
  );

  // Template HTML: public/index.html
  fs.writeFileSync(
    path.join(publicDir, "index.html"),
    `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>${nama} - SundaScript</title>
</head>
<body>
  <h1 id="judul">Wilujeng Sumping di ${nama}!</h1>
  <button id="tombol">Klik Abdi</button>
  <ul id="daftar"></ul>

  <script src="/sunda-ui.js"></script>
  <script src="/app.sunda"></script>
</body>
</html>
`,
    "utf8"
  );

  // Template frontend: public/app.sunda
  fs.writeFileSync(
    path.join(publicDir, "app.sunda"),
    `ieu itung = 0

fungsi pas_diklik()
  itung = itung + 1
  tetep judul = dokumen.teangan("#judul")
  judul.eusi_teks = "Tombol diklik ka-" + itung
  tetep item = dokumen.jieun_elemen("li", "Aksi ka-" + itung)
  dokumen.teangan("#daftar").tambah_anak(item)
beres

dokumen.teangan("#tombol").tambah_acara("click", pas_diklik)
`,
    "utf8"
  );

  console.log(`${warna.hijau}Beres!${warna.reset} Project "${target}" geus dijieun.`);
  console.log(`Cara jalankeun:`);
  console.log(`  cd ${target}`);
  console.log(`  sunda jalankeun server.sunda`);
  process.exit(0);
}

// === PERINTAH 2 & 3: JALANKEUN & BANGUN ===
const fullPath = path.resolve(process.cwd(), target);
if (!fs.existsSync(fullPath)) gagal(`File "${target}" teu kapanggih.`);
if (!fullPath.endsWith(".sunda")) gagal("File kudu make ekstensi .sunda");

try {
  if (perintah === "jalankeun") {
    jalankeun(fullPath);
  } else {
    const outPath = fullPath.replace(/\.sunda$/, ".js");
    const hasil = bangun(fs.readFileSync(fullPath, "utf8"));
    // Jangan menimpa file .js yang ditulis tangan.
    if (fs.existsSync(outPath) && !fs.readFileSync(outPath, "utf8").startsWith(TANDA) && !opsi.includes("--paksa")) {
      gagal(`${outPath} geus aya. Pake --paksa mun hoyong ditimpa.`);
    }
    fs.writeFileSync(outPath, hasil, "utf8");
    console.log(`${warna.hijau}Beres!${warna.reset} Hasil disimpan di: ${outPath}`);
  }
} catch (err) {
  cetakError({
    err,
    filePath: fullPath,
    judul: err.sundaLine || err instanceof SyntaxError ? "ERROR SINTAKS SUNDASCRIPT" : "ERROR JALANKAN KODE",
  });
  process.exit(1);
}
