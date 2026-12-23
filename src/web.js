const http = require("http");
const fs = require("fs");
const path = require("path");
const { transpile } = require("./transpiler");
const { sundaUIRuntime } = require("./ui");
const { pasangRuntime } = require("./runtime");
const { cetakError, warna } = require("./errorFormatter");

let pengamanTerpasang = false;
function pasangPengamanProses() {
  if (pengamanTerpasang) return;
  pengamanTerpasang = true;
  process.on("uncaughtException", (err) => {
    cetakError({ err, filePath: "server (uncaught)", judul: "ERROR SERVER (TETEP JALAN)" });
  });
  process.on("unhandledRejection", (err) => {
    cetakError({
      err: err instanceof Error ? err : new Error(String(err)),
      filePath: "server (async)",
      judul: "ERROR ASYNC (TETEP JALAN)",
    });
  });
}

const RUNTIME_BROWSER = `;(${pasangRuntime.toString()})(globalThis);\n${sundaUIRuntime}`;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".sunda": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

// Disuntik otomatis ke HTML agar tidak perlu edit index.html manual
const SCRIPT_RELOAD = `
<script>
(() => {
  let pernahPutus = false;
  const es = new EventSource("/__sunda_reload");
  es.onmessage = (e) => {
    if (e.data === "reload") location.reload();
  };
  es.onopen = () => {
    if (pernahPutus) location.reload();
  };
  es.onerror = () => {
    pernahPutus = true;
  };
})();
</script>
`;

// Munculkan kotak error merah di layar browser jika frontend .sunda error
function buatScriptErrorBrowser(judul, pesan) {
  return `
    console.error(${JSON.stringify(judul + ": " + pesan)});
    (function() {
      function tampil() {
        const lama = document.getElementById("__sunda_err_box");
        if (lama) lama.remove();
        const box = document.createElement("div");
        box.id = "__sunda_err_box";
        box.style.cssText = "position:fixed;bottom:16px;left:16px;right:16px;z-index:99999;background:#1f1114;color:#ff8a8a;border:3px solid #ff4d4d;padding:14px 18px;font-family:monospace;font-size:13px;white-space:pre-wrap;box-shadow:5px 5px 0 #ff4d4d;";
        box.textContent = "✖ " + ${JSON.stringify(judul)} + "\\n" + ${JSON.stringify(pesan)};
        document.body.appendChild(box);
      }
      if (document.body) tampil();
      else document.addEventListener("DOMContentLoaded", tampil);
    })();
  `;
}

function kirim(res, status, tipe, isi) {
  if (res.headersSent) return;
  res.writeHead(status, {
    "Content-Type": tipe,
    "X-Content-Type-Options": "nosniff",
  });
  res.end(isi);
}

