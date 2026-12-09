'use server'

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const transactionSchema = z.object({
  accountId: z.string().min(1, 'Akun wajib dipilih'),
  categoryId: z.string().optional(),
  amount: z.number().positive('Jumlah harus lebih dari 0'),
  type: z.enum(['INCOME', 'EXPENSE']),
  description: z.string().optional(),
  transactionDate: z.string().datetime(),
  idempotencyKey: z.string().min(1, 'Idempotency key wajib diisi'),
  userId: z.string().min(1, 'User ID wajib diisi'),
})

export async function createTransaction(formData: {
  accountId: string
  categoryId?: string
  amount: number
  type: string
  description?: string
  transactionDate: string
  idempotencyKey: string
  userId: string
}) {
  const validated = transactionSchema.safeParse(formData)

  if (!validated.success) {
    return { error: validated.error.errors[0].message }
  }

  const {
    accountId,
    categoryId,
    amount,
    type,
    description,
    transactionDate,
    idempotencyKey,
    userId,
  } = validated.data

  // Cek idempotency key duplikat
  const existing = await prisma.transaction.findUnique({
    where: { idempotencyKey },
  })

  if (existing) {
    return { success: true, transaction: existing, message: 'Transaksi sudah ada' }
  }

  // Cek apakah account milik user
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId },
  })

  if (!account) {
    return { error: 'Akun tidak ditemukan' }
  }

  // Untuk EXPENSE, cek saldo cukup
  if (type === 'EXPENSE') {
    const balance = Number(account.balance)
    if (balance < amount) {
      return { error: 'Saldo tidak cukup' }
    }
  }

  // Buat transaksi dalam transaksi database (atomic)
  const result = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
      data: {
        userId,
        accountId,
        categoryId,
        amount: new Prisma.Decimal(amount),
        type,
        description,
        transactionDate: new Date(transactionDate),
        idempotencyKey,
      },
    })

    // Update saldo account
    const newBalance =
      type === 'INCOME'
        ? Number(account.balance) + amount
        : Number(account.balance) - amount

    await tx.account.update({
      where: { id: accountId },
      data: { balance: new Prisma.Decimal(newBalance) },
    })

    return transaction
  })

  return { success: true, transaction: result }
}

export async function getTransactions(userId: string, options?: {
  accountId?: string
  categoryId?: string
  type?: string
  startDate?: string
  endDate?: string
  limit?: number
  offset?: number
}) {
  const where: any = { userId }

  if (options?.accountId) where.accountId = options.accountId
  if (options?.categoryId) where.categoryId = options.categoryId
  if (options?.type) where.type = options.type
  if (options?.startDate || options?.endDate) {
    where.transactionDate = {}
    if (options.startDate) where.transactionDate.gte = new Date(options.startDate)
    if (options.endDate) where.transactionDate.lte = new Date(options.endDate)
  }

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      account: true,
      category: true,
    },
    orderBy: { transactionDate: 'desc' },
    take: options?.limit,
    skip: options?.offset,
  })

  return transactions
}

export async function getTransactionById(id: string, userId: string) {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    include: {
      account: true,
      category: true,
    },
  })

  return transaction
}

export async function updateTransaction(
  id: string,
  userId: string,
  formData: {
    accountId?: string
    categoryId?: string
    amount?: number
    type?: string
    description?: string
    transactionDate?: string
  }
) {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    include: { account: true },
  })

  if (!transaction) {
    return { error: 'Transaksi tidak ditemukan' }
  }

  const result = await prisma.$transaction(async (tx) => {
    // Kembalikan saldo lama
    const oldBalance = Number(transaction.account.balance)
    const oldAmount = Number(transaction.amount)
    const oldType = transaction.type

    let balanceAfterRevert = oldBalance
    if (oldType === 'INCOME') {
      balanceAfterRevert = oldBalance - oldAmount
    } else {
      balanceAfterRevert = oldBalance + oldAmount
    }

    // Update transaksi
    const updated = await tx.transaction.update({
      where: { id },
      data: {
        ...(formData.accountId && { accountId: formData.accountId }),
        ...(formData.categoryId !== undefined && { categoryId: formData.categoryId }),
        ...(formData.amount !== undefined && { amount: new Prisma.Decimal(formData.amount) }),
        ...(formData.type && { type: formData.type }),
        ...(formData.description !== undefined && { description: formData.description }),
        ...(formData.transactionDate && { transactionDate: new Date(formData.transactionDate) }),
      },
    })

    // Update saldo baru
    const newAmount = Number(formData.amount ?? oldAmount)
    const newType = formData.type ?? oldType
    let finalBalance = balanceAfterRevert
    if (newType === 'INCOME') {
      finalBalance = balanceAfterRevert + newAmount
    } else {
      finalBalance = balanceAfterRevert - newAmount
    }

    await tx.account.update({
      where: { id: transaction.accountId },
      data: { balance: new Prisma.Decimal(finalBalance) },
    })

    return updated
  })

  return { success: true, transaction: result }
}

export async function deleteTransaction(id: string, userId: string) {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    include: { account: true },
  })

  if (!transaction) {
    return { error: 'Transaksi tidak ditemukan' }
  }

  await prisma.$transaction(async (tx) => {
    // Kembalikan saldo
    const oldBalance = Number(transaction.account.balance)
    const oldAmount = Number(transaction.amount)
    const oldType = transaction.type

    let finalBalance = oldBalance
    if (oldType === 'INCOME') {
      finalBalance = oldBalance - oldAmount
    } else {
      finalBalance = oldBalance + oldAmount
    }

    await tx.account.update({
      where: { id: transaction.accountId },
      data: { balance: new Prisma.Decimal(finalBalance) },
    })

    await tx.transaction.delete({
      where: { id },
    })
  })

  return { success: true }
}
