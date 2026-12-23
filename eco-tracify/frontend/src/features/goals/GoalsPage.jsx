import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import {
  createGoals,
  deleteGoal,
  listGoals,
  updateGoalsBatch,
} from '../../services/ecotrackifyService.js'
import { AlertBanner } from '../../components/ui/AlertBanner.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import {
  GOAL_CATEGORY_OPTIONS,
  SUGGESTED_GOALS,
  TIMEFRAME_OPTIONS,
  getCategoryLabel,
  getDifficultyBadgeClass,
  getGoalDifficulty,
  getTimeframeLabel,
} from './goalCatalog.js'

export function GoalsPage() {
  const { token } = useAuth()
  const [goals, setGoals] = useState([])

  // Segregated Carbon-Budget Goal Builder State
  const [category, setCategory] = useState('transportation')
  const [timeframe, setTimeframe] = useState('weekly')
  const [carbonLimit, setCarbonLimit] = useState('20')
  const [customTitle, setCustomTitle] = useState('')

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [timeframeFilter, setTimeframeFilter] = useState('all')

  // Inline Edit (only allowed for active/uncompleted goals)
  const [editingId, setEditingId] = useState(null)
  const [editingText, setEditingText] = useState('')
  const [editingLimit, setEditingLimit] = useState('')

  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [addingSuggestion, setAddingSuggestion] = useState('')

  const loadGoals = useCallback(async () => {
    if (!token) return
    const goalsData = await listGoals(token)
    setGoals(goalsData.sustainabilityGoals || [])
  }, [token])

  useEffect(() => {
    let active = true
    async function init() {
      if (!token) return
      try {
        const goalsData = await listGoals(token)
        if (active) {
          setGoals(goalsData.sustainabilityGoals || [])
        }
      } catch {
        // Ignore initial load error
      }
    }
    init()
    return () => {
      active = false
    }
  }, [token])

  const defaultStatement = `Keep ${getCategoryLabel(category)} under ${carbonLimit || 0} kg CO₂e ${
    timeframe === 'monthly' ? 'this month' : 'this week'
  }`

  async function handleCreate(event) {
    event.preventDefault()
    const goalText = (customTitle.trim() || defaultStatement).trim()
    if (!goalText) return

    setNotice(null)
    setSubmitting(true)
    try {
      const payload = {
        goal: goalText,
        category,
        timeframe,
        carbonLimitKg: carbonLimit !== '' ? Number(carbonLimit) : 20,
      }
      const res = await createGoals(token, [payload])
      setNotice({ type: 'success', text: res.message })
      setCustomTitle('')
      await loadGoals()
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAddSuggested(item) {
    setNotice(null)
    setAddingSuggestion(item.goal)
    try {
      const res = await createGoals(token, [
        {
          goal: item.goal,
          category: item.category,
          timeframe: item.timeframe,
          carbonLimitKg: item.carbonLimitKg,
        },
      ])
      setNotice({ type: 'success', text: res.message })
      await loadGoals()
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setAddingSuggestion('')
    }
  }

  async function handleSaveEdit(id) {
    if (!editingText.trim()) return
    setNotice(null)
    try {
      const update = { id, goal: editingText.trim() }
      if (editingLimit !== '') {
        update.carbonLimitKg = Number(editingLimit)
      }
      await updateGoalsBatch(token, [update])
      setEditingId(null)
      setEditingText('')
      setEditingLimit('')
      await loadGoals()
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    }
  }

  async function handleDelete(id) {
    setNotice(null)
    try {
      await deleteGoal(token, id)
      setGoals((prev) => prev.filter((g) => g.id !== id))
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    }
  }

  const totalCount = goals.length
  const completedCount = goals.filter((g) => g.completed).length
  const avgConsumed =
    totalCount > 0
      ? Math.round(goals.reduce((sum, g) => sum + (g.consumedPercent || 0), 0) / totalCount)
      : 0

  const activeTimeframeObj =
    TIMEFRAME_OPTIONS.find((t) => t.id === timeframe) || TIMEFRAME_OPTIONS[0]

  const builderDifficulty = getGoalDifficulty(category, timeframe, carbonLimit)

  const normalizedExisting = new Set(goals.map((g) => g.goal.trim().toLowerCase()))

  const filteredGoals = goals.filter((g) => {
    const catMatch = categoryFilter === 'all' || (g.category || 'general') === categoryFilter
    const tfMatch = timeframeFilter === 'all' || (g.timeframe || 'weekly') === timeframeFilter
    return catMatch && tfMatch
  })

  const filteredSuggestions = SUGGESTED_GOALS.filter((item) =>
    categoryFilter === 'all' ? true : item.category === categoryFilter
  )

  return (
    <div className="space-y-7">
      {/* Header + Summary Strip */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="eco-font-display text-[28px] font-semibold tracking-[-0.03em] text-[var(--eco-ink-900)]">
            Sustainability Goals
          </h1>
          <p className="text-[13px] text-[var(--eco-ink-500)]">
            Consumed % updates automatically from your daily Carbon logs. Completed periods lock
            automatically at their end date.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-[14px] border border-[var(--eco-border)] bg-white px-4 py-2 shadow-xs">
            <span className="block text-[9.5px] font-bold tracking-[0.08em] text-[var(--eco-ink-500)] uppercase">
              Active / Completed
            </span>
            <span className="eco-font-display text-[18px] font-bold text-[var(--eco-ink-900)]">
              {totalCount - completedCount} / {completedCount}
            </span>
          </div>
          <div className="rounded-[14px] border border-[var(--eco-success-border)] bg-[var(--eco-moss-100)] px-4 py-2 shadow-xs">
            <span className="block text-[9.5px] font-bold tracking-[0.08em] text-[var(--eco-forest-700)] uppercase">
              Avg Budget Used
            </span>
            <span className="eco-font-display text-[18px] font-bold text-[var(--eco-forest-900)]">
              {avgConsumed}%
            </span>
          </div>
        </div>
      </div>

      {/* Segregated Weekly / Monthly Carbon-Budget Goal Builder */}
      <form
        onSubmit={handleCreate}
        className="rounded-[20px] border border-[var(--eco-border)] bg-white p-5.5 shadow-[var(--eco-shadow-sm)] space-y-4.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
              Set a Carbon Budget Goal
            </h2>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${getDifficultyBadgeClass(
                builderDifficulty
              )}`}
            >
              {builderDifficulty}
            </span>
          </div>
          <span className="text-[11.5px] font-medium text-[var(--eco-ink-500)]">
            Consumption % is tracked automatically from your Carbon logs
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* 1. Category Selector */}
          <div className="lg:col-span-5 space-y-1.5">
            <span className="block text-[11px] font-semibold text-[var(--eco-ink-700)]">
              1. Category
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-[12px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-1">
              {GOAL_CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={`cursor-pointer rounded-[9px] py-2 px-2 text-center text-[12px] font-semibold transition-colors ${
                    category === opt.id
                      ? 'bg-[var(--eco-forest-700)] text-white shadow-xs'
                      : 'text-[var(--eco-ink-700)] hover:bg-white/80'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Timeframe Selector */}
          <div className="lg:col-span-3 space-y-1.5">
            <span className="block text-[11px] font-semibold text-[var(--eco-ink-700)]">
              2. Timeframe
            </span>
            <div className="grid grid-cols-2 gap-1.5 rounded-[12px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-1">
              {TIMEFRAME_OPTIONS.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => {
                    setTimeframe(tf.id)
                    setCarbonLimit(String(tf.presets[1]))
                  }}
                  className={`cursor-pointer rounded-[9px] py-2 px-2 text-center text-[12px] font-semibold transition-colors ${
                    timeframe === tf.id
                      ? 'bg-[var(--eco-forest-700)] text-white shadow-xs'
                      : 'text-[var(--eco-ink-700)] hover:bg-white/80'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Carbon Limit (kg CO2e) */}
          <div className="lg:col-span-4 space-y-1.5">
            <label
              htmlFor="goal-carbon-limit"
              className="block text-[11px] font-semibold text-[var(--eco-ink-700)]"
            >
              3. Carbon limit (kg CO₂e)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="goal-carbon-limit"
                type="number"
                min="0"
                step="any"
                required
                value={carbonLimit}
                onChange={(e) => setCarbonLimit(e.target.value)}
                className="h-10.5 w-28 rounded-[10px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-3 text-[13px] font-bold outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
              />
              <div className="flex flex-wrap gap-1.5">
                {activeTimeframeObj.presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCarbonLimit(String(val))}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                      String(val) === carbonLimit
                        ? 'border-[var(--eco-forest-700)] bg-[var(--eco-moss-100)] text-[var(--eco-forest-800)]'
                        : 'border-[var(--eco-border)] bg-white text-[var(--eco-ink-700)]'
                    }`}
                  >
                    {val} kg
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Auto-composed goal preview + optional custom label */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <input
            type="text"
            maxLength={200}
            placeholder={defaultStatement}
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            className="h-11 flex-1 rounded-[10px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-4 text-[13px] outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
          />
          <Button type="submit" loading={submitting} className="sm:!w-auto !h-11 sm:px-6">
            <Icon name="plus" size={16} />
            <span>Set {getTimeframeLabel(timeframe)} Goal</span>
          </Button>
        </div>
      </form>

      {notice && <AlertBanner type={notice.type} message={notice.text} />}

      {/* Segregated Goals Board */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="eco-font-display text-[18px] font-bold text-[var(--eco-ink-900)]">
            Your Segregated Goals
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <div className="flex flex-wrap gap-1 rounded-full border border-[var(--eco-border)] bg-white p-1">
              {[
                { id: 'all', label: 'All' },
                { id: 'transportation', label: 'Transportation' },
                { id: 'energy', label: 'Home Energy' },
                { id: 'waste', label: 'Waste' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                    categoryFilter === tab.id
                      ? 'bg-[var(--eco-forest-700)] text-white'
                      : 'text-[var(--eco-ink-700)] hover:text-[var(--eco-ink-900)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Timeframe Filter */}
            <div className="flex gap-1 rounded-full border border-[var(--eco-border)] bg-white p-1">
              {[
                { id: 'all', label: 'All Periods' },
                { id: 'weekly', label: 'This Week' },
                { id: 'monthly', label: 'This Month' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTimeframeFilter(tab.id)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                    timeframeFilter === tab.id
                      ? 'bg-[var(--eco-forest-700)] text-white'
                      : 'text-[var(--eco-ink-700)] hover:text-[var(--eco-ink-900)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredGoals.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-[var(--eco-border-strong)] bg-white p-10 text-center text-[13px] text-[var(--eco-ink-500)]">
            {totalCount === 0
              ? 'No goals set yet. Use the Carbon Budget builder above to set your weekly or monthly goal.'
              : 'No goals match the selected category/timeframe filter.'}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredGoals.map((item) => {
              const cat = item.category || 'general'
              const tf = item.timeframe || 'weekly'
              const consumedPct = item.consumedPercent ?? 0
              const usedKg = item.usedKg ?? 0
              const limitKg = item.carbonLimitKg ?? null
              const isOverBudget = limitKg !== null && usedKg > limitKg
              const barWidth = Math.min(100, consumedPct)

              return (
                <div
                  key={item.id}
                  className={`rounded-[18px] border p-5 shadow-[var(--eco-shadow-sm)] ${
                    item.completed
                      ? 'border-[var(--eco-success-border)] bg-[var(--eco-moss-100)]/65'
                      : 'border-[var(--eco-border)] bg-white'
                  }`}
                >
                  {/* Segregated Category + Timeframe Badges */}
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[var(--eco-moss-100)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--eco-forest-800)]">
                        {getCategoryLabel(cat)}
                      </span>
                      <span className="rounded-full border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--eco-ink-700)]">
                        {getTimeframeLabel(tf)}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${getDifficultyBadgeClass(
                          item.difficulty || getGoalDifficulty(cat, tf, limitKg)
                        )}`}
                      >
                        {item.difficulty || getGoalDifficulty(cat, tf, limitKg)}
                      </span>
                      {item.completed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--eco-forest-700)] px-2.5 py-0.5 text-[10px] font-bold text-white">
                          <Icon name="shield" size={10} />
                          Period Completed · Locked
                        </span>
                      )}
                    </div>

                    {/* Only active (uncompleted) goals can be edited or deleted */}
                    {!item.completed && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Edit goal"
                          onClick={() => {
                            setEditingId(item.id)
                            setEditingText(item.goal)
                            setEditingLimit(
                              limitKg !== null && limitKg !== undefined ? String(limitKg) : ''
                            )
                          }}
                          className="grid h-7.5 w-7.5 cursor-pointer place-items-center rounded-[8px] text-[var(--eco-ink-500)] hover:bg-black/5"
                        >
                          <Icon name="edit" size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete goal"
                          onClick={() => handleDelete(item.id)}
                          className="grid h-7.5 w-7.5 cursor-pointer place-items-center rounded-[8px] text-[var(--eco-error-text)] hover:bg-[var(--eco-error-bg)]"
                        >
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {editingId === item.id && !item.completed ? (
                    <div className="space-y-2 rounded-[10px] bg-[var(--eco-bg-canvas)] p-3">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="h-9 w-full rounded-[8px] border border-[var(--eco-sage-400)] bg-white px-3 text-[13px] outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          placeholder="Limit (kg)"
                          value={editingLimit}
                          onChange={(e) => setEditingLimit(e.target.value)}
                          className="h-9 w-28 rounded-[8px] border border-[var(--eco-sage-400)] bg-white px-3 text-[12.5px] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(item.id)}
                          className="h-9 cursor-pointer rounded-[8px] bg-[var(--eco-forest-700)] px-3.5 text-[12px] font-semibold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="h-9 cursor-pointer rounded-[8px] border border-[var(--eco-border)] bg-white px-3 text-[12px] font-semibold text-[var(--eco-ink-700)]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <h3 className="eco-font-display text-[15.5px] font-bold text-[var(--eco-ink-900)]">
                      {item.goal}
                    </h3>
                  )}

                  {/* Automatic Consumed Percentage Display */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[var(--eco-ink-700)]">
                        Consumed:{' '}
                        <strong className="text-[var(--eco-ink-900)]">{usedKg} kg</strong>
                        {limitKg !== null ? ` / ${limitKg} kg CO₂e` : ' CO₂e'}
                      </span>
                      <span
                        className={`eco-font-display text-[18px] font-extrabold ${
                          isOverBudget
                            ? 'text-[var(--eco-error-text)]'
                            : consumedPct >= 80
                              ? 'text-[#9a6b2f]'
                              : 'text-[var(--eco-forest-700)]'
                        }`}
                      >
                        {consumedPct}%
                      </span>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--eco-border)]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isOverBudget
                            ? 'bg-[#c3685d]'
                            : consumedPct >= 80
                              ? 'bg-[#c79d4e]'
                              : 'bg-[var(--eco-forest-700)]'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10.5px] text-[var(--eco-ink-500)]">
                      <span>
                        {new Date(item.startDate || item.createdAt).toLocaleDateString()} →{' '}
                        {item.endDate ? new Date(item.endDate).toLocaleDateString() : 'Active'}
                      </span>
                      <span
                        className={`font-semibold ${
                          isOverBudget ? 'text-[var(--eco-error-text)]' : 'text-[var(--eco-forest-700)]'
                        }`}
                      >
                        {isOverBudget ? 'Over budget' : 'Within budget'}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Quick-Add Suggested Weekly & Monthly Templates */}
      <section className="rounded-[20px] border border-[var(--eco-border)] bg-white p-6 shadow-[var(--eco-shadow-sm)] space-y-4">
        <div>
          <h2 className="eco-font-display text-[17px] font-bold text-[var(--eco-ink-900)]">
            Suggested Weekly &amp; Monthly Templates
          </h2>
          <p className="text-[12px] text-[var(--eco-ink-500)]">
            Pre-configured carbon budgets across Transportation, Home Energy, and Waste
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSuggestions.map((item) => {
            const alreadyAdded = normalizedExisting.has(item.goal.toLowerCase())
            const isAdding = addingSuggestion === item.goal
            return (
              <div
                key={item.goal}
                className="flex flex-col justify-between rounded-[14px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)]/70 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase">
                    <span className="text-[var(--eco-forest-700)]">
                      {getCategoryLabel(item.category)} · {getTimeframeLabel(item.timeframe)}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 ${getDifficultyBadgeClass(
                        getGoalDifficulty(item.category, item.timeframe, item.carbonLimitKg)
                      )}`}
                    >
                      {getGoalDifficulty(item.category, item.timeframe, item.carbonLimitKg)}
                    </span>
                  </div>
                  <h3 className="mt-2 eco-font-display text-[13.5px] font-bold leading-snug text-[var(--eco-ink-900)]">
                    {item.goal}
                  </h3>
                  <p className="mt-2 text-[11.5px] font-semibold text-[var(--eco-forest-700)]">
                    {item.impact}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={alreadyAdded || isAdding}
                  onClick={() => handleAddSuggested(item)}
                  className={`mt-3.5 inline-flex h-8.5 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[8px] text-[11.5px] font-semibold transition-colors ${
                    alreadyAdded
                      ? 'cursor-default border border-[var(--eco-success-border)] bg-[var(--eco-moss-100)] text-[var(--eco-forest-700)]'
                      : 'bg-[var(--eco-forest-700)] text-white hover:bg-[var(--eco-forest-800)] disabled:opacity-60'
                  }`}
                >
                  <Icon name={alreadyAdded ? 'check' : 'plus'} size={13} />
                  <span>
                    {alreadyAdded ? 'Added' : isAdding ? 'Adding…' : 'Add template'}
                  </span>
                </button>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