function cariFile(staticDir, urlPath) {
  let bersih;
  try {
    bersih = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (bersih.includes("\0")) return null;
  const target = path.resolve(staticDir, "." + (bersih === "/" ? "/index.html" : bersih));
  const relatif = path.relative(staticDir, target);
  if (path.isAbsolute(relatif) || relatif.split(path.sep).some((b) => b.startsWith("."))) return null;
  try {
    return fs.statSync(target).isFile() ? target : null;
  } catch {
    return null;
  }
}

function jieun_server() {
  const routes = {};
  const clientsSSE = new Set();
  let staticDir = null;
  let watcher = null;
  let timerReload = null;

  function suruhBrowserReload() {
    clearTimeout(timerReload);
    timerReload = setTimeout(() => {
      for (const client of clientsSSE) {
        try {
          client.write("data: reload\n\n");
        } catch {
          clientsSSE.delete(client);
        }
      }
    }, 100);
  }

  function pantauFolderStatis() {
    if (!staticDir || watcher) return;
    const tanganiUbah = (_, namaFile) => {
      if (!namaFile || namaFile.startsWith(".")) return;
      console.log(`${warna.biru}↻ File robah:${warna.reset} public/${namaFile} → reload browser`);
      suruhBrowserReload();
    };
    try {
      watcher = fs.watch(staticDir, { recursive: true }, tanganiUbah);
    } catch {
      watcher = fs.watch(staticDir, tanganiUbah);
    }
  }

  return {
    rute(urlPath, handler) {
      routes[`GET:${urlPath}`] = handler;
    },

    kirim_rute(urlPath, handler) {
      routes[`POST:${urlPath}`] = handler;
    },

    statis(folderPath) {
      staticDir = path.resolve(process.cwd(), folderPath);
      pantauFolderStatis();
    },

    denger(port, host) {
      // Pengaman supaya error nyasar tidak mematikan server (pasang sekali saja)
      pasangPengamanProses();

      const server = http.createServer((req, res) => {
        const method = req.method;
        const cleanUrl = (req.url || "/").split("?")[0];

        // 1. Jalur live-reload browser (SSE)
        if (cleanUrl === "/__sunda_reload") {
          res.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          });
          res.write("data: terhubung\n\n");
          clientsSSE.add(res);
          req.on("close", () => clientsSSE.delete(res));
          return;
        }

        const helperRes = {
          kirim(teks, status = 200) {
            kirim(res, status, "text/plain; charset=utf-8", String(teks));
          },
          kirim_html(html, status = 200) {
            kirim(res, status, "text/html; charset=utf-8", html);
          },
          kirim_json(data, status = 200) {
            kirim(res, status, "application/json; charset=utf-8", JSON.stringify(data));
          },
        };

        req.baca_json = () =>
          new Promise((resolve, reject) => {
            let isi = "";
            req.on("data", (chunk) => {
              isi += chunk;
              if (isi.length > 1e6) {
                reject(new Error("Ukuran data kegedean (maks 1MB)."));
                req.destroy();
              }
            });
            req.on("end", () => {
              try {
                resolve(isi ? JSON.parse(isi) : {});
              } catch {
                reject(new Error("Format JSON teu valid."));
              }
            });
            req.on("error", reject);
          });

        // 2. Runtime frontend SundaUI + alias runtime (.panjang, .dorong, dll.)
        if (cleanUrl === "/sunda-ui.js") {
          kirim(res, 200, "application/javascript; charset=utf-8", RUNTIME_BROWSER);
          return;
        }

        // 3. Route backend (anti-crash sync & async)
        const key = `${method}:${cleanUrl}`;
        if (routes[key]) {
          try {
            Promise.resolve(routes[key](req, helperRes)).catch((err) => {
              cetakError({ err, filePath: `${method} ${cleanUrl}`, judul: "ERROR ROUTE ASYNC (TETEP JALAN)" });
              kirim(res, 500, "application/json; charset=utf-8", JSON.stringify({ salah: err.message }));
            });
          } catch (err) {
            cetakError({ err, filePath: `${method} ${cleanUrl}`, judul: "ERROR ROUTE (TETEP JALAN)" });
            kirim(res, 500, "application/json; charset=utf-8", JSON.stringify({ salah: err.message }));
          }
          return;
        }

        // 4. File statis dari public/
        if (staticDir) {
          const fullFilePath = cariFile(staticDir, cleanUrl);
          if (fullFilePath) {
            const ext = path.extname(fullFilePath).toLowerCase();

            // Auto-transpile .sunda frontend + kirim error ke terminal & browser
            if (ext === ".sunda") {
              const kodeSunda = fs.readFileSync(fullFilePath, "utf8");
              try {
                const kodeJS = transpile(kodeSunda);
                kirim(res, 200, "application/javascript; charset=utf-8", kodeJS);
              } catch (err) {
                cetakError({
                  err,
                  filePath: path.relative(process.cwd(), fullFilePath),
                  kodeSunda,
                  judul: "ERROR FRONTEND (TETEP JALAN)",
                });
                const info = err.sundaLine
                  ? `Baris ${err.sundaLine}: ${err.sundaMessage || err.message}`
                  : err.message;
                kirim(res, 200, "application/javascript; charset=utf-8", buatScriptErrorBrowser("ERROR SUNDASCRIPT", info));
              }
              return;
            }

            // Suntik script auto-reload ke file HTML
            if (ext === ".html") {
              let html = fs.readFileSync(fullFilePath, "utf8");
              if (/<\/body>/i.test(html)) {
                html = html.replace(/<\/body>/i, `${SCRIPT_RELOAD}</body>`);
              } else {
                html += SCRIPT_RELOAD;
              }
              kirim(res, 200, "text/html; charset=utf-8", html);
              return;
            }

            kirim(res, 200, MIME[ext] || "application/octet-stream", fs.readFileSync(fullFilePath));
            return;
          }
        }

        kirim(res, 404, "text/plain; charset=utf-8", "Halaman teu kapanggih (404)");
      });

      server.on("error", (err) => {
        if (err.code === "EADDRINUSE") {
          console.error(`${warna.merahTerang}✖ Port ${port} geus dipake.${warna.reset} Tutup server lila atawa ganti port.`);
        } else {
          cetakError({ err, filePath: "server", judul: "ERROR SERVER" });
        }
      });

      server.on("close", () => {
        clearTimeout(timerReload);
        if (watcher) {
          watcher.close();
          watcher = null;
        }
        for (const client of clientsSSE) {
          try { client.end(); } catch {}
        }
        clientsSSE.clear();
      });

      const selesaiListen = () => {
        const alamat = server.address();
        const p = alamat && typeof alamat === "object" ? alamat.port : port;
        const h = host || "localhost";
        console.log(`${warna.hijau}✔ Server SundaWeb jalan${warna.reset} di ${warna.biru}http://${h}:${p}${warna.reset} ${warna.abu}(auto-reload aktif)${warna.reset}`);
      };
      if (host) server.listen(port, host, selesaiListen);
      else server.listen(port, selesaiListen);

      return server;
    },
  };
}

module.exports = { jieun_server };