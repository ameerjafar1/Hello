import EcoPractice from '../models/EcoPractice.js'
import { AppError } from '../utils/appError.js'
import { buildPagination, parsePagination } from '../utils/pagination.js'
import { getCarbonFootprintSummary } from './carbon.service.js'

const CURATED_PRACTICES = [
  {
    id: 'curated-travel-1',
    category: 'transportation',
    categoryLabel: 'Travel',
    title: 'Swap short car trips for cycling or walking',
    tip: 'Trips under 5 km cause high cold-start fuel emissions. Cycling or walking 3 times a week cuts commuting carbon sharply.',
    impact: 'Save ~4.5 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'curated-travel-2',
    category: 'transportation',
    categoryLabel: 'Travel',
    title: 'Use metro, rail, or carpooling for office commutes',
    tip: 'Replacing solo petrol car commutes with metro or train transit reduces per-km emissions by over 75%.',
    impact: 'Save ~8.2 kg CO₂e / week',
    difficulty: 'Medium',
  },
  {
    id: 'curated-travel-3',
    category: 'transportation',
    categoryLabel: 'Travel',
    title: 'Batch errands into a single combined route',
    tip: 'Planning groceries, pickups, and errands in one warm-engine loop avoids repeated cold starts and extra kilometers.',
    impact: 'Save ~2.8 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'curated-energy-1',
    category: 'energy',
    categoryLabel: 'Home Energy',
    title: 'Switch laundry to cold-water wash cycles',
    tip: 'Heating water uses ~80% of washing machine energy. Cold cycles clean effectively and cut household electricity draw.',
    impact: 'Save ~1.9 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'curated-energy-2',
    category: 'energy',
    categoryLabel: 'Home Energy',
    title: 'Eliminate phantom standby power',
    tip: 'Use smart power strips to switch off TVs, monitors, chargers, and consoles overnight to cut idle vampire loads.',
    impact: 'Save ~2.4 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'curated-energy-3',
    category: 'energy',
    categoryLabel: 'Home Energy',
    title: 'Adjust thermostat by 1–2 °C and seal drafts',
    tip: 'Lowering heating or raising AC setpoints by just 1–2 °C trims HVAC electricity consumption by up to 10%.',
    impact: 'Save ~5.0 kg CO₂e / week',
    difficulty: 'Medium',
  },
  {
    id: 'curated-waste-1',
    category: 'waste',
    categoryLabel: 'Waste',
    title: 'Compost kitchen scraps instead of landfilling',
    tip: 'Organic waste in landfills generates potent methane. Composting cuts disposal emissions by nearly 88%.',
    impact: 'Save ~1.6 kg CO₂e / week',
    difficulty: 'Medium',
  },
  {
    id: 'curated-waste-2',
    category: 'waste',
    categoryLabel: 'Waste',
    title: 'Carry reusable bags, bottles, and coffee cups',
    tip: 'Avoiding single-use plastic packaging and disposable cups reduces both manufacturing and landfill waste.',
    impact: 'Save ~1.2 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'curated-waste-3',
    category: 'waste',
    categoryLabel: 'Waste',
    title: 'Recycle e-waste and repair electronics',
    tip: 'Using certified e-waste recovery centers recovers metals and prevents toxic landfill emissions.',
    impact: 'Save ~3.5 kg CO₂e / item',
    difficulty: 'Easy',
  },
  {
    id: 'curated-other-1',
    category: 'other',
    categoryLabel: 'Others',
    title: 'Try plant-forward meals 2–3 days a week',
    tip: 'Swapping red meat meals for vegetarian or plant-based options can cut meal-related emissions by over 70%.',
    impact: 'Save ~6.5 kg CO₂e / week',
    difficulty: 'Medium',
  },
  {
    id: 'curated-other-2',
    category: 'other',
    categoryLabel: 'Others',
    title: 'Buy secondhand or repair before replacing',
    tip: 'Extending the life of clothing, furniture, and gadgets avoids heavy cradle-to-gate manufacturing emissions.',
    impact: 'Save ~15+ kg CO₂e / item',
    difficulty: 'Easy',
  },
  {
    id: 'curated-other-3',
    category: 'other',
    categoryLabel: 'Others',
    title: 'Clean up unused cloud storage & lower HD streaming',
    tip: 'Lowering video resolution when audio-only and clearing old cloud backups reduces data center energy demand.',
    impact: 'Save ~0.8 kg CO₂e / week',
    difficulty: 'Easy',
  },
]

function displayNameFromUser(user) {
  if (!user) return 'member'
  if (user.name && user.name.trim()) return user.name.trim()
  if (user.email) return user.email.split('@')[0]
  return 'member'
}

export function serializePractice(doc) {
  return {
    id: String(doc._id),
    tip: doc.tip,
    author: {
      id: String(doc.user?._id || doc.user),
      displayName: displayNameFromUser(doc.user),
    },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

export async function listPractices(query) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 12, maxLimit: 50 })
  const search = typeof query?.search === 'string' ? query.search.trim() : ''

  const filter = search
    ? { tip: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }
    : {}

  const [docs, total] = await Promise.all([
    EcoPractice.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    EcoPractice.countDocuments(filter),
  ])

  return {
    practices: docs.map(serializePractice),
    pagination: buildPagination(total, page, limit),
  }
}

export async function createPractice(userId, { tip, tipNormalized }) {
  const existing = await EcoPractice.exists({ tipNormalized })
  if (existing) {
    throw new AppError('This eco-friendly practice has already been shared.', 409, 'DUPLICATE_TIP')
  }

  const created = await EcoPractice.create({
    user: userId,
    tip,
    tipNormalized,
  })
  await created.populate('user', 'name email')

  return {
    message: 'Eco-friendly practice shared with the community.',
    practice: serializePractice(created),
  }
}

export async function getRecommendedPractices(userId) {
  const summary = await getCarbonFootprintSummary(userId)
  const em = summary?.emissions || {}

  const categoryTotals = [
    { key: 'transportation', label: 'Travel', value: Number(em.transportation || 0) },
    { key: 'energy', label: 'Home Energy', value: Number(em.energy || 0) },
    { key: 'waste', label: 'Waste', value: Number(em.waste || 0) },
    {
      key: 'other',
      label: 'Others',
      value: Number(em.other || 0) + Number(em.food || 0),
    },
  ].sort((a, b) => b.value - a.value)

  const hasEmissions = categoryTotals.some((c) => c.value > 0)
  const personalized = []

  if (hasEmissions) {
    for (const cat of categoryTotals) {
      if (cat.value <= 0 && personalized.length >= 3) break
      const match = CURATED_PRACTICES.find(
        (p) => p.category === cat.key && !personalized.some((existing) => existing.id === p.id)
      )
      if (match) {
        personalized.push({
          ...match,
          reason:
            cat.value > 0
              ? `Based on your ${cat.value} kg CO₂e in ${cat.label}`
              : `Recommended ${cat.label} habit`,
        })
      }
      if (personalized.length >= 4) break
    }
  } else {
    for (const cat of ['transportation', 'energy', 'waste', 'other']) {
      const match = CURATED_PRACTICES.find((p) => p.category === cat)
      if (match) {
        personalized.push({
          ...match,
          reason: 'Starter high-impact practice',
        })
      }
    }
  }

  return {
    personalized,
    curated: CURATED_PRACTICES,
  }
}
