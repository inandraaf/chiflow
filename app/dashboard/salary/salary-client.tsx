'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Banknote, CalendarDays, Trash2 } from 'lucide-react'
import { saveSalary, deleteSalary } from '@/app/actions/runway'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert } from '@/components/ui/feedback'
import { useToast } from '@/components/ui/toast'
import { formatIDR } from '@/lib/format'

export interface SalaryData {
  amount: string | number
  payDay: number
}

function daysToPayday(payDay: number) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  let target = new Date(now.getFullYear(), now.getMonth(), Math.min(payDay, lastDay))
  if (target < today) {
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const lastNext = new Date(
      nextMonth.getFullYear(),
      nextMonth.getMonth() + 1,
      0
    ).getDate()
    target = new Date(
      nextMonth.getFullYear(),
      nextMonth.getMonth(),
      Math.min(payDay, lastNext)
    )
  }
  return Math.round((target.getTime() - today.getTime()) / 86_400_000)
}

export function SalaryClient({ salary }: { salary: SalaryData | null }) {
  const router = useRouter()
  const { toast } = useToast()

  const [amount, setAmount] = React.useState(
    salary ? String(Number(salary.amount)) : ''
  )
  const [payDay, setPayDay] = React.useState(salary ? String(salary.payDay) : '25')
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)

    const res = await saveSalary({
      amount: Number(amount),
      payDay: Number(payDay),
    })

    setPending(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    toast({ title: 'Data gaji disimpan', tone: 'success' })
    router.refresh()
  }

  async function onDelete() {
    setPending(true)
    const res = await deleteSalary()
    setPending(false)
    if (!res.ok) {
      toast({ title: 'Gagal menghapus', description: res.error, tone: 'error' })
      return
    }
    setAmount('')
    setPayDay('25')
    toast({ title: 'Data gaji dihapus', tone: 'success' })
    router.refresh()
  }

  const days = salary ? daysToPayday(salary.payDay) : null

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>{salary ? 'Ubah data gaji' : 'Atur gaji'}</CardTitle>
          <p className="mt-0.5 text-[13px] text-ink-3">
            Digunakan untuk memproyeksikan arus kas masuk dan menghitung runway
            yang lebih realistis.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {error && <Alert tone="error">{error}</Alert>}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="salary-amount">Jumlah gaji</Label>
                <Input
                  id="salary-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="8000000"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="salary-day">Tanggal gajian</Label>
                <Input
                  id="salary-day"
                  type="number"
                  min="1"
                  max="31"
                  value={payDay}
                  onChange={(e) => setPayDay(e.target.value)}
                  required
                />
                <p className="text-[11.5px] text-ink-3">
                  Jika bulan lebih pendek, otomatis menyesuaikan.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit" disabled={pending}>
                {pending ? 'Menyimpan…' : 'Simpan'}
              </Button>
              {salary && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={onDelete}
                  disabled={pending}
                  className="hover:text-negative"
                >
                  <Trash2 className="size-4" />
                  Hapus
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Status</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {salary ? (
            <>
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-[9px] border border-positive-line bg-positive-soft text-positive">
                  <Banknote className="size-4" />
                </span>
                <div>
                  <p className="tnum text-[17px] font-semibold leading-none text-ink">
                    {formatIDR(salary.amount)}
                  </p>
                  <p className="mt-1 text-[12px] text-ink-3">per bulan</p>
                </div>
              </div>

              <div className="hairline" />

              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-[9px] border border-line bg-surface-2 text-ink-2">
                  <CalendarDays className="size-4" />
                </span>
                <div>
                  <p className="text-[15px] font-semibold leading-none text-ink">
                    {days === 0 ? 'Hari ini' : `${days} hari lagi`}
                  </p>
                  <p className="mt-1 text-[12px] text-ink-3">
                    Gajian tanggal {salary.payDay}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-[13px] leading-relaxed text-ink-3">
              Belum ada data gaji. Isi formulir di samping agar proyeksi arus kas
              lebih akurat.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
