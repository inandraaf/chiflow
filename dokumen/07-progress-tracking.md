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
| 2026-12-18 | HITL draft staging | Tabel `pending_ingests` + enum `IngestSource`/`IngestTarget`/`IngestStatus`, migration `20261218003336_add_pending_ingests` |
| 2026-12-18 | Bot API draft | `POST /api/v1/bot/draft`, `PATCH /api/v1/bot/draft/[id]`, `POST .../cancel`, `POST .../confirm` |
| 2026-12-18 | Bridge VeloPulse | `POST /api/v1/bot/ingest` — endpoint expense/income idempotent untuk VeloPulse |
| 2026-12-18 | Runway API | `GET /api/v1/runway/summary` (`force-dynamic`, `Cache-Control: no-store`) |
| 2026-12-18 | Bot auth | `src/lib/bot-auth.ts` — `requireBotAuth()` dengan `timingSafeEqual` |
| 2026-12-18 | Ledger service | `src/services/ledger.service.ts` — `resolveUser`/`resolveAccount`/`resolveCategory`/`commitLedgerEntry`/`commitBillPayment` |
| 2026-12-19 | Single-user fallback | `resolveUser` gagal & tidak ada identifier → ambil user pertama (`orderBy createdAt asc`) di confirm, ingest, dan runway summary |
| 2026-12-19 | `.gitignore` | `test-bot.http` di-ignore (berisi API key lokal) |
| 2026-12-20 | Bot auth hardening | `requireBotAuth` pakai `timingSafeEqual` + cek panjang buffer; 500 bila `BOT_API_KEY` kosong, 401 bila token salah |
| 2026-12-20 | Draft payload fix | `user_id`/`user_email`/`discord_user_id` di top-level body draft di-fold ke `parsed_payload` agar tidak hilang saat confirm |
| 2026-12-20 | Fix stale Akun/Transaksi | `public/sw.js` diubah ke network-first untuk navigasi & RSC (`_rsc`), cache-first hanya untuk aset statis; `CACHE_NAME` → `chiflow-v7`; `/dashboard/*` tidak lagi di pre-cache. `sw.js` dikecualikan dari middleware. `revalidatePath` ditambahkan di confirm route |
| 2026-12-20 | Hapus bot Discord internal | `src/bot/` (8 file) dihapus; dependency `discord.js`, `@discordjs/rest`, `dotenv` dihapus; script `npm run bot` dihapus; `DISCORD_TOKEN`/`DISCORD_CLIENT_ID` dihapus dari `.env.example`; `dokumen/04-discord-bot-hermes.md` → `04-bot-api-hermes.md`. Hermes kini agent eksternal via REST API |
| 2026-12-21 | Bot accounts API | `GET /api/v1/bot/accounts` — daftar akun user (`id`, `name`, `type`, `balance_idr`, `is_excluded_from_runway`) agar Hermes bisa mapping nama akun → `account_id` |
| 2026-12-21 | Bot transactions API | `GET /api/v1/bot/transactions` — daftar transaksi per rentang (`today`/`7d`/`30d`/`month`/`from`-`to`), `limit`, `type`, `account_id`, `category_id` + `totals` |
| 2026-12-22 | Health Check | `GET /api/v1/bot/health` — cek status database dan service, tidak memerlukan autentikasi bot |
| 2026-12-22 | Rate Limiting | `src/lib/rate-limit.ts` — in-memory rate limiter per key; diterapkan di `POST /api/v1/bot/ingest` (60 req/menit per API key) |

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
- [x] API routes core (transaksi, kategori, account, salary, runway) — diimplementasikan sebagai Server Actions di `app/actions/*.ts`

### Phase 3: Recurring Bills — SELESAI
- [x] Manajemen recurring bills
- [x] Bill payments tracking
- [x] Otomatisasi pembuatan bill

### Phase 4: Integrasi REST API untuk Hermes Agent Eksternal — SELESAI
- [x] Bot API berbasis HTTP dengan Bearer `BOT_API_KEY` (`src/lib/bot-auth.ts`)
- [x] Skema Zod (`src/lib/bot-schemas.ts`) & formatter (`src/lib/bot-format.ts`)
- [x] Endpoint `/api/v1/bot/*` dan `/api/v1/runway/summary`
- [x] Integrasi dengan database Prisma (User, Account, Transaction, RecurringBill)
- [x] ~~Bot Discord internal (`src/bot/`, `discord.js`, `DISCORD_TOKEN`)~~ — **dihapus 2026-12-20**; Hermes kini agent eksternal

### Phase 5: Environment Config — SELESAI
- [x] `.env.example` lengkap
- [x] Konfigurasi development

### Phase 6: PWA — SELESAI
- [x] manifest.json
- [x] Service worker (sw.js)
- [x] Icons (logo-chiflow.png, logo-chiflow-2.png)
- [x] Layout update (manifest link, theme-color, apple-touch-icon, service worker registration)

### Phase 7: Bot API & Human-in-the-Loop (VeloPulse) — SELESAI
- [x] Enum `IngestSource` (`discord`, `velopulse`, `web`, `auto_scheduler`), `IngestTarget` (`chiflow_expense`, `chiflow_income`, `chiflow_pay_bill`), `IngestStatus` (`pending`, `confirmed`, `cancelled`, `expired`)
- [x] Model `PendingIngest` → tabel `pending_ingests` (unique `idempotency_key`, index `[status, expiresAt]`)
- [x] Migration `20261218003336_add_pending_ingests`
- [x] `src/lib/bot-auth.ts` — `requireBotAuth()` (Bearer `BOT_API_KEY`, `timingSafeEqual`)
- [x] `src/lib/bot-schemas.ts` — Zod: `draftCreateSchema`, `draftPatchSchema`, `parsedPayloadSchema`, `ingestSchema`
- [x] `src/lib/bot-format.ts` — `buildSummaryPreview()` (format IDR)
- [x] `POST /api/v1/bot/draft` — idempotent, TTL 24 jam, HTTP 201/200
- [x] `PATCH /api/v1/bot/draft/[id]` — merge `parsed_payload`, 409 bila bukan `pending`
- [x] `POST /api/v1/bot/draft/[id]/cancel` — idempotent (`already_cancelled`)
- [x] `POST /api/v1/bot/draft/[id]/confirm` — transaksi atomik, 410 bila kedaluwarsa, `already_confirmed` bila sudah confirmed
- [x] `POST /api/v1/bot/ingest` — bridge expense/income dari VeloPulse (idempotent via `idempotencyKey`)
- [x] `GET /api/v1/bot/accounts` — daftar akun user untuk mapping nama → `account_id` oleh Hermes
- [x] `GET /api/v1/bot/transactions` — daftar transaksi per rentang waktu untuk Hermes
- [x] `GET /api/v1/runway/summary` — ringkasan runway untuk bot/VeloPulse
- [x] Single-user fallback di confirm, ingest, dan runway summary
- [x] `tsc --noEmit` lolos

## Catatan
- Database target: PostgreSQL `cashflow-pg` (external, user-provided)
- Prisma versi: 5.22.0 (downgrade dari 8 RC karena incompatibilitas)
- NextAuth versi: 4.24.0
- Next.js versi: 14.2.35
- Bot API (`/api/v1/bot/*`, `/api/v1/runway/*`) memakai `Authorization: Bearer <BOT_API_KEY>`; tidak ada fallback ke kredensial lain
- `middleware.ts` mengecualikan seluruh `/api/*` dari redirect login, jadi endpoint bot tidak pernah di-redirect ke halaman login
- `test-bot.http` berisi contoh request lokal (gitignored karena memuat API key)
