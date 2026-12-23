import { AppError } from '../utils/appError.js'
import {
  ENERGY_SOURCES,
  FOOD_TYPES,
  OTHER_TYPES,
  TRANSPORT_MODES,
  WASTE_METHODS,
  WASTE_TYPES,
} from '../models/CarbonFootprint.js'

const SOURCE_UNITS = {
  electricity: ['kWh', 'MWh'],
  solar: ['kWh', 'MWh'],
  wind: ['kWh', 'MWh'],
  nuclear: ['kWh', 'MWh'],
  hydro: ['kWh', 'MWh'],
  naturalGas: ['m3', 'kWh', 'therms'],
  lpg: ['kg', 'L'],
  diesel: ['L', 'gal'],
  petrol: ['L', 'gal'],
  coal: ['kg', 'kWh'],
}

function parseNonNegativeNumber(value, fieldName) {
  const num = typeof value === 'number' ? value : Number(value)
  if (value === undefined || value === null || value === '' || !Number.isFinite(num) || num < 0) {
    throw new AppError(
      `Invalid activity data: ${fieldName} must be a number >= 0.`,
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }
  return num
}

function validateTransportation(t) {
  if (!TRANSPORT_MODES.includes(t.mode)) {
    throw new AppError(
      `Invalid activity data: transportation.mode must be one of ${TRANSPORT_MODES.join(', ')}.`,
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }
  const distance = parseNonNegativeNumber(t.distance, 'transportation.distance')
  const unit = t.unit === undefined ? 'km' : t.unit
  if (unit !== 'km') {
    throw new AppError('Invalid activity data: transportation.unit must be km.', 400, 'INVALID_ACTIVITY_DATA')
  }
  return { mode: t.mode, distance, unit: 'km' }
}

function validateEnergy(e) {
  if (!ENERGY_SOURCES.includes(e.source)) {
    throw new AppError(
      `Invalid activity data: energyConsumption.source must be one of ${ENERGY_SOURCES.join(', ')}.`,
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }
  const quantity = parseNonNegativeNumber(e.quantity, 'energyConsumption.quantity')
  const allowedUnits = SOURCE_UNITS[e.source]
  const unit = typeof e.unit === 'string' ? e.unit.trim() : ''
  if (!allowedUnits.includes(unit)) {
    throw new AppError(
      `Invalid activity data: energyConsumption.unit for ${e.source} must be one of ${allowedUnits.join(', ')}.`,
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }
  return { source: e.source, quantity, unit }
}

function validateWaste(w) {
  if (!WASTE_TYPES.includes(w.type)) {
    throw new AppError(
      `Invalid activity data: wasteDisposal.type must be one of ${WASTE_TYPES.join(', ')}.`,
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }
  const quantity = parseNonNegativeNumber(w.quantity, 'wasteDisposal.quantity')
  const unit = w.unit === undefined ? 'kg' : w.unit
  if (unit !== 'kg') {
    throw new AppError('Invalid activity data: wasteDisposal.unit must be kg.', 400, 'INVALID_ACTIVITY_DATA')
  }
  if (!WASTE_METHODS.includes(w.method)) {
    throw new AppError(
      `Invalid activity data: wasteDisposal.method must be one of ${WASTE_METHODS.join(', ')}.`,
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }
  return { type: w.type, quantity, unit: 'kg', method: w.method }
}

function validateFood(f) {
  if (!FOOD_TYPES.includes(f.type)) {
    throw new AppError(
      `Invalid activity data: foodConsumption.type must be one of ${FOOD_TYPES.join(', ')}.`,
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }
  const quantity = parseNonNegativeNumber(f.quantity, 'foodConsumption.quantity')
  const unit = f.unit === undefined ? 'serving' : f.unit
  if (unit !== 'serving') {
    throw new AppError(
      'Invalid activity data: foodConsumption.unit must be serving.',
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }
  return { type: f.type, quantity, unit: 'serving' }
}

function validateOther(o) {
  const type = o.type === undefined ? 'custom' : o.type
  if (!OTHER_TYPES.includes(type)) {
    throw new AppError(
      `Invalid activity data: otherActivities.type must be one of ${OTHER_TYPES.join(', ')}.`,
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }
  const quantity =
    o.quantity !== undefined && o.quantity !== null && o.quantity !== ''
      ? parseNonNegativeNumber(o.quantity, 'otherActivities.quantity')
      : 1
  const unit = typeof o.unit === 'string' && o.unit.trim() ? o.unit.trim().slice(0, 20) : 'unit'
  const label = typeof o.label === 'string' ? o.label.trim().slice(0, 80) : ''
  const hasDirectEmission =
    o.carbonEmissionKg !== undefined && o.carbonEmissionKg !== null && o.carbonEmissionKg !== ''
  const carbonEmissionKg = hasDirectEmission
    ? parseNonNegativeNumber(o.carbonEmissionKg, 'otherActivities.carbonEmissionKg')
    : null

  return { type, label, quantity, unit, carbonEmissionKg }
}

export function validateCarbonFootprintInput(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError('Invalid activity data.', 400, 'INVALID_ACTIVITY_DATA')
  }

  const hasTransport = body.transportation !== undefined && body.transportation !== null
  const hasEnergy = body.energyConsumption !== undefined && body.energyConsumption !== null
  const hasWaste = body.wasteDisposal !== undefined && body.wasteDisposal !== null
  const hasFood = body.foodConsumption !== undefined && body.foodConsumption !== null
  const hasOther = body.otherActivities !== undefined && body.otherActivities !== null

  if (!hasTransport && !hasEnergy && !hasWaste && !hasFood && !hasOther) {
    throw new AppError(
      'Invalid activity data: provide at least one of transportation, energyConsumption, wasteDisposal, foodConsumption, or otherActivities.',
      400,
      'INVALID_ACTIVITY_DATA'
    )
  }

  const transportation = hasTransport ? validateTransportation(body.transportation) : null
  const energyConsumption = hasEnergy ? validateEnergy(body.energyConsumption) : null
  const wasteDisposal = hasWaste ? validateWaste(body.wasteDisposal) : null
  const foodConsumption = hasFood ? validateFood(body.foodConsumption) : null
  const otherActivities = hasOther ? validateOther(body.otherActivities) : null

  let notes = ''
  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== 'string') {
      throw new AppError('Invalid activity data: notes must be a string.', 400, 'INVALID_ACTIVITY_DATA')
    }
    notes = body.notes.trim()
    if (notes.length > 500) {
      throw new AppError('Invalid activity data: notes must be 500 characters or fewer.', 400, 'INVALID_ACTIVITY_DATA')
    }
  }

  return {
    transportation,
    energyConsumption,
    wasteDisposal,
    foodConsumption,
    otherActivities,
    notes,
  }
}
