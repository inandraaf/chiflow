# Progress Tracking & Perubahan Proyek

## Nama Proyek
- **Chiflow** (sebelumnya: cashflow-runway → NexaFlow → Chiflow)

## Riwayat Perubahan

| Tanggal | Perubahan | Detail |
|---------|-----------|--------|
| 2026-12-09 | Rename project | `cashflow-runway` → `NexaFlow` → `Chiflow` |
| 2026-12-09 | Prisma schema fix | Tambah `recurringBills RecurringBill[]` pada model `Category` |
| 2026-12-09 | Prisma generate | Berhasil generate Prisma Client v5.22.0 |
| 2026-12-09 | TypeScript check | `tsc --noEmit` lolos (setelah hapus `prisma.config.ts`) |
| 2026-12-09 | Dev server | Berjalan di `http://localhost:3000` |
| 2026-12-15 | PWA service worker | Register `sw.js` di `app/layout.tsx`, cache assets, offline fallback |
| 2026-12-15 | Logo & header | Logo horizontal di mobile drawer, dark bg untuk logo putih di mobile topbar |
| 2026-12-15 | Theme persistence | localStorage untuk menyimpan preferensi tema (light/dark/system) |
| 2026-12-15 | Logo light/dark | Mapping light/dark diperbaiki, logo otomatis ganti sesuai tema |
| 2026-12-15 | Dark mode contrast | Warna token dan icon badge card dashboard diperbaiki untuk dark mode |

## Checklist Pengerjaan

### Phase 1: Fondasi Database & Prisma — SELESAI
- [x] Prisma schema dibuat (semua model)
- [x] Prisma schema validation error diperbaiki (`Category.recurringBills`)
- [x] `prisma generate` berhasil
- [x] `prisma migrate dev --name init` — tabel dibuat di `cashflow-pg`
- [x] `.env` dibuat (user: `postgres`, password: `root`)
- [x] `tsc --noEmit` lolos

### Phase 2: Auth & Core API — SELESAI
- [x] NextAuth.js setup (credentials provider)
- [x] Login/Register halaman
- [x] Protected routes (middleware)
- [x] API routes core (transaksi, kategori, account, salary, runway)

### Phase 3: Recurring Bills — SELESAI
- [x] Manajemen recurring bills
- [x] Bill payments tracking
- [x] Otomatisasi pembuatan bill

### Phase 4: Discord Bot (Hermes) — SELESAI (setup awal)
- [x] discord.js install
- [x] Bot command setup (ping, saldo, daftar, transaksi, tagihan)
- [x] Integrasi dengan database Prisma (User, Account, Transaction, RecurringBill)
- [x] Event handlers (ready, messageCreate)
- [x] npm script `bot` untuk menjalankan bot

### Phase 5: Environment Config — SELESAI
- [x] `.env.example` lengkap
- [x] Konfigurasi development

### Phase 6: PWA — SELESAI
- [x] manifest.json
- [x] Service worker (sw.js)
- [x] Icons (logo-chiflow.png, logo-chiflow-2.png)
- [x] Layout update (manifest link, theme-color, apple-touch-icon, service worker registration)

## Catatan
- Database target: PostgreSQL `cashflow-pg` (external, user-provided)
- Prisma versi: 5.22.0 (downgrade dari 8 RC karena incompatibilitas)
- NextAuth versi: 4.24.0
- Next.js versi: 14.2.35
