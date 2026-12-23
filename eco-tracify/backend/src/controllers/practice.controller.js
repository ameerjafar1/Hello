import { asyncHandler } from '../utils/asyncHandler.js'
import { validatePracticeInput } from '../validators/practice.validator.js'
import {
  createPractice,
  getRecommendedPractices,
  listPractices,
} from '../services/practice.service.js'

export const list = asyncHandler(async (req, res) => {
  const result = await listPractices(req.query)
  res.status(200).json(result)
})

export const recommendations = asyncHandler(async (req, res) => {
  const result = await getRecommendedPractices(req.user.id)
  res.status(200).json(result)
})

export const create = asyncHandler(async (req, res) => {
  const payload = validatePracticeInput(req.body)
  const result = await createPractice(req.user.id, payload)
  res.status(201).json(result)
})
