'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { z } from 'zod'
import { firstError, money } from '@/lib/validation'
import type { ActionResult } from './account'

export interface RunwaySummary {
  totalBalance: number
  monthlyBurn: number
  dailyBurn: number
  runwayDays: number | null
  excludedBalance: number
  accountCount: number
  income30d: number
  expense30d: number
  net30d: number
}

export async function getRunwaySummary(): Promise<RunwaySummary> {
  const user = await requireUser()

  const accounts = await prisma.account.findMany({ where: { userId: user.id } })

  const included = accounts.filter((a) => !a.isExcludedFromRunway)
  const excluded = accounts.filter((a) => a.isExcludedFromRunway)

  const totalBalance = included.reduce((sum, a) => sum + Number(a.balance), 0)
  const excludedBalance = excluded.reduce((sum, a) => sum + Number(a.balance), 0)

  const since = new Date()
  since.setDate(since.getDate() - 30)

  const [expenseAgg, incomeAgg] = await Promise.all([
    prisma.transaction.aggregate({
      where: { userId: user.id, type: 'EXPENSE', transactionDate: { gte: since } },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId: user.id, type: 'INCOME', transactionDate: { gte: since } },
      _sum: { amount: true },
    }),
  ])

  const expense30d = Number(expenseAgg._sum.amount ?? 0)
  const income30d = Number(incomeAgg._sum.amount ?? 0)
  const monthlyBurn = expense30d
  const dailyBurn = monthlyBurn / 30

  const runwayDays =
    dailyBurn > 0 ? Math.max(0, Math.floor(totalBalance / dailyBurn)) : null

  return {
    totalBalance,
    monthlyBurn,
    dailyBurn,
    runwayDays,
    excludedBalance,
    accountCount: accounts.length,
    income30d,
    expense30d,
    net30d: income30d - expense30d,
  }
}

export async function saveRunwaySnapshot(): Promise<ActionResult> {
  const user = await requireUser()
  const summary = await getRunwaySummary()

  await prisma.runwaySnapshot.create({
    data: {
      userId: user.id,
      date: new Date(),
      totalBalance: new Prisma.Decimal(summary.totalBalance),
      monthlyBurn: new Prisma.Decimal(summary.monthlyBurn),
      runwayDays: summary.runwayDays,
    },
  })

  revalidatePath('/dashboard/runway')
  return { ok: true }
}

export async function getRunwaySnapshots(limit = 12) {
  const user = await requireUser()
  return prisma.runwaySnapshot.findMany({
    where: { userId: user.id },
    orderBy: { date: 'desc' },
    take: limit,
  })
}

const salarySchema = z.object({
  amount: money,
  payDay: z
    .number({ invalid_type_error: 'Tanggal tidak valid' })
    .int('Tanggal harus bilangan bulat')
    .min(1, 'Tanggal gajian harus 1-31')
    .max(31, 'Tanggal gajian harus 1-31'),
})

export async function saveSalary(input: {
  amount: number
  payDay: number
}): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = salarySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) }

  const existing = await prisma.salary.findFirst({ where: { userId: user.id } })

  if (existing) {
    await prisma.salary.update({
      where: { id: existing.id },
      data: {
        amount: new Prisma.Decimal(parsed.data.amount),
        payDay: parsed.data.payDay,
      },
    })
  } else {
    await prisma.salary.create({
      data: {
        userId: user.id,
        amount: new Prisma.Decimal(parsed.data.amount),
        payDay: parsed.data.payDay,
      },
    })
  }

  revalidatePath('/dashboard/salary')
  revalidatePath('/dashboard')
  return { ok: true }
}

export async function deleteSalary(): Promise<ActionResult> {
  const user = await requireUser()
  await prisma.salary.deleteMany({ where: { userId: user.id } })
  revalidatePath('/dashboard/salary')
  revalidatePath('/dashboard')
  return { ok: true }
}

export async function getSalary() {
  const user = await requireUser()
  return prisma.salary.findFirst({ where: { userId: user.id } })
}
