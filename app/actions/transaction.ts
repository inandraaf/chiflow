'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { z } from 'zod'
import { dateInput, firstError, money } from '@/lib/validation'
import type { ActionResult } from './account'

const transactionSchema = z.object({
  accountId: z.string().min(1, 'Akun wajib dipilih'),
  categoryId: z.string().optional().nullable(),
  amount: money,
  type: z.enum(['INCOME', 'EXPENSE'], {
    errorMap: () => ({ message: 'Jenis transaksi tidak valid' }),
  }),
  description: z.string().trim().max(160).optional().nullable(),
  transactionDate: dateInput,
})

function revalidateMoney() {
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/transactions')
  revalidatePath('/dashboard/accounts')
  revalidatePath('/dashboard/runway')
}

export async function createTransaction(input: {
  accountId: string
  categoryId?: string | null
  amount: number
  type: string
  description?: string | null
  transactionDate: string
}): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = transactionSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) }

  const { accountId, categoryId, amount, type, description, transactionDate } =
    parsed.data

  const account = await prisma.account.findFirst({
    where: { id: accountId, userId: user.id },
  })
  if (!account) return { ok: false, error: 'Akun tidak ditemukan' }

  if (type === 'EXPENSE' && Number(account.balance) < amount) {
    return { ok: false, error: 'Saldo akun tidak mencukupi' }
  }

  if (categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId: user.id },
    })
    if (!category) return { ok: false, error: 'Kategori tidak ditemukan' }
  }

  await prisma.$transaction(async (tx) => {
    await tx.transaction.create({
      data: {
        userId: user.id,
        accountId,
        categoryId: categoryId || null,
        amount: new Prisma.Decimal(amount),
        type,
        description: description || null,
        transactionDate,
        idempotencyKey: `tx_${user.id}_${Date.now()}_${Math.random()
          .toString(36)
          .slice(2, 10)}`,
      },
    })

    const delta = type === 'INCOME' ? amount : -amount
    await tx.account.update({
      where: { id: accountId },
      data: { balance: { increment: new Prisma.Decimal(delta) } },
    })
  })

  revalidateMoney()
  return { ok: true }
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const user = await requireUser()

  const transaction = await prisma.transaction.findFirst({
    where: { id, userId: user.id },
    include: { billPayment: true },
  })
  if (!transaction) return { ok: false, error: 'Transaksi tidak ditemukan' }
  if (transaction.billPayment) {
    return {
      ok: false,
      error: 'Transaksi ini terhubung ke pembayaran tagihan. Batalkan dari menu Pembayaran.',
    }
  }

  await prisma.$transaction(async (tx) => {
    const revert =
      transaction.type === 'INCOME'
        ? -Number(transaction.amount)
        : Number(transaction.amount)

    await tx.account.update({
      where: { id: transaction.accountId },
      data: { balance: { increment: new Prisma.Decimal(revert) } },
    })
    await tx.transaction.delete({ where: { id } })
  })

  revalidateMoney()
  return { ok: true }
}

export async function getTransactions(options?: {
  accountId?: string
  type?: string
  limit?: number
}) {
  const user = await requireUser()
  return prisma.transaction.findMany({
    where: {
      userId: user.id,
      ...(options?.accountId ? { accountId: options.accountId } : {}),
      ...(options?.type ? { type: options.type } : {}),
    },
    include: { account: true, category: true },
    orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
    take: options?.limit ?? 100,
  })
}
