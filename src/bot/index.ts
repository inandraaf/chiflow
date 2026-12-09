import { Client, GatewayIntentBits, Partials, Collection } from 'discord.js'
import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

export const prisma = new PrismaClient()

export interface HermesClient extends Client {
  commands: Collection<string, any>
}

export const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
}) as HermesClient

client.commands = new Collection()

// Load commands
const commandsPath = path.join(__dirname, 'commands')
const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.ts'))

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file)
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const command = require(filePath)
  if ('data' in command && 'execute' in command) {
    client.commands.set(command.data.name, command)
  }
}

// Load events
const eventsPath = path.join(__dirname, 'events')
const eventFiles = fs.readdirSync(eventsPath).filter((file) => file.endsWith('.ts'))

for (const file of eventFiles) {
  const filePath = path.join(eventsPath, file)
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const event = require(filePath)
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args))
  } else {
    client.on(event.name, (...args) => event.execute(...args))
  }
}

export default client
