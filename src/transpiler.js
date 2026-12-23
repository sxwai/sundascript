const { tokenize } = require("./lexer");
const { inti, global_ } = require("./keywords");

const ABAIKAN = ["SPACE", "NEWLINE", "COMMENT"];
// Jika baris berakhir dengan simbol ini, pernyataan masih berlanjut.
const SAMBUNG = new Set(["+", "-", "*", "/", "%", "=", ",", ".", "?", ":", "&&", "||", "<", ">", "<=", ">=", "==", "===", "!=", "!=="]);
const SAMBUNG_KATA = new Set(["jeung", "atawa", "sarua", "beda", "lain"]);

// Singkatan & gaya santai keyword (ramah pemula)
const ALIAS_PENDEK = {
  mun: "upami",
  lamun: "upami",
  fn: "fungsi",
  balek: "balikkeun",
  cetak: "tampilkeun",
};

function buatError(pesan, baris, tip) {
  const err = new Error(pesan);
  err.sundaLine = baris;
  err.sundaMessage = pesan;
  err.sundaTip = tip;
  return err;
}

const has = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);

function terjemahkan(tokens, barisAwal) {
  const out = [];
  const blok = []; // { jenis, baris, dalam }
  let baris = barisAwal;
  let dalam = 0; // kedalaman () [] {}
  let header = null; // upami/salila/unggal/kelas/tampilkeun yang menunggu akhir baris
  let fn = null; // fungsi yang menunggu ")" parameternya
  let prev = null; // token bermakna sebelumnya
  let barisPrev = 0;

  const berikut = (i) => {
    for (let j = i + 1; j < tokens.length; j++) {
      if (!ABAIKAN.includes(tokens[j].type)) return { t: tokens[j], j };
    }
    return { t: null, j: tokens.length };
  };

  // Sisipkan penutup sebelum spasi/komentar di ujung baris.
  const tutupHeader = () => {
    let k = out.length;
    while (k > 0 && out[k - 1].abaikan) k--;
    out.splice(k, 0, { s: header.tutup });
    if (header.blok) blok.push({ jenis: header.blok, baris: header.baris, dalam });
    header = null;
  };

  const tulis = (s, abaikan = false) => out.push({ s, abaikan });

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];

    if (ABAIKAN.includes(t.type)) {
      const barisBaru = (t.value.match(/\n/g) || []).length;
      if (t.type === "NEWLINE" && header && dalam === header.dalam) {
        const lanjut = prev && (SAMBUNG.has(prev.value) || SAMBUNG_KATA.has(prev.value));
        const { t: n } = berikut(i);
        const diawali = n && (SAMBUNG_KATA.has(n.value) || [".", "?.", "&&", "||", "+", "?"].includes(n.value));
        if (!lanjut && !diawali) tutupHeader();
      }
      baris += barisBaru;
      tulis(t.value, true);
      continue;
    }

    const awal = !prev || barisPrev < baris || [";", "{", "}", ")", "beres", "sanes"].includes(prev.value);
    const properti = prev && (prev.value === "." || prev.value === "?.");
    let hasil = t.value;

    if (t.type === "TEMPLATE") {
      hasil = t.parts.map((p) => (typeof p === "string" ? p : terjemahkan(p, baris))).join("");
    } else if (t.type === "PUNCT") {
      if (["(", "[", "{"].includes(t.value)) dalam++;
      if ([")", "]", "}"].includes(t.value)) {
        if (header && dalam === header.dalam) tutupHeader();
        dalam--;
        if (fn && t.value === ")" && dalam === fn.dalam) {
          hasil = ") {";
          blok.push({ jenis: "fungsi", baris: fn.baris, dalam });
          fn = null;
        }
      }
      if (t.value === ";" && header && dalam === header.dalam) tutupHeader();
    } else if (t.type === "WORD" && !properti) {
      const { t: n, j } = berikut(i);
      const kunci = n && n.value === ":" && prev && (prev.value === "{" || prev.value === ",");
      const kata = !kunci && has(ALIAS_PENDEK, t.value) ? ALIAS_PENDEK[t.value] : t.value;
      const atas = blok[blok.length - 1];

      if (kunci) {
        hasil = kata;
      } else if (kata === "beres") {
        if (header && dalam === header.dalam) tutupHeader();
        if (!blok.length) {
          throw buatError("Aya 'beres' tapi teu aya blok anu dibuka.", baris, "Hapus 'beres' di baris ieu atawa pariksa blok di luhurna.");
        }
        blok.pop();
        hasil = "}";
      } else if (kata === "sanes") {
        const elseIf = n && (n.value === "upami" || n.value === "mun" || n.value === "lamun");
        if (!atas || atas.jenis !== "upami") {
          throw buatError(`Aya '${elseIf ? "sanes upami" : "sanes"}' tapi teu aya 'upami' di luhurna.`, baris, "Pastikeun 'sanes' aya di jero blok 'upami ... beres'.");
        }
        if (elseIf) {
          tulis("} else if (");
          header = { tutup: ") {", dalam, baris };
          i = j;
          while (tokens[i + 1] && tokens[i + 1].type === "SPACE") i++;
          prev = { value: "(" };
          barisPrev = baris;
          continue;
        }
        hasil = "} else {";
      } else if (awal && (kata === "upami" || kata === "salila" || kata === "unggal" || kata === "kelas")) {
        if (!n) throw buatError(`'${kata}' can lengkep.`, baris, `Tuliskeun sambungan sanggeus '${kata}'.`);
        const bentuk = {
          upami: ["if (", ") {"],
          salila: ["while (", ") {"],
          unggal: ["for (const ", ") {"],
          kelas: ["class ", " {"],
        }[kata];
        tulis(bentuk[0]);
        header = { tutup: bentuk[1], dalam, baris, blok: kata };
        while (tokens[i + 1] && tokens[i + 1].type === "SPACE") i++;
        prev = { value: "(" };
        barisPrev = baris;
        continue;
      } else if (kata === "ti" && header && header.blok === "unggal") {
        hasil = "of";
      } else if (kata === "fungsi") {
        fn = { dalam, baris, tungguNama: true };
        if (atas && atas.jenis === "kelas" && atas.dalam === dalam && (awal || prev.value === "static" || prev.value === "async")) {
          while (tokens[i + 1] && tokens[i + 1].type === "SPACE") i++;
          hasil = "";
        } else {
          hasil = "function";
        }
      } else if (kata === "wangun" && fn && fn.tungguNama) {
        fn.tungguNama = false;
        hasil = "constructor";
      } else if (kata === "tampilkeun") {
        const panggil = tokens[i + 1] && tokens[i + 1].value === "(";
        if (panggil) {
          hasil = "console.log";
        } else {
          tulis("console.log(");
          header = { tutup: ");", dalam, baris };
          while (tokens[i + 1] && tokens[i + 1].type === "SPACE") i++;
          prev = { value: "(" };
          barisPrev = baris;
          continue;
        }
      } else if (kata === "pakai") {
        if (n && n.type === "STRING") {
          hasil = `require(${n.value})`;
          i = j;
        } else {
          hasil = "require";
        }
      } else if (has(inti, kata)) {
        hasil = inti[kata];
      } else if (has(global_, kata)) {
        hasil = global_[kata];
      }
    }

    tulis(hasil);
    if (fn && fn.tungguNama && t.value !== "fungsi" && t.value !== "fn" && t.value !== "constructor") {
      fn.tungguNama = false;
    }
    prev = t;
    barisPrev = baris;
  }

  if (header) tutupHeader();
  if (blok.length || fn) {
    const b = blok[blok.length - 1] || { jenis: "fungsi", baris: fn.baris };
    throw buatError(
      `Blok '${b.jenis}' di baris ${b.baris} can ditutup ku 'beres'.`,
      b.baris,
      `Tambahkeun 'beres' di akhir blok '${b.jenis}' eta.`
    );
  }

  return out.map((o) => o.s).join("");
}

function transpile(kodeSunda) {
  return terjemahkan(tokenize(kodeSunda.replace(/^\uFEFF/, "")), 1);
}

module.exports = { transpile };