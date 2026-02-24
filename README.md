# Dashboard Kalender Pembelajaran 2026
**Pusdiklat Anggaran & Perbendaharaan**

Dashboard interaktif untuk visualisasi Kalender Pembelajaran Pusdiklat AP Tahun 2026.

## Fitur
- 📊 6 chart interaktif (Bar, Area, Donut, Pie, Horizontal Bar, Stacked Bar)
- 🔍 Filter: Bulan, Penyelenggara, Metode, Rumpun
- 📈 KPI Cards: Total Peserta, Total Jamlat, Total Pelatihan
- ⬇ Export ke CSV & Excel
- 🖨 Print / Export PDF (via browser print)
- 📄 Tabel data dengan pagination

---

## 🚀 Deploy ke Vercel (3 Langkah)

### Langkah 1 — Upload ke GitHub
1. Buka [github.com](https://github.com) → Login → **New repository**
2. Beri nama repo, misal: `pusdiklat-dashboard`
3. Klik **Create repository**
4. Upload semua file dari folder ini (drag & drop atau gunakan GitHub Desktop)

### Langkah 2 — Connect ke Vercel
1. Buka [vercel.com](https://vercel.com) → Login dengan akun GitHub
2. Klik **Add New... → Project**
3. Pilih repo `pusdiklat-dashboard` → Klik **Import**
4. Biarkan semua setting default → Klik **Deploy**

### Langkah 3 — Akses URL Publik
- Setelah deploy (~2 menit), Vercel akan memberikan URL seperti:
  `https://pusdiklat-dashboard.vercel.app`
- URL ini langsung bisa diakses publik tanpa login!

---

## Jalankan Lokal

```bash
npm install
npm start
```

Buka [http://localhost:3000](http://localhost:3000)

## Build untuk Production

```bash
npm run build
```

---

## Tech Stack
- React 18
- Recharts (visualisasi)
- SheetJS / XLSX (export Excel)
- Vercel (hosting)
