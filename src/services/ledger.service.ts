import { Prisma, PrismaClient } from '@prisma/client'

export class LedgerError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.name = 'LedgerError'
    this.status = status
  }
}

type DbClient = PrismaClient | Prisma.TransactionClient

export interface UserIdentifiers {
  user_id?: string | null
  user_email?: string | null
  discord_user_id?: string | null
}

/**
 * Resolves the Chiflow user from the identifiers supplied by Hermes/VeloPulse.
 * Priority: explicit user_id -> user_email -> discord_user_id (stored in User.name
 * by the existing `!daftar` bot command).
 */
export async function resolveUser(
  client: DbClient,
  ids: UserIdentifiers
) {
  if (ids.user_id) {
    const user = await client.user.findUnique({ where: { id: ids.user_id } })
    if (user) return user
  }
  if (ids.user_email) {
    const user = await client.user.findUnique({
      where: { email: ids.user_email },
    })
    if (user) return user
  }
  if (ids.discord_user_id) {
    const user = await client.user.findFirst({
      where: { name: ids.discord_user_id },
    })
    if (user) return user
  }
  return null
}

/**
 * Resolves the target account. When `accountId` is omitted, falls back to the
 * default operational account (first non-excluded account, else first account).
 */
export async function resolveAccount(
  client: DbClient,
  userId: string,
  accountId?: string | null
) {
  if (accountId) {
    const account = await client.account.findFirst({
      where: { id: accountId, userId },
    })
    if (!account) throw new LedgerError('Akun tidak ditemukan', 404)
    return account
  }

  const operational = await client.account.findFirst({
    where: { userId, isExcludedFromRunway: false },
    orderBy: { createdAt: 'asc' },
  })
  if (operational) return operational

  const anyAccount = await client.account.findFirst({
    where: { userId },
    orderBy: { createdAt: 'asc' },
  })
  if (!anyAccount) {
    throw new LedgerError('User belum memiliki akun operasional', 400)
  }
  return anyAccount
}

/**
 * Resolves a category by id or name. If a name is given and no matching
 * category exists, one is created with the given type (default EXPENSE).
 */
export async function resolveCategory(
  client: DbClient,
  userId: string,
  params: {
    categoryId?: string | null
    categoryName?: string | null
    type: 'INCOME' | 'EXPENSE'
  }
) {
  if (params.categoryId) {
    const category = await client.category.findFirst({
      where: { id: params.categoryId, userId },
    })
    if (!category) throw new LedgerError('Kategori tidak ditemukan', 404)
    return category
  }

  const name = params.categoryName?.trim()
  if (!name) return null

  const existing = await client.category.findFirst({
    where: { userId, name: { equals: name, mode: 'insensitive' } },
  })
  if (existing) return existing

  return client.category.create({
    data: { userId, name, type: params.type },
  })
}

/** Clamp a day-of-month onto a concrete month (e.g. 31 -> 28/29/30). */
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
  if (candidate > startOfToday) return candidate
  const nextMonth = new Date(from.getFullYear(), from.getMonth() + 1, 1)
  return dueDateFor(day, nextMonth)
}

export interface CommitLedgerParams {
  userId: string
  accountId: string
  categoryId: string | null
  amount: number
  type: 'INCOME' | 'EXPENSE'
  description: string | null
  occurredAt: Date
  idempotencyKey: string
}

/**
 * Inserts a ledger entry (Transaction) and updates the account balance
 * atomically. Must be called inside `prisma.$transaction`.
 */
export async function commitLedgerEntry(
  tx: Prisma.TransactionClient,
  params: CommitLedgerParams
) {
  const transaction = await tx.transaction.create({
    data: {
      userId: params.userId,
      accountId: params.accountId,
      categoryId: params.categoryId,
      amount: new Prisma.Decimal(params.amount),
      type: params.type,
      description: params.description,
      transactionDate: params.occurredAt,
      idempotencyKey: params.idempotencyKey,
    },
  })

  const delta = params.type === 'INCOME' ? params.amount : -params.amount
  const account = await tx.account.update({
    where: { id: params.accountId },
    data: { balance: { increment: new Prisma.Decimal(delta) } },
  })

  return { transaction, account }
}

export interface CommitBillPaymentParams {
  userId: string
  recurringBillId: string
  accountId: string
  amount?: number
  paidAt: Date
  idempotencyKey: string
}

/**
 * Pays a recurring bill: creates the ledger entry + BillPayment, decrements
 * the account balance, and advances the bill's next due date. Must be called
 * inside `prisma.$transaction`.
 */
export async function commitBillPayment(
  tx: Prisma.TransactionClient,
  params: CommitBillPaymentParams
) {
  const bill = await tx.recurringBill.findFirst({
    where: { id: params.recurringBillId, userId: params.userId },
  })
  if (!bill) throw new LedgerError('Tagihan tidak ditemukan', 404)

  const amount = params.amount ?? Number(bill.amount)

  const transaction = await tx.transaction.create({
    data: {
      userId: params.userId,
      accountId: params.accountId,
      categoryId: bill.categoryId,
      amount: new Prisma.Decimal(amount),
      type: 'EXPENSE',
      description: `Pembayaran ${bill.name}`,
      transactionDate: params.paidAt,
      idempotencyKey: params.idempotencyKey,
    },
  })

  await tx.billPayment.create({
    data: {
      recurringBillId: bill.id,
      transactionId: transaction.id,
      amount: new Prisma.Decimal(amount),
      paidAt: params.paidAt,
      idempotencyKey: params.idempotencyKey,
    },
  })

  const account = await tx.account.update({
    where: { id: params.accountId },
    data: { balance: { decrement: new Prisma.Decimal(amount) } },
  })

  await tx.recurringBill.update({
    where: { id: bill.id },
    data: {
      lastPaidAt: params.paidAt,
      nextDueAt: nextDueFrom(bill.dayOfMonth, params.paidAt),
    },
  })

  return { transaction, account, bill }
}
