import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export interface SessionUser {
  id: string
  email: string
  name?: string | null
  role?: string
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions)
  const user = session?.user as SessionUser | undefined
  if (!user?.id) return null
  return user
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) throw new Error('UNAUTHORIZED')
  return user
}
