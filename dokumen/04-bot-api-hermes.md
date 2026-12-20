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
| GET | `/api/v1/runway/summary` | Ringkasan runway |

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
