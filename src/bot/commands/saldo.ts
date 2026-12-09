import { Message } from 'discord.js'
import { prisma, HermesClient } from '../index'

export const data = {
  name: 'saldo',
  description: 'Lihat saldo akun kamu',
}

export async function execute(message: Message, args: string[], client: HermesClient) {
  const discordId = message.author.id

  const user = await prisma.user.findFirst({
    where: { name: discordId },
    include: { accounts: true },
  })

  if (!user) {
    await message.reply('Kamu belum terdaftar di Chiflow. Gunakan !daftar dulu.')
    return
  }

  if (!user.accounts || user.accounts.length === 0) {
    await message.reply('Kamu belum memiliki akun.')
    return
  }

  const saldoList = user.accounts
    .map((acc) => `• ${acc.name} (${acc.type}): Rp ${Number(acc.balance).toLocaleString('id-ID')}`)
    .join('\n')

  await message.reply(`Saldo akun kamu:\n${saldoList}`)
}
