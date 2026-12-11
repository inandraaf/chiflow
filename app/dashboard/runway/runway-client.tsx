'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Gauge, TrendingDown, Wallet, ShieldCheck } from 'lucide-react'
import { saveRunwaySnapshot } from '@/app/actions/runway'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/feedback'
import { useToast } from '@/components/ui/toast'
import { formatIDR, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface SnapshotRow {
  id: string
  date: string
  totalBalance: string | number
  monthlyBurn: string | number
  runwayDays: number | null
}

export interface Summary {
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

export function RunwayClient({
  summary,
  snapshots,
}: {
  summary: Summary
  snapshots: SnapshotRow[]
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [pending, setPending] = React.useState(false)

  async function onSnapshot() {
    setPending(true)
    const res = await saveRunwaySnapshot()
    setPending(false)
    if (!res.ok) {
      toast({ title: 'Gagal menyimpan', description: res.error, tone: 'error' })
      return
    }
    toast({ title: 'Snapshot tersimpan', tone: 'success' })
    router.refresh()
  }

  const health =
    summary.runwayDays === null
      ? { label: 'Tidak terbatas', tone: 'positive' as const }
      : summary.runwayDays < 30
        ? { label: 'Kritis', tone: 'negative' as const }
        : summary.runwayDays < 90
          ? { label: 'Waspada', tone: 'warning' as const }
          : { label: 'Sehat', tone: 'positive' as const }

  // Skala progress bar menyesuaikan agar runway panjang tidak mentok di 100%.
  const scale =
    summary.runwayDays === null
      ? 180
      : [90, 180, 365, 730].find((s) => summary.runwayDays! <= s) ?? 1095
  const pct =
    summary.runwayDays === null
      ? 100
      : Math.min(100, Math.round((summary.runwayDays / scale) * 100))

  return (
    <>
      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-ink-3">
                  Runway
                </p>
                <Badge tone={health.tone}>{health.label}</Badge>
              </div>
              <p className="tnum mt-2 flex items-baseline gap-2 text-[40px] font-semibold leading-none tracking-[-0.03em] text-ink">
                {summary.runwayDays === null ? '∞' : summary.runwayDays}
                {summary.runwayDays !== null && (
                  <span className="text-[15px] font-medium text-ink-3">hari</span>
                )}
              </p>
              <p className="mt-2 max-w-md text-[13px] leading-relaxed text-ink-3">
                {summary.runwayDays === null
                  ? 'Belum ada pengeluaran dalam 30 hari terakhir, jadi runway tidak bisa dihitung.'
                  : `Dengan saldo ${formatIDR(summary.totalBalance)} dan burn ${formatIDR(summary.dailyBurn)}/hari, dana Anda bertahan sekitar ${summary.runwayDays} hari.`}
              </p>
            </div>

            <Button onClick={onSnapshot} disabled={pending} variant="secondary">
              <Camera className="size-4" />
              {pending ? 'Menyimpan…' : 'Simpan snapshot'}
            </Button>
          </div>

          <div className="mt-5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-3">
              <div
                className={cn(
                  'h-full rounded-full transition-[width] duration-500',
                  health.tone === 'negative' && 'bg-negative',
                  health.tone === 'warning' && 'bg-warning',
                  health.tone === 'positive' && 'bg-positive'
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[11.5px] text-ink-3">
              <span>0</span>
              <span>{Math.round(scale / 2)} hari</span>
              <span>{scale} hari</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Saldo dihitung',
            value: formatIDR(summary.totalBalance),
            icon: <Wallet className="size-4" />,
            hint: `${summary.accountCount} akun`,
          },
          {
            label: 'Burn 30 hari',
            value: formatIDR(summary.monthlyBurn),
            icon: <TrendingDown className="size-4" />,
            hint: `${formatIDR(summary.dailyBurn)}/hari`,
          },
          {
            label: 'Dana dikecualikan',
            value: formatIDR(summary.excludedBalance),
            icon: <ShieldCheck className="size-4" />,
            hint: 'Tidak dihitung dalam runway',
          },
          {
            label: 'Arus bersih 30 hari',
            value: formatIDR(summary.net30d),
            icon: <Gauge className="size-4" />,
            hint: `+${formatIDR(summary.income30d)} / −${formatIDR(summary.expense30d)}`,
          },
        ].map((m) => (
          <Card key={m.label}>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-ink-3">
                  {m.label}
                </p>
                <span className="text-ink-3">{m.icon}</span>
              </div>
              <p className="tnum mt-2 text-[19px] font-semibold leading-none tracking-[-0.02em] text-ink">
                {m.value}
              </p>
              <p className="mt-1.5 text-[12px] text-ink-3">{m.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat snapshot</CardTitle>
          <p className="mt-0.5 text-[13px] text-ink-3">
            Simpan snapshot berkala untuk melihat tren runway.
          </p>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {snapshots.length === 0 ? (
            <EmptyState
              icon={<Camera className="size-5" />}
              title="Belum ada snapshot"
              description="Simpan snapshot pertama untuk mulai melacak tren runway dari waktu ke waktu."
              action={
                <Button size="sm" onClick={onSnapshot} disabled={pending}>
                  Simpan snapshot
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {snapshots.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium text-ink">
                      {formatDate(s.date)}
                    </p>
                    <p className="text-[12px] text-ink-3">
                      Burn {formatIDR(s.monthlyBurn)}/bulan
                    </p>
                  </div>
                  <p className="tnum text-[13px] text-ink-2">
                    {formatIDR(s.totalBalance)}
                  </p>
                  <Badge
                    tone={
                      s.runwayDays === null
                        ? 'positive'
                        : s.runwayDays < 30
                          ? 'negative'
                          : s.runwayDays < 90
                            ? 'warning'
                            : 'positive'
                    }
                  >
                    {s.runwayDays === null ? '∞' : `${s.runwayDays} hari`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  )
}
