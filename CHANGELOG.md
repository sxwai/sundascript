# Changelog

## 0.4.0

### Perbaikan
- `/sunda-ui.js` sekarang memuat `pasangRuntime`, jadi alias seperti `.panjang`, `.dorong`, dan `.huruf_gede` benar-benar jalan di browser.
- `server.close()` menutup `fs.watch` dan koneksi SSE (tidak lagi menggantung saat test/exit).
- `app.denger(port, host)` sekarang menghormati argumen `host` dan pengaman proses tidak lagi didaftarkan berulang kali.
- `wangun` sebagai nama parameter fungsi tidak lagi berubah menjadi `constructor`.
- Regex setelah `balek`, `mun`, dan `lamun` sekarang terbaca dengan benar oleh lexer.
- `server.sunda` contoh diperbaiki (sebelumnya memanggil `public/app.sunda` sebagai modul backend).
- Typo pesan CLI `sunda -tulungan` diperbaiki menjadi `sunda tulungan`.

### Baru (Gaya Ringkas & Ramah Pemula)
- Alias `lamun` (setara `upami` / `mun`), plus dukungan `sanes lamun`, `fn`, `balek`, `cetak`.
- Helper DOM ringkas SundaUI v0.4: `kotak`, `judul`, `paragraf`, `tombol`, `baris_list`, `tulis`, `hapus`, `itung`.
- Helper backend `await req.baca_json()` untuk membaca body JSON di `app.kirim_rute`.
- Template `sunda anyar` sekarang memakai gaya ringkas SundaUI v0.4.

## 0.3.0

### Keamanan
- Server statis tidak bisa lagi membaca file di luar folder `public` atau file tersembunyi.
- Error di handler menghasilkan status 500, server tidak mati.

### Perbaikan
- Kunci objek seperti `nilai` atau `panjang` tidak lagi diganti namanya.
- `kelas` dengan method, komentar di ujung baris, `${...}` dalam template string, dan `beres, 1000)` sekarang jalan.
- `bangun` tidak lagi menimpa file sumber atau file `.js` tulisan tangan.
- Error menunjuk file dan baris yang benar.
- Template `sunda anyar` menampilkan teks di daftar.

### Baru
- `unggal ... ti`, `eureun`, `teruskeun`, `turunan`, `indung`, `wangun`.

### Perubahan yang bisa memutus kode lama
- Alias properti sekarang lewat runtime: halaman wajib memuat `/sunda-ui.js`.
- `awak` dipakai sebagai `dokumen.awak`.
- `jalankeun` dan `bangun` mewajibkan ekstensi `.sunda`.
- `src/ui.sunda` (rusak dan tidak dipakai) dihapus.
