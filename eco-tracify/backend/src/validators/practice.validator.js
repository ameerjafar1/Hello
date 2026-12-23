import { AppError } from '../utils/appError.js'

export function validatePracticeInput(body) {
  const tip = typeof body?.tip === 'string' ? body.tip.trim() : ''
  if (tip.length < 5 || tip.length > 500) {
    throw new AppError('tip must be between 5 and 500 characters.', 400, 'VALIDATION_ERROR')
  }

  return {
    tip,
    tipNormalized: tip.toLowerCase(),
  }
}
