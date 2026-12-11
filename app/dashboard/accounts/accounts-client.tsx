'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Wallet, Trash2, Landmark, Smartphone, Banknote } from 'lucide-react'
import { createAccount, deleteAccount } from '@/app/actions/account'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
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
import { formatIDR } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface AccountRow {
  id: string
  name: string
  type: string
  balance: string | number
  currency: string
  isExcludedFromRunway: boolean
  transactionCount: number
}

const TYPE_META: Record<
  string,
  { label: string; icon: React.ReactNode }
> = {
  BANK: { label: 'Bank', icon: <Landmark className="size-4" /> },
  EWALLET: { label: 'E-Wallet', icon: <Smartphone className="size-4" /> },
  CASH: { label: 'Tunai', icon: <Banknote className="size-4" /> },
}

export function AccountsClient({ accounts }: { accounts: AccountRow[] }) {
  const router = useRouter()
  const { toast } = useToast()

  const [open, setOpen] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  const [name, setName] = React.useState('')
  const [type, setType] = React.useState('BANK')
  const [balance, setBalance] = React.useState('')
  const [excluded, setExcluded] = React.useState(false)

  function reset() {
    setName('')
    setType('BANK')
    setBalance('')
    setExcluded(false)
    setError(null)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)

    const res = await createAccount({
      name,
      type,
      balance: Number(balance || 0),
      isExcludedFromRunway: excluded,
    })

    setPending(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    toast({ title: 'Akun ditambahkan', tone: 'success' })
    setOpen(false)
    reset()
    router.refresh()
  }

  async function onDelete(acc: AccountRow) {
    setDeletingId(acc.id)
    const res = await deleteAccount(acc.id)
    setDeletingId(null)
    if (!res.ok) {
      toast({ title: 'Gagal menghapus', description: res.error, tone: 'error' })
      return
    }
    toast({ title: 'Akun dihapus', tone: 'success' })
    router.refresh()
  }

  const total = accounts.reduce((sum, a) => sum + Number(a.balance), 0)

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-ink-3">
          {accounts.length} akun · total{' '}
          <span className="tnum font-medium text-ink">{formatIDR(total)}</span>
        </p>
        <Button size="md" onClick={() => setOpen(true)}>
          <Plus className="size-4" />
          Tambah akun
        </Button>
      </div>

      {accounts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Wallet className="size-5" />}
            title="Belum ada akun"
            description="Tambahkan rekening bank, e-wallet, atau uang tunai untuk mulai melacak saldo."
            action={
              <Button size="sm" onClick={() => setOpen(true)}>
                Tambah akun
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {accounts.map((acc) => {
            const meta = TYPE_META[acc.type] ?? {
              label: acc.type,
              icon: <Wallet className="size-4" />,
            }
            return (
              <Card key={acc.id} className="group relative">
                <CardContent className="pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-9 place-items-center rounded-[9px] border border-line bg-surface-2 text-ink-2">
                        {meta.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-ink">
                          {acc.name}
                        </p>
                        <p className="text-[11.5px] uppercase tracking-wide text-ink-3">
                          {meta.label}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Hapus ${acc.name}`}
                      disabled={deletingId === acc.id}
                      onClick={() => onDelete(acc)}
                      className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:text-negative"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>

                  <p className="tnum mt-4 text-[22px] font-semibold leading-none tracking-[-0.02em] text-ink">
                    {formatIDR(acc.balance)}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge tone="neutral">{acc.transactionCount} transaksi</Badge>
                    {acc.isExcludedFromRunway && (
                      <Badge tone="warning">Di luar runway</Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v)
          if (!v) reset()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah akun</DialogTitle>
            <DialogDescription>
              Saldo awal akan menjadi titik mulai perhitungan runway.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {error && <Alert tone="error">{error}</Alert>}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-name">Nama akun</Label>
              <Input
                id="acc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="BCA Tahapan"
                required
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="acc-type">Jenis</Label>
                <Select
                  id="acc-type"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="BANK">Bank</option>
                  <option value="EWALLET">E-Wallet</option>
                  <option value="CASH">Tunai</option>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="acc-balance">Saldo awal</Label>
                <Input
                  id="acc-balance"
                  type="number"
                  min="0"
                  step="1"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>

            <label
              className={cn(
                'flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-control)] border border-line bg-surface-2/60 px-3 py-2.5'
              )}
            >
              <Checkbox
                checked={excluded}
                onChange={(e) => setExcluded(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <span className="block text-[13px] font-medium text-ink">
                  Kecualikan dari runway
                </span>
                <span className="block text-[12px] text-ink-3">
                  Untuk dana darurat atau tabungan yang tidak boleh terpakai.
                </span>
              </span>
            </label>

            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? 'Menyimpan…' : 'Simpan akun'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
