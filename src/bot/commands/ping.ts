import { Message } from 'discord.js'
import { HermesClient } from '../index'

export const data = {
  name: 'ping',
  description: 'Cek apakah bot Hermes aktif',
}

export async function execute(message: Message, args: string[], client: HermesClient) {
  await message.reply('Pong! 🏓 Hermes aktif.')
}
