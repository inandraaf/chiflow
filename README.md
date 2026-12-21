# Chiflow - Cashflow Tracker

<p align="center">
  <img src="https://raw.githubusercontent.com/inandraaf/chiflow/main/public/images/logo-chiflow-horizontal.png" alt="Chiflow Logo" width="240" />
</p>

<p align="center">
  <strong>Cashflow Runway & Recurring Bills Tracker</strong> — aplikasi pelacakan keuangan pribadi dengan fitur recurring bills dan integrasi REST API untuk Hermes Agent eksternal.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-5.3-blue?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-cashflow--pg-blue?style=for-the-badge&logo=postgresql" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma-5-black?style=for-the-badge&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/NextAuth.js-4-blue?style=for-the-badge&logo=auth0" alt="NextAuth.js" />
</p>

---

## 📋 Deskripsi

Chiflow membantu Anda mengelola cashflow, melacak runway, dan mengatur tagihan berulang (recurring bills) dengan mudah. Dibangun dengan Next.js 14, PostgreSQL, Prisma ORM, dan NextAuth.js. Dilengkapi **Bot API** yang dipakai oleh **Hermes Agent eksternal** (di luar repo ini) dan **VeloPulse** untuk mencatat pengeluaran otomatis (bridge kendaraan → keuangan).

## 🚀 Tech Stack

| Kategori | Teknologi |
|----------|-----------|
| **Framework** | Next.js 14 (App Router, Server Actions) |
| **Language** | TypeScript 5.3 |
| **Database** | PostgreSQL (`cashflow-pg`) |
| **ORM** | Prisma 5.22.0 |
| **Auth** | NextAuth.js 4.24.0 (Credentials Provider) |
| **Password Hashing** | bcryptjs |
| **Validation** | Zod |
| **Bot API** | REST API + Bearer token (`BOT_API_KEY`) untuk Hermes Agent eksternal |
| **PWA** | manifest.json, service worker, icons |
| **Integrasi** | VeloPulse (bridge expense via Bot API) |

## 📁 Struktur Proyek

```
chiflow/
├── prisma/
│   ├── schema.prisma          # Database schema (termasuk PendingIngest)
│   ├── seed.ts                # Seed data awal
│   └── migrations/            # Database migrations
├── src/
│   ├── lib/                   # Prisma client, auth, bot-auth, bot-schemas, bot-format
│   ├── services/              # ledger.service.ts, runway.service.ts
│   ├── components/            # UI components (AppShell, ui/*)
│   └── middleware/            # auth.ts (guard halaman web)
├── app/                       # Next.js App Router
│   ├── auth/                  # Login & register
│   ├── dashboard/             # Dashboard, accounts, transactions, categories,
│   │                          # salary, recurring-bills, bill-payments, runway
│   └── api/
│       ├── auth/              # NextAuth + register
│       └── v1/
│           ├── bot/draft/…    # HITL draft (create/patch/cancel/confirm)
│           ├── bot/ingest/    # Bridge expense dari VeloPulse
│           └── runway/summary # Ringkasan runway untuk bot
├── public/                    # Static assets (PWA icons, manifest)
├── dokumen/                   # Dokumentasi proyek
│   ├── 00-overview-proyek.md
│   ├── 01-fondasi-database.md
│   ├── 02-auth-core-api.md
│   ├── 03-recurring-bills.md
│   ├── 04-bot-api-hermes.md
│   ├── 05-env-dev.md
│   ├── 06-pwa.md
│   └── 07-progress-tracking.md
├── .env                       # Environment variables (buat sendiri dari .env.example)
├── .env.example               # Contoh environment variables
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## 🛠️ Instalasi & Setup

### 1. Clone repository

```bash
git clone https://github.com/username/chiflow.git
cd chiflow
```

### 2. Install dependencies

```bash
npm install
```

### 3. Setup environment variables

Salin `.env.example` ke `.env` dan isi dengan kredensial Anda:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/cashflow-pg"

# NextAuth
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# Bot / VeloPulse API auth (Authorization: Bearer <BOT_API_KEY>)
BOT_API_KEY="your-bot-api-key-here"

# App
PORT=3000
```

| Variabel | Kegunaan |
|----------|----------|
| `DATABASE_URL` | Koneksi PostgreSQL `cashflow-pg` |
| `NEXTAUTH_SECRET` | Kunci rahasia NextAuth |
| `NEXTAUTH_URL` | URL aplikasi Next.js |
| `BOT_API_KEY` | Bearer token untuk `/api/v1/bot/*` dan `/api/v1/runway/*` (dipakai Hermes Agent eksternal & VeloPulse) |
| `PORT` | Port aplikasi |

> `BOT_API_KEY` **wajib** diisi. Tanpa nilai ini seluruh endpoint bot mengembalikan `500`, dan token yang salah mengembalikan `401`. Tidak ada fallback ke kredensial lain.

### 4. Setup database

