import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireBotAuth } from '@/lib/bot-auth'
import { resolveUser } from '@/services/ledger.service'

export const dynamic = 'force-dynamic'

/**
 * GET /api/v1/bot/accounts
 *
 * Lists the user's accounts (id, name, type, balance) so Hermes can map a
 * natural-language account mention (e.g. "QRIS Bank Jago") to a concrete
 * `account_id` before creating a draft or ingesting a transaction.
 *
 * Query params (same user resolution as /api/v1/runway/summary):
 *   - user_id
 *   - user_email
 *   - discord_user_id
 *   - include_excluded=1  -> also return accounts excluded from runway
 */
export async function GET(req: Request) {
  const unauthorized = requireBotAuth(req)
  if (unauthorized) return unauthorized

  const url = new URL(req.url)
  const userId = url.searchParams.get('user_id')
  const userEmail = url.searchParams.get('user_email')
  const discordUserId = url.searchParams.get('discord_user_id')
  const includeExcluded = url.searchParams.get('include_excluded') === '1'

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

  const accounts = await prisma.account.findMany({
    where: {
      userId: user.id,
      ...(includeExcluded ? {} : { isExcludedFromRunway: false }),
    },
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json(
    {
      user_id: user.id,
      count: accounts.length,
      accounts: accounts.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        balance_idr: Number(a.balance),
        currency: a.currency,
        is_excluded_from_runway: a.isExcludedFromRunway,
      })),
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  )
}
