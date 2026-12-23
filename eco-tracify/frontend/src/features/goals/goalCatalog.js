export const GOAL_CATEGORY_OPTIONS = [
  { id: 'transportation', label: 'Transportation', unitHint: 'Commute, transit & flights' },
  { id: 'energy', label: 'Home Energy', unitHint: 'Electricity, solar & cooking gas' },
  { id: 'waste', label: 'Waste', unitHint: 'Trash, recycling & compost' },
  { id: 'other', label: 'Others', unitHint: 'Food, shopping, services & custom' },
]

export const TIMEFRAME_OPTIONS = [
  { id: 'weekly', label: 'This Week', presets: [5, 15, 40] },
  { id: 'monthly', label: 'This Month', presets: [20, 60, 150] },
]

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

export function getGoalDifficulty(category = 'transportation', timeframe = 'weekly', limitKg = null) {
  if (limitKg === null || limitKg === undefined || limitKg === '') {
    return 'medium'
  }
  const limit = Number(limitKg)
  if (!Number.isFinite(limit)) return 'medium'

  const tfRules = THRESHOLDS[timeframe] || THRESHOLDS.weekly
  const rule = tfRules[category] || tfRules.general

  if (limit <= rule.hardMax) return 'hard'
  if (limit <= rule.mediumMax) return 'medium'
  return 'easy'
}

export function getDifficultyBadgeClass(difficulty) {
  if (difficulty === 'hard') {
    return 'border-[#f3cbc5] bg-[#fff1ef] text-[#944a42]'
  }
  if (difficulty === 'easy') {
    return 'border-[#cde0c4] bg-[#edf4e9] text-[#3e6241]'
  }
  return 'border-[#ebd8b0] bg-[#fdf6e7] text-[#8a611c]'
}

export const SUGGESTED_GOALS = [
  {
    category: 'transportation',
    timeframe: 'weekly',
    carbonLimitKg: 5,
    goal: 'Keep Transportation under 5 kg CO₂e this week (bike or walk)',
    impact: '-8.0 kg CO₂e / week',
  },
  {
    category: 'transportation',
    timeframe: 'weekly',
    carbonLimitKg: 15,
    goal: 'Keep Transportation under 15 kg CO₂e this week (metro 3 days)',
    impact: '-4.2 kg CO₂e / week',
  },
  {
    category: 'energy',
    timeframe: 'weekly',
    carbonLimitKg: 20,
    goal: 'Keep Home Energy under 20 kg CO₂e this week (cold-water wash & unplug)',
    impact: '-3.3 kg CO₂e / week',
  },
  {
    category: 'energy',
    timeframe: 'monthly',
    carbonLimitKg: 90,
    goal: 'Keep Home Energy under 90 kg CO₂e this month',
    impact: '-12.5 kg CO₂e / month',
  },
  {
    category: 'waste',
    timeframe: 'weekly',
    carbonLimitKg: 2,
    goal: 'Keep Waste under 2 kg CO₂e this week (zero-waste & compost)',
    impact: '-2.1 kg CO₂e / week',
  },
  {
    category: 'waste',
    timeframe: 'monthly',
    carbonLimitKg: 25,
    goal: 'Keep Waste under 25 kg CO₂e this month with reusable bags',
    impact: '-6.0 kg CO₂e / month',
  },
  {
    category: 'other',
    timeframe: 'weekly',
    carbonLimitKg: 10,
    goal: 'Keep Others (food & shopping) under 10 kg CO₂e this week',
    impact: '-6.5 kg CO₂e / week',
  },
  {
    category: 'other',
    timeframe: 'monthly',
    carbonLimitKg: 40,
    goal: 'Keep Others (lifestyle & meals) under 40 kg CO₂e this month',
    impact: '-15.0 kg CO₂e / month',
  },
]

export function getCategoryLabel(category) {
  if (category === 'transportation') return 'Transportation'
  if (category === 'energy') return 'Home Energy'
  if (category === 'waste') return 'Waste'
  if (category === 'other' || category === 'food') return 'Others'
  return 'General'
}

export function getTimeframeLabel(timeframe) {
  return timeframe === 'monthly' ? 'This Month' : 'This Week'
}
