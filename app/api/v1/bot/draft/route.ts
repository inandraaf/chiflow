import { NextResponse } from 'next/server'
import { Prisma, type IngestTarget } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireBotAuth } from '@/lib/bot-auth'
import { draftCreateSchema } from '@/lib/bot-schemas'
import { buildSummaryPreview } from '@/lib/bot-format'

const DRAFT_TTL_MS = 24 * 60 * 60 * 1000

function serializeDraft(draft: {
  id: string
  status: string
  target: IngestTarget
  parsedPayload: Prisma.JsonValue
  expiresAt: Date
}) {
  const payload = (draft.parsedPayload ?? {}) as Record<string, unknown>
  return {
    draft_id: draft.id,
    status: draft.status,
    summary_preview: buildSummaryPreview({
      target: draft.target,
      amount_idr:
        typeof payload.amount_idr === 'number' ? payload.amount_idr : null,
      category: (payload.category as string | null) ?? null,
      notes: (payload.notes as string | null) ?? null,
      description: (payload.description as string | null) ?? null,
      occurred_at: (payload.occurred_at as string | null) ?? null,
    }),
    parsed_payload: draft.parsedPayload,
    expires_at: draft.expiresAt.toISOString(),
  }
}

export async function POST(req: Request) {
  const unauthorized = requireBotAuth(req)
  if (unauthorized) return unauthorized

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid' }, { status: 400 })
  }

  const parsed = draftCreateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? 'Data tidak valid' },
      { status: 400 }
    )
  }

  const data = parsed.data

  // Idempotent: return the existing draft when the key was already seen.
  const existing = await prisma.pendingIngest.findUnique({
    where: { idempotencyKey: data.idempotency_key },
  })
  if (existing) {
    return NextResponse.json(serializeDraft(existing), { status: 200 })
  }

  const expiresAt = new Date(Date.now() + DRAFT_TTL_MS)

  // Confirm reads user identifiers from parsed_payload, so top-level
  // identifiers must be folded in or they would be silently dropped.
  const parsedPayload: Record<string, unknown> = { ...data.parsed_payload }
  for (const key of ['user_id', 'user_email', 'discord_user_id'] as const) {
    if (parsedPayload[key] == null && data[key] != null) {
      parsedPayload[key] = data[key]
    }
  }

  try {
    const draft = await prisma.pendingIngest.create({
      data: {
        idempotencyKey: data.idempotency_key,
        source: data.source,
        target: data.target,
        parsedPayload: parsedPayload as Prisma.InputJsonValue,
        rawInput: data.raw_input ?? null,
        status: 'pending',
        discordChannelId: data.discord_channel_id ?? null,
        discordMessageId: data.discord_message_id ?? null,
        expiresAt,
      },
    })

    return NextResponse.json(serializeDraft(draft), { status: 201 })
  } catch (error) {
    // Race condition: another request created the same key concurrently.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      const raced = await prisma.pendingIngest.findUnique({
        where: { idempotencyKey: data.idempotency_key },
      })
      if (raced) {
        return NextResponse.json(serializeDraft(raced), { status: 200 })
      }
    }
    throw error
  }
}
