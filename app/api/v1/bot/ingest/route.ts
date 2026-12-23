import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireBotAuth } from '@/lib/bot-auth'
import { ingestSchema } from '@/lib/bot-schemas'
import { rateLimit } from '@/lib/rate-limit'
import {
  commitLedgerEntry,
  LedgerError,
  resolveAccount,
  resolveCategory,
  resolveUser,
} from '@/services/ledger.service'
import { computeRunwaySummary } from '@/services/runway.service'

export async function POST(req: Request) {
  const unauthorized = requireBotAuth(req)
  if (unauthorized) return unauthorized

  // Rate limiting: 60 request per menit per API key
  const apiKey = req.headers.get('authorization') ?? 'anonymous';
  const limit = rateLimit(apiKey, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak request, coba lagi nanti' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } }
    );
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid' }, { status: 400 })
  }

  const parsed = ingestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? 'Data tidak valid' },
      { status: 400 }
    )
  }

  const data = parsed.data

  // Idempotent: if this key was already recorded, return the existing entry
  // without touching balances again.
  const existing = await prisma.transaction.findUnique({
    where: { idempotencyKey: data.idempotency_key },
    include: { account: true },
  })
  if (existing) {
    const runway = await computeRunwaySummary(existing.userId)
    return NextResponse.json(
      {
        status: 'synced',
        already_synced: true,
        ledger_entry_id: existing.id,
        remaining_balance_idr: Number(existing.account.balance),
        safe_to_spend_idr: runway.safe_to_spend_idr,
      },
      { status: 200 }
    )
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      let user = await resolveUser(tx, {
        user_id: data.user_id ?? null,
        user_email: data.user_email ?? null,
        discord_user_id: data.discord_user_id ?? null,
      })

      // Single-user fallback when VeloPulse does not send user identifiers.
      if (
        !user &&
        !data.user_id &&
        !data.user_email &&
        !data.discord_user_id
      ) {
        user = await tx.user.findFirst({ orderBy: { createdAt: 'asc' } })
      }
      if (!user) throw new LedgerError('User Chiflow tidak ditemukan', 404)

      const account = await resolveAccount(tx, user.id, data.account_id)
      const type = data.type === 'income' ? 'INCOME' : 'EXPENSE'
      const category = await resolveCategory(tx, user.id, {
        categoryName: data.category,
        type,
      })

      const committed = await commitLedgerEntry(tx, {
        userId: user.id,
        accountId: account.id,
        categoryId: category?.id ?? null,
        amount: data.amount_idr,
        type,
        description: data.notes ?? null,
        occurredAt: new Date(data.occurred_at),
        idempotencyKey: data.idempotency_key,
      })

      return {
        transaction: committed.transaction,
        account: committed.account,
        userId: user.id,
      }
    })

    const runway = await computeRunwaySummary(result.userId)

    return NextResponse.json(
      {
        status: 'synced',
        ledger_entry_id: result.transaction.id,
        remaining_balance_idr: Number(result.account.balance),
        safe_to_spend_idr: runway.safe_to_spend_idr,
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof LedgerError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      )
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      // Concurrent duplicate: return the already-recorded entry idempotently.
      const existingTx = await prisma.transaction.findUnique({
        where: { idempotencyKey: data.idempotency_key },
        include: { account: true },
      })
      if (existingTx) {
        const runway = await computeRunwaySummary(existingTx.userId)
        return NextResponse.json(
          {
            status: 'synced',
            already_synced: true,
            ledger_entry_id: existingTx.id,
            remaining_balance_idr: Number(existingTx.account.balance),
            safe_to_spend_idr: runway.safe_to_spend_idr,
          },
          { status: 200 }
        )
      }
    }
    throw error
  }
}
