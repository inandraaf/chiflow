import { Message } from 'discord.js'
import { prisma, HermesClient } from '../index'

export const data = {
  name: 'tagihan',
  description: 'Lihat tagihan berulang yang aktif',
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

  const bills = await prisma.recurringBill.findMany({
    where: { userId: user.id, isActive: true },
    include: { category: true },
    orderBy: { nextDueAt: 'asc' },
  })

  if (bills.length === 0) {
    await message.reply('Belum ada tagihan berulang aktif.')
    return
  }

  const list = bills
    .map(
      (bill) =>
        `• ${bill.name} | Rp ${Number(bill.amount).toLocaleString('id-ID')} | Jatuh tempo: ${bill.nextDueAt.toLocaleDateString('id-ID')} | ${bill.category?.name || '-'}`,
    )
    .join('\n')

  await message.reply(`Tagihan berulang kamu:\n${list}`)
}
