# SundaScript

Bahasa pemrograman & mini web framework (*transpiler* ke JavaScript) bergaya santai dengan sintaks bahasa Sunda. Tanpa kurung kurawal `{}` yang bikin pusing—semua blok ditutup dengan **`beres`**, dan mendukung **SundaWeb** (backend) serta **SundaUI** (frontend).

---

## Instalasi

Install secara global langsung dari GitHub:

```bash
npm install -g github:sxwai/sundascript
```

Atau *clone* manual untuk pengembangan lokal:

```bash
git clone https://github.com/sxwai/sundascript.git
cd sundascript
npm link
```

---

## Cara Pakai (CLI)

| Perintah | Fungsi |
| --- | --- |
| `sunda anyar <nama-project>` | Membuat template project full-stack baru (`server.sunda`, `public/index.html`, `public/app.sunda`) |
| `sunda jalankeun <file.sunda>` | Menjalankan file SundaScript secara langsung |
| `sunda bangun <file.sunda>` | Mengubah (transpile) file `.sunda` menjadi file `.js` |

### Mulai Cepat

```bash
# 1. Buat project baru dari template
sunda anyar web-kuring

# 2. Masuk ke folder project
cd web-kuring

# 3. Jalankan server
sunda jalankeun server.sunda
```

Buka **`http://localhost:3000`** di browser untuk melihat hasilnya.

---

## Contoh Kode

```text
tampilkeun "Hello Sunda"

fungsi predikat(nilai)
  upami nilai >= 80
    balikkeun "Alus"
  sanes upami nilai >= 60
    balikkeun "Cukup"
  sanes
    balikkeun "Diajar deui"
  beres
beres

tetep daftar = [90, 70, 40]
unggal n ti daftar
  tampilkeun `${n}: ${predikat(n)}`
beres

kelas Ucing
  fungsi wangun(ngaran)
    abdi.ngaran = ngaran
  beres
  fungsi sora()
    balikkeun abdi.ngaran + ": meong"
  beres
beres

tampilkeun anyar Ucing("Emeng").sora()
```

---

## Daftar Keyword Utama

### Sintaks Dasar & Kontrol Alur

| SundaScript | JavaScript | Keterangan |
| --- | --- | --- |
| `ieu` | `let` | Variabel yang bisa diubah |
| `tetep` | `const` | Variabel tetap |
| `fungsi` | `function` | Deklarasi fungsi |
| `balikkeun` | `return` | Mengembalikan nilai |
| `upami` | `if` | Percabangan |
| `sanes upami` | `else if` | Percabangan alternatif |
| `sanes` | `else` | Kondisi selain itu |
| `salila` | `while` | Perulangan |
| `unggal x ti daftar` | `for (const x of daftar)` | Perulangan isi array |
| `eureun` / `teruskeun` | `break` / `continue` | Kontrol perulangan |
| `beres` | `}` | Penutup blok (`upami`, `salila`, `unggal`, `fungsi`, `kelas`) |
| `tampilkeun` | `console.log(...)` | Menampilkan output ke konsol |
| `kelas` / `anyar` / `abdi` | `class` / `new` / `this` | Dasar OOP |
| `turunan` / `indung` / `wangun` | `extends` / `super` / `constructor` | Pewarisan |

### Nilai & Operator

| SundaScript | JavaScript |
| --- | --- |
| `bener` / `salah` | `true` / `false` |
| `kosong` / `teu_aya` | `null` / `undefined` |
| `sarua` / `beda` | `===` / `!==` |
| `jeung` / `atawa` / `lain` | `&&` / `\|\|` / `!` |

### DOM, Konsol, & Utilitas

Alias properti dan method (mis. `panjang`, `nilai`, `teangan`) bekerja lewat runtime, jadi properti buatanmu sendiri dengan nama sama tidak diubah. Di browser, muat `/sunda-ui.js` sebelum file `.sunda`.

| SundaScript | JavaScript |
| --- | --- |
| `dokumen` / `jandela` / `awak` | `document` / `window` / `body` |
| `teangan` / `teangan_kabeh` / `teangan_id` | `querySelector` / `querySelectorAll` / `getElementById` |
| `jieun_elemen` / `tambah_anak` / `hapus_elemen` | `createElement` / `appendChild` / `remove` |
| `eusi_teks` / `eusi_html` / `nilai` | `textContent` / `innerHTML` / `value` |
| `tambah_acara` | `addEventListener` |
| `gaya` / `warna` / `latar` | `style` / `color` / `backgroundColor` |
| `beja` / `tanya` / `pastikeun` | `alert` / `prompt` / `confirm` |
| `konsol.catat` / `peringatan` / `salahna` | `console.log` / `warn` / `error` |
| `cokot` / `jadi_json` / `teras` / `gagal` | `fetch` / `json` / `then` / `catch` |
| `panjang` / `dorong` / `tarik` / `gabung` / `potong` | `length` / `push` / `pop` / `join` / `slice` |
| `huruf_gede` / `huruf_leutik` | `toUpperCase` / `toLowerCase` |
| `ubah_json` / `baca_json` | `JSON.stringify` / `JSON.parse` |
| `itung_bulat` / `itung_turun` / `itung_naek` / `acak` | `Math.round` / `Math.floor` / `Math.ceil` / `Math.random` |

---

## Hasil `sunda bangun`

File `.js` hasil build sudah memuat runtime. Jika memakai `jieun_server`, project tersebut perlu memasang paket ini (`npm install github:sxwai/sundascript`).

## Pengembangan

```bash
npm test
```

---

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE).