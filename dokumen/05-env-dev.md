# Phase 5 — Environment & Konfigurasi Development

## Tujuan
Mengatur environment variable dan konfigurasi development agar aplikasi Next.js dapat berjalan secara lokal. PostgreSQL `cashflow-pg` dihosting terpisah (disiapkan oleh user).

## Tech Stack
- Node.js 20 + TypeScript
- Next.js (App Router)
- PostgreSQL `cashflow-pg` (external, disiapkan oleh user)
- Prisma ORM

## Target File
| File | Deskripsi |
|------|-----------|
| `.env.example` | Contoh variabel environment (tidak di-commit) |
| `.env` | Variabel environment lokal (gitignored) |
| `src/config/env.ts` | Validasi environment variable saat startup |
| `package.json` | Dependensi dan scripts development |

## Environment Variable yang Diperlukan
| Variabel | Deskripsi | Contoh |
|----------|-----------|--------|
| `DATABASE_URL` | Koneksi PostgreSQL `cashflow-pg` | `postgresql://user:pass@localhost:5432/cashflow-pg` |
| `NEXTAUTH_SECRET` | Kunci rahasia NextAuth | `openssl rand -base64 32` |
| `NEXTAUTH_URL` | URL aplikasi Next.js | `http://localhost:3000` |
| `BOT_API_KEY` | Bearer token untuk `/api/v1/bot/*` & `/api/v1/runway/*` (Hermes Agent eksternal + VeloPulse) | `openssl rand -hex 16` |
| `PORT` | Port aplikasi | `3000` |

## Edge Case yang Harus Diantisipasi
1. **Environment variable hilang** — Aplikasi gagal start dengan pesan error yang informatif
2. **DATABASE_URL salah** — Tidak dapat terhubung ke PostgreSQL `cashflow-pg`
3. **Port sudah digunakan** — Port 3000 sudah terpakai oleh proses lain
4. **Prisma Client tidak di-generate** — `npx prisma generate` harus dijalankan sebelum dev

## Langkah Verifikasi
1. `cp .env.example .env` — Buat file environment lokal
2. Isi `DATABASE_URL` dengan kredensial PostgreSQL `cashflow-pg`
3. `npx prisma generate` — Generate Prisma Client
4. `npx prisma migrate dev --name init` — Jalankan migration
5. `npm run dev` — Aplikasi Next.js berjalan di `http://localhost:3000`
6. `tsc --noEmit` — TypeScript typecheck lolos
7. Aplikasi dapat terhubung ke PostgreSQL `cashflow-pg`

## Dependensi
- Phase 1 (Fondasi & Database)

## Catatan
PostgreSQL `cashflow-pg` disiapkan oleh user secara terpisah. Deployment production akan dipikirkan di fase selanjutnya.