'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, Tag, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { createCategory, deleteCategory } from '@/app/actions/category'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { cn } from '@/lib/utils'

export interface CategoryRow {
  id: string
  name: string
  type: string
  transactionCount: number
}

export function CategoriesClient({ categories }: { categories: CategoryRow[] }) {
  const router = useRouter()
  const { toast } = useToast()

  const [open, setOpen] = React.useState(false)
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  const [name, setName] = React.useState('')
  const [type, setType] = React.useState('EXPENSE')

  const income = categories.filter((c) => c.type === 'INCOME')
  const expense = categories.filter((c) => c.type === 'EXPENSE')

  function reset() {
    setName('')
    setType('EXPENSE')
    setError(null)
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)

    const res = await createCategory({ name, type })
    setPending(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    toast({ title: 'Kategori ditambahkan', tone: 'success' })
    setOpen(false)
    reset()
    router.refresh()
  }

  async function onDelete(cat: CategoryRow) {
    setDeletingId(cat.id)
    const res = await deleteCategory(cat.id)
    setDeletingId(null)
    if (!res.ok) {
      toast({ title: 'Gagal menghapus', description: res.error, tone: 'error' })
      return
    }
    toast({ title: 'Kategori dihapus', tone: 'success' })
    router.refresh()
  }

  function Group({
    title,
    items,
    tone,
  }: {
    title: string
    items: CategoryRow[]
    tone: 'positive' | 'negative'
  }) {
    return (
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'grid size-7 place-items-center rounded-md border',
                tone === 'positive'
                  ? 'border-positive-line bg-positive-soft text-positive'
                  : 'border-negative-line bg-negative-soft text-negative'
              )}
            >
              {tone === 'positive' ? (
                <ArrowUpRight className="size-3.5" />
              ) : (
                <ArrowDownRight className="size-3.5" />
              )}
            </span>
            <CardTitle>{title}</CardTitle>
          </div>
          <Badge tone="neutral">{items.length}</Badge>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {items.length === 0 ? (
            <p className="border-t border-line px-5 py-8 text-center text-[13px] text-ink-3">
              Belum ada kategori {title.toLowerCase()}.
            </p>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {items.map((cat) => (
                <li
                  key={cat.id}
                  className="group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-2/50"
                >
                  <Tag className="size-3.5 shrink-0 text-ink-3" />
                  <p className="min-w-0 flex-1 truncate text-[13.5px] text-ink">
                    {cat.name}
                  </p>
                  <span className="tnum shrink-0 text-[12px] text-ink-3">
                    {cat.transactionCount}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Hapus ${cat.name}`}
                    disabled={deletingId === cat.id}
                    onClick={() => onDelete(cat)}
                    className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:text-negative"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-ink-3">{categories.length} kategori</p>
        <Button size="md" onClick={() => setOpen(true)}>
          <Plus className="size-4" />
          Tambah kategori
        </Button>
      </div>

      {categories.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Tag className="size-5" />}
            title="Belum ada kategori"
            description="Kategori membantu Anda melihat ke mana uang pergi."
            action={
              <Button size="sm" onClick={() => setOpen(true)}>
                Tambah kategori
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Group title="Pengeluaran" items={expense} tone="negative" />
          <Group title="Pemasukan" items={income} tone="positive" />
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v)
          if (!v) reset()
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah kategori</DialogTitle>
            <DialogDescription>
              Gunakan nama singkat yang mudah dikenali.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {error && <Alert tone="error">{error}</Alert>}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cat-name">Nama kategori</Label>
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Makan & Minum"
                required
                autoFocus
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cat-type">Jenis</Label>
              <Select
                id="cat-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="EXPENSE">Pengeluaran</option>
                <option value="INCOME">Pemasukan</option>
              </Select>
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
