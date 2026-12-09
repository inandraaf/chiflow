import { Events } from 'discord.js'
import { HermesClient } from '../index'

export default {
  name: Events.MessageCreate,
  execute: async (message: any, client: HermesClient) => {
    if (message.author.bot) return
    if (!message.content.startsWith('!')) return

    const args = message.content.slice(1).trim().split(/ +/)
    const commandName = args.shift()?.toLowerCase()

    if (!commandName) return

    const command = client.commands.get(commandName)

    if (!command) return

    try {
      await command.execute(message, args, client)
    } catch (error) {
      console.error(error)
      await message.reply('Terjadi kesalahan saat menjalankan perintah.')
    }
  },
}
