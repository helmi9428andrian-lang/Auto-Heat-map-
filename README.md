# Auto HeatMap

Dashboard analitik penjualan mobil nasional Indonesia (MPV, SUV, Sedan) lintas 34 provinsi dan 190+ kota/kabupaten dengan peta interaktif, indikator harga OTR, visualisasi grafik beragam, mode terang/gelap, serta ekspor & impor Excel/Spreadsheet (`.xlsx`, `.ods`, `.csv`).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:3000`.

## Build Produksi

```bash
npm run build
```

Hasil build tersimpan di folder `dist/`.

## Deploy ke GitHub & Vercel

1. **Upload ke GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Auto HeatMap"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/<NAMA_REPO>.git
   git push -u origin main
   ```
2. **Deploy di Vercel**:
   - Buka [vercel.com/new](https://vercel.com/new) lalu hubungkan akun GitHub Anda.
   - Pilih repository **Auto HeatMap**.
   - Pengaturan build otomatis terbaca dari `vercel.json` (`Framework: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
   - Tidak diperlukan Environment Variable tambahan untuk menjalankan aplikasi ini.
   - Klik **Deploy**.
