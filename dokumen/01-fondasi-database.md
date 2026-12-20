# Phase 1 — Fondasi & Database

## Tujuan
Menyusun fondasi proyek: inisialisasi Next.js, setup TypeScript, koneksi PostgreSQL `cashflow-pg` via Prisma, dan desain schema database lengkap.

## Tech Stack
- Next.js (App Router, TypeScript)
- PostgreSQL (`cashflow-pg`)
- Prisma ORM

## Target File
| File | Deskripsi |
|------|-----------|
| `package.json` | Dependensi proyek |
| `tsconfig.json` | Konfigurasi TypeScript strict mode |
| `.env.example` | Contoh variabel environment (tidak di-commit) |
| `.gitignore` | File yang diabaikan git |
| `app/layout.tsx` | Root layout Next.js |
| `prisma/schema.prisma` | Schema database Prisma |
| `prisma/seed.ts` | Data seed awal |
| `src/lib/prisma.ts` | Prisma Client singleton |

## Schema Database (Prisma Models)

```prisma
// User (NextAuth + custom)
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  passwordHash  String?
  name          String?
  role          String    @default("USER")
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  accounts      Account[]
  transactions  Transaction[]
  categories    Category[]
  salaries      Salary[]
  recurringBills RecurringBill[]
  runways       RunwaySnapshot[]
  sessions      Session[]
  accounts      Account[] // NextAuth accounts
}

// Account (rekening / dompet)
model Account {
  id                   String   @id @default(cuid())
  userId               String
  name                 String
  type                 String   // BANK, EWALLET, CASH
  balance              Decimal  @default(0)
  isExcludedFromRunway Boolean  @default(false)
  currency             String   @default("IDR")
  createdAt            DateTime @default(now())
  updatedAt            DateTime @updatedAt
  user                 User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions         Transaction[]
}

// Category
model Category {
  id          String   @id @default(cuid())
  userId      String
  name        String
  type        String   // INCOME, EXPENSE
  isDefault   Boolean  @default(false)
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  transactions Transaction[]
}

// Transaction
model Transaction {
  id             String   @id @default(cuid())
  userId         String
  accountId      String
  categoryId     String?
  amount         Decimal
  type           String   // INCOME, EXPENSE
  description    String?
  transactionDate DateTime
  referenceId    String?  // Referensi eksternal (misal bill ID)
  idempotencyKey String   @unique // Mencegah duplikasi transaksi
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  account        Account  @relation(fields: [accountId], references: [id])
  category       Category? @relation(fields: [categoryId], references: [id])
  billPayment    BillPayment?
}

// Salary (gajian)
model Salary {
  id        String   @id @default(cuid())
  userId    String
  amount    Decimal
  payDay    Int      // 1-31
  currency  String   @default("IDR")
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

// Recurring Bill (tagihan berulang)
model RecurringBill {
  id          String   @id @default(cuid())
  userId      String
  name        String
  amount      Decimal
  categoryId  String
  dayOfMonth  Int      // 1-31
  startDate   DateTime
  endDate     DateTime?
  isActive    Boolean  @default(true)
  lastPaidAt  DateTime?
  nextDueAt   DateTime
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  category    Category @relation(fields: [categoryId], references: [id])
  payments    BillPayment[]
}

// Bill Payment (pembayaran tagihan)
model BillPayment {
  id             String   @id @default(cuid())
  recurringBillId String
  transactionId  String   @unique
  amount         Decimal
  paidAt         DateTime @default(now())
  idempotencyKey String   @unique
  createdAt      DateTime @default(now())
  recurringBill  RecurringBill @relation(fields: [recurringBillId], references: [id])
  transaction    Transaction @relation(fields: [transactionId], references: [id])
}

// Runway Snapshot
model RunwaySnapshot {
  id         String   @id @default(cuid())
  userId     String
  date       DateTime
  totalBalance Decimal
  monthlyBurn Decimal
  runwayDays Int?
  createdAt  DateTime @default(now())
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

// NextAuth Models
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @text
  access_token      String? @text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @text
  session_state     String?
  user              User @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime
  @@unique([identifier, token])
}
```

## Index yang Dibutuhkan
- `userId` pada hampir semua tabel (query per user)
- `transactionDate` pada Transaction
- `nextDueAt` pada RecurringBill
- `idempotencyKey` pada Transaction dan BillPayment (unique)
- `[status, expiresAt]` pada `pending_ingests` (query draft aktif/kedaluwarsa)

## Tambahan Schema (Phase 7 — Bot API)
Model `PendingIngest` (`@@map("pending_ingests")`) ditambahkan untuk staging Human-in-the-Loop:

```prisma
enum IngestSource { discord velopulse web auto_scheduler }
enum IngestTarget { chiflow_expense chiflow_income chiflow_pay_bill }
enum IngestStatus { pending confirmed cancelled expired }

model PendingIngest {
  id               String       @id @default(cuid())
  idempotencyKey   String       @unique @map("idempotency_key")
  source           IngestSource
  target           IngestTarget
  parsedPayload    Json         @map("parsed_payload")
  rawInput         String?      @map("raw_input")
  status           IngestStatus @default(pending)
  discordChannelId String?      @map("discord_channel_id")
  discordMessageId String?      @map("discord_message_id")
  expiresAt        DateTime     @map("expires_at")
  createdAt        DateTime     @default(now()) @map("created_at")
  updatedAt        DateTime     @updatedAt @map("updated_at")

  @@index([status, expiresAt])
  @@map("pending_ingests")
}
```

Migration: `prisma/migrations/20261218003336_add_pending_ingests/migration.sql`.

## Edge Case yang Harus Diantisipasi
1. **Dual-write balance**: Saat membuat Transaction, update `Account.balance` harus dalam satu transaksi DB (`prisma.$transaction`), bukan dua operasi terpisah.
2. **Koneksi DB gagal**: Saat migrate, PostgreSQL `cashflow-pg` mungkin belum siap. Tambahkan retry logic atau tunggu DB siap.
3. **Migration vs Seed ordering**: Seed harus dijalankan setelah migration selesai.

## Langkah Verifikasi
1. `npx prisma migrate dev --name init` — migration berhasil
2. `npx prisma generate` — Prisma Client di-generate
3. `npx prisma studio` — Buka Prisma Studio, verifikasi tabel terbentuk
4. Query sederhana (contoh: `prisma.user.findMany()`) berhasil tanpa error
5. `tsc --noEmit` — TypeScript typecheck lolos

## Dependensi
- Tidak ada (fase pertama)