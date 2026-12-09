# Overview & Deskripsi Proyek — Cashflow Runway & Recurring Bills Tracker

## 1. Deskripsi Singkat
Aplikasi fullstack untuk pelacakan cashflow, perhitungan runway (sisa waktu sebelum uang habis), dan manajemen tagihan berulang (recurring bills). Dilengkapi dengan Discord bot (Hermes) untuk notifikasi dan query melalui Discord. Dibangun dengan Next.js, PostgreSQL `cashflow-pg`, Prisma, dan NextAuth.js.

## 2. Tujuan Proyek
- Membantu pengguna memantau saldo dan pengeluaran per account (bank, e-wallet, tunai)
- Menghitung runway berdasarkan total balance dan monthly burn rate
- Melacak tagihan berulang dengan jadwal pembayaran otomatis
- Memberikan notifikasi dan akses cepat melalui Discord bot
- Memastikan integritas data dengan transaksi atomik dan idempotency key

## 3. Fitur Utama

| Modul | Fitur |
|-------|-------|
| **Auth** | Login/register dengan email & password (NextAuth.js), session management |
| **Account** | CRUD account (bank, e-wallet, cash), track balance, exclude dari runway |
| **Transaksi** | Pemasukan & pengeluaran, atomik update saldo, idempotency key |
| **Gaji** | Pengaturan gaji harian/bulanan, hitung hari hingga gajian berikutnya |
| **Runway** | Perhitungan runway (hari tersisa), monthly burn, total balance |
| **Kategori** | CRUD kategori pemasukan/pengeluaran |
| **Tagihan Berulang** | CRUD recurring bill, hitung next due date, pembayaran atomik |
| **Discord Bot** | Slash commands: /saldo, /runway, /tagihan, /bayar, /link |
| **Notifikasi** | Notifikasi otomatis tagihan mendatang via Discord |

## 4. Tech Stack
| Layer | Teknologi |
|-------|-----------|
| Frontend + Backend | Next.js (App Router, TypeScript, Server Actions) |
| Database | PostgreSQL (`cashflow-pg`) |
| ORM | Prisma |
| Auth | NextAuth.js (credentials) |
| Discord Bot | discord.js (hosted lokal) |
| Environment | Node.js 20, `.env` |
| Development | `npm run dev`, `tsc`, `prisma migrate` |

## 5. Scope (Included vs Excluded)

### Included (Fase 1–5)
- Next.js fullstack dengan App Router
- PostgreSQL `cashflow-pg` + Prisma schema lengkap
- NextAuth.js login/register
- CRUD account, transaksi, kategori, gaji, runway
- Recurring bill dengan pembayaran atomik + idempotency key
- Discord bot (Hermes) hosted di server lokal
- Environment & konfigurasi development

### Included (Fase 1–6)
- Next.js fullstack dengan App Router
- PostgreSQL `cashflow-pg` + Prisma schema lengkap
- NextAuth.js login/register
- CRUD account, transaksi, kategori, gaji, runway
- Recurring bill dengan pembayaran atomik + idempotency key
- Discord bot (Hermes) hosted di server lokal
- Environment & konfigurasi development
- **PWA (Progressive Web App)** — Akses lewat browser HP tanpa install app native

### Excluded (Fase Selanjutnya)
- Deployment production (VPS, Railway, Render, dll.)
- CI/CD pipeline
- Frontend mobile native (khusus iOS/Android store)
- Multi-currency exchange rate otomatis
- Email notification
- Payment gateway (Midtrans, Xendit, dll.)

## 6. Edge Case Utama yang Diantisipasi

| Area | Edge Case |
|------|-----------|
| **Transaksi** | Saldo tidak cukup → rollback; `idempotencyKey` duplikat → tidak ada duplikasi |
| **Runway** | `dailyBurn = 0` → Infinity; semua account excluded → runway = 0 |
| **Gaji** | Pembagian nol saat `daysUntilPayday = 0`; payDay 31 di Februari |
| **Tagihan** | dayOfMonth 31 di bulan pendek; concurrent payment → locking |
| **Account** | Hapus account dengan transaksi → blokir/soft delete |
| **Auth** | Email duplikat; session expired; token invalid |
| **Discord** | User belum link akun; DM ditutup; channel tidak ada |

## 7. Struktur Fase Implementasi

| Phase | Fokus | File Dokumen |
|-------|-------|--------------|
| 1 | Fondasi & Database | `01-fondasi-database.md` |
| 2 | Auth & Core API | `02-auth-core-api.md` |
| 3 | Recurring Bills Tracker | `03-recurring-bills.md` |
| 4 | Discord Bot (Hermes) | `04-discord-bot-hermes.md` |
| 5 | Environment & Konfigurasi Dev | `05-env-dev.md` |
| 6 | PWA (Progressive Web App) | `06-pwa.md` |

## 8. Definition of Done (Seluruh Proyek)
- [ ] `tsc --noEmit` lolos tanpa error
- [ ] `npm run build` berhasil
- [ ] Semua unit + integration test lolos
- [ ] `npm run lint` lolos
- `npm run dev` berjalan tanpa error
- Semua endpoint/Server Actions merespons dengan status code benar
- Discord bot online dan semua slash command merespons
- Semua edge case telah diuji dan ditangani

## 9. Catatan
- PostgreSQL `cashflow-pg` disiapkan oleh user secara terpisah (tidak melalui Docker)
- Fokus development only; deployment production akan dipikirkan di fase selanjutnya
- Dokumentasi ini dibuat sebelum implementasi dimulai