const http = require("http");
const fs = require("fs");
const path = require("path");
const { transpile } = require("./transpiler");
const { sundaUIRuntime } = require("./ui");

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

function kirim(res, status, tipe, isi) {
  res.writeHead(status, { "Content-Type": tipe, "X-Content-Type-Options": "nosniff" });
  res.end(isi);
}

// Kembalikan path file yang aman di dalam folder statis, atau null.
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
  // Tolak keluar folder (..) dan file tersembunyi (.env, .git)
  if (path.isAbsolute(relatif) || relatif.split(path.sep).some((b) => b.startsWith("."))) return null;
  try {
    return fs.statSync(target).isFile() ? target : null;
  } catch {
    return null;
  }
}

function jieun_server() {
  const routes = new Map();
  let staticDir = null;

  function gagal(res, err) {
    console.error("Error di handler:", err);
    if (!res.headersSent) kirim(res, 500, MIME[".txt"], "Aya kasalahan di server (500)");
    else res.end();
  }

  function layani(req, res) {
    const urlPath = req.url.split("?")[0];
    const teks = MIME[".txt"];

    const helperRes = {
      kirim: (isi, status = 200) => kirim(res, status, teks, String(isi)),
      kirim_html: (html, status = 200) => kirim(res, status, MIME[".html"], html),
      kirim_json: (data, status = 200) => kirim(res, status, MIME[".json"], JSON.stringify(data)),
    };

    if (urlPath === "/sunda-ui.js") return kirim(res, 200, MIME[".js"], sundaUIRuntime);

    const handler = routes.get(`${req.method}:${urlPath}`);
    if (handler) return handler(req, helperRes);

    const file = staticDir && req.method === "GET" && cariFile(staticDir, urlPath);
    if (!file) return kirim(res, 404, teks, "Halaman teu kapanggih (404)");

    const ext = path.extname(file).toLowerCase();
    if (ext === ".sunda") {
      try {
        return kirim(res, 200, MIME[ext], transpile(fs.readFileSync(file, "utf8")));
      } catch (err) {
        const pesan = `${urlPath}:${err.sundaLine || "?"} ${err.message}`;
        console.error(pesan);
        return kirim(res, 200, MIME[ext], `console.error(${JSON.stringify(pesan)});`);
      }
    }
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "X-Content-Type-Options": "nosniff" });
    fs.createReadStream(file).on("error", () => res.destroy()).pipe(res);
  }

  return {
    rute(urlPath, handler) {
      routes.set(`GET:${urlPath}`, handler);
    },
    kirim_rute(urlPath, handler) {
      routes.set(`POST:${urlPath}`, handler);
    },
    statis(folderPath) {
      staticDir = path.resolve(process.cwd(), folderPath);
    },
    denger(port, host) {
      const server = http.createServer((req, res) => {
        // Satu request yang error tidak boleh mematikan server.
        try {
          const hasil = layani(req, res);
          if (hasil && typeof hasil.then === "function") hasil.then(null, (err) => gagal(res, err));
        } catch (err) {
          gagal(res, err);
        }
      });
      server.on("error", (err) => {
        console.error(err.code === "EADDRINUSE" ? `Port ${port} keur dipake. Coba port sejen.` : err.message);
        process.exitCode = 1;
      });
      server.listen(port, host, () => {
        console.log(`Server SundaWeb jalan di http://localhost:${server.address().port}`);
      });
      return server;
    },
  };
}

module.exports = { jieun_server };
