import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from './appError.js'

function assertJwtSecret() {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500, 'SERVER_CONFIG_ERROR')
  }
}

export function signAccessToken(userId) {
  assertJwtSecret()
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    issuer: 'ecotrackify-api',
  })
}

export function verifyAccessToken(token) {
  assertJwtSecret()
  return jwt.verify(token, env.jwtSecret, {
    issuer: 'ecotrackify-api',
  })
}
