import mongoose from 'mongoose'
import CarbonFootprint from '../models/CarbonFootprint.js'
import SustainabilityGoal from '../models/SustainabilityGoal.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/appError.js'
import { calculateActivityEmissions, roundMetric } from '../utils/carbonCalculator.js'
import { calculateGoalDifficulty } from '../utils/goalDifficulty.js'
import { createNotification } from './notification.service.js'

function startOfDay(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

function computeEndDate(startDate, timeframe) {
  const end = new Date(startDate)
  if (timeframe === 'monthly') {
    end.setMonth(end.getMonth() + 1)
  } else {
    end.setDate(end.getDate() + 7)
  }
  end.setHours(23, 59, 59, 999)
  return end
}

async function computeGoalConsumption(userId, doc) {
  const rawStart = doc.startDate || doc.createdAt || new Date()
  const start = startOfDay(rawStart)
  const end = doc.endDate || computeEndDate(start, doc.timeframe || 'weekly')

  const logs = await CarbonFootprint.find({
    user: userId,
    createdAt: { $gte: start, $lte: end },
  })

  let usedKg = 0
  for (const log of logs) {
    const em = calculateActivityEmissions(log, env.emissionFactors)
    if (doc.category === 'transportation') usedKg += em.transportation
    else if (doc.category === 'energy') usedKg += em.energy
    else if (doc.category === 'waste') usedKg += em.waste
    else if (doc.category === 'food') usedKg += em.food ?? 0
    else if (doc.category === 'other') usedKg += em.other ?? 0
    else usedKg += em.total
  }

  usedKg = roundMetric(usedKg)
  const limit = Number(doc.carbonLimitKg ?? 0)
  const consumedPercent =
    limit > 0 ? Math.round((usedKg / limit) * 1000) / 10 : usedKg > 0 ? 100 : 0

  return { usedKg, consumedPercent, startDate: start, endDate: end }
}

export async function serializeGoalWithUsage(userId, doc) {
  const now = new Date()
  const { usedKg, consumedPercent, startDate, endDate } = await computeGoalConsumption(userId, doc)

  if (!doc.completed && now >= endDate) {
    doc.completed = true
    doc.completedAt = endDate
    doc.progress = Math.min(100, Math.round(consumedPercent))
    await doc.save()

    const underBudget = doc.carbonLimitKg === null || usedKg <= doc.carbonLimitKg
    await createNotification({
      userId,
      type: 'goal_completed',
      message: underBudget
        ? `Goal period ended! You stayed within budget for "${doc.goal}" (${usedKg} / ${doc.carbonLimitKg} kg CO₂e).`
        : `Goal period ended for "${doc.goal}" (${usedKg} / ${doc.carbonLimitKg} kg CO₂e used).`,
    })
  }

  const category = doc.category || 'general'
  const timeframe = doc.timeframe || 'weekly'
  const carbonLimitKg = doc.carbonLimitKg ?? null
  const difficulty =
    doc.difficulty || calculateGoalDifficulty(category, timeframe, carbonLimitKg)

  return {
    id: String(doc._id),
    goal: doc.goal,
    category,
    timeframe,
    carbonLimitKg,
    difficulty,
    startDate,
    endDate,
    usedKg,
    consumedPercent,
    withinBudget: carbonLimitKg === null ? true : usedKg <= carbonLimitKg,
    progress: Math.min(100, Math.round(consumedPercent)),
    completed: Boolean(doc.completed),
    completedAt: doc.completedAt || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

export function serializeGoal(doc) {
  const category = doc.category || 'general'
  const timeframe = doc.timeframe || 'weekly'
  const carbonLimitKg = doc.carbonLimitKg ?? null
  return {
    id: String(doc._id),
    goal: doc.goal,
    category,
    timeframe,
    carbonLimitKg,
    difficulty: doc.difficulty || calculateGoalDifficulty(category, timeframe, carbonLimitKg),
    startDate: doc.startDate || doc.createdAt,
    endDate: doc.endDate || computeEndDate(doc.createdAt || new Date(), timeframe),
    progress: doc.progress,
    completed: Boolean(doc.completed),
    completedAt: doc.completedAt || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

export async function listGoals(userId) {
  const docs = await SustainabilityGoal.find({ user: userId }).sort({ createdAt: -1 })
  const serialized = await Promise.all(docs.map((doc) => serializeGoalWithUsage(userId, doc)))
  return {
    sustainabilityGoals: serialized,
  }
}

export async function createGoals(userId, items) {
  const normalizedList = items.map((item) => item.goalNormalized)
  const existing = await SustainabilityGoal.findOne({
    user: userId,
    goalNormalized: { $in: normalizedList },
  })

  if (existing) {
    throw new AppError(`Goal "${existing.goal}" already exists.`, 409, 'DUPLICATE_GOAL')
  }

  const start = startOfDay(new Date())
  const created = await SustainabilityGoal.insertMany(
    items.map((item) => ({
      user: userId,
      goal: item.goal,
      goalNormalized: item.goalNormalized,
      category: item.category,
      timeframe: item.timeframe,
      carbonLimitKg: item.carbonLimitKg,
      difficulty: calculateGoalDifficulty(item.category, item.timeframe, item.carbonLimitKg),
      startDate: start,
      endDate: computeEndDate(start, item.timeframe),
      progress: 0,
      completed: false,
      completedAt: null,
    }))
  )

  const serialized = await Promise.all(created.map((doc) => serializeGoalWithUsage(userId, doc)))
  return {
    message: created.length > 1 ? 'Sustainability goals created.' : 'Sustainability goal created.',
    sustainabilityGoals: serialized,
  }
}

export async function getGoalById(userId, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Sustainability goal not found.', 404, 'NOT_FOUND')
  }
  const doc = await SustainabilityGoal.findOne({ _id: id, user: userId })
  if (!doc) {
    throw new AppError('Sustainability goal not found.', 404, 'NOT_FOUND')
  }
  return { goal: await serializeGoalWithUsage(userId, doc) }
}

export async function updateGoalsBatch(userId, updates) {
  const updatedGoals = []

  for (const item of updates) {
    const doc = await SustainabilityGoal.findOne({ _id: item.id, user: userId })
    if (!doc) {
      throw new AppError(`Sustainability goal ${item.id} not found.`, 404, 'NOT_FOUND')
    }

    if (doc.completed) {
      throw new AppError(
        'This goal period has ended and is locked. Create a new goal for the next period.',
        400,
        'GOAL_LOCKED'
      )
    }

    if (item.goal !== undefined && item.goalNormalized !== doc.goalNormalized) {
      const conflict = await SustainabilityGoal.findOne({
        user: userId,
        goalNormalized: item.goalNormalized,
        _id: { $ne: doc._id },
      })
      if (conflict) {
        throw new AppError(`Goal "${item.goal}" already exists.`, 409, 'DUPLICATE_GOAL')
      }
      doc.goal = item.goal
      doc.goalNormalized = item.goalNormalized
    }

    if (item.category !== undefined) doc.category = item.category
    if (item.timeframe !== undefined) {
      doc.timeframe = item.timeframe
      doc.endDate = computeEndDate(
        startOfDay(doc.startDate || doc.createdAt || new Date()),
        item.timeframe
      )
    }
    if (item.carbonLimitKg !== undefined) doc.carbonLimitKg = item.carbonLimitKg

    doc.difficulty = calculateGoalDifficulty(doc.category, doc.timeframe, doc.carbonLimitKg)
    await doc.save()
    updatedGoals.push(await serializeGoalWithUsage(userId, doc))
  }

  return {
    message: 'Sustainability goals updated.',
    sustainabilityGoals: updatedGoals,
  }
}

export async function updateGoalProgress(userId, id, progress) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Sustainability goal not found.', 404, 'NOT_FOUND')
  }
  const doc = await SustainabilityGoal.findOne({ _id: id, user: userId })
  if (!doc) {
    throw new AppError('Sustainability goal not found.', 404, 'NOT_FOUND')
  }
  if (doc.completed) {
    throw new AppError('Completed goals cannot be modified.', 400, 'GOAL_LOCKED')
  }

  const wasCompleted = doc.completed
  doc.progress = progress
  let newlyCompleted = false

  if (progress >= 100) {
    doc.completed = true
    if (!wasCompleted) {
      doc.completedAt = new Date()
      newlyCompleted = true
    }
  }

  await doc.save()

  if (newlyCompleted) {
    await createNotification({
      userId,
      type: 'goal_completed',
      message: `You completed your sustainability goal: "${doc.goal}"!`,
    })
  }

  return {
    message: newlyCompleted ? 'Goal completed! Way to go.' : 'Goal progress updated.',
    goal: await serializeGoalWithUsage(userId, doc),
  }
}

export async function deleteGoal(userId, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Sustainability goal not found.', 404, 'NOT_FOUND')
  }
  const doc = await SustainabilityGoal.findOne({ _id: id, user: userId })
  if (!doc) {
    throw new AppError('Sustainability goal not found.', 404, 'NOT_FOUND')
  }
  if (doc.completed) {
    throw new AppError('Completed goals cannot be deleted.', 400, 'GOAL_LOCKED')
  }
  await doc.deleteOne()
}
