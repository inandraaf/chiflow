import { Message } from 'discord.js'
import { prisma, HermesClient } from '../index'

export const data = {
  name: 'transaksi',
  description: 'Lihat riwayat transaksi terbaru',
}

export async function execute(message: Message, args: string[], client: HermesClient) {
  const discordId = message.author.id

  const user = await prisma.user.findFirst({
    where: { name: discordId },
  })

  if (!user) {
    await message.reply('Kamu belum terdaftar di Chiflow. Gunakan !daftar dulu.')
    return
  }

  const transactions = await prisma.transaction.findMany({
    where: { userId: user.id },
    include: { account: true, category: true },
    orderBy: { transactionDate: 'desc' },
    take: 5,
  })

  if (transactions.length === 0) {
    await message.reply('Belum ada transaksi.')
    return
  }

  const list = transactions
    .map(
      (tx) =>
        `• ${tx.transactionDate.toLocaleDateString('id-ID')} | ${tx.type} | Rp ${Number(tx.amount).toLocaleString('id-ID')} | ${tx.account.name} | ${tx.category?.name || '-'}`,
    )
    .join('\n')

  await message.reply(`Transaksi terbaru:\n${list}`)
}
