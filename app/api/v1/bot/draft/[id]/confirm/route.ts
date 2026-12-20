import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireBotAuth } from '@/lib/bot-auth'
import { parsedPayloadSchema } from '@/lib/bot-schemas'
import {
  commitBillPayment,
  commitLedgerEntry,
  LedgerError,
  resolveAccount,
  resolveCategory,
  resolveUser,
} from '@/services/ledger.service'
import { computeRunwaySummary } from '@/services/runway.service'

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const unauthorized = requireBotAuth(req)
  if (unauthorized) return unauthorized

  const draft = await prisma.pendingIngest.findUnique({
    where: { id: params.id },
  })
  if (!draft) {
    return NextResponse.json({ error: 'Draft tidak ditemukan' }, { status: 404 })
  }

  // Idempotent: already confirmed -> return the recorded transaction.
  if (draft.status === 'confirmed') {
    const existingTx = await prisma.transaction.findUnique({
      where: { idempotencyKey: draft.idempotencyKey },
    })
    const payload = (draft.parsedPayload ?? {}) as Record<string, unknown>
    const userId = (payload.user_id as string | null) ?? null
    const userEmail = (payload.user_email as string | null) ?? null
    const discordUserId = (payload.discord_user_id as string | null) ?? null

    let user = await resolveUser(prisma, {
      user_id: userId,
      user_email: userEmail,
      discord_user_id: discordUserId,
    })

    // Single-user fallback when no user identifier is supplied.
    if (!user && !userId && !userEmail && !discordUserId) {
      user = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } })
    }

    const runway = user ? await computeRunwaySummary(user.id) : null
    return NextResponse.json({
      status: 'confirmed',
      already_confirmed: true,
      ledger_entry_id: existingTx?.id ?? null,
      transaction: existingTx,
      safe_to_spend_idr: runway?.safe_to_spend_idr ?? null,
      daily_safe_limit_idr: runway?.daily_safe_limit_idr ?? null,
    })
  }

  if (draft.status !== 'pending') {
    return NextResponse.json(
      { error: `Draft berstatus ${draft.status} dan tidak bisa dikonfirmasi` },
      { status: 409 }
    )
  }

  if (draft.expiresAt.getTime() < Date.now()) {
    await prisma.pendingIngest.update({
      where: { id: draft.id },
      data: { status: 'expired' },
    })
    return NextResponse.json(
      { error: 'Draft sudah kedaluwarsa' },
      { status: 410 }
    )
  }

  const payloadParsed = parsedPayloadSchema.safeParse(draft.parsedPayload)
  if (!payloadParsed.success) {
    return NextResponse.json(
      {
        error:
          payloadParsed.error.errors[0]?.message ??
          'parsed_payload draft tidak valid',
      },
      { status: 400 }
    )
  }
  const payload = payloadParsed.data

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Re-check inside the transaction to prevent double-commit races.
      const fresh = await tx.pendingIngest.findUnique({
        where: { id: draft.id },
      })
      if (!fresh || fresh.status !== 'pending') {
        throw new LedgerError('Draft sudah diproses', 409)
      }

      let user = await resolveUser(tx, {
        user_id: payload.user_id ?? null,
        user_email: payload.user_email ?? null,
        discord_user_id: payload.discord_user_id ?? null,
      })

      // Single-user fallback when no user identifier is supplied.
      if (
        !user &&
        !payload.user_id &&
        !payload.user_email &&
        !payload.discord_user_id
      ) {
        user = await tx.user.findFirst({ orderBy: { createdAt: 'asc' } })
      }
      if (!user) throw new LedgerError('User Chiflow tidak ditemukan', 404)

      const account = await resolveAccount(tx, user.id, payload.account_id)
      const occurredAt = payload.occurred_at
        ? new Date(payload.occurred_at)
        : new Date()

      let transaction
      if (draft.target === 'chiflow_pay_bill') {
        if (!payload.recurring_bill_id) {
          throw new LedgerError('recurring_bill_id wajib untuk bayar tagihan', 400)
        }
        const paid = await commitBillPayment(tx, {
          userId: user.id,
          recurringBillId: payload.recurring_bill_id,
          accountId: account.id,
          amount: payload.amount_idr,
          paidAt: occurredAt,
          idempotencyKey: draft.idempotencyKey,
        })
        transaction = paid.transaction
      } else {
        const type =
          draft.target === 'chiflow_income' ? 'INCOME' : 'EXPENSE'
        const category = await resolveCategory(tx, user.id, {
          categoryId: payload.category_id ?? null,
          categoryName: payload.category ?? null,
          type,
        })
        const committed = await commitLedgerEntry(tx, {
          userId: user.id,
          accountId: account.id,
          categoryId: category?.id ?? null,
          amount: payload.amount_idr,
          type,
          description: payload.notes ?? payload.description ?? null,
          occurredAt,
          idempotencyKey: draft.idempotencyKey,
        })
        transaction = committed.transaction
      }

      await tx.pendingIngest.update({
        where: { id: draft.id },
        data: { status: 'confirmed' },
      })

      return { transaction, userId: user.id }
    })

    const runway = await computeRunwaySummary(result.userId)

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/accounts')
    revalidatePath('/dashboard/transactions')

    return NextResponse.json({
      status: 'confirmed',
      ledger_entry_id: result.transaction.id,
      transaction: result.transaction,
      safe_to_spend_idr: runway.safe_to_spend_idr,
      daily_safe_limit_idr: runway.daily_safe_limit_idr,
    })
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
      // Idempotency key already recorded in ledger_entries.
      const existingTx = await prisma.transaction.findUnique({
        where: { idempotencyKey: draft.idempotencyKey },
      })
      await prisma.pendingIngest.update({
        where: { id: draft.id },
        data: { status: 'confirmed' },
      })
      return NextResponse.json({
        status: 'confirmed',
        already_confirmed: true,
        ledger_entry_id: existingTx?.id ?? null,
        transaction: existingTx,
      })
    }
    console.error('[confirm] Unhandled error:', error)
    return NextResponse.json(
      { error: 'Konfirmasi gagal, coba lagi' },
      { status: 500 }
    )
  }
}