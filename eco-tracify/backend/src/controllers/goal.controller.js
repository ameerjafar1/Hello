import { asyncHandler } from '../utils/asyncHandler.js'
import {
  parseProgressValue,
  validateCreateGoalsInput,
  validateUpdateGoalsInput,
} from '../validators/goal.validator.js'
import {
  createGoals,
  deleteGoal,
  getGoalById,
  listGoals,
  updateGoalProgress,
  updateGoalsBatch,
} from '../services/goal.service.js'

export const create = asyncHandler(async (req, res) => {
  const items = validateCreateGoalsInput(req.body)
  const result = await createGoals(req.user.id, items)
  res.status(201).json(result)
})

export const list = asyncHandler(async (req, res) => {
  const result = await listGoals(req.user.id)
  res.status(200).json(result)
})

export const updateBatch = asyncHandler(async (req, res) => {
  const updates = validateUpdateGoalsInput(req.body)
  const result = await updateGoalsBatch(req.user.id, updates)
  res.status(200).json(result)
})

export const getById = asyncHandler(async (req, res) => {
  const result = await getGoalById(req.user.id, req.params.id)
  res.status(200).json(result)
})

export const patchProgress = asyncHandler(async (req, res) => {
  const progress = parseProgressValue(req.body?.progress)
  const result = await updateGoalProgress(req.user.id, req.params.id, progress)
  res.status(200).json(result)
})

export const remove = asyncHandler(async (req, res) => {
  await deleteGoal(req.user.id, req.params.id)
  res.status(204).send()
})
