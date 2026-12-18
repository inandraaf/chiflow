import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireBotAuth } from '@/lib/bot-auth'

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

  if (draft.status === 'confirmed') {
    return NextResponse.json(
      { error: 'Draft sudah dikonfirmasi dan tidak bisa dibatalkan' },
      { status: 409 }
    )
  }

  if (draft.status === 'cancelled') {
    return NextResponse.json({
      draft_id: draft.id,
      status: 'cancelled',
      already_cancelled: true,
    })
  }

  const updated = await prisma.pendingIngest.update({
    where: { id: draft.id },
    data: { status: 'cancelled' },
  })

  return NextResponse.json({
    draft_id: updated.id,
    status: updated.status,
  })
}
