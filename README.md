# Chiflow - Cashflow Tracker

<p align="center">
  <img src="https://raw.githubusercontent.com/inandraaf/chiflow/main/public/images/logo-chiflow-horizontal.png" alt="Chiflow Logo" width="240" />
</p>

<p align="center">
  <strong>Cashflow Runway & Recurring Bills Tracker</strong> — aplikasi pelacakan keuangan pribadi dengan fitur recurring bills dan integrasi Discord bot (Hermes).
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

Chiflow membantu Anda mengelola cashflow, melacak runway, dan mengatur tagihan berulang (recurring bills) dengan mudah. Dibangun dengan Next.js 14, PostgreSQL, Prisma ORM, dan NextAuth.js.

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
| **Discord Bot** | discord.js (Hermes) |
| **PWA** | manifest.json, service worker, icons |

## 📁 Struktur Proyek

```
chiflow/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── migrations/            # Database migrations
├── src/
│   ├── lib/                   # Utility & Prisma client
│   └── app/                   # Next.js App Router
├── public/                    # Static assets (PWA icons, manifest)
├── dokumen/                   # Dokumentasi proyek
│   ├── 00-overview-proyek.md
│   ├── 01-fondasi-database.md
│   ├── 02-auth-core-api.md
│   ├── 03-recurring-bills.md
│   ├── 04-discord-bot-hermes.md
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

# Discord Bot (Hermes)
DISCORD_TOKEN="your-discord-bot-token"
DISCORD_CLIENT_ID="your-discord-client-id"

# App
PORT=3000
```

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

## 📊 Roadmap

| Phase | Fitur | Status |
|-------|-------|--------|
| Phase 1 | Fondasi Database & Prisma | ✅ Selesai |
| Phase 2 | Auth & Core API | ✅ Selesai |
| Phase 3 | Recurring Bills | ✅ Selesai |
| Phase 4 | Discord Bot (Hermes) | ✅ Selesai |
| Phase 5 | Environment Config | ✅ Selesai |
| Phase 6 | PWA | ✅ Selesai |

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
