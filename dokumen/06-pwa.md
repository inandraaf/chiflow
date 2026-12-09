# Phase 6 — PWA (Progressive Web App)

## Tujuan
Mengaktifkan fitur PWA pada aplikasi Next.js agar dapat diakses lewat browser HP tanpa perlu install app native. Pengguna dapat menambahkan aplikasi ke layar utama (Add to Home Screen) dan mengakses fitur cashflow/runway/tagihan dari perangkat mobile.

## Tech Stack
- Next.js (App Router)
- `next-pwa` atau konfigurasi manual PWA
- Web App Manifest (`manifest.json`)
- Service Worker
- Ikon PWA (berbagai ukuran)

## Target File
| File | Deskripsi |
|------|-----------|
| `public/manifest.json` | Web App Manifest |
| `public/sw.js` | Service Worker |
| `public/icons/icon-192x192.png` | Ikon PWA 192px |
| `public/icons/icon-512x512.png` | Ikon PWA 512px |
| `app/layout.tsx` | Tambahkan meta tag PWA (theme-color, display, dll.) |
| `next.config.js` | Konfigurasi PWA (jika menggunakan next-pwa) |
| `src/components/pwa-install-prompt.tsx` | Prompt install PWA (opsional) |

## Web App Manifest (`manifest.json`)
```json
{
  "name": "Cashflow Runway & Recurring Bills",
  "short_name": "Cashflow Runway",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#3b82f6",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

## Edge Case yang Harus Diantisipasi
1. **iOS Safari** — Tidak sepenuhnya mendukung PWA standalone, perlu meta tag tambahan (`apple-mobile-web-app-capable`, dll.)
2. **Service Worker cache** — Cache yang lama dapat menampilkan data usang, perlu strategi cache invalidation
3. **Offline mode** — Aplikasi harus tetap dapat diakses (read-only) saat offline, sinkronisasi saat online kembali
4. **Install prompt** — Beberapa browser tidak menampilkan install prompt otomatis, perlu custom prompt
5. **UKuran ikon** — Perlu berbagai ukuran untuk berbagai perangkat (192, 512, 180 untuk iOS, dll.)

## Langkah Verifikasi
1. `npm run build` — Build berhasil dengan PWA konfigurasi
2. Buka aplikasi di browser HP → muncul prompt "Add to Home Screen"
3. Tambahkan ke layar utama → aplikasi terbuka dalam mode standalone (tanpa address bar)
4. Service Worker terdaftar (cek di Application tab DevTools)
5. Manifest valid (cek di Application > Manifest)
6. Ikon PWA muncul di layar utama HP
7. Aplikasi dapat diakses offline (halaman dasar)

## Dependensi
- Phase 1 (Fondasi & Database)
- Phase 2 (Auth & Core API)

## Catatan
PWA diimplementasikan setelah core aplikasi selesai (fase 1-5). Fokus utama adalah agar aplikasi dapat diakses nyaman lewat browser HP tanpa perlu install app native dari App Store/Google Play.