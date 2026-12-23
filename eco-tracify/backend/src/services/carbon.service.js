import mongoose from 'mongoose'
import CarbonFootprint from '../models/CarbonFootprint.js'
import SustainabilityGoal from '../models/SustainabilityGoal.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/appError.js'
import { calculateActivityEmissions, roundMetric } from '../utils/carbonCalculator.js'
import { buildPagination, parsePagination } from '../utils/pagination.js'

export function serializeCarbonFootprint(doc) {
  if (!doc) return null

  const transportation = doc.transportation
    ? {
        mode: doc.transportation.mode,
        distance: doc.transportation.distance ?? 0,
        unit: doc.transportation.unit || 'km',
      }
    : null

  const energyConsumption = doc.energyConsumption
    ? {
        source: doc.energyConsumption.source,
        quantity: doc.energyConsumption.quantity ?? 0,
        unit: doc.energyConsumption.unit,
      }
    : null

  const wasteDisposal = doc.wasteDisposal
    ? {
        type: doc.wasteDisposal.type,
        quantity: doc.wasteDisposal.quantity ?? 0,
        unit: doc.wasteDisposal.unit || 'kg',
        method: doc.wasteDisposal.method,
      }
    : null

  const foodConsumption = doc.foodConsumption
    ? {
        type: doc.foodConsumption.type,
        quantity: doc.foodConsumption.quantity ?? 0,
        unit: doc.foodConsumption.unit || 'serving',
      }
    : null

  const otherActivities = doc.otherActivities
    ? {
        type: doc.otherActivities.type,
        label: doc.otherActivities.label || '',
        quantity: doc.otherActivities.quantity ?? 1,
        unit: doc.otherActivities.unit || 'unit',
        carbonEmissionKg: doc.otherActivities.carbonEmissionKg ?? null,
      }
    : null

  return {
    id: String(doc._id),
    transportation,
    energyConsumption,
    wasteDisposal,
    foodConsumption,
    otherActivities,
    notes: doc.notes || '',
    emissions: calculateActivityEmissions(
      { transportation, energyConsumption, wasteDisposal, foodConsumption, otherActivities },
      env.emissionFactors
    ),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

export async function createCarbonFootprint(userId, payload) {
  const record = await CarbonFootprint.create({
    user: userId,
    ...payload,
  })
  return {
    message: 'Carbon footprint record logged.',
    carbonFootprint: serializeCarbonFootprint(record),
  }
}

export async function listCarbonFootprints(userId, query) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 10, maxLimit: 50 })

  const [docs, total] = await Promise.all([
    CarbonFootprint.find({ user: userId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    CarbonFootprint.countDocuments({ user: userId }),
  ])

  return {
    records: docs.map(serializeCarbonFootprint),
    pagination: buildPagination(total, page, limit),
  }
}

export async function getCarbonFootprintById(userId, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Carbon footprint record not found.', 404, 'NOT_FOUND')
  }
  const doc = await CarbonFootprint.findOne({ _id: id, user: userId })
  if (!doc) {
    throw new AppError('Carbon footprint record not found.', 404, 'NOT_FOUND')
  }
  return { carbonFootprint: serializeCarbonFootprint(doc) }
}

async function assertRecordNotLockedByCompletedGoal(userId, record) {
  const lockedGoals = await SustainabilityGoal.find({
    user: userId,
    completed: true,
    startDate: { $lte: record.createdAt },
    endDate: { $gte: record.createdAt },
  })

  for (const g of lockedGoals) {
    const matchesTransport = g.category === 'transportation' && record.transportation
    const matchesEnergy = g.category === 'energy' && record.energyConsumption
    const matchesWaste = g.category === 'waste' && record.wasteDisposal
    const matchesFood = g.category === 'food' && record.foodConsumption
    const matchesOther = g.category === 'other' && record.otherActivities
    const matchesGeneral = g.category === 'general'

    if (matchesTransport || matchesEnergy || matchesWaste || matchesFood || matchesOther || matchesGeneral) {
      throw new AppError(
        'This consumption log belongs to a completed goal period and cannot be edited or deleted.',
        400,
        'CONSUMPTION_LOCKED'
      )
    }
  }
}

