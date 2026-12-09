'use server'

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const accountSchema = z.object({
  name: z.string().min(1, 'Nama akun wajib diisi'),
  type: z.enum(['BANK', 'EWALLET', 'CASH']),
  balance: z.number().nonnegative('Saldo tidak boleh negatif'),
  currency: z.string().default('IDR'),
  isExcludedFromRunway: z.boolean().default(false),
  userId: z.string().min(1, 'User ID wajib diisi'),
})

export async function createAccount(formData: {
  name: string
  type: string
  balance: number
  currency?: string
  isExcludedFromRunway?: boolean
  userId: string
}) {
  const validated = accountSchema.safeParse(formData)

  if (!validated.success) {
    return { error: validated.error.errors[0].message }
  }

  const { name, type, balance, currency = 'IDR', isExcludedFromRunway = false, userId } = validated.data

  const account = await prisma.account.create({
    data: {
      name,
      type,
      balance: new Prisma.Decimal(balance),
      currency,
      isExcludedFromRunway,
      userId,
    },
  })

  return { success: true, account }
}

export async function getAccounts(userId: string) {
  const accounts = await prisma.account.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { transactions: true },
      },
    },
  })

  return accounts
}

export async function getAccountById(id: string, userId: string) {
  const account = await prisma.account.findFirst({
    where: { id, userId },
    include: {
      transactions: {
        orderBy: { transactionDate: 'desc' },
        take: 10,
      },
    },
  })

  return account
}

export async function updateAccount(
  id: string,
  userId: string,
  formData: {
    name?: string
    type?: string
    balance?: number
    currency?: string
    isExcludedFromRunway?: boolean
  }
) {
  const account = await prisma.account.findFirst({
    where: { id, userId },
  })

  if (!account) {
    return { error: 'Akun tidak ditemukan' }
  }

  const updated = await prisma.account.update({
    where: { id },
    data: {
      ...(formData.name && { name: formData.name }),
      ...(formData.type && { type: formData.type }),
      ...(formData.balance !== undefined && { balance: new Prisma.Decimal(formData.balance) }),
      ...(formData.currency && { currency: formData.currency }),
      ...(formData.isExcludedFromRunway !== undefined && { isExcludedFromRunway: formData.isExcludedFromRunway }),
    },
  })

  return { success: true, account: updated }
}

export async function deleteAccount(id: string, userId: string) {
  const account = await prisma.account.findFirst({
    where: { id, userId },
    include: {
      _count: {
        select: { transactions: true },
      },
    },
  })

  if (!account) {
    return { error: 'Akun tidak ditemukan' }
  }

  // Blokir hapus jika masih memiliki transaksi
  if (account._count.transactions > 0) {
    return { error: 'Tidak dapat menghapus akun yang masih memiliki transaksi' }
  }

  await prisma.account.delete({
    where: { id },
  })

  return { success: true }
}
