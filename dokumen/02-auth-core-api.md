# Phase 2 — Auth & Core API (Cashflow & Runway)

## Tujuan
Mengimplementasi autentikasi (login/register) dan core API untuk manajemen account, transaksi, gaji, kategori, dan perhitungan runway.

## Tech Stack
- NextAuth.js (credentials: email/password)
- Next.js Server Actions
- Prisma ORM

## Target File
| File | Deskripsi |
|------|-----------|
| `app/api/auth/[...nextauth]/route.ts` | NextAuth route handler |
| `src/lib/auth.ts` | Konfigurasi NextAuth |
| `app/actions/account.ts` | Server Actions untuk Account CRUD |
| `app/actions/transaction.ts` | Server Actions untuk Transaction CRUD |
| `app/actions/salary.ts` | Server Actions untuk Salary |
| `app/actions/runway.ts` | Server Actions untuk Runway |
| `app/actions/category.ts` | Server Actions untuk Category |
| `app/(dashboard)/accounts/page.tsx` | UI daftar account |
| `app/(dashboard)/transactions/page.tsx` | UI daftar transaksi |
| `app/(dashboard)/runway/page.tsx` | UI runway |
| `src/middleware/auth.ts` | Middleware proteksi route |
| `src/middleware/error.ts` | Global error handler |

## Endpoint / Server Actions

> **Catatan implementasi:** CRUD Account/Transaction/Salary/Category/RecurringBill
> diimplementasikan sebagai **Server Actions** di `app/actions/*.ts`, bukan REST
> route. Endpoint HTTP hanya tersedia untuk mesin-ke-mesin (Bot API) — lihat
> `04-bot-api-hermes.md`.

### Auth
- `POST /api/auth/callback/credentials` — Login
- `POST /api/auth/register` — Register (custom action)

### Account
- `GET /accounts` — List account milik user
- `POST /accounts` — Buat account baru
- `GET /accounts/:id` — Detail account
- `PATCH /accounts/:id` — Update account
- `DELETE /accounts/:id` — Hapus account (soft delete / cek transaksi)

### Transaction
- `GET /transactions` — List transaksi
- `POST /transactions` — Buat transaksi (atomik + idempotency)
- `GET /transactions/:id` — Detail transaksi
- `PATCH /transactions/:id` — Update transaksi
- `DELETE /transactions/:id` — Hapus transaksi

### Salary
- `GET /salary` — Detail gaji
- `POST /salary` — Buat/update gaji
- `PATCH /salary` — Update gaji

### Runway
- `GET /runway` — Hitung runway
- `GET /runway/snapshot` — Simpan snapshot runway

### Category
- `GET /categories` — List kategori
- `POST /categories` — Buat kategori
- `PATCH /categories/:id` — Update kategori

## Edge Case yang Harus Diantisipasi

### Auth
1. **Email duplikat** — Register dengan email yang sudah ada → error 400
2. **Password lemah** — Validasi minimal panjang password
3. **Session expired** — Redirect ke halaman login
4. **Token invalid/malformed** — 401 Unauthorized

### Account
1. **Hapus account dengan transaksi** — Cek apakah account masih memiliki transaksi sebelum dihapus (soft delete atau blokir)
2. **Balance negatif** — Apakah diizinkan atau tidak (konfigurasi)

### Transaction
1. **Saldo tidak cukup** — Transaksi EXPENSE melebihi saldo account → rollback, error 400
2. **`idempotencyKey` duplikat** — Kembalikan transaksi yang sama tanpa buat baru
3. **Account excluded from runway** — Masih bisa transaksi, tapi tidak dihitung dalam perhitungan runway

### Salary
1. **Pembagian nol** — `daysUntilPayday = 0` (hari ini adalah hari gajian) → handle dengan kondisi khusus
2. **PayDay 31 di Februari** — Rollback ke tanggal terakhir bulan

### Runway
1. **`dailyBurn = 0`** — Runway = Infinity (tampilkan "∞" atau "tidak terbatas")
2. **Semua account excluded** — `totalBalance = 0` → runway = 0
3. **Tidak ada transaksi historis** — Gunakan estimated burn atau tampilkan pesan data tidak cukup

## Langkah Verifikasi
1. `tsc --noEmit` — TypeScript typecheck lolos
2. Register user baru berhasil, login berhasil
3. Session terlindungi (route yang memerlukan auth redirect ke login jika belum login)
4. Buat account → balance muncul di daftar
5. Buat transaksi EXPENSE → saldo account berkurang secara atomik
6. Buat transaksi dengan `idempotencyKey` yang sama → tidak ada duplikasi
7. Hitung runway → angka sesuai dengan total balance dan monthly burn
8. Unit test fungsi `daysUntilPayday()` dengan edge case tanggal 31 di Februari

## Dependensi
- Phase 1 (Fondasi & Database)