import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireBotAuth } from '@/lib/bot-auth'
import { resolveUser } from '@/services/ledger.service'

export const dynamic = 'force-dynamic'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

function startOfDay(d: Date) {
  const copy = new Date(d)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function endOfDay(d: Date) {
  const copy = new Date(d)
  copy.setHours(23, 59, 59, 999)
  return copy
}

function parseDate(value: string | null): Date | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Resolves the `range` shorthand into a concrete [from, to] window.
 * Supported: today | 7d | 30d | month (calendar month to date).
 * Returns null when the range value is unknown.
 */
function resolveRange(
  range: string | null,
  now: Date
): { from: Date; to: Date } | null {
  const to = endOfDay(now)
  switch (range) {
    case null:
    case '':
    case 'today':
      return { from: startOfDay(now), to }
    case '7d':
      return { from: startOfDay(new Date(now.getTime() - 6 * 86_400_000)), to }
    case '30d':
      return { from: startOfDay(new Date(now.getTime() - 29 * 86_400_000)), to }
    case 'month':
      return {
        from: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
        to,
      }
    default:
      return null
  }
}

/**
 * GET /api/v1/bot/transactions
 *
 * Lists the user's transactions for a time window so Hermes can answer
 * questions like "transaksi hari ini", "7 hari terakhir", "bulan ini", or
 * "5 transaksi terakhir".
 *
 * Query params:
 *   - user_id / user_email / discord_user_id  (single-user fallback)
 *   - range=today|7d|30d|month                (default: today)
 *   - from / to (ISO date)                    (overrides range when given)
 *   - limit (default 20, max 100)
 *   - type=INCOME|EXPENSE
 *   - account_id, category_id
 */
export async function GET(req: Request) {
  const unauthorized = requireBotAuth(req)
  if (unauthorized) return unauthorized

  const url = new URL(req.url)
  const userId = url.searchParams.get('user_id')
  const userEmail = url.searchParams.get('user_email')
  const discordUserId = url.searchParams.get('discord_user_id')

  const rangeParam = url.searchParams.get('range')
  const fromParam = parseDate(url.searchParams.get('from'))
  const toParam = parseDate(url.searchParams.get('to'))

  const now = new Date()
  let window: { from: Date; to: Date } | null
  if (fromParam || toParam) {
    window = {
      from: fromParam ? startOfDay(fromParam) : startOfDay(now),
      to: toParam ? endOfDay(toParam) : endOfDay(now),
    }
  } else {
    window = resolveRange(rangeParam, now)
  }

  if (!window) {
    return NextResponse.json(
      {
        error:
          'range tidak valid. Gunakan today, 7d, 30d, atau month (atau from/to ISO date)',
      },
      { status: 400 }
    )
  }
  if (window.from > window.to) {
    return NextResponse.json(
      { error: 'from tidak boleh lebih besar dari to' },
      { status: 400 }
    )
  }

  const limitRaw = Number(url.searchParams.get('limit') ?? DEFAULT_LIMIT)
  const limit =
    Number.isFinite(limitRaw) && limitRaw > 0
      ? Math.min(Math.floor(limitRaw), MAX_LIMIT)
      : DEFAULT_LIMIT

  const typeParam = url.searchParams.get('type')?.toUpperCase()
  if (typeParam && typeParam !== 'INCOME' && typeParam !== 'EXPENSE') {
    return NextResponse.json(
      { error: 'type tidak valid. Gunakan INCOME atau EXPENSE' },
      { status: 400 }
    )
  }

  const accountId = url.searchParams.get('account_id')
  const categoryId = url.searchParams.get('category_id')

  let user = await resolveUser(prisma, {
    user_id: userId,
    user_email: userEmail,
    discord_user_id: discordUserId,
  })

  // Single-user fallback when no identifier is supplied.
  if (!user && !userId && !userEmail && !discordUserId) {
    user = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } })
  }

  if (!user) {
    return NextResponse.json(
      { error: 'User Chiflow tidak ditemukan' },
      { status: 404 }
    )
  }

  const where: Prisma.TransactionWhereInput = {
    userId: user.id,
    transactionDate: { gte: window.from, lte: window.to },
    ...(typeParam ? { type: typeParam } : {}),
    ...(accountId ? { accountId } : {}),
    ...(categoryId ? { categoryId } : {}),
  }

  const [transactions, totals, count] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: { account: true, category: true },
      orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    }),
    prisma.transaction.groupBy({
      by: ['type'],
      where,
      _sum: { amount: true },
    }),
    prisma.transaction.count({ where }),
  ])

  const income = Number(
    totals.find((t) => t.type === 'INCOME')?._sum.amount ?? 0
  )
  const expense = Number(
    totals.find((t) => t.type === 'EXPENSE')?._sum.amount ?? 0
  )

  return NextResponse.json(
    {
      user_id: user.id,
      range: {
        from: window.from.toISOString(),
        to: window.to.toISOString(),
      },
      count,
      returned: transactions.length,
      totals: {
        income_idr: income,
        expense_idr: expense,
        net_idr: income - expense,
      },
      transactions: transactions.map((t) => ({
        id: t.id,
        amount_idr: Number(t.amount),
        type: t.type,
        description: t.description,
        category: t.category?.name ?? null,
        category_id: t.categoryId,
        account: t.account.name,
        account_id: t.accountId,
        transaction_date: t.transactionDate.toISOString(),
        created_at: t.createdAt.toISOString(),
      })),
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  )
}
