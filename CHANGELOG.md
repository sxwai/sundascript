# Changelog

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
