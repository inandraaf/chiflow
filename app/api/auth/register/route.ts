import { NextResponse } from 'next/server'
import { register } from '../../../actions/auth'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const result = await register(body)

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500 }
    )
  }
}
