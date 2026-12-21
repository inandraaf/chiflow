# Phase 4 — Integrasi REST API untuk Hermes Agent Eksternal

## Tujuan
Menyediakan **Bot API** berbasis HTTP (Bearer token) agar **Hermes Agent eksternal** — agent AI yang berjalan di luar repo Chiflow — dapat membaca ringkasan cashflow/runway dan mencatat pengeluaran secara aman.

> **Catatan penting:** kode bot Discord internal (`src/bot/`, `discord.js`, `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`) sudah **dihapus** dari repo ini. Hermes kini murni consumer REST API; kredensial Discord dikelola di sisi Hermes, bukan di Chiflow.

## Tech Stack
- Next.js App Router (Route Handlers di `app/api/v1/bot/*`)
- Zod (`src/lib/bot-schemas.ts`) untuk validasi payload
- Prisma ORM (akses database)
- Bearer token `BOT_API_KEY` (`src/lib/bot-auth.ts`)

## Target File
| File | Deskripsi |
|------|-----------|
| `src/lib/bot-auth.ts` | `requireBotAuth()` — validasi `Authorization: Bearer <BOT_API_KEY>` dengan `timingSafeEqual` |
| `src/lib/bot-schemas.ts` | Skema Zod untuk draft, patch, ingest, dan query runway |
| `src/lib/bot-format.ts` | `buildSummaryPreview()` — ringkasan teks draft untuk ditampilkan Hermes |
| `src/services/ledger.service.ts` | Resolusi user (single-user fallback) + pencatatan transaksi |
| `src/services/runway.service.ts` | Perhitungan ringkasan runway |
| `app/api/v1/bot/draft/route.ts` | `POST` buat draft HITL |
| `app/api/v1/bot/draft/[id]/route.ts` | `PATCH` edit draft |
| `app/api/v1/bot/draft/[id]/cancel/route.ts` | `POST` batalkan draft |
| `app/api/v1/bot/draft/[id]/confirm/route.ts` | `POST` commit draft ke ledger |
| `app/api/v1/bot/ingest/route.ts` | `POST` bridge langsung dari VeloPulse |
| `app/api/v1/bot/accounts/route.ts` | `GET` daftar akun user (untuk mapping nama → `account_id`) |
| `app/api/v1/bot/transactions/route.ts` | `GET` daftar transaksi user per rentang waktu |
| `app/api/v1/runway/summary/route.ts` | `GET` ringkasan runway |

## Bot API

Seluruh endpoint memakai `Authorization: Bearer <BOT_API_KEY>`.

| Method | Path | Deskripsi |
|--------|------|-----------|
| POST | `/api/v1/bot/draft` | Buat draft HITL (`pending_ingests`, TTL 24 jam, idempotent) |
| PATCH | `/api/v1/bot/draft/[id]` | Edit `parsed_payload` selama `pending` |
| POST | `/api/v1/bot/draft/[id]/cancel` | Batalkan draft |
| POST | `/api/v1/bot/draft/[id]/confirm` | Commit ke ledger (transaksi atomik) |
| POST | `/api/v1/bot/ingest` | Bridge langsung dari VeloPulse |
| GET | `/api/v1/bot/accounts` | Daftar akun user (`id`, `name`, `type`, `balance_idr`) |
| GET | `/api/v1/bot/transactions` | Daftar transaksi per rentang waktu (`today`/`7d`/`30d`/`month`/`from`-`to`) |
| GET | `/api/v1/runway/summary` | Ringkasan runway |

### `GET /api/v1/bot/accounts`

Dipakai Hermes untuk memetakan sebutan akun dari chat (mis. "QRIS Bank Jago") ke `account_id` yang konkret sebelum membuat draft/ingest.

Query params:
- `user_id` / `user_email` / `discord_user_id` — resolusi user (single-user fallback seperti endpoint lain)
- `include_excluded=1` — ikutkan akun yang di-exclude dari runway (default: hanya akun operasional)

Response:
```json
{
  "user_id": "...",
  "count": 2,
  "accounts": [
    {
      "id": "acc_xxx",
      "name": "Bank Jago",
      "type": "BANK",
      "balance_idr": 1500000,
      "currency": "IDR",
      "is_excluded_from_runway": false
    }
  ]
}
```

Catatan: `resolveAccount` di Chiflow hanya menerima `account_id` (bukan nama). Jadi Hermes wajib memilih `id` dari daftar ini lalu mengirimnya sebagai `account_id` di `parsed_payload` (draft) atau top-level (ingest). Bila `account_id` kosong, Chiflow fallback ke akun operasional pertama.