export async function updateCarbonFootprint(userId, id, payload) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Carbon footprint record not found.', 404, 'NOT_FOUND')
  }
  const existing = await CarbonFootprint.findOne({ _id: id, user: userId })
  if (!existing) {
    throw new AppError('Carbon footprint record not found.', 404, 'NOT_FOUND')
  }
  await assertRecordNotLockedByCompletedGoal(userId, existing)

  existing.transportation = payload.transportation
  existing.energyConsumption = payload.energyConsumption
  existing.wasteDisposal = payload.wasteDisposal
  existing.foodConsumption = payload.foodConsumption
  existing.otherActivities = payload.otherActivities
  existing.notes = payload.notes
  await existing.save()

  return {
    message: 'Carbon footprint record updated.',
    carbonFootprint: serializeCarbonFootprint(existing),
  }
}

export async function deleteCarbonFootprint(userId, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Carbon footprint record not found.', 404, 'NOT_FOUND')
  }
  const existing = await CarbonFootprint.findOne({ _id: id, user: userId })
  if (!existing) {
    throw new AppError('Carbon footprint record not found.', 404, 'NOT_FOUND')
  }
  await assertRecordNotLockedByCompletedGoal(userId, existing)
  await existing.deleteOne()
}

export async function getCarbonFootprintSummary(userId) {
  const userObjectId = new mongoose.Types.ObjectId(userId)
  const twelveMonthsAgo = new Date()
  twelveMonthsAgo.setUTCDate(1)
  twelveMonthsAgo.setUTCHours(0, 0, 0, 0)
  twelveMonthsAgo.setUTCMonth(twelveMonthsAgo.getUTCMonth() - 11)

  const [allDocs, trendDocs, latestDoc] = await Promise.all([
    CarbonFootprint.find({ user: userId }),
    CarbonFootprint.aggregate([
      { $match: { user: userObjectId, createdAt: { $gte: twelveMonthsAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          transportation: { $sum: { $ifNull: ['$transportation.distance', 0] } },
          energyConsumption: { $sum: { $ifNull: ['$energyConsumption.quantity', 0] } },
          wasteDisposal: { $sum: { $ifNull: ['$wasteDisposal.quantity', 0] } },
          foodConsumption: { $sum: { $ifNull: ['$foodConsumption.quantity', 0] } },
          otherActivities: { $sum: { $ifNull: ['$otherActivities.quantity', 0] } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    CarbonFootprint.findOne({ user: userId }).sort({ createdAt: -1 }),
  ])

  const totals = {
    transportation: 0,
    energyConsumption: 0,
    wasteDisposal: 0,
    foodConsumption: 0,
    otherActivities: 0,
  }
  const emissions = {
    transportation: 0,
    energy: 0,
    waste: 0,
    food: 0,
    other: 0,
    total: 0,
    unit: 'kg CO2e',
  }

  for (const doc of allDocs) {
    totals.transportation += doc.transportation?.distance ?? 0
    totals.energyConsumption += doc.energyConsumption?.quantity ?? 0
    totals.wasteDisposal += doc.wasteDisposal?.quantity ?? 0
    totals.foodConsumption += doc.foodConsumption?.quantity ?? 0
    totals.otherActivities += doc.otherActivities?.quantity ?? 0

    const calc = calculateActivityEmissions(doc, env.emissionFactors)
    emissions.transportation += calc.transportation
    emissions.energy += calc.energy
    emissions.waste += calc.waste
    emissions.food += calc.food ?? 0
    emissions.other += calc.other ?? 0
    emissions.total += calc.total
  }

  totals.transportation = roundMetric(totals.transportation)
  totals.energyConsumption = roundMetric(totals.energyConsumption)
  totals.wasteDisposal = roundMetric(totals.wasteDisposal)
  totals.foodConsumption = roundMetric(totals.foodConsumption)
  totals.otherActivities = roundMetric(totals.otherActivities)

  emissions.transportation = roundMetric(emissions.transportation)
  emissions.energy = roundMetric(emissions.energy)
  emissions.waste = roundMetric(emissions.waste)
  emissions.food = roundMetric(emissions.food)
  emissions.other = roundMetric(emissions.other)
  emissions.total = roundMetric(emissions.total)

  const trend = trendDocs.map((item) => ({
    month: item._id,
    transportation: roundMetric(item.transportation),
    energyConsumption: roundMetric(item.energyConsumption),
    wasteDisposal: roundMetric(item.wasteDisposal),
    foodConsumption: roundMetric(item.foodConsumption),
    otherActivities: roundMetric(item.otherActivities),
    count: item.count,
  }))

  return {
    recordCount: allDocs.length,
    totals,
    factorsConfigured: true,
    emissions,
    latest: serializeCarbonFootprint(latestDoc),
    trend,
  }
}
