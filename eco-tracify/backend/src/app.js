import express from 'express'
import cors from 'cors'
import { env } from './config/env.js'
import apiRoutes from './routes/index.js'
import { errorHandler, notFound } from './middleware/error.middleware.js'

const app = express()

app.disable('x-powered-by')

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  next()
})

app.use(
  cors({
    origin: env.clientOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

app.use(express.json({ limit: '20kb' }))

// Health check outside /api/v1
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' })
})

app.use('/api/v1', apiRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
