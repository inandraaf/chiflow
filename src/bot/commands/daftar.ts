import { Message } from 'discord.js'
import { prisma, HermesClient } from '../index'

export const data = {
  name: 'daftar',
  description: 'Daftarkan akun Discord kamu ke Chiflow',
}

export async function execute(message: Message, args: string[], client: HermesClient) {
  const discordId = message.author.id
  const discordName = message.author.username

  const existingUser = await prisma.user.findFirst({
    where: { name: discordId },
  })

  if (existingUser) {
    await message.reply('Kamu sudah terdaftar di Chiflow.')
    return
  }

  const user = await prisma.user.create({
    data: {
      name: discordId,
      email: `${discordId}@discord.local`,
      role: 'USER',
    },
  })

  await message.reply(`Selamat datang, ${discordName}! Akun Chiflow kamu telah dibuat.`)
}
