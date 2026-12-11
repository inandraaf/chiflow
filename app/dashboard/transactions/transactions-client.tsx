'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, ArrowUpRight, ArrowDownRight, ArrowLeftRight } from 'lucide-react'
import { createTransaction, deleteTransaction } from '@/app/actions/transaction'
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
import { formatIDR, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface TxRow {
  id: string
  amount: string | number
  type: string
  description: string | null
  transactionDate: string
  accountName: string
  categoryName: string | null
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

export function TransactionsClient({
  transactions,
  accounts,
  categories,
}: {
  transactions: TxRow[]
  accounts: Option[]
  categories: (Option & { type: string })[]
}) {
  const router = useRouter()
  const { toast } = useToast()

  const [open, setOpen] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  const [type, setType] = React.useState<'EXPENSE' | 'INCOME'>('EXPENSE')
  const [amount, setAmount] = React.useState('')
  const [accountId, setAccountId] = React.useState(accounts[0]?.id ?? '')
  const [categoryId, setCategoryId] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [date, setDate] = React.useState(todayInput())

  const filteredCategories = categories.filter((c) => c.type === type)

  React.useEffect(() => {
    setCategoryId('')
  }, [type])

  function reset() {
    setType('EXPENSE')
    setAmount('')
    setCategoryId('')
    setDescription('')
    setDate(todayInput())
    setError(null)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!accountId) {
      setError('Tambahkan akun terlebih dahulu')
      return
    }
    setPending(true)
    setError(null)

    const res = await createTransaction({
      accountId,
      categoryId: categoryId || null,
      amount: Number(amount),
      type,
      description: description || null,
      transactionDate: date,
    })

    setPending(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    toast({ title: 'Transaksi tersimpan', tone: 'success' })
    setOpen(false)
    reset()
    router.refresh()
  }

  async function onDelete(tx: TxRow) {
    setDeletingId(tx.id)
    const res = await deleteTransaction(tx.id)
    setDeletingId(null)
    if (!res.ok) {
      toast({ title: 'Gagal menghapus', description: res.error, tone: 'error' })
      return
    }
    toast({ title: 'Transaksi dihapus', tone: 'success' })
    router.refresh()
  }

  const income = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((s, t) => s + Number(t.amount), 0)
  const expense = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((s, t) => s + Number(t.amount), 0)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
          <span className="text-ink-3">
            {transactions.length} transaksi
          </span>
          <span className="text-positive">+{formatIDR(income)}</span>
          <span className="text-negative">−{formatIDR(expense)}</span>
        </div>
        <Button size="md" onClick={() => setOpen(true)}>
          <Plus className="size-4" />
          Catat transaksi
        </Button>
      </div>

      <Card>
        <CardContent className="px-0 py-0">
          {transactions.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight className="size-5" />}
              title="Belum ada transaksi"
              description="Setiap pemasukan dan pengeluaran yang Anda catat membuat runway lebih akurat."
              action={
                <Button size="sm" onClick={() => setOpen(true)}>
                  Catat transaksi
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {transactions.map((tx) => {
                const isIncome = tx.type === 'INCOME'
                return (
                  <li
                    key={tx.id}
                    className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/50"
                  >
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full border',
                        isIncome
                          ? 'border-positive-line bg-positive-soft text-positive'
                          : 'border-negative-line bg-negative-soft text-negative'
                      )}
                    >
                      {isIncome ? (
                        <ArrowUpRight className="size-4" />
                      ) : (
                        <ArrowDownRight className="size-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium text-ink">
                        {tx.description || tx.categoryName || 'Transaksi'}
                      </p>
                      <p className="truncate text-[12px] text-ink-3">
                        {tx.accountName} · {formatDate(tx.transactionDate)}
                      </p>
                    </div>

                    {tx.categoryName && (
                      <Badge tone="neutral" className="hidden sm:inline-flex">
                        {tx.categoryName}
                      </Badge>
                    )}

                    <p
                      className={cn(
                        'tnum w-32 shrink-0 text-right text-[13.5px] font-semibold',
                        isIncome ? 'text-positive' : 'text-ink'
                      )}
                    >
                      {isIncome ? '+' : '−'}
                      {formatIDR(tx.amount)}
                    </p>

                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Hapus transaksi"
                      disabled={deletingId === tx.id}
                      onClick={() => onDelete(tx)}
                      className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:text-negative"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v)
          if (!v) reset()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Catat transaksi</DialogTitle>
            <DialogDescription>
              Saldo akun akan otomatis disesuaikan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {error && <Alert tone="error">{error}</Alert>}

            <div className="grid grid-cols-2 gap-2">
              {(['EXPENSE', 'INCOME'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-[var(--radius-control)] border px-3 py-2 text-[13px] font-medium transition-colors',
                    type === t
                      ? t === 'EXPENSE'
                        ? 'border-negative-line bg-negative-soft text-negative'
                        : 'border-positive-line bg-positive-soft text-positive'
                      : 'border-line bg-surface text-ink-2 hover:bg-surface-2'
                  )}
                >
                  {t === 'EXPENSE' ? (
                    <ArrowDownRight className="size-4" />
                  ) : (
                    <ArrowUpRight className="size-4" />
                  )}
                  {t === 'EXPENSE' ? 'Pengeluaran' : 'Pemasukan'}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tx-amount">Jumlah</Label>
              <Input
                id="tx-amount"
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="150000"
                required
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tx-account">Akun</Label>
                <Select
                  id="tx-account"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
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
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tx-date">Tanggal</Label>
                <Input
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tx-category">Kategori</Label>
              <Select
                id="tx-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">Tanpa kategori</option>
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tx-desc">Catatan</Label>
              <Input
                id="tx-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Makan siang, bensin, …"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
