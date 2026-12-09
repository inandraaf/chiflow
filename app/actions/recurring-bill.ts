'use server'

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const recurringBillSchema = z.object({
  name: z.string().min(1, 'Nama tagihan wajib diisi'),
  amount: z.number().positive('Jumlah harus lebih dari 0'),
  categoryId: z.string().min(1, 'Kategori wajib dipilih'),
  dayOfMonth: z.number().min(1).max(31, 'Tanggal harus 1-31'),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  isActive: z.boolean().default(true),
  userId: z.string().min(1, 'User ID wajib diisi'),
})

export async function createRecurringBill(formData: {
  name: string
  amount: number
  categoryId: string
  dayOfMonth: number
  startDate: string
  endDate?: string
  isActive?: boolean
  userId: string
}) {
  const validated = recurringBillSchema.safeParse(formData)

  if (!validated.success) {
    return { error: validated.error.errors[0].message }
  }

  const {
    name,
    amount,
    categoryId,
    dayOfMonth,
    startDate,
    endDate,
    isActive = true,
    userId,
  } = validated.data

  // Hitung nextDueAt dari startDate
  const start = new Date(startDate)
  const nextDue = new Date(start)
  nextDue.setDate(dayOfMonth)

  const recurringBill = await prisma.recurringBill.create({
    data: {
      name,
      amount: new Prisma.Decimal(amount),
      categoryId,
      dayOfMonth,
      startDate: start,
      endDate: endDate ? new Date(endDate) : null,
      isActive,
      nextDueAt: nextDue,
      userId,
    },
    include: {
      category: true,
    },
  })

  return { success: true, recurringBill }
}

export async function getRecurringBills(userId: string) {
  const bills = await prisma.recurringBill.findMany({
    where: { userId },
    include: {
      category: true,
      payments: {
        orderBy: { paidAt: 'desc' },
        take: 5,
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return { success: true, recurringBills: bills }
}

export async function getRecurringBillById(id: string, userId: string) {
  const bill = await prisma.recurringBill.findFirst({
    where: { id, userId },
    include: {
      category: true,
      payments: {
        include: {
          transaction: true,
        },
        orderBy: { paidAt: 'desc' },
      },
    },
  })

  if (!bill) {
    return { error: 'Tagihan tidak ditemukan' }
  }

  return { success: true, recurringBill: bill }
}

export async function updateRecurringBill(id: string, userId: string, formData: {
  name?: string
  amount?: number
  categoryId?: string
  dayOfMonth?: number
  startDate?: string
  endDate?: string
  isActive?: boolean
}) {
  const bill = await prisma.recurringBill.findFirst({
    where: { id, userId },
  })

  if (!bill) {
    return { error: 'Tagihan tidak ditemukan' }
  }

  const { name, amount, categoryId, dayOfMonth, startDate, endDate, isActive } = formData

  const updateData: Record<string, unknown> = {}

  if (name !== undefined) updateData.name = name
  if (amount !== undefined) updateData.amount = new Prisma.Decimal(amount)
  if (categoryId !== undefined) updateData.categoryId = categoryId
  if (dayOfMonth !== undefined) {
    updateData.dayOfMonth = dayOfMonth
    // Hitung ulang nextDueAt
    const now = new Date()
    const nextDue = new Date(now)
    nextDue.setDate(dayOfMonth)
    if (nextDue < now) {
      nextDue.setMonth(nextDue.getMonth() + 1)
    }
    updateData.nextDueAt = nextDue
  }
  if (startDate !== undefined) updateData.startDate = new Date(startDate)
  if (endDate !== undefined) updateData.endDate = new Date(endDate)
  if (isActive !== undefined) updateData.isActive = isActive

  const updated = await prisma.recurringBill.update({
    where: { id },
    data: updateData,
    include: {
      category: true,
    },
  })

  return { success: true, recurringBill: updated }
}

export async function deleteRecurringBill(id: string, userId: string) {
  const bill = await prisma.recurringBill.findFirst({
    where: { id, userId },
  })

  if (!bill) {
    return { error: 'Tagihan tidak ditemukan' }
  }

  // Cek apakah sudah ada pembayaran
  const payments = await prisma.billPayment.count({
    where: { recurringBillId: id },
  })

  if (payments > 0) {
    return { error: 'Tagihan tidak dapat dihapus karena sudah ada pembayaran' }
  }

  await prisma.recurringBill.delete({
    where: { id },
  })

  return { success: true }
}
