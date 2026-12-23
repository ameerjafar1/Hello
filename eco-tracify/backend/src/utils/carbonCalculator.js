/**
 * Activity-based carbon footprint calculation algorithm (kg CO2e).
 * Calculates only the categories provided in the activity log.
 */

const TRANSPORT_FACTORS_PER_KM = {
  car: 0.192,
  electricCar: 0.053,
  hybridCar: 0.11,
  motorcycle: 0.103,
  bus: 0.089,
  train: 0.041,
  metro: 0.035,
  flight: 0.255,
  bicycle: 0.0,
  walking: 0.0,
}

const ENERGY_FACTORS = {
  electricity: { kWh: 0.475, MWh: 475 },
  solar: { kWh: 0.041, MWh: 41 },
  wind: { kWh: 0.011, MWh: 11 },
  nuclear: { kWh: 0.012, MWh: 12 },
  hydro: { kWh: 0.024, MWh: 24 },
  naturalGas: { m3: 2.02, kWh: 0.184, therms: 5.3 },
  lpg: { kg: 2.983, L: 1.555 },
  diesel: { L: 2.68, gal: 10.15 },
  petrol: { L: 2.31, gal: 8.74 },
  coal: { kg: 2.42, kWh: 0.82 },
}

const WASTE_BASE_FACTORS_PER_KG = {
  general: 0.7,
  organic: 0.62,
  plastic: 0.95,
  paper: 0.48,
  metal: 0.35,
  glass: 0.25,
  ewaste: 1.35,
  textile: 0.85,
}

const WASTE_METHOD_MULTIPLIER = {
  landfill: 1.0,
  incinerate: 0.85,
  recycle: 0.22,
  compost: 0.12,
  reuse: 0.05,
  ewasteRecovery: 0.18,
}

const FOOD_FACTORS_PER_SERVING = {
  beef: 6.0,
  lamb: 5.2,
  pork: 2.4,
  poultry: 1.6,
  seafood: 1.4,
  dairy: 1.2,
  vegetarian: 0.7,
  vegan: 0.4,
  foodDelivery: 1.1,
}

const OTHER_FACTORS = {
  foodMeal: 1.8,
  clothing: 15.0,
  electronics: 45.0,
  furniture: 35.0,
  shoppingSpend: 0.45,
  hotelStay: 14.5,
  digitalStreaming: 0.055,
  custom: 1.0,
}

export function roundMetric(value) {
  return Math.round(value * 1000) / 1000
}

export function calculateActivityEmissions(
  { transportation, energyConsumption, wasteDisposal, foodConsumption, otherActivities },
  envFactors = null
) {
  const tDistance = transportation ? Number(transportation.distance ?? 0) : 0
  const eQuantity = energyConsumption ? Number(energyConsumption.quantity ?? 0) : 0
  const wQuantity = wasteDisposal ? Number(wasteDisposal.quantity ?? 0) : 0
  const fQuantity = foodConsumption ? Number(foodConsumption.quantity ?? 0) : 0
  const oQuantity = otherActivities ? Number(otherActivities.quantity ?? 1) : 0

  const oFactor = otherActivities ? (OTHER_FACTORS[otherActivities.type] ?? 1.0) : 0

  if (envFactors?.configured) {
    const t = transportation ? roundMetric(tDistance * envFactors.transportation) : 0
    const e = energyConsumption ? roundMetric(eQuantity * envFactors.energy) : 0
    const w = wasteDisposal ? roundMetric(wQuantity * envFactors.waste) : 0
    const f = foodConsumption
      ? roundMetric(
          fQuantity * (envFactors.food ?? FOOD_FACTORS_PER_SERVING[foodConsumption.type] ?? 1.6)
        )
      : 0
    const o = otherActivities
    ? otherActivities.carbonEmissionKg !== null && otherActivities.carbonEmissionKg !== undefined
      ? roundMetric(Number(otherActivities.carbonEmissionKg))
      : roundMetric(oQuantity * oFactor)
    : 0
    return {
      transportation: t,
      energy: e,
      waste: w,
      food: f,
      other: o,
      total: roundMetric(t + e + w + f + o),
      unit: 'kg CO2e',
      method: 'custom_env_factors',
    }
  }

  const t = transportation
    ? roundMetric(tDistance * (TRANSPORT_FACTORS_PER_KM[transportation.mode] ?? 0.192))
    : 0

  const e = energyConsumption
    ? roundMetric(
        eQuantity * (ENERGY_FACTORS[energyConsumption.source]?.[energyConsumption.unit] ?? 0.475)
      )
    : 0

  const w = wasteDisposal
    ? roundMetric(
        wQuantity *
          (WASTE_BASE_FACTORS_PER_KG[wasteDisposal.type] ?? 0.7) *
          (WASTE_METHOD_MULTIPLIER[wasteDisposal.method] ?? 1.0)
      )
    : 0

  const f = foodConsumption
    ? roundMetric(fQuantity * (FOOD_FACTORS_PER_SERVING[foodConsumption.type] ?? 1.6))
    : 0

  const o = otherActivities
    ? otherActivities.carbonEmissionKg !== null && otherActivities.carbonEmissionKg !== undefined
      ? roundMetric(Number(otherActivities.carbonEmissionKg))
      : roundMetric(oQuantity * oFactor)
    : 0

  return {
    transportation: t,
    energy: e,
    waste: w,
    food: f,
    other: o,
    total: roundMetric(t + e + w + f + o),
    unit: 'kg CO2e',
    method: 'activity_factors',
  }
}
