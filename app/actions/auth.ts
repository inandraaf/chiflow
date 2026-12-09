'use server'

import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const registerSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  name: z.string().optional(),
})

export async function register(formData: {
  email: string
  password: string
  name?: string
}) {
  const validated = registerSchema.safeParse(formData)

  if (!validated.success) {
    return { error: validated.error.errors[0].message }
  }

  const { email, password, name } = validated.data

  // Cek email duplikat
  const existingUser = await prisma.user.findUnique({
    where: { email },
  })

  if (existingUser) {
    return { error: 'Email sudah terdaftar' }
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12)

  // Buat user
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name,
    },
  })

  return { success: true, user: { id: user.id, email: user.email, name: user.name } }
}
