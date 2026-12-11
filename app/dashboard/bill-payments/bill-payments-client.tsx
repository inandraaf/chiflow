'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Receipt, Undo2 } from 'lucide-react'
import { cancelBillPayment } from '@/app/actions/bill-payment'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/feedback'
import { useToast } from '@/components/ui/toast'
import { formatIDR, formatDate } from '@/lib/format'

export interface PaymentRow {
  id: string
  billName: string
  categoryName: string
  accountName: string
  amount: string | number
  paidAt: string
}

export function BillPaymentsClient({ payments }: { payments: PaymentRow[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const [busyId, setBusyId] = React.useState<string | null>(null)

  async function onCancel(p: PaymentRow) {
    setBusyId(p.id)
    const res = await cancelBillPayment(p.id)
    setBusyId(null)
    if (!res.ok) {
      toast({ title: 'Gagal membatalkan', description: res.error, tone: 'error' })
      return
    }
    toast({ title: 'Pembayaran dibatalkan', tone: 'success' })
    router.refresh()
  }

  const total = payments.reduce((s, p) => s + Number(p.amount), 0)

  if (payments.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Receipt className="size-5" />}
          title="Belum ada pembayaran"
          description="Riwayat pembayaran tagihan akan muncul di sini setelah Anda membayar tagihan berulang."
        />
      </Card>
    )
  }

  return (
    <>
      <p className="text-[13px] text-ink-3">
        {payments.length} pembayaran · total{' '}
        <span className="tnum font-medium text-ink">{formatIDR(total)}</span>
      </p>

      <Card>
        <CardContent className="px-0 py-0">
          <ul className="divide-y divide-line">
            {payments.map((p) => (
              <li
                key={p.id}
                className="group flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2/50"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-ink-2">
                  <Receipt className="size-4" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium text-ink">
                    {p.billName}
                  </p>
                  <p className="truncate text-[12px] text-ink-3">
                    {p.accountName} · {formatDate(p.paidAt)}
                  </p>
                </div>

                <Badge tone="neutral" className="hidden sm:inline-flex">
                  {p.categoryName}
                </Badge>

                <p className="tnum shrink-0 text-[13.5px] font-semibold text-ink">
                  {formatIDR(p.amount)}
                </p>

                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busyId === p.id}
                  onClick={() => onCancel(p)}
                  className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:text-negative"
                >
                  <Undo2 className="size-3.5" />
                  Batalkan
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  )
}
