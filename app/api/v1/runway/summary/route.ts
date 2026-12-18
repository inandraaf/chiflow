import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireBotAuth } from '@/lib/bot-auth'
import { resolveUser } from '@/services/ledger.service'
import { computeRunwaySummary } from '@/services/runway.service'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const unauthorized = requireBotAuth(req)
  if (unauthorized) return unauthorized

  const url = new URL(req.url)
  const userId = url.searchParams.get('user_id')
  const userEmail = url.searchParams.get('user_email')
  const discordUserId = url.searchParams.get('discord_user_id')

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

  const summary = await computeRunwaySummary(user.id)

  return NextResponse.json(
    {
      user_id: user.id,
      ...summary,
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  )
}
