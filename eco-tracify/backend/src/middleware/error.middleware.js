import { env } from '../config/env.js'

export function notFound(_req, res) {
  res.status(404).json({
    code: 'NOT_FOUND',
    message: 'The requested endpoint was not found.',
  })
}

export function errorHandler(error, _req, res, _next) {
  if (!env.isProd) {
    console.error(error)
  }

  if (error?.name === 'ValidationError') {
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Please check your input and try again.',
    })
  }

  if (error?.code === 11000) {
    return res.status(409).json({
      code: 'DUPLICATE_KEY',
      message: 'An account with this email already exists.',
    })
  }

  if (error?.name === 'JsonWebTokenError' || error?.name === 'TokenExpiredError') {
    return res.status(401).json({
      code: 'INVALID_TOKEN',
      message: 'Your session has expired. Please sign in again.',
    })
  }

  const statusCode = error.statusCode || error.status || 500
  const response = {
    code: error.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
    message: statusCode < 500 || error.isOperational
      ? error.message
      : 'Something went wrong. Please try again shortly.',
  }

  if (error.details) {
    response.details = error.details
  }

  return res.status(statusCode).json(response)
}
