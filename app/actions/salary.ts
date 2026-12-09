'use server'

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const salarySchema = z.object({
  amount: z.number().positive('Jumlah gaji harus lebih dari 0'),
  payDay: z.number().min(1).max(31, 'Tanggal gajian harus 1-31'),
  currency: z.string().default('IDR'),
  userId: z.string().min(1, 'User ID wajib diisi'),
})

export async function createOrUpdateSalary(formData: {
  amount: number
  payDay: number
  currency?: string
  userId: string
}) {
  const validated = salarySchema.safeParse(formData)

  if (!validated.success) {
    return { error: validated.error.errors[0].message }
  }

  const { amount, payDay, currency = 'IDR', userId } = validated.data

  // Cek apakah sudah ada salary untuk user
  const existing = await prisma.salary.findFirst({
    where: { userId },
  })

  if (existing) {
    const updated = await prisma.salary.update({
      where: { id: existing.id },
      data: {
        amount: new Prisma.Decimal(amount),
        payDay,
        currency,
      },
    })
    return { success: true, salary: updated }
  }

  const salary = await prisma.salary.create({
    data: {
      userId,
      amount: new Prisma.Decimal(amount),
      payDay,
      currency,
    },
  })

  return { success: true, salary }
}

export async function getSalary(userId: string) {
  const salary = await prisma.salary.findFirst({
    where: { userId },
  })

  return salary
}

export async function deleteSalary(userId: string) {
  await prisma.salary.deleteMany({
    where: { userId },
  })

  return { success: true }
}
