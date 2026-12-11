'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireUser } from '@/lib/session'
import { z } from 'zod'
import { firstError } from '@/lib/validation'
import type { ActionResult } from './account'

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Nama kategori wajib diisi').max(50),
  type: z.enum(['INCOME', 'EXPENSE'], {
    errorMap: () => ({ message: 'Jenis kategori tidak valid' }),
  }),
})

export async function createCategory(input: {
  name: string
  type: string
}): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) }

  const duplicate = await prisma.category.findFirst({
    where: { userId: user.id, name: parsed.data.name, type: parsed.data.type },
  })
  if (duplicate) return { ok: false, error: 'Kategori dengan nama ini sudah ada' }

  await prisma.category.create({
    data: { userId: user.id, name: parsed.data.name, type: parsed.data.type },
  })

  revalidatePath('/dashboard/categories')
  return { ok: true }
}

export async function updateCategory(
  id: string,
  input: { name?: string; type?: string }
): Promise<ActionResult> {
  const user = await requireUser()
  const existing = await prisma.category.findFirst({ where: { id, userId: user.id } })
  if (!existing) return { ok: false, error: 'Kategori tidak ditemukan' }

  const parsed = categorySchema.partial().safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) }

  await prisma.category.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined && { name: parsed.data.name }),
      ...(parsed.data.type !== undefined && { type: parsed.data.type }),
    },
  })

  revalidatePath('/dashboard/categories')
  return { ok: true }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const user = await requireUser()
  const category = await prisma.category.findFirst({
    where: { id, userId: user.id },
    include: {
      _count: { select: { transactions: true, recurringBills: true } },
    },
  })
  if (!category) return { ok: false, error: 'Kategori tidak ditemukan' }
  if (category._count.transactions > 0) {
    return { ok: false, error: 'Kategori masih dipakai transaksi' }
  }
  if (category._count.recurringBills > 0) {
    return { ok: false, error: 'Kategori masih dipakai tagihan berulang' }
  }

  await prisma.category.delete({ where: { id } })
  revalidatePath('/dashboard/categories')
  return { ok: true }
}

export async function getCategories() {
  const user = await requireUser()
  return prisma.category.findMany({
    where: { userId: user.id },
    orderBy: [{ type: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { transactions: true } } },
  })
}
