import { prisma } from '@/lib/prisma'

export interface RunwayServiceSummary {
  current_spendable_balance_idr: number
  unpaid_obligations_idr: number
  safe_to_spend_idr: number
  remaining_days: number
  daily_safe_limit_idr: number
  // Extra context (non-breaking, useful for Discord cards)
  total_balance_idr: number
  excluded_balance_idr: number
  monthly_burn_idr: number
  daily_burn_idr: number
  runway_days: number | null
  account_count: number
}

/** Clamp a day-of-month onto a concrete month (e.g. 31 -> 28/29/30). */
function dueDateFor(day: number, from: Date) {
  const year = from.getFullYear()
  const month = from.getMonth()
  const lastDay = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(day, lastDay))
}

/**
 * Number of days until the next payday based on `Salary.payDay`.
 * Falls back to 30 days when no salary is configured.
 */
function daysUntilPayday(payDay: number | null, now: Date): number {
  if (!payDay) return 30

  const today = new Date(now)
  today.setHours(0, 0, 0, 0)

  let candidate = dueDateFor(payDay, today)
  if (candidate <= today) {
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1)
    candidate = dueDateFor(payDay, nextMonth)
  }

  const diff = Math.round(
    (candidate.getTime() - today.getTime()) / 86_400_000
  )
  return Math.max(1, diff)
}

/**
 * Real-time cash summary for a user. No caching — always reads fresh data
 * from the database so VeloPulse and Discord see the latest numbers.
 */
export async function computeRunwaySummary(
  userId: string
): Promise<RunwayServiceSummary> {
  const now = new Date()

  const [accounts, salary, activeBills, expenseAgg] = await Promise.all([
    prisma.account.findMany({ where: { userId } }),
    prisma.salary.findFirst({ where: { userId, isActive: true } }),
    prisma.recurringBill.findMany({
      where: { userId, isActive: true },
      select: { amount: true, nextDueAt: true },
    }),
    prisma.transaction.aggregate({
      where: {
        userId,
        type: 'EXPENSE',
        transactionDate: {
          gte: new Date(now.getTime() - 30 * 86_400_000),
        },
      },
      _sum: { amount: true },
    }),
  ])

  const included = accounts.filter((a) => !a.isExcludedFromRunway)
  const excluded = accounts.filter((a) => a.isExcludedFromRunway)

  const totalBalance = included.reduce((sum, a) => sum + Number(a.balance), 0)
  const excludedBalance = excluded.reduce(
    (sum, a) => sum + Number(a.balance),
    0
  )

  const remainingDays = daysUntilPayday(
    salary ? salary.payDay : null,
    now
  )

  // Obligations due before the next payday (inclusive of overdue bills).
  const horizon = new Date(now.getTime() + remainingDays * 86_400_000)
  const unpaidObligations = activeBills
    .filter((b) => b.nextDueAt <= horizon)
    .reduce((sum, b) => sum + Number(b.amount), 0)

  const safeToSpend = Math.max(0, totalBalance - unpaidObligations)
  const dailySafeLimit = safeToSpend / remainingDays

  const monthlyBurn = Number(expenseAgg._sum.amount ?? 0)
  const dailyBurn = monthlyBurn / 30
  const runwayDays =
    dailyBurn > 0 ? Math.max(0, Math.floor(totalBalance / dailyBurn)) : null

  return {
    current_spendable_balance_idr: totalBalance,
    unpaid_obligations_idr: unpaidObligations,
    safe_to_spend_idr: safeToSpend,
    remaining_days: remainingDays,
    daily_safe_limit_idr: dailySafeLimit,
    total_balance_idr: totalBalance,
    excluded_balance_idr: excludedBalance,
    monthly_burn_idr: monthlyBurn,
    daily_burn_idr: dailyBurn,
    runway_days: runwayDays,
    account_count: accounts.length,
  }
}
