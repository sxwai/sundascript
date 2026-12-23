// Menghasilkan file .js mandiri untuk "sunda bangun".
const { transpile } = require("./transpiler");
const { pasangRuntime } = require("./runtime");

const TANDA = "// Dijieun ku SundaScript";

function bangun(kodeSunda) {
  const js = transpile(kodeSunda);
  const server = /\bjieun_server\b/.test(js)
    ? 'const { jieun_server } = require("sundascript");\n'
    : "";
  return `${TANDA}\n;(${pasangRuntime.toString()})(globalThis);\n${server}${js}\n`;
}

module.exports = { bangun, TANDA };
