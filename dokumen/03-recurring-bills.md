# Phase 3 — Recurring Bills Tracker

## Tujuan
Mengimplementasi fitur pelacakan tagihan berulang (recurring bills) dengan pembayaran atomik, idempotency key, dan scheduler otomatis.

## Tech Stack
- Next.js Server Actions
- Prisma ORM
- node-cron (untuk scheduler)

## Target File
| File | Deskripsi |
|------|-----------|
| `app/actions/bill.ts` | Server Actions untuk Recurring Bill CRUD |
| `app/actions/bill-payment.ts` | Server Actions untuk pembayaran tagihan |
| `app/(dashboard)/bills/page.tsx` | UI daftar tagihan |
| `app/(dashboard)/bills/upcoming/page.tsx` | UI tagihan mendatang |
| `src/jobs/bill-scheduler.ts` | Cron job scheduler |
| `src/lib/cron.ts` | Konfigurasi cron |
| `src/services/bill-payment.service.ts` | Logic pembayaran tagihan (atomik) |

## Endpoint / Server Actions

### Recurring Bill
- `GET /bills` — List tagihan berulang
- `POST /bills` — Buat tagihan baru
- `GET /bills/:id` — Detail tagihan
- `PATCH /bills/:id` — Update tagihan
- `DELETE /bills/:id` — Hapus tagihan
- `GET /bills/upcoming` — Tagihan yang akan jatuh tempo

### Bill Payment
- `POST /bills/:id/pay` — Bayar tagihan (atomik + idempotency)

## Edge Case yang Harus Diantisipasi

### Recurring Bill
1. **dayOfMonth 31 di bulan pendek** — Februari, April, Juni, September, November tidak memiliki tanggal 31 → rollback ke tanggal terakhir bulan
2. **Bill melewati endDate** — Tidak boleh menghasilkan nextDueAt setelah endDate
3. **Bill yang sudah lewat jatuh tempo** — Masih ditampilkan sebagai overdue

### Bill Payment
1. **`idempotencyKey` duplikat** — Tidak buat pembayaran duplikat, kembalikan BillPayment yang sudah ada
2. **Saldo tidak cukup** — Rollback seluruh transaksi (prisma.$transaction), kembalikan 400
3. **Concurrent payment** — Dua pembayaran untuk bill yang sama secara bersamaan → locking atau unique constraint pada idempotencyKey mencegah duplikasi
4. **Transaksi gagal di tengah** — Semua operasi dalam satu `prisma.$transaction` (rollback otomatis)

### Scheduler
1. **Scheduler gagal di tengah proses** — Idempotent (bisa dijalankan ulang tanpa duplikasi)
2. **Timezone server vs user** — Gunakan timezone user atau UTC konsisten

## Langkah Verifikasi
1. Unit test hitung `nextDueAt` untuk berbagai skenario tanggal (termasuk 31 di Februari)
2. Buat recurring bill → nextDueAt dihitung dengan benar
3. Bayar tagihan → transaksi EXPENSE dibuat, saldo berkurang, BillPayment tercatat
4. Bayar tagihan dengan `idempotencyKey` yang sama → tidak ada duplikasi pembayaran
5. Bayar tagihan dengan saldo tidak cukup → rollback, error 400
6. Jalankan scheduler secara manual → bill yang jatuh tempo terdeteksi
7. Integration test concurrent payment untuk bill yang sama

## Dependensi
- Phase 1 (Fondasi & Database)
- Phase 2 (Auth & Core API)