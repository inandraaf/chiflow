import Link from 'next/link'
import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Gauge,
  CalendarClock,
  Plus,
  ArrowRight,
  TrendingDown,
  Banknote,
  ArrowLeftRight,
} from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { getRunwaySummary } from '@/app/actions/runway'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState, PageHeader } from '@/components/ui/feedback'
import { formatIDR, formatDate, relativeDue, daysUntil } from '@/lib/format'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

function Metric({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon: React.ReactNode
  tone?: 'neutral' | 'positive' | 'negative' | 'brand'
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-ink-3">
          {label}
        </p>
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-[9px] border',
            tone === 'neutral' &&
              'border-line bg-surface-2 text-ink-2 dark:border-rail-line dark:bg-rail-2 dark:text-rail-ink',
            tone === 'brand' &&
              'border-brand-line bg-brand-soft text-brand dark:border-brand-line dark:bg-brand dark:text-brand-ink',
            tone === 'positive' &&
              'border-positive-line bg-positive-soft text-positive dark:border-positive-line dark:bg-positive dark:text-positive-soft',
            tone === 'negative' &&
              'border-negative-line bg-negative-soft text-negative dark:border-negative-line dark:bg-negative dark:text-negative-soft'
          )}
        >
          {icon}
        </span>
      </div>
      <div className="px-5 pb-4 pt-2">
        <p className="tnum text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink">
          {value}
        </p>
        {hint ? <div className="mt-2 text-[12.5px] text-ink-3">{hint}</div> : null}
      </div>
    </Card>
  )
}

export default async function DashboardPage() {
  const user = await requireUser()

  const [summary, accounts, upcoming, recent, salary] = await Promise.all([
    getRunwaySummary(),
    prisma.account.findMany({
      where: { userId: user.id },
      orderBy: { balance: 'desc' },
      take: 4,
    }),
    prisma.recurringBill.findMany({
      where: { userId: user.id, isActive: true },
      include: { category: true },
      orderBy: { nextDueAt: 'asc' },
      take: 5,
    }),
    prisma.transaction.findMany({
      where: { userId: user.id },
      include: { account: true, category: true },
      orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
      take: 6,
    }),
    prisma.salary.findFirst({ where: { userId: user.id } }),
  ])

  const runwayTone =
    summary.runwayDays === null
      ? 'positive'
      : summary.runwayDays < 30
        ? 'negative'
        : summary.runwayDays < 90
          ? 'neutral'
          : 'positive'

  const firstName = (user.name || user.email).split(/[\s@]/)[0]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Halo, ${firstName}`}
        description="Ringkasan arus kas dan kewajiban terdekat Anda."
        actions={
          <>
            <Button asChild variant="secondary" size="md">
              <Link href="/dashboard/transactions">
                <Plus className="size-4" />
                Catat transaksi
              </Link>
            </Button>
            <Button asChild size="md">
              <Link href="/dashboard/recurring-bills">
                <CalendarClock className="size-4" />
                Tagihan
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Total saldo"
          value={formatIDR(summary.totalBalance)}
          icon={<Wallet className="size-4" />}
          tone="brand"
          hint={
            <span>
              {summary.accountCount} akun
              {summary.excludedBalance > 0 && (
                <span> · {formatIDR(summary.excludedBalance)} dikecualikan</span>
              )}
            </span>
          }
        />
        <Metric
          label="Runway"
          value={
            <span className="flex items-baseline gap-1.5">
              {summary.runwayDays === null ? '∞' : summary.runwayDays}
              {summary.runwayDays !== null && (
                <span className="text-[14px] font-medium text-ink-3">hari</span>
              )}
            </span>
          }
          icon={<Gauge className="size-4" />}
          tone={runwayTone}
          hint={
            summary.runwayDays === null
              ? 'Belum ada pengeluaran tercatat'
              : `Dengan burn ${formatIDR(summary.dailyBurn)}/hari`
          }
        />
        <Metric
          label="Burn 30 hari"
          value={formatIDR(summary.monthlyBurn)}
          icon={<TrendingDown className="size-4" />}
          tone="negative"
          hint={`Rata-rata ${formatIDR(summary.dailyBurn)}/hari`}
        />
        <Metric
          label="Arus bersih 30 hari"
          value={formatIDR(summary.net30d)}
          icon={
            summary.net30d >= 0 ? (
              <ArrowUpRight className="size-4" />
            ) : (
              <ArrowDownRight className="size-4" />
            )
          }
          tone={summary.net30d >= 0 ? 'positive' : 'negative'}
          hint={
            <span className="flex items-center gap-2">
              <span className="text-positive">+{formatIDR(summary.income30d)}</span>
              <span>·</span>
              <span className="text-negative">−{formatIDR(summary.expense30d)}</span>
            </span>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Tagihan mendatang</CardTitle>
              <p className="mt-0.5 text-[13px] text-ink-3">
                {upcoming.length} tagihan aktif
              </p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/recurring-bills">
                Kelola <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {upcoming.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="size-5" />}
                title="Belum ada tagihan berulang"
                description="Tambahkan langganan atau tagihan rutin agar runway lebih akurat."
                action={
                  <Button asChild size="sm">
                    <Link href="/dashboard/recurring-bills">Tambah tagihan</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {upcoming.map((bill) => {
                  const days = daysUntil(bill.nextDueAt)
                  const overdue = days !== null && days < 0
                  const soon = days !== null && days >= 0 && days <= 3
                  return (
                    <li
                      key={bill.id}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50"
                    >
                      <span
                        className={cn(
                          'grid size-9 shrink-0 place-items-center rounded-[9px] border text-[11px] font-semibold',
                          overdue
                            ? 'border-negative-line bg-negative-soft text-negative'
                            : soon
                              ? 'border-warning-line bg-warning-soft text-warning'
                              : 'border-line bg-surface-2 text-ink-2'
                        )}
                      >
                        {new Date(bill.nextDueAt).getDate()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium text-ink">
                          {bill.name}
                        </p>
                        <p className="truncate text-[12px] text-ink-3">
                          {bill.category?.name ?? 'Tanpa kategori'} ·{' '}
                          {formatDate(bill.nextDueAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="tnum text-[13.5px] font-semibold text-ink">
                          {formatIDR(bill.amount)}
                        </p>
                        <p
                          className={cn(
                            'text-[11.5px]',
                            overdue
                              ? 'text-negative'
                              : soon
                                ? 'text-warning'
                                : 'text-ink-3'
                          )}
                        >
                          {relativeDue(bill.nextDueAt)}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Akun</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/accounts">
                  Semua <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              {accounts.length === 0 ? (
                <EmptyState
                  icon={<Wallet className="size-5" />}
                  title="Belum ada akun"
                  description="Tambahkan rekening atau dompet untuk mulai mencatat."
                  action={
                    <Button asChild size="sm">
                      <Link href="/dashboard/accounts">Tambah akun</Link>
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {accounts.map((acc) => (
                    <li
                      key={acc.id}
                      className="flex items-center justify-between gap-3 px-5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-ink">
                          {acc.name}
                        </p>
                        <p className="text-[11.5px] uppercase tracking-wide text-ink-3">
                          {acc.type}
                        </p>
                      </div>
                      <p className="tnum shrink-0 text-[13px] font-semibold text-ink">
                        {formatIDR(acc.balance)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Gaji</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard/salary">
                  Atur <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {salary ? (
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-[9px] border border-positive-line bg-positive-soft text-positive">
                    <Banknote className="size-4" />
                  </span>
                  <div>
                    <p className="tnum text-[15px] font-semibold text-ink">
                      {formatIDR(salary.amount)}
                    </p>
                    <p className="text-[12px] text-ink-3">
                      Gajian tiap tanggal {salary.payDay}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-[13px] text-ink-3">
                  Belum diatur.{' '}
                  <Link
                    href="/dashboard/salary"
                    className="font-medium text-brand hover:underline"
                  >
                    Atur gaji
                  </Link>{' '}
                  untuk proyeksi yang lebih baik.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Transaksi terbaru</CardTitle>
            <p className="mt-0.5 text-[13px] text-ink-3">6 aktivitas terakhir</p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/transactions">
              Lihat semua <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {recent.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight className="size-5" />}
              title="Belum ada transaksi"
              description="Catat pemasukan atau pengeluaran pertama Anda."
              action={
                <Button asChild size="sm">
                  <Link href="/dashboard/transactions">Catat transaksi</Link>
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {recent.map((tx) => {
                const income = tx.type === 'INCOME'
                return (
                  <li
                    key={tx.id}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50"
                  >
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full border',
                        income
                          ? 'border-positive-line bg-positive-soft text-positive'
                          : 'border-negative-line bg-negative-soft text-negative'
                      )}
                    >
                      {income ? (
                        <ArrowUpRight className="size-4" />
                      ) : (
                        <ArrowDownRight className="size-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium text-ink">
                        {tx.description || tx.category?.name || 'Transaksi'}
                      </p>
                      <p className="truncate text-[12px] text-ink-3">
                        {tx.account.name} · {formatDate(tx.transactionDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={cn(
                          'tnum text-[13.5px] font-semibold',
                          income ? 'text-positive' : 'text-ink'
                        )}
                      >
                        {income ? '+' : '−'}
                        {formatIDR(tx.amount)}
                      </p>
                      {tx.category && (
                        <Badge tone="neutral" className="mt-0.5">
                          {tx.category.name}
                        </Badge>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
