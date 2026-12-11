'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { z } from 'zod'
import { firstError, nonNegativeMoney } from '@/lib/validation'

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? {} : { data: T }))
  | { ok: false; error: string }

const accountSchema = z.object({
  name: z.string().trim().min(1, 'Nama akun wajib diisi').max(60),
  type: z.enum(['BANK', 'EWALLET', 'CASH'], {
    errorMap: () => ({ message: 'Jenis akun tidak valid' }),
  }),
  balance: nonNegativeMoney,
  currency: z.string().default('IDR'),
  isExcludedFromRunway: z.boolean().default(false),
})

export async function createAccount(input: {
  name: string
  type: string
  balance: number
  currency?: string
  isExcludedFromRunway?: boolean
}): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = accountSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) }

  const { name, type, balance, currency, isExcludedFromRunway } = parsed.data

  await prisma.account.create({
    data: {
      userId: user.id,
      name,
      type,
      balance: new Prisma.Decimal(balance),
      currency,
      isExcludedFromRunway,
    },
  })

  revalidatePath('/dashboard/accounts')
  revalidatePath('/dashboard')
  return { ok: true }
}

export async function updateAccount(
  id: string,
  input: {
    name?: string
    type?: string
    balance?: number
    isExcludedFromRunway?: boolean
  }
): Promise<ActionResult> {
  const user = await requireUser()

  const existing = await prisma.account.findFirst({ where: { id, userId: user.id } })
  if (!existing) return { ok: false, error: 'Akun tidak ditemukan' }

  const parsed = accountSchema.partial().safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) }

  const { name, type, balance, isExcludedFromRunway } = parsed.data

  await prisma.account.update({
    where: { id },
    data: {
      ...(name !== undefined && { name }),
      ...(type !== undefined && { type }),
      ...(balance !== undefined && { balance: new Prisma.Decimal(balance) }),
      ...(isExcludedFromRunway !== undefined && { isExcludedFromRunway }),
    },
  })

  revalidatePath('/dashboard/accounts')
  revalidatePath('/dashboard')
  return { ok: true }
}

export async function deleteAccount(id: string): Promise<ActionResult> {
  const user = await requireUser()

  const account = await prisma.account.findFirst({
    where: { id, userId: user.id },
    include: { _count: { select: { transactions: true } } },
  })
  if (!account) return { ok: false, error: 'Akun tidak ditemukan' }
  if (account._count.transactions > 0) {
    return {
      ok: false,
      error: 'Akun masih memiliki transaksi. Hapus transaksinya terlebih dahulu.',
    }
  }

  await prisma.account.delete({ where: { id } })
  revalidatePath('/dashboard/accounts')
  revalidatePath('/dashboard')
  return { ok: true }
}

export async function getAccounts() {
  const user = await requireUser()
  return prisma.account.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'asc' },
    include: { _count: { select: { transactions: true } } },
  })
}
