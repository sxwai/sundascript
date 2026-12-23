#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { jalankeun } = require("../src/loader");
const { bangun, TANDA } = require("../src/build");
const { transpile } = require("../src/transpiler");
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
  console.log("");
  console.log("  sunda anyar <nama-project>     # Jieun template project anyar");
  console.log("  sunda jalankeun <file.sunda>   # Jalankan langsung");
  console.log("  sunda bangun <file.sunda>      # Ubah jadi file .js (--paksa: timpa)");
  console.log("  sunda apdet                    # Update SundaScript ka versi anyar");
  console.log("  sunda tulungan                 # Tampilkeun bantuan ieu");
  console.log("  sunda -v                       # Cek versi SundaScript");
}

// === PERINTAH BANTUAN & VERSI ===
if (perintah === "-v" || perintah === "--version") {
  console.log(`SundaScript v${pkg.version}`);
  process.exit(0);
}
if (["tulungan", "-h", "--help"].includes(perintah)) {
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
  gagal(`Perintah "${perintah}" teu dikenal. Tingali: sunda tulungan`);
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

  // Template frontend: public/app.sunda (gaya ringkas v0.4)
  fs.writeFileSync(
    path.join(publicDir, "app.sunda"),
    `ieu jumlah = 0

klik("#tombol", fn()
  jumlah = jumlah + 1
  tulis("#judul", "Tombol diklik ka-" + jumlah)
  taroh("#daftar", baris_list("Aksi ka-" + jumlah))
beres)
`,
    "utf8"
  );

  console.log(`${warna.hijau}Beres!${warna.reset} Project "${target}" geus dijieun.`);
  console.log(`Cara jalankeun:`);
  console.log(`  cd ${target}`);
  console.log(`  sunda jalankeun server.sunda`);
  process.exit(0);
}

// === WATCHER BACKEND OTOMATIS (ANTI-CRASH) ===
function mulaiDenganWatch(fullPath) {
  const folder = path.dirname(fullPath);
  let child = null;
  let sedangRestart = false;
  let mauKeluar = false;
  let timer = null;

  function jalankanChild() {
    child = spawn(process.execPath, [__filename, "jalankeun", fullPath], {
      stdio: "inherit",
      env: { ...process.env, SUNDA_CHILD: "1" },
    });
    child.on("exit", (code) => {
      if (mauKeluar) return;
      if (sedangRestart) {
        sedangRestart = false;
        jalankanChild();
      } else if (code !== 0 && code !== null) {
        console.log(`${warna.kuning}⏳ Server ngadagoan perbaikan...${warna.reset} Benerkeun kode lalu simpen deui.`);
        child = null;
      }
    });
  }

  function restart(fileYangRobah) {
    // Cek sintaks heula samemeh mareuman server lila
    if (fileYangRobah && fileYangRobah.endsWith(".sunda") && fs.existsSync(fileYangRobah)) {
      const isi = fs.readFileSync(fileYangRobah, "utf8");
      try {
        transpile(isi);
      } catch (err) {
        cetakError({
          err,
          filePath: fileYangRobah,
          kodeSunda: isi,
          judul: "ERROR SINTAKS (SERVER LILA MASIH JALAN)",
        });
        console.log(`${warna.hijau}ℹ Server teu pareum.${warna.reset} Benerkeun lalu simpen deui.\n`);
        return;
      }
    }

    if (!child) {
      jalankanChild();
      return;
    }
    if (sedangRestart) return;
    sedangRestart = true;
    child.kill();
  }

  jalankanChild();
  console.log(`${warna.abu}👀 Mode auto-reload aktif. Tekan Ctrl+C pikeun eureun.${warna.reset}`);

  const tanganiUbah = (_, namaFile) => {
    if (!namaFile) return;
    const norm = namaFile.replace(/\\/g, "/");
    const bagian = norm.split("/");
    // Skip file tersembunyi, public/, data/, node_modules/, dan non-.sunda
    if (
      bagian.some((b) => b.startsWith(".")) ||
      ["public", "data", "node_modules"].includes(bagian[0]) ||
      !norm.endsWith(".sunda")
    ) {
      return;
    }

    const fullChanged = path.join(folder, namaFile);
    clearTimeout(timer);
    timer = setTimeout(() => {
      console.log(`\n${warna.biru}↻ Backend robah:${warna.reset} ${norm}`);
      restart(fullChanged);
    }, 150);
  };

  try {
    fs.watch(folder, { recursive: true }, tanganiUbah);
  } catch {
    fs.watch(folder, tanganiUbah);
  }

  process.on("SIGINT", () => {
    mauKeluar = true;
    if (child) child.kill();
    process.exit(0);
  });
}

// === PERINTAH 2 & 3: JALANKEUN & BANGUN ===
const fullPath = path.resolve(process.cwd(), target);
if (!fs.existsSync(fullPath)) gagal(`File "${target}" teu kapanggih.`);
if (!fullPath.endsWith(".sunda")) gagal("File kudu make ekstensi .sunda");

try {
  if (perintah === "jalankeun") {
    const kodeSunda = fs.readFileSync(fullPath, "utf8");
    if (
      /\bjieun_server\s*\(/.test(kodeSunda) &&
      !process.env.SUNDA_CHILD &&
      !opsi.includes("--sekali")
    ) {
      mulaiDenganWatch(fullPath);
      return;
    }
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
