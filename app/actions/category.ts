'use server'

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const categorySchema = z.object({
  name: z.string().min(1, 'Nama kategori wajib diisi'),
  type: z.enum(['INCOME', 'EXPENSE']),
  isDefault: z.boolean().default(false),
  userId: z.string().min(1, 'User ID wajib diisi'),
})

export async function createCategory(formData: {
  name: string
  type: string
  isDefault?: boolean
  userId: string
}) {
  const validated = categorySchema.safeParse(formData)

  if (!validated.success) {
    return { error: validated.error.errors[0].message }
  }

  const { name, type, isDefault = false, userId } = validated.data

  const category = await prisma.category.create({
    data: {
      name,
      type,
      isDefault,
      userId,
    },
  })

  return { success: true, category }
}

export async function getCategories(userId: string) {
  const categories = await prisma.category.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    include: {
      _count: {
        select: { transactions: true },
      },
    },
  })

  return categories
}

export async function getCategoryById(id: string, userId: string) {
  const category = await prisma.category.findFirst({
    where: { id, userId },
  })

  return category
}

export async function updateCategory(
  id: string,
  userId: string,
  formData: {
    name?: string
    type?: string
    isDefault?: boolean
  }
) {
  const category = await prisma.category.findFirst({
    where: { id, userId },
  })

  if (!category) {
    return { error: 'Kategori tidak ditemukan' }
  }

  const updated = await prisma.category.update({
    where: { id },
    data: {
      ...(formData.name && { name: formData.name }),
      ...(formData.type && { type: formData.type }),
      ...(formData.isDefault !== undefined && { isDefault: formData.isDefault }),
    },
  })

  return { success: true, category: updated }
}

export async function deleteCategory(id: string, userId: string) {
  const category = await prisma.category.findFirst({
    where: { id, userId },
    include: {
      _count: {
        select: { transactions: true },
      },
    },
  })

  if (!category) {
    return { error: 'Kategori tidak ditemukan' }
  }

  if (category._count.transactions > 0) {
    return { error: 'Tidak dapat menghapus kategori yang masih digunakan transaksi' }
  }

  await prisma.category.delete({
    where: { id },
  })

  return { success: true }
}
