const https = require("https");
const { execSync } = require("child_process");
const { warna } = require("./errorFormatter");

const PACKAGE_JSON_URL =
  "https://raw.githubusercontent.com/sxwai/sundascript/main/package.json";

function ambilVersiTerbaru() {
  return new Promise((resolve, reject) => {
    https
      .get(PACKAGE_JSON_URL, { timeout: 10000 }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`GitHub ngawaler status ${res.statusCode}.`));
        }
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            const json = JSON.parse(data);
            resolve(json.version);
          } catch {
            reject(new Error("Gagal maca info versi ti GitHub."));
          }
        });
      })
      .on("timeout", function () {
        this.destroy(new Error("timeout"));
      })
      .on("error", () => {
        reject(new Error("Teu bisa nyambung ka internet / GitHub."));
      });
  });
}

function lebihBaru(remote, lokal) {
  const r = remote.split(".").map(Number);
  const l = lokal.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if ((r[i] || 0) > (l[i] || 0)) return true;
    if ((r[i] || 0) < (l[i] || 0)) return false;
  }
  return false;
}

async function jalankeunUpdate(versiLokal) {
  console.log(`${warna.biru}Marios versi terbaru di GitHub...${warna.reset}`);

  try {
    const versiTerbaru = await ambilVersiTerbaru();

    if (!lebihBaru(versiTerbaru, versiLokal)) {
      console.log(
        `${warna.hijau}✔ SundaScript geus panganyarna (v${versiLokal}).${warna.reset}`
      );
      return true;
    }

    console.log(
      `${warna.kuning}Aya versi anyar!${warna.reset} v${versiLokal} → ${warna.hijau}v${versiTerbaru}${warna.reset}`
    );
    console.log(`${warna.biru}Ngunduh sareng masang pembaruan...${warna.reset}`);

    execSync("npm install -g github:sxwai/sundascript", { stdio: "inherit" });

    console.log(
      `${warna.hijau}✔ Beres! SundaScript geus di-update ka v${versiTerbaru}.${warna.reset}`
    );
    return true;
  } catch (err) {
    console.error(`${warna.merahTerang}✖ Gagal update:${warna.reset} ${err.message}`);
    return false;
  }
}

module.exports = { jalankeunUpdate };