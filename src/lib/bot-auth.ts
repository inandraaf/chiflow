import { timingSafeEqual } from 'crypto'
import { NextResponse } from 'next/server'

/**
 * Validates the `Authorization: Bearer <BOT_API_KEY>` header used by
 * Hermes (Discord bot) and VeloPulse when calling the `/api/v1/bot/*`
 * and `/api/v1/runway/*` endpoints.
 *
 * Returns `null` when the request is authorized, otherwise a ready-to-return
 * `NextResponse` with the appropriate error status.
 */
export function requireBotAuth(req: Request): NextResponse | null {
  const expected = process.env.BOT_API_KEY

  if (!expected) {
    return NextResponse.json(
      { error: 'BOT_API_KEY belum dikonfigurasi di server' },
      { status: 500 }
    )
  }

  const header = req.headers.get('authorization') ?? ''
  const match = header.match(/^Bearer\s+(.+)$/i)

  if (!match) {
    return NextResponse.json(
      { error: 'Unauthorized: token bot tidak valid' },
      { status: 401 }
    )
  }

  const provided = Buffer.from(match[1].trim())
  const expectedBuf = Buffer.from(expected)
  const valid =
    provided.length === expectedBuf.length &&
    timingSafeEqual(provided, expectedBuf)

  if (!valid) {
    return NextResponse.json(
      { error: 'Unauthorized: token bot tidak valid' },
      { status: 401 }
    )
  }

  return null
}
