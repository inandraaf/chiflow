'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { z } from 'zod'
import { dateInput, firstError, money, optionalDateInput } from '@/lib/validation'
import type { ActionResult } from './account'

const billSchema = z.object({
  name: z.string().trim().min(1, 'Nama tagihan wajib diisi').max(80),
  amount: money,
  categoryId: z.string().min(1, 'Kategori wajib dipilih'),
  dayOfMonth: z
    .number({ invalid_type_error: 'Tanggal tidak valid' })
    .int('Tanggal harus bilangan bulat')
    .min(1, 'Tanggal harus 1-31')
    .max(31, 'Tanggal harus 1-31'),
  startDate: dateInput,
  endDate: optionalDateInput,
  isActive: z.boolean().default(true),
})

/** Clamp a day-of-month onto a concrete month (e.g. 31 → 28/29/30). */
function dueDateFor(day: number, from: Date) {
  const year = from.getFullYear()
  const month = from.getMonth()
  const lastDay = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(day, lastDay))
}

function nextDueFrom(day: number, from: Date) {
  const candidate = dueDateFor(day, from)
  const startOfToday = new Date(from)
  startOfToday.setHours(0, 0, 0, 0)
  if (candidate >= startOfToday) return candidate
  const nextMonth = new Date(from.getFullYear(), from.getMonth() + 1, 1)
  return dueDateFor(day, nextMonth)
}

function revalidateBills() {
  revalidatePath('/dashboard/recurring-bills')
  revalidatePath('/dashboard/bill-payments')
  revalidatePath('/dashboard')
}

export async function createRecurringBill(input: {
  name: string
  amount: number
  categoryId: string
  dayOfMonth: number
  startDate: string
  endDate?: string | null
  isActive?: boolean
}): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = billSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) }

  const { name, amount, categoryId, dayOfMonth, startDate, endDate, isActive } =
    parsed.data

  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId: user.id },
  })
  if (!category) return { ok: false, error: 'Kategori tidak ditemukan' }

  if (endDate && endDate < startDate) {
    return { ok: false, error: 'Tanggal berakhir tidak boleh sebelum tanggal mulai' }
  }

  await prisma.recurringBill.create({
    data: {
      userId: user.id,
      name,
      amount: new Prisma.Decimal(amount),
      categoryId,
      dayOfMonth,
      startDate,
      endDate,
      isActive,
      nextDueAt: nextDueFrom(dayOfMonth, startDate),
    },
  })

  revalidateBills()
  return { ok: true }
}

export async function toggleRecurringBill(
  id: string,
  isActive: boolean
): Promise<ActionResult> {
  const user = await requireUser()
  const bill = await prisma.recurringBill.findFirst({ where: { id, userId: user.id } })
  if (!bill) return { ok: false, error: 'Tagihan tidak ditemukan' }

  await prisma.recurringBill.update({ where: { id }, data: { isActive } })
  revalidateBills()
  return { ok: true }
}

export async function deleteRecurringBill(id: string): Promise<ActionResult> {
  const user = await requireUser()
  const bill = await prisma.recurringBill.findFirst({
    where: { id, userId: user.id },
    include: { _count: { select: { payments: true } } },
  })
  if (!bill) return { ok: false, error: 'Tagihan tidak ditemukan' }
  if (bill._count.payments > 0) {
    return {
      ok: false,
      error: 'Tagihan sudah memiliki riwayat pembayaran dan tidak bisa dihapus.',
    }
  }

  await prisma.recurringBill.delete({ where: { id } })
  revalidateBills()
  return { ok: true }
}

export async function getRecurringBills() {
  const user = await requireUser()
  return prisma.recurringBill.findMany({
    where: { userId: user.id },
    include: {
      category: true,
      payments: { orderBy: { paidAt: 'desc' }, take: 1 },
    },
    orderBy: [{ isActive: 'desc' }, { nextDueAt: 'asc' }],
  })
}
