// Menjalankan file .sunda sebagai modul Node biasa (nomor baris tetap sama).
const fs = require("fs");
const Module = require("module");
const path = require("path");
const { transpile } = require("./transpiler");
const { pasangRuntime } = require("./runtime");

const WEB = JSON.stringify(path.join(__dirname, "web.js"));

function muat(module, filename) {
  let js;
  try {
    js = transpile(fs.readFileSync(filename, "utf8"));
  } catch (err) {
    err.sundaFile = err.sundaFile || filename;
    throw err;
  }
  // Ditaruh di baris pertama supaya nomor baris tidak bergeser.
  module._compile(`var jieun_server = require(${WEB}).jieun_server; ${js}`, filename);
}

function pasangLoader() {
  pasangRuntime(globalThis);
  require.extensions[".sunda"] = muat;
}

function jalankeun(fullPath) {
  pasangLoader();
  const modul = new Module(fullPath, null);
  modul.filename = fullPath;
  modul.paths = Module._nodeModulePaths(path.dirname(fullPath));
  muat(modul, fullPath);
}

module.exports = { pasangLoader, jalankeun };
