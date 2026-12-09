# Phase 4 — Discord Bot (Hermes, Lokal)

## Tujuan
Membangun Discord bot bernama "Hermes" yang di-host di server lokal untuk notifikasi dan query cashflow/runway/tagihan melalui Discord.

## Tech Stack
- discord.js
- Next.js API routes (untuk komunikasi bot ↔ backend)
- Prisma ORM (akses database langsung atau via API)

## Target File
| File | Deskripsi |
|------|-----------|
| `src/bot/index.ts` | Entry point bot Discord |
| `src/bot/commands/saldo.ts` | Command /saldo |
| `src/bot/commands/runway.ts` | Command /runway |
| `src/bot/commands/bills.ts` | Command /tagihan |
| `src/bot/commands/bayar.ts` | Command /bayar |
| `src/bot/commands/link.ts` | Command /link (account linking) |
| `src/bot/notifications/bill-notifier.ts` | Notifikasi otomatis tagihan |
| `src/services/auth.service.ts` | Service auth untuk linking Discord ↔ User |

## Slash Commands

| Command | Deskripsi |
|---------|-----------|
| `/saldo` | Cek balance semua account |
| `/runway` | Cek runway (total balance, burn, hari tersisa) |
| `/tagihan` | Lihat tagihan mendatang (7 hari ke depan) |
| `/bayar` | Bayar tagihan via Discord |
| `/link` | Hubungkan akun Discord dengan akun web |

## Edge Case yang Harus Diantisipasi

### Bot Setup
1. **Token invalid** — Bot gagal login, pesan error jelas
2. **Permission bot** — Bot tidak memiliki permission di server → error saat register command
3. **Rate limit Discord** — Terlalu banyak request dalam waktu singkat

### Account Linking
1. **User Discord belum terhubung** — Command membutuhkan linking terlebih dahulu
2. **Satu Discord ID ↔ banyak user web** — Kebijakan linking (1:1 atau 1:many)
3. **Satu user web ↔ banyak Discord ID** — Kebijakan linking

### Commands
1. **`/saldo`** — Account excluded from runway tetap ditampilkan
2. **`/runway`** — Runway = Infinity (burn = 0), data tidak cukup
3. **`/bayar`** — Saldo tidak cukup, idempotency (bayar dua kali bill yang sama)

### Notifikasi
1. **User menutup DM** — Bot tidak bisa mengirim DM, handle error gracefully
2. **Channel tidak ada** — Channel yang ditentukan untuk notifikasi telah dihapus

## Langkah Verifikasi
1. Bot online di server Discord lokal
2. Slash command terdaftar dan merespons
3. `/saldo` menampilkan balance per account yang benar
4. `/runway` menampilkan angka yang cocok dengan API runway
5. `/tagihan` menampilkan bill yang akan jatuh tempo
6. `/bayar` end-to-end via Discord, transaksi tercatat di database
7. `/link` berhasil menghubungkan Discord ID dengan user web
8. Notifikasi otomatis terkirim pada waktu yang tepat (1 hari sebelum, hari H)

## Dependensi
- Phase 1 (Fondasi & Database)
- Phase 2 (Auth & Core API)
- Phase 3 (Recurring Bills)