'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { z } from 'zod'
import { dateInput, firstError, money } from '@/lib/validation'
import type { ActionResult } from './account'

const paymentSchema = z.object({
  recurringBillId: z.string().min(1, 'Tagihan wajib dipilih'),
  accountId: z.string().min(1, 'Akun sumber dana wajib dipilih'),
  amount: money,
  paidAt: dateInput,
})

function dueDateFor(day: number, from: Date) {
  const lastDay = new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate()
  return new Date(from.getFullYear(), from.getMonth(), Math.min(day, lastDay))
}

function nextDueFrom(day: number, from: Date) {
  const candidate = dueDateFor(day, from)
  const startOfToday = new Date(from)
  startOfToday.setHours(0, 0, 0, 0)
  if (candidate > startOfToday) return candidate
  const nextMonth = new Date(from.getFullYear(), from.getMonth() + 1, 1)
  return dueDateFor(day, nextMonth)
}

function revalidatePayments() {
  revalidatePath('/dashboard/bill-payments')
  revalidatePath('/dashboard/recurring-bills')
  revalidatePath('/dashboard/transactions')
  revalidatePath('/dashboard/accounts')
  revalidatePath('/dashboard')
}

export async function payRecurringBill(input: {
  recurringBillId: string
  accountId: string
  amount: number
  paidAt: string
}): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = paymentSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) }

  const { recurringBillId, accountId, amount, paidAt } = parsed.data

  const bill = await prisma.recurringBill.findFirst({
    where: { id: recurringBillId, userId: user.id },
  })
  if (!bill) return { ok: false, error: 'Tagihan tidak ditemukan' }

  const account = await prisma.account.findFirst({
    where: { id: accountId, userId: user.id },
  })
  if (!account) return { ok: false, error: 'Akun tidak ditemukan' }
  if (Number(account.balance) < amount) {
    return { ok: false, error: 'Saldo akun tidak mencukupi' }
  }

  const key = `pay_${user.id}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

  await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
      data: {
        userId: user.id,
        accountId,
        categoryId: bill.categoryId,
        amount: new Prisma.Decimal(amount),
        type: 'EXPENSE',
        description: `Pembayaran ${bill.name}`,
        transactionDate: paidAt,
        idempotencyKey: key,
      },
    })

    await tx.billPayment.create({
      data: {
        recurringBillId,
        transactionId: transaction.id,
        amount: new Prisma.Decimal(amount),
        paidAt,
        idempotencyKey: key,
      },
    })

    await tx.account.update({
      where: { id: accountId },
      data: { balance: { decrement: new Prisma.Decimal(amount) } },
    })

    await tx.recurringBill.update({
      where: { id: recurringBillId },
      data: {
        lastPaidAt: paidAt,
        nextDueAt: nextDueFrom(bill.dayOfMonth, paidAt),
      },
    })
  })

  revalidatePayments()
  return { ok: true }
}

export async function cancelBillPayment(id: string): Promise<ActionResult> {
  const user = await requireUser()

  const payment = await prisma.billPayment.findFirst({
    where: { id, recurringBill: { userId: user.id } },
    include: { transaction: true, recurringBill: true },
  })
  if (!payment) return { ok: false, error: 'Pembayaran tidak ditemukan' }

  await prisma.$transaction(async (tx) => {
    await tx.account.update({
      where: { id: payment.transaction.accountId },
      data: { balance: { increment: payment.transaction.amount } },
    })
    await tx.transaction.delete({ where: { id: payment.transactionId } })
    await tx.billPayment.delete({ where: { id } })

    const remaining = await tx.billPayment.findFirst({
      where: { recurringBillId: payment.recurringBillId },
      orderBy: { paidAt: 'desc' },
    })

    await tx.recurringBill.update({
      where: { id: payment.recurringBillId },
      data: {
        lastPaidAt: remaining?.paidAt ?? null,
        nextDueAt: nextDueFrom(payment.recurringBill.dayOfMonth, new Date()),
      },
    })
  })

  revalidatePayments()
  return { ok: true }
}

export async function getBillPayments() {
  const user = await requireUser()
  return prisma.billPayment.findMany({
    where: { recurringBill: { userId: user.id } },
    include: {
      recurringBill: { include: { category: true } },
      transaction: { include: { account: true } },
    },
    orderBy: { paidAt: 'desc' },
  })
}
