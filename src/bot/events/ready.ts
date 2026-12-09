import { Events } from 'discord.js'
import { HermesClient } from '../index'

export default {
  name: Events.ClientReady,
  once: true,
  execute: async (client: HermesClient) => {
    console.log(`Hermes Discord Bot siap! Login sebagai ${client.user?.tag}`)
  },
}
