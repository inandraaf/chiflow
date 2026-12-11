import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const email = 'admin@chiflow.com'
  const password = 'password123'
  const name = 'Admin Chiflow'

  // Cek apakah user sudah ada
  const existingUser = await prisma.user.findUnique({
    where: { email },
  })

  if (existingUser) {
    console.log(`User ${email} sudah ada, melewati seed.`)
    return
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12)

  // Buat user default
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name,
      role: 'ADMIN',
    },
  })

  console.log(`User berhasil dibuat: ${user.email}`)
  console.log(`Email: ${email}`)
  console.log(`Password: ${password}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
