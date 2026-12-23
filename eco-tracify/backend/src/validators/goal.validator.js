import mongoose from 'mongoose'
import { AppError } from '../utils/appError.js'
import { GOAL_CATEGORIES, GOAL_TIMEFRAMES } from '../models/SustainabilityGoal.js'

function parseGoalText(raw) {
  const goal = typeof raw === 'string' ? raw.trim() : ''
  if (goal.length < 2 || goal.length > 200) {
    throw new AppError('Each goal must be between 2 and 200 characters.', 400, 'VALIDATION_ERROR')
  }
  return goal
}

export function parseProgressValue(raw) {
  const progress = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
    throw new AppError('progress must be a number between 0 and 100.', 400, 'VALIDATION_ERROR')
  }
  return Math.round(progress * 100) / 100
}

function parseOptionalCategory(raw) {
  if (raw === undefined || raw === null) return undefined
  if (!GOAL_CATEGORIES.includes(raw)) {
    throw new AppError(
      `category must be one of ${GOAL_CATEGORIES.join(', ')}.`,
      400,
      'VALIDATION_ERROR'
    )
  }
  return raw
}

function parseOptionalTimeframe(raw) {
  if (raw === undefined || raw === null) return undefined
  if (!GOAL_TIMEFRAMES.includes(raw)) {
    throw new AppError(
      `timeframe must be one of ${GOAL_TIMEFRAMES.join(', ')}.`,
      400,
      'VALIDATION_ERROR'
    )
  }
  return raw
}

function parseOptionalCarbonLimit(raw) {
  if (raw === undefined || raw === null || raw === '') return undefined
  const num = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError('carbonLimitKg must be a number >= 0.', 400, 'VALIDATION_ERROR')
  }
  return Math.round(num * 100) / 100
}

export function validateCreateGoalsInput(body) {
  if (!Array.isArray(body?.goals) || body.goals.length < 1 || body.goals.length > 20) {
    throw new AppError('goals must be an array containing 1 to 20 items.', 400, 'VALIDATION_ERROR')
  }

  const seen = new Set()
  return body.goals.map((item) => {
    const goal = parseGoalText(item?.goal)
    const goalNormalized = goal.toLowerCase()
    if (seen.has(goalNormalized)) {
      throw new AppError(`Duplicate goal "${goal}" in request.`, 409, 'DUPLICATE_GOAL')
    }
    seen.add(goalNormalized)

    return {
      goal,
      goalNormalized,
      category: parseOptionalCategory(item?.category) || 'general',
      timeframe: parseOptionalTimeframe(item?.timeframe) || 'weekly',
      carbonLimitKg: parseOptionalCarbonLimit(item?.carbonLimitKg) ?? null,
    }
  })
}

export function validateUpdateGoalsInput(body) {
  if (!Array.isArray(body?.goals) || body.goals.length < 1 || body.goals.length > 20) {
    throw new AppError('goals must be an array containing 1 to 20 items.', 400, 'VALIDATION_ERROR')
  }

  return body.goals.map((item) => {
    if (!item?.id || !mongoose.isValidObjectId(item.id)) {
      throw new AppError('Each goal item must include a valid id.', 400, 'VALIDATION_ERROR')
    }

    const hasGoal = item.goal !== undefined
    const hasProgress = item.progress !== undefined
    const hasCategory = item.category !== undefined
    const hasTimeframe = item.timeframe !== undefined
    const hasLimit = item.carbonLimitKg !== undefined

    if (!hasGoal && !hasProgress && !hasCategory && !hasTimeframe && !hasLimit) {
      throw new AppError(
        'Each goal update must include at least one updatable field.',
        400,
        'VALIDATION_ERROR'
      )
    }

    const update = { id: item.id }
    if (hasGoal) {
      const goal = parseGoalText(item.goal)
      update.goal = goal
      update.goalNormalized = goal.toLowerCase()
    }
    if (hasProgress) update.progress = parseProgressValue(item.progress)
    if (hasCategory) update.category = parseOptionalCategory(item.category)
    if (hasTimeframe) update.timeframe = parseOptionalTimeframe(item.timeframe)
    if (hasLimit) update.carbonLimitKg = parseOptionalCarbonLimit(item.carbonLimitKg)

    return update
  })
}