### `GET /api/v1/bot/transactions`

Dipakai Hermes untuk menjawab pertanyaan seperti "transaksi hari ini", "7 hari terakhir", "bulan ini", atau "5 transaksi terakhir".

Query params:
- `user_id` / `user_email` / `discord_user_id` — resolusi user (single-user fallback)
- `range` — `today` (default) | `7d` | `30d` | `month` (bulan kalender berjalan)
- `from` / `to` — ISO date, override `range` bila dikirim
- `limit` — default 20, maks 100 (untuk "5 transaksi terakhir" pakai `limit=5`)
- `type` — `INCOME` | `EXPENSE` (opsional)
- `account_id`, `category_id` (opsional)

Response:
```json
{
  "user_id": "...",
  "range": { "from": "2026-12-21T00:00:00.000Z", "to": "2026-12-21T23:59:59.999Z" },
  "count": 5,
  "returned": 5,
  "totals": { "income_idr": 0, "expense_idr": 250000, "net_idr": -250000 },
  "transactions": [
    {
      "id": "...",
      "amount_idr": 50000,
      "type": "EXPENSE",
      "description": "Bensin",
      "category": "fuel",
      "category_id": "...",
      "account": "Bank Jago",
      "account_id": "...",
      "transaction_date": "2026-12-21T10:00:00.000Z",
      "created_at": "2026-12-21T10:00:01.000Z"
    }
  ]
}
```

Catatan: `count` = total transaksi dalam rentang (sebelum `limit`), `returned` = jumlah yang dikembalikan. `totals` dihitung dari seluruh transaksi dalam rentang (bukan hanya yang di-limit).

## Alur Human-in-the-Loop

```mermaid
sequenceDiagram
    participant H as Hermes Agent
    participant C as Chiflow Bot API
    participant DB as PostgreSQL
    H->>C: POST /api/v1/bot/draft
    C->>DB: insert pending_ingests (status=pending, expires_at=+24h)
    C-->>H: 201 { draft_id, summary_preview, expires_at }
    H->>C: PATCH /api/v1/bot/draft/[id] (opsional)
    C-->>H: 200 { parsed_payload }
    H->>C: POST /api/v1/bot/draft/[id]/confirm
    C->>DB: $transaction → insert Transaction + update status=confirmed
    C-->>H: 200 { status: confirmed }
```

## Edge Case yang Harus Diantisipasi

### Bot API
1. **`BOT_API_KEY` kosong** — Semua endpoint bot balas `500` (bukan `401`)
2. **Token salah** — `401` dengan perbandingan `timingSafeEqual`
3. **Draft kedaluwarsa** — `confirm` mengubah status ke `expired` dan balas `410`
4. **Draft bukan `pending`** — `PATCH`/`confirm` balas `409`
5. **Double confirm** — `already_confirmed: true`, ledger tidak berubah
6. **Idempotency key duplikat** — `POST /draft` balas `200` dengan draft lama; `POST /ingest` balas `200` dengan `already_synced: true`
7. **User tidak ditemukan** — fallback ke user pertama; bila DB kosong → `404`

### Integrasi Eksternal
1. **Hermes tidak mengirim `user_id`** — single-user fallback (`orderBy createdAt asc`)
2. **Hermes mengirim `discord_user_id`** — di-fold ke `parsed_payload` dan dipetakan ke `User.name`
3. **Bridge VeloPulse gagal** — VeloPulse menandai `chiflow_sync_status = 'failed'` dan retry lewat cron; data VeloPulse tidak di-rollback
4. **Middleware** — seluruh `/api/*` dikecualikan dari redirect login, sehingga Hermes selalu menerima JSON

## Langkah Verifikasi
1. `GET /api/v1/runway/summary` dengan Bearer token mengembalikan angka yang konsisten dengan dashboard
2. `GET /api/v1/runway/summary` tanpa token → `401` JSON (bukan redirect HTML)
3. Alur draft end-to-end: `POST /draft` → `PATCH` → `confirm` → transaksi tercatat
4. `POST /api/v1/bot/ingest` dari VeloPulse tercatat sebagai transaksi expense
5. `tsc --noEmit` lolos

## Dependensi
- Phase 1 (Fondasi & Database)
- Phase 2 (Auth & Core API)
- Phase 3 (Recurring Bills)
