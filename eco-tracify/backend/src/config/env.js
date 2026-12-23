import 'dotenv/config'

const requiredInProd = ['MONGODB_URI', 'JWT_SECRET']

if (process.env.NODE_ENV === 'production') {
  for (const key of requiredInProd) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`)
    }
  }
}

function parseOptionalFactor(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return null
  }
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? num : null
}

const efTransportation = parseOptionalFactor(process.env.EF_TRANSPORTATION)
const efEnergy = parseOptionalFactor(process.env.EF_ENERGY)
const efWaste = parseOptionalFactor(process.env.EF_WASTE)
const efFood = parseOptionalFactor(process.env.EF_FOOD)

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  mongoUri: process.env.MONGODB_URI || '',
  mongoMinPoolSize: Number(process.env.MONGODB_MIN_POOL_SIZE) || 2,
  mongoMaxPoolSize: Number(process.env.MONGODB_MAX_POOL_SIZE) || 10,
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  superAdminEmails: (process.env.SUPER_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  emissionFactors: {
    transportation: efTransportation,
    energy: efEnergy,
    waste: efWaste,
    food: efFood,
    configured: efTransportation !== null && efEnergy !== null && efWaste !== null,
  },
}
