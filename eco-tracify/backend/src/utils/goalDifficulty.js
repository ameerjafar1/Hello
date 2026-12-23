/**
 * Hardcoded sustainability goal difficulty thresholds (kg CO2e).
 * Lower carbon budgets are harder; higher budgets are easier.
 */
const THRESHOLDS = {
  weekly: {
    transportation: { hardMax: 5, mediumMax: 20 },
    energy: { hardMax: 5, mediumMax: 20 },
    waste: { hardMax: 2, mediumMax: 5 },
    food: { hardMax: 5, mediumMax: 15 },
    other: { hardMax: 10, mediumMax: 30 },
    general: { hardMax: 10, mediumMax: 30 },
  },
  monthly: {
    transportation: { hardMax: 20, mediumMax: 80 },
    energy: { hardMax: 20, mediumMax: 80 },
    waste: { hardMax: 8, mediumMax: 20 },
    food: { hardMax: 20, mediumMax: 60 },
    other: { hardMax: 40, mediumMax: 120 },
    general: { hardMax: 40, mediumMax: 120 },
  },
}

export function calculateGoalDifficulty(category = 'transportation', timeframe = 'weekly', carbonLimitKg = null) {
  if (carbonLimitKg === null || carbonLimitKg === undefined || !Number.isFinite(Number(carbonLimitKg))) {
    return 'medium'
  }

  const limit = Number(carbonLimitKg)
  const tfRules = THRESHOLDS[timeframe] || THRESHOLDS.weekly
  const rule = tfRules[category] || tfRules.general

  if (limit <= rule.hardMax) return 'hard'
  if (limit <= rule.mediumMax) return 'medium'
  return 'easy'
}
