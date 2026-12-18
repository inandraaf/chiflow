import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireBotAuth } from '@/lib/bot-auth'
import { draftPatchSchema } from '@/lib/bot-schemas'
import { buildSummaryPreview } from '@/lib/bot-format'

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const unauthorized = requireBotAuth(req)
  if (unauthorized) return unauthorized

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid' }, { status: 400 })
  }

  const parsed = draftPatchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? 'Data tidak valid' },
      { status: 400 }
    )
  }

  const draft = await prisma.pendingIngest.findUnique({
    where: { id: params.id },
  })
  if (!draft) {
    return NextResponse.json({ error: 'Draft tidak ditemukan' }, { status: 404 })
  }
  if (draft.status !== 'pending') {
    return NextResponse.json(
      { error: `Draft berstatus ${draft.status} dan tidak bisa diedit` },
      { status: 409 }
    )
  }

  const current = (draft.parsedPayload ?? {}) as Record<string, unknown>
  const merged: Record<string, unknown> = { ...current }
  for (const [key, value] of Object.entries(parsed.data.parsed_payload)) {
    if (value !== undefined) merged[key] = value
  }

  const updated = await prisma.pendingIngest.update({
    where: { id: draft.id },
    data: {
      parsedPayload: merged as Prisma.InputJsonValue,
      ...(parsed.data.raw_input !== undefined && {
        rawInput: parsed.data.raw_input,
      }),
    },
  })

  return NextResponse.json({
    draft_id: updated.id,
    status: updated.status,
    summary_preview: buildSummaryPreview({
      target: updated.target,
      amount_idr:
        typeof merged.amount_idr === 'number' ? merged.amount_idr : null,
      category: (merged.category as string | null) ?? null,
      notes: (merged.notes as string | null) ?? null,
      description: (merged.description as string | null) ?? null,
      occurred_at: (merged.occurred_at as string | null) ?? null,
    }),
    parsed_payload: updated.parsedPayload,
    expires_at: updated.expiresAt.toISOString(),
  })
}
