'use server'

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export async function getRunway(userId: string) {
  // Ambil semua account yang tidak excluded dari runway
  const accounts = await prisma.account.findMany({
    where: {
      userId,
      isExcludedFromRunway: false,
    },
  })

  const totalBalance = accounts.reduce(
    (sum, acc) => sum + Number(acc.balance),
    0
  )

  // Ambil transaksi 30 hari terakhir untuk hitung burn rate
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const expenses = await prisma.transaction.aggregate({
    where: {
      userId,
      type: 'EXPENSE',
      transactionDate: {
        gte: thirtyDaysAgo,
      },
    },
    _sum: {
      amount: true,
    },
  })

  const monthlyBurn = Number(expenses._sum.amount || 0)

  let runwayDays: number | null = null
  if (monthlyBurn > 0) {
    runwayDays = Math.floor((totalBalance / monthlyBurn) * 30)
  }

  return {
    totalBalance,
    monthlyBurn,
    runwayDays,
    runwayDaysDisplay: runwayDays === null ? '∞' : runwayDays,
  }
}

export async function saveRunwaySnapshot(userId: string) {
  const runway = await getRunway(userId)

  const snapshot = await prisma.runwaySnapshot.create({
    data: {
      userId,
      date: new Date(),
      totalBalance: new Prisma.Decimal(runway.totalBalance),
      monthlyBurn: new Prisma.Decimal(runway.monthlyBurn),
      runwayDays: runway.runwayDays,
    },
  })

  return { success: true, snapshot }
}

export async function getRunwaySnapshots(userId: string, limit = 10) {
  const snapshots = await prisma.runwaySnapshot.findMany({
    where: { userId },
    orderBy: { date: 'desc' },
    take: limit,
  })

  return snapshots
}
