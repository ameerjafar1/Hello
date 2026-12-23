import { asyncHandler } from '../utils/asyncHandler.js'
import { validateCarbonFootprintInput } from '../validators/carbon.validator.js'
import {
  createCarbonFootprint,
  deleteCarbonFootprint,
  getCarbonFootprintById,
  getCarbonFootprintSummary,
  listCarbonFootprints,
  updateCarbonFootprint,
} from '../services/carbon.service.js'

export const create = asyncHandler(async (req, res) => {
  const payload = validateCarbonFootprintInput(req.body)
  const result = await createCarbonFootprint(req.user.id, payload)
  res.status(201).json(result)
})

export const list = asyncHandler(async (req, res) => {
  const result = await listCarbonFootprints(req.user.id, req.query)
  res.status(200).json(result)
})

export const summary = asyncHandler(async (req, res) => {
  const result = await getCarbonFootprintSummary(req.user.id)
  res.status(200).json(result)
})

export const getById = asyncHandler(async (req, res) => {
  const result = await getCarbonFootprintById(req.user.id, req.params.id)
  res.status(200).json(result)
})

export const update = asyncHandler(async (req, res) => {
  const payload = validateCarbonFootprintInput(req.body)
  const result = await updateCarbonFootprint(req.user.id, req.params.id, payload)
  res.status(200).json(result)
})

export const remove = asyncHandler(async (req, res) => {
  await deleteCarbonFootprint(req.user.id, req.params.id)
  res.status(204).send()
})
