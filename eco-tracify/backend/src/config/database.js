import mongoose from 'mongoose'
import { env } from './env.js'

export async function connectDatabase() {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI is required to start the API.')
  }

  mongoose.set('strictQuery', true)

  await mongoose.connect(env.mongoUri, {
    maxPoolSize: env.mongoMaxPoolSize,
    minPoolSize: env.mongoMinPoolSize,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  })

  console.info('MongoDB connection pool ready')
}

export async function disconnectDatabase() {
  await mongoose.disconnect()
}
