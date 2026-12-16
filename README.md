# KHGT Muhammadiyah Dashboard (Next.js) + Rainmeter Proxy

Website jadwal sholat dinamis berbasis lokasi & waktu perangkat (dengan evaluasi status waktu sholat aktif & navigasi jadwal -2 hari s.d. +5 hari), countdown bulan Ramadan, pengingat H-5 Hari Besar Islam & Puasa Sunnah, serta kalender ganda 3-in-1 6 baris tetap (versi Masehi & versi Hijriah KHGT Muhammadiyah lengkap dengan Pasaran Jawa), dilengkapi endpoint ringan (`/api/desktop`) untuk Rainmeter `WebParser`.

## Menjalankan di Lokal
```bash
npm install
npm run dev
```
Buka `http://localhost:3000` di browser.

## Deploy ke Vercel
1. Push folder ini ke repository GitHub, lalu import ke Vercel.
2. Tambahkan Environment Variable di Vercel:
   - `KHGT_API_BASE` = `https://api-khgt.muhammadiyah.or.id`
