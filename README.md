# F1 Race Web (Next.js) + Drag & Drop Container

# Technical Test Tasya Khaerani Janubiya

Versi web dari simulasi **Balapan F1** + **Drag & Drop Container**. UI responsif, interaktif, dan tanpa library DnD eksternal. TypeScript full-strict.

## ✨ Fitur

- 3 driver acak dari `GET /drivers?session_key=latest`
- Polling speed tiap detik dari `car_data` (fallback 150–350 km/h)
- Track 5000 m, hasil berdasarkan waktu tercepat
- Pit Stop (10% tiap 10 detik, 3–5 detik)
- Replay setelah finish
- Halaman Drag & Drop (web):
  - Drag dari rak → terbuat **ghost** di dalam container → drop valid (no overlap, in-bounds)
  - Pindah posisi item yang sudah di container
  - Simpan posisi di `localStorage`
- State global: Context API + hooks, interval **clear** (anti memory leak)
- **Auto-redirect ke `/results`** ketika balapan selesai

## 📦 Tech Stack

- Next.js (App Router), React, TypeScript
- CSS Modules (tanpa Tailwind / styled-components)
- Fetch OpenF1 API

## 🚀 Menjalankan

**Prasyarat:** Node 18+

```bash
npm install
npm run dev
# buka http://localhost:3000

```
