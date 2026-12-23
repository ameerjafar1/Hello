import { env } from './config/env.js'
import app from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'

async function start() {
  await connectDatabase()

  const server = app.listen(env.port, () => {
    console.info(`Ecotrackify API listening on port ${env.port} (${env.nodeEnv})`)
  })

  const shutdown = async (signal) => {
    console.info(`${signal} received; closing API and database connections`)
    server.close(async () => {
      await disconnectDatabase()
      process.exit(0)
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

start().catch((error) => {
  console.error('Could not start the API:', error.message)
  process.exit(1)
})
