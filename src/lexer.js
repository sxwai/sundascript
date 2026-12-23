// Lexer: memecah kode jadi token supaya string, komentar, dan regex tidak ikut diterjemahkan.
const POLA = [
  ["NEWLINE", /\r?\n/y],
  ["SPACE", /[^\S\r\n]+|\r/y],
  ["COMMENT", /\/\/[^\r\n]*|\/\*[\s\S]*?\*\//y],
  ["STRING", /"(?:\\[\s\S]|[^"\\\r\n])*"|'(?:\\[\s\S]|[^'\\\r\n])*'/y],
  ["WORD", /[\p{L}_$][\p{L}\p{N}_$]*/uy],
  ["NUMBER", /\d[\w.]*/y],
  ["PUNCT", /\?\.|=>|\+\+|--|&&|\|\||[=!]==?|[<>]=|[\s\S]/y],
];
const REGEX = /\/(?![*/])(?:\\.|\[(?:\\.|[^\]\\\r\n])*\]|[^/\\\r\n[])+\/[a-z]*/y;

function cocok(pola, kode, i) {
  pola.lastIndex = i;
  const m = pola.exec(kode);
  return m && m[0];
}

// "/" dianggap awal regex kalau sebelumnya bukan nilai.
function bisaRegex(prev) {
  if (!prev) return true;
  if (prev.type === "WORD") return ["balikkeun", "balek", "return", "upami", "mun", "lamun", "salila"].includes(prev.value);
  if (["NUMBER", "STRING", "TEMPLATE", "REGEX"].includes(prev.type)) return false;
  return ![")", "]", "}", "++", "--"].includes(prev.value);
}

function scan(kode, i, diInterpolasi) {
  const tokens = [];
  let prev = null;
  let kurawal = 0;

  while (i < kode.length) {
    if (diInterpolasi) {
      if (kode[i] === "}" && kurawal === 0) return { tokens, i };
      if (kode[i] === "{") kurawal++;
      if (kode[i] === "}") kurawal--;
    }

    let token = null;
    if (kode[i] === "`") {
      const t = template(kode, i);
      token = { type: "TEMPLATE", parts: t.parts, value: kode.slice(i, t.i) };
    } else if (kode[i] === "/" && bisaRegex(prev)) {
      const value = cocok(REGEX, kode, i);
      if (value) token = { type: "REGEX", value };
    }
    if (!token) {
      for (const [type, pola] of POLA) {
        const value = cocok(pola, kode, i);
        if (value) {
          token = { type, value };
          break;
        }
      }
    }

    tokens.push(token);
    if (!["SPACE", "NEWLINE", "COMMENT"].includes(token.type)) prev = token;
    i += token.value.length;
  }
  return { tokens, i };
}

function template(kode, i) {
  const parts = [];
  let teks = "`";
  i++;
  while (i < kode.length && kode[i] !== "`") {
    if (kode[i] === "\\") {
      teks += kode.slice(i, i + 2);
      i += 2;
    } else if (kode.startsWith("${", i)) {
      parts.push(teks + "${");
      const dalam = scan(kode, i + 2, true);
      parts.push(dalam.tokens);
      i = dalam.i + 1;
      teks = "}";
    } else {
      teks += kode[i++];
    }
  }
  parts.push(teks + (kode[i] === "`" ? "`" : ""));
  return { parts, i: i + 1 };
}

function tokenize(kode) {
  return scan(kode, 0, false).tokens;
}

module.exports = { tokenize };
