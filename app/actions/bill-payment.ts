'use server'

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const billPaymentSchema = z.object({
  recurringBillId: z.string().min(1, 'Tagihan wajib dipilih'),
  amount: z.number().positive('Jumlah harus lebih dari 0'),
  paidAt: z.string().datetime(),
  idempotencyKey: z.string().min(1, 'Idempotency key wajib diisi'),
  userId: z.string().min(1, 'User ID wajib diisi'),
})

export async function createBillPayment(formData: {
  recurringBillId: string
  amount: number
  paidAt: string
  idempotencyKey: string
  userId: string
}) {
  const validated = billPaymentSchema.safeParse(formData)

  if (!validated.success) {
    return { error: validated.error.errors[0].message }
  }

  const {
    recurringBillId,
    amount,
    paidAt,
    idempotencyKey,
    userId,
  } = validated.data

  // Cek idempotency key duplikat
  const existing = await prisma.billPayment.findUnique({
    where: { idempotencyKey },
  })

  if (existing) {
    return { success: true, billPayment: existing, message: 'Pembayaran sudah ada' }
  }

  // Cek recurring bill milik user
  const bill = await prisma.recurringBill.findFirst({
    where: { id: recurringBillId, userId },
  })

  if (!bill) {
    return { error: 'Tagihan tidak ditemukan' }
  }

  // Cek apakah account memiliki saldo cukup (jika ada account default)
  // Untuk sekarang, buat transaksi expense tanpa account spesifik dulu
  // atau gunakan account pertama user
  const account = await prisma.account.findFirst({
    where: { userId },
  })

  if (!account) {
    return { error: 'Akun tidak ditemukan. Buat akun terlebih dahulu.' }
  }

  // Cek saldo cukup
  if (account.balance.lessThan(amount)) {
    return { error: 'Saldo tidak mencukupi' }
  }

  // Hitung nextDueAt untuk recurring bill berikutnya
  const now = new Date(paidAt)
  const nextDue = new Date(now)
  nextDue.setDate(bill.dayOfMonth)
  if (nextDue <= now) {
    nextDue.setMonth(nextDue.getMonth() + 1)
  }

  const result = await prisma.$transaction(async (tx) => {
    // Buat transaksi expense
    const transaction = await tx.transaction.create({
      data: {
        userId,
        accountId: account.id,
        categoryId: bill.categoryId,
        amount: new Prisma.Decimal(amount),
        type: 'EXPENSE',
        description: `Pembayaran ${bill.name}`,
        transactionDate: new Date(paidAt),
        idempotencyKey,
      },
    })

    // Buat bill payment
    const billPayment = await tx.billPayment.create({
      data: {
        recurringBillId,
        transactionId: transaction.id,
        amount: new Prisma.Decimal(amount),
        paidAt: new Date(paidAt),
        idempotencyKey,
      },
      include: {
        recurringBill: true,
        transaction: true,
      },
    })

    // Update saldo account
    await tx.account.update({
      where: { id: account.id },
      data: {
        balance: account.balance.minus(new Prisma.Decimal(amount)),
      },
    })

    // Update recurring bill lastPaidAt dan nextDueAt
    await tx.recurringBill.update({
      where: { id: recurringBillId },
      data: {
        lastPaidAt: new Date(paidAt),
        nextDueAt: nextDue,
      },
    })

    return { transaction, billPayment }
  })

  return { success: true, billPayment: result.billPayment }
}

export async function getBillPayments(userId: string, recurringBillId?: string) {
  const payments = await prisma.billPayment.findMany({
    where: {
      recurringBill: { userId },
      ...(recurringBillId ? { recurringBillId } : {}),
    },
    include: {
      recurringBill: {
        include: {
          category: true,
        },
      },
      transaction: true,
    },
    orderBy: { paidAt: 'desc' },
  })

  return { success: true, billPayments: payments }
}

export async function getBillPaymentById(id: string, userId: string) {
  const payment = await prisma.billPayment.findFirst({
    where: {
      id,
      recurringBill: { userId },
    },
    include: {
      recurringBill: {
        include: {
          category: true,
        },
      },
      transaction: true,
    },
  })

  if (!payment) {
    return { error: 'Pembayaran tidak ditemukan' }
  }

  return { success: true, billPayment: payment }
}

export async function deleteBillPayment(id: string, userId: string) {
  const payment = await prisma.billPayment.findFirst({
    where: {
      id,
      recurringBill: { userId },
    },
    include: {
      transaction: {
        include: {
          account: true,
        },
      },
      recurringBill: true,
    },
  })

  if (!payment) {
    return { error: 'Pembayaran tidak ditemukan' }
  }

  const result = await prisma.$transaction(async (tx) => {
    // Kembalikan saldo ke account
    await tx.account.update({
      where: { id: payment.transaction.accountId },
      data: {
        balance: payment.transaction.account.balance.plus(payment.transaction.amount),
      },
    })

    // Hapus transaksi
    await tx.transaction.delete({
      where: { id: payment.transactionId },
    })

    // Hapus bill payment
    await tx.billPayment.delete({
      where: { id },
    })

    // Update recurring bill - reset lastPaidAt dan hitung ulang nextDueAt
    const bill = payment.recurringBill
    const now = new Date()
    const nextDue = new Date(now)
    nextDue.setDate(bill.dayOfMonth)
    if (nextDue <= now) {
      nextDue.setMonth(nextDue.getMonth() + 1)
    }

    await tx.recurringBill.update({
      where: { id: bill.id },
      data: {
        lastPaidAt: null,
        nextDueAt: nextDue,
      },
    })

    return true
  })

  return { success: true }
}