Pastikan PostgreSQL berjalan dan database `cashflow-pg` sudah dibuat, lalu jalankan migration:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### 5. Jalankan development server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

## 📜 Scripts

| Script | Deskripsi |
|--------|-----------|
| `npm run dev` | Jalankan development server |
| `npm run build` | Build untuk production |
| `npm run start` | Jalankan production server |
| `npm run lint` | Jalankan ESLint |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Jalankan Prisma migration |
| `npm run prisma:seed` | Seed data awal |
| `npm run prisma:studio` | Buka Prisma Studio |

## 🗄️ Database Models

- **User** — Pengguna aplikasi
- **Account** — Akun keuangan
- **Category** — Kategori transaksi
- **Transaction** — Transaksi keuangan
- **Salary** — Data gaji
- **RecurringBill** — Tagihan berulang
- **BillPayment** — Pembayaran tagihan
- **RunwaySnapshot** — Snapshot runway
- **Session** — Session NextAuth
- **VerificationToken** — Token verifikasi
- **NextAuthAccount** — Akun OAuth NextAuth
- **PendingIngest** (`pending_ingests`) — Staging Human-in-the-Loop untuk draft dari Hermes/VeloPulse (enum `IngestSource`, `IngestTarget`, `IngestStatus`; unique `idempotency_key`; index `[status, expiresAt]`)

## 🤖 Bot API (Hermes Agent & VeloPulse)

Hermes adalah **agent AI eksternal** (di luar repo ini) yang mengakses Chiflow lewat REST API. Tidak ada kode bot Discord di dalam repo — seluruh integrasi memakai Bearer token.

Seluruh endpoint di bawah memakai `Authorization: Bearer <BOT_API_KEY>` (`src/lib/bot-auth.ts`, perbandingan `timingSafeEqual`).

| Method | Path | Fungsi |
|--------|------|--------|
| POST | `/api/v1/bot/draft` | Buat draft `pending_ingests` (idempotent via `idempotency_key`, TTL 24 jam) |
| PATCH | `/api/v1/bot/draft/[id]` | Ubah `parsed_payload` selama status `pending` (409 bila bukan) |
| POST | `/api/v1/bot/draft/[id]/cancel` | Batalkan draft (idempotent, `already_cancelled`) |
| POST | `/api/v1/bot/draft/[id]/confirm` | Commit ke ledger dalam satu transaksi; 410 bila kedaluwarsa, `already_confirmed` bila sudah confirmed |
| POST | `/api/v1/bot/ingest` | Bridge langsung dari VeloPulse (expense/income, idempotent) |
| GET | `/api/v1/bot/accounts` | Daftar akun user (`id`, `name`, `type`, `balance_idr`) untuk mapping nama → `account_id` |
| GET | `/api/v1/bot/transactions` | Daftar transaksi per rentang waktu (`today`/`7d`/`30d`/`month`/`from`-`to`, `limit`, `type`) |
| GET | `/api/v1/runway/summary` | Ringkasan runway (`force-dynamic`, `no-store`) |

Catatan perilaku:

- **Single-user fallback** — bila tidak ada `user_id`/`user_email`/`discord_user_id`, sistem memakai user pertama (`orderBy createdAt asc`) di confirm, ingest, dan runway summary.
- **Idempotency** — `idempotency_key` unik di `pending_ingests` dan `Transaction`; request duplikat mengembalikan entri yang sudah ada tanpa mengubah saldo.
- **Draft payload** — `user_id`/`user_email`/`discord_user_id` di top-level body draft otomatis di-fold ke `parsed_payload` agar tidak hilang saat confirm.
- **Middleware** — `middleware.ts` mengecualikan seluruh `/api/*`, sehingga endpoint bot tidak pernah di-redirect ke halaman login.

Contoh request lokal ada di `test-bot.http` (gitignored karena memuat API key).

## 📊 Roadmap

| Phase | Fitur | Status |
|-------|-------|--------|
| Phase 1 | Fondasi Database & Prisma | ✅ Selesai |
| Phase 2 | Auth & Core API | ✅ Selesai |
| Phase 3 | Recurring Bills | ✅ Selesai |
| Phase 4 | Bot API untuk Hermes Agent eksternal | ✅ Selesai |
| Phase 5 | Environment Config | ✅ Selesai |
| Phase 6 | PWA | ✅ Selesai |
| Phase 7 | Bot API & Human-in-the-Loop (VeloPulse) | ✅ Selesai |

Lihat detail di `dokumen/07-progress-tracking.md`.

## 🤝 Kontribusi

1. Fork repository ini
2. Buat branch fitur (`git checkout -b fitur/nama-fitur`)
3. Commit perubahan (`git commit -m 'feat: tambah fitur'`)
4. Push ke branch (`git push origin fitur/nama-fitur`)
5. Buat Pull Request

## 📄 Lisensi

MIT License. Lihat file `LICENSE` untuk detailnya.


---

Dibangun dengan ❤️ menggunakan Next.js dan PostgreSQL.
