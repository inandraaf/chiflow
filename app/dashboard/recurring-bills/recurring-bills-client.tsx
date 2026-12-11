'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus,
  Trash2,
  CalendarClock,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Wallet,
} from 'lucide-react'
import {
  createRecurringBill,
  deleteRecurringBill,
  toggleRecurringBill,
} from '@/app/actions/recurring-bill'
import { payRecurringBill } from '@/app/actions/bill-payment'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, EmptyState } from '@/components/ui/feedback'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import { formatIDR, formatDate, relativeDue, daysUntil } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface BillRow {
  id: string
  name: string
  amount: string | number
  dayOfMonth: number
  nextDueAt: string
  isActive: boolean
  categoryName: string
  lastPaidAt: string | null
}

export interface Option {
  id: string
  name: string
}

function todayInput() {
  const d = new Date()
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60_000).toISOString().slice(0, 10)
}

export function RecurringBillsClient({
  bills,
  categories,
  accounts,
}: {
  bills: BillRow[]
  categories: Option[]
  accounts: Option[]
}) {
  const router = useRouter()
  const { toast } = useToast()

  const [createOpen, setCreateOpen] = React.useState(false)
  const [payTarget, setPayTarget] = React.useState<BillRow | null>(null)
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [busyId, setBusyId] = React.useState<string | null>(null)

  // create form
  const [name, setName] = React.useState('')
  const [amount, setAmount] = React.useState('')
  const [categoryId, setCategoryId] = React.useState(categories[0]?.id ?? '')
  const [dayOfMonth, setDayOfMonth] = React.useState('1')
  const [startDate, setStartDate] = React.useState(todayInput())

  // pay form
  const [payAccountId, setPayAccountId] = React.useState(accounts[0]?.id ?? '')
  const [payAmount, setPayAmount] = React.useState('')
  const [payDate, setPayDate] = React.useState(todayInput())

  function resetCreate() {
    setName('')
    setAmount('')
    setCategoryId(categories[0]?.id ?? '')
    setDayOfMonth('1')
    setStartDate(todayInput())
    setError(null)
  }

  async function onCreate(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)

    const res = await createRecurringBill({
      name,
      amount: Number(amount),
      categoryId,
      dayOfMonth: Number(dayOfMonth),
      startDate,
    })

    setPending(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    toast({ title: 'Tagihan ditambahkan', tone: 'success' })
    setCreateOpen(false)
    resetCreate()
    router.refresh()
  }

  function openPay(bill: BillRow) {
    setPayTarget(bill)
    setPayAmount(String(Number(bill.amount)))
    setPayAccountId(accounts[0]?.id ?? '')
    setPayDate(todayInput())
    setError(null)
  }

  async function onPay(e: React.FormEvent) {
    e.preventDefault()
    if (!payTarget) return
    setPending(true)
    setError(null)

    const res = await payRecurringBill({
      recurringBillId: payTarget.id,
      accountId: payAccountId,
      amount: Number(payAmount),
      paidAt: payDate,
    })

    setPending(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    toast({ title: 'Tagihan dibayar', tone: 'success' })
    setPayTarget(null)
    router.refresh()
  }

  async function onToggle(bill: BillRow) {
    setBusyId(bill.id)
    const res = await toggleRecurringBill(bill.id, !bill.isActive)
    setBusyId(null)
    if (!res.ok) {
      toast({ title: 'Gagal mengubah', description: res.error, tone: 'error' })
      return
    }
    toast({
      title: bill.isActive ? 'Tagihan dijeda' : 'Tagihan diaktifkan',
      tone: 'success',
    })
    router.refresh()
  }

  async function onDelete(bill: BillRow) {
    setBusyId(bill.id)
    const res = await deleteRecurringBill(bill.id)
    setBusyId(null)
    if (!res.ok) {
      toast({ title: 'Gagal menghapus', description: res.error, tone: 'error' })
      return
    }
    toast({ title: 'Tagihan dihapus', tone: 'success' })
    router.refresh()
  }

  const active = bills.filter((b) => b.isActive)
  const monthlyTotal = active.reduce((s, b) => s + Number(b.amount), 0)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ink-3">
          {active.length} aktif ·{' '}
          <span className="tnum font-medium text-ink">
            {formatIDR(monthlyTotal)}
          </span>{' '}
          /bulan
        </p>
        <Button size="md" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          Tambah tagihan
        </Button>
      </div>

      {bills.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarClock className="size-5" />}
            title="Belum ada tagihan berulang"
            description="Catat langganan dan tagihan rutin agar runway menghitung kewajiban Anda."
            action={
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                Tambah tagihan
              </Button>
            }
          />
        </Card>
      ) : (
        <Card>
          <CardContent className="px-0 py-0">
            <ul className="divide-y divide-line">
              {bills.map((bill) => {
                const days = daysUntil(bill.nextDueAt)
                const overdue = bill.isActive && days !== null && days < 0
                const soon = bill.isActive && days !== null && days >= 0 && days <= 3
                return (
                  <li
                    key={bill.id}
                    className={cn(
                      'group flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2/50',
                      !bill.isActive && 'opacity-60'
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-10 shrink-0 place-items-center rounded-[9px] border text-[12px] font-semibold',
                        overdue
                          ? 'border-negative-line bg-negative-soft text-negative'
                          : soon
                            ? 'border-warning-line bg-warning-soft text-warning'
                            : 'border-line bg-surface-2 text-ink-2'
                      )}
                    >
                      {bill.dayOfMonth}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[13.5px] font-medium text-ink">
                          {bill.name}
                        </p>
                        {!bill.isActive && <Badge tone="neutral">Dijeda</Badge>}
                        {overdue && <Badge tone="negative">Terlambat</Badge>}
                      </div>
                      <p className="truncate text-[12px] text-ink-3">
                        {bill.categoryName} · jatuh tempo{' '}
                        {formatDate(bill.nextDueAt)}
                        {bill.isActive && ` · ${relativeDue(bill.nextDueAt)}`}
                      </p>
                    </div>

                    <p className="tnum shrink-0 text-[13.5px] font-semibold text-ink">
                      {formatIDR(bill.amount)}
                    </p>

                    <div className="flex shrink-0 items-center gap-1">
                      {bill.isActive && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openPay(bill)}
                        >
                          <CheckCircle2 className="size-3.5" />
                          Bayar
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={bill.isActive ? 'Jeda tagihan' : 'Aktifkan tagihan'}
                        disabled={busyId === bill.id}
                        onClick={() => onToggle(bill)}
                      >
                        {bill.isActive ? (
                          <PauseCircle className="size-4" />
                        ) : (
                          <PlayCircle className="size-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Hapus tagihan"
                        disabled={busyId === bill.id}
                        onClick={() => onDelete(bill)}
                        className="hover:text-negative"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Create dialog */}
      <Dialog
        open={createOpen}
        onOpenChange={(v) => {
          setCreateOpen(v)
          if (!v) resetCreate()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah tagihan berulang</DialogTitle>
            <DialogDescription>
              Tagihan akan muncul setiap bulan pada tanggal yang Anda pilih.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onCreate} className="flex flex-col gap-4">
            {error && <Alert tone="error">{error}</Alert>}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bill-name">Nama tagihan</Label>
              <Input
                id="bill-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Netflix, Listrik, Kos…"
                required
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bill-amount">Jumlah</Label>
                <Input
                  id="bill-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="150000"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bill-day">Tanggal jatuh tempo</Label>
                <Input
                  id="bill-day"
                  type="number"
                  min="1"
                  max="31"
                  value={dayOfMonth}
                  onChange={(e) => setDayOfMonth(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bill-category">Kategori</Label>
                <Select
                  id="bill-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  {categories.length === 0 && (
                    <option value="">Belum ada kategori</option>
                  )}
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bill-start">Mulai</Label>
                <Input
                  id="bill-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {categories.length === 0 && (
              <Alert tone="info">
                Buat kategori pengeluaran terlebih dahulu di menu Kategori.
              </Alert>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCreateOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={pending || categories.length === 0}>
                {pending ? 'Menyimpan…' : 'Simpan tagihan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Pay dialog */}
      <Dialog open={!!payTarget} onOpenChange={(v) => !v && setPayTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Bayar {payTarget?.name}</DialogTitle>
            <DialogDescription>
              Dana akan dipotong dari akun yang dipilih dan dicatat sebagai
              pengeluaran.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onPay} className="flex flex-col gap-4">
            {error && <Alert tone="error">{error}</Alert>}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pay-account">Sumber dana</Label>
              <Select
                id="pay-account"
                value={payAccountId}
                onChange={(e) => setPayAccountId(e.target.value)}
                required
              >
                {accounts.length === 0 && <option value="">Belum ada akun</option>}
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pay-amount">Jumlah</Label>
                <Input
                  id="pay-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pay-date">Tanggal bayar</Label>
                <Input
                  id="pay-date"
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {accounts.length === 0 && (
              <Alert tone="info">
                Tambahkan akun terlebih dahulu di menu Akun.
              </Alert>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPayTarget(null)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={pending || accounts.length === 0}>
                {pending ? 'Memproses…' : 'Bayar sekarang'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
