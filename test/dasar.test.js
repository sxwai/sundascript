const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { transpile, jieun_server } = require("../src");

const CLI = path.join(__dirname, "..", "bin", "sunda.js");
const sementara = () => fs.mkdtempSync(path.join(os.tmpdir(), "sunda-"));

function jalan(kode, file = "t.sunda") {
  const f = path.join(sementara(), file);
  fs.writeFileSync(f, kode);
  return execFileSync(process.execPath, [CLI, "jalankeun", f], {
    encoding: "utf8",
    stdio: "pipe",
    env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
  }).trim();
}

const kasus = {
  "kunci objek tidak diubah": ['tetep s = { nilai: 90, panjang: 5 }\ntampilkeun ubah_json(s), s.nilai', '{"nilai":90,"panjang":5} 90'],
  "alias array dan string": ['ieu a = [1]\na.dorong(2)\ntampilkeun a.panjang, "a".huruf_gede()', "2 A"],
  "percabangan": ['upami salah // x\n tampilkeun 1\nsanes upami bener // y\n tampilkeun 2\nsanes\n tampilkeun 3\nberes', "2"],
  "unggal dan eureun": ['unggal n ti [1, 2, 3]\n upami n sarua 3\n  eureun\n beres\n tampilkeun n\nberes', "1\n2"],
  "kelas dan pewarisan": ['kelas A\n fungsi wangun(n)\n  abdi.n = n\n beres\n fungsi sora()\n  balikkeun abdi.n\n beres\nberes\nkelas B turunan A\nberes\ntampilkeun anyar B("x").sora()', "x"],
  "method static dan async": ['kelas A\n static fungsi b()\n  balikkeun 1\n beres\n async fungsi c()\n  balikkeun 2\n beres\nberes\nanyar A().c().teras(fungsi(x) tampilkeun A.b() + x beres)', "3"],
  "template literal": ['tampilkeun `hasil ${bener jeung salah}`', "hasil false"],
  "callback dan beres berargumen": ['setTimeout(fungsi()\n tampilkeun "hai"\nberes, 1)', "hai"],
  "callback satu baris": ['tampilkeun [1, 2].map(fungsi(x) balikkeun x * 2 beres).gabung("-")', "2-4"],
  "kondisi banyak baris": ['upami bener jeung\n bener\n tampilkeun "ok"\nberes', "ok"],
  "string, komentar, regex aman": ["/* don't beres */\ntampilkeun \"upami beres\".replace(/'/g, \"\")", "upami beres"],
  "alias pendek dan lamun": ['fn cek(x)\n lamun x sarua 1\n  balek "hijian"\n sanes lamun x sarua 2\n  balek "duaan"\n sanes\n  balek "lian"\n beres\nberes\ncetak cek(2)', "duaan"],
  "wangun jadi parameter aman": ['fn halo(wangun)\n balek wangun\nberes\ncetak halo("ok")', "ok"],
  "regex setelah balek": ['fn bersih(t)\n balek /a/.test(t)\nberes\ncetak bersih("a")', "true"],
};

for (const [nama, [kode, harapan]] of Object.entries(kasus)) {
  test(nama, () => assert.strictEqual(jalan(kode), harapan));
}

test("jumlah baris tetap sama", () => {
  const kode = "kelas A\n  fungsi b()\n  beres\nberes\nupami bener // c\nberes\n";
  assert.strictEqual(transpile(kode).split("\n").length, kode.split("\n").length);
});

test("error sintaks menyebut baris", () => {
  assert.throws(() => transpile("beres"), { sundaLine: 1 });
  assert.throws(() => transpile("salila salah\nsanes\nberes"), { sundaLine: 2 });
  assert.throws(() => transpile("\nupami bener"), { sundaLine: 2 });
});

test("error runtime menunjuk baris", () => {
  assert.throws(() => jalan("ieu a = 1\n\ntampilkeun b"), (e) => /t\.sunda:3/.test(e.stderr));
});

test("pakai file lain", () => {
  const d = sementara();
  fs.writeFileSync(path.join(d, "b.sunda"), "module.exports = 7");
  fs.writeFileSync(path.join(d, "a.sunda"), 'tetep x = pakai "./b.sunda"\ntampilkeun x');
  assert.strictEqual(
    execFileSync(process.execPath, [CLI, "jalankeun", path.join(d, "a.sunda")], {
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    }).trim(),
    "7"
  );
});
  
test("bangun tidak menimpa file .js tulisan tangan", () => {
  const d = sementara();
  fs.writeFileSync(path.join(d, "a.sunda"), "tampilkeun 1");
  fs.writeFileSync(path.join(d, "a.js"), "asli");
  assert.throws(() => execFileSync(process.execPath, [CLI, "bangun", path.join(d, "a.sunda")], { stdio: "pipe" }));
  assert.strictEqual(fs.readFileSync(path.join(d, "a.js"), "utf8"), "asli");
});

test("server: aman dari traversal dan tidak mati saat error", async (t) => {
  const d = sementara();
  fs.mkdirSync(path.join(d, "public"));
  fs.writeFileSync(path.join(d, "public", "index.html"), "halo");
  fs.writeFileSync(path.join(d, "public", ".env"), "x");
  fs.writeFileSync(path.join(d, "rahasia.txt"), "x");

  const app = jieun_server();
  app.statis(path.join(d, "public"));
  app.rute("/boom", () => { throw new Error("sengaja"); });
  app.rute("/boom-async", async () => { throw new Error("sengaja"); });
  const server = app.denger(0, "127.0.0.1");
  t.after(() => server.close());
  t.mock.method(console, "error", () => {});
  await new Promise((r) => server.once("listening", r));

  // http.get tidak menormalkan "..", berbeda dengan fetch
  const status = (p) => new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port: server.address().port, path: p }, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).on("error", reject);
  });

  for (const p of ["/../rahasia.txt", "/%2e%2e/rahasia.txt", "/..%2frahasia.txt", "/..%5crahasia.txt", "/.env", "/%", "/%00"]) {
    assert.strictEqual(await status(p), 404, p);
  }
  assert.strictEqual(await status("/boom"), 500);
  assert.strictEqual(await status("/boom-async"), 500);
  assert.strictEqual(await status("/"), 200);

  // /sunda-ui.js menyertakan pasangRuntime dan helper ringkas v0.4
  const uiJs = await new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port: server.address().port, path: "/sunda-ui.js" }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve(body));
    }).on("error", reject);
  });
  assert.match(uiJs, /pasangRuntime|panjang/);
  assert.match(uiJs, /function tombol\(/);
  assert.match(uiJs, /function tulis\(/);
  assert.match(uiJs, /function itung\(/);
});
