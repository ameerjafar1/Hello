import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import {
  createCarbonFootprint,
  deleteCarbonFootprint,
  getCarbonSummary,
  listCarbonFootprints,
  updateCarbonFootprint,
} from '../../services/ecotrackifyService.js'
import { AlertBanner } from '../../components/ui/AlertBanner.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import {
  CATEGORY_TABS,
  ENERGY_FACTORS,
  ENERGY_OPTIONS,
  ENERGY_PRESETS,
  OTHER_PRESETS,
  OTHER_TYPE_OPTIONS,
  TRANSPORT_OPTIONS,
  TRANSPORT_PRESETS,
  WASTE_METHOD_OPTIONS,
  WASTE_PRESETS,
  WASTE_TYPE_OPTIONS,
  getImpactEquivalent,
  getOptionLabel,
} from './carbonConfig.js'

const INITIAL_FORM = {
  transportMode: 'car',
  transportDistance: '',
  energySource: 'electricity',
  energyQuantity: '',
  energyUnit: 'kWh',
  wasteType: 'general',
  wasteQuantity: '',
  wasteMethod: 'recycle',
  otherType: 'foodMeal',
  otherLabel: '',
  otherQuantity: '1',
  otherEmissionKg: '',
  notes: '',
}

export function CarbonPage() {
  const { token } = useAuth()
  const [activeCategory, setActiveCategory] = useState('transportation')
  const [records, setRecords] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 })
  const [summary, setSummary] = useState(null)
  const [form, setForm] = useState(INITIAL_FORM)
  const [editingId, setEditingId] = useState(null)
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const loadData = useCallback(
    async (page = 1) => {
      if (!token) return
      const [listRes, summaryRes] = await Promise.all([
        listCarbonFootprints(token, { page, limit: 8 }),
        getCarbonSummary(token),
      ])
      setRecords(listRes.records || [])
      setPagination(listRes.pagination || { page: 1, totalPages: 1 })
      setSummary(summaryRes)
    },
    [token]
  )

  useEffect(() => {
    let active = true
    async function init() {
      if (!token) return
      try {
        const [listRes, summaryRes] = await Promise.all([
          listCarbonFootprints(token, { page: 1, limit: 8 }),
          getCarbonSummary(token),
        ])
        if (active) {
          setRecords(listRes.records || [])
          setPagination(listRes.pagination || { page: 1, totalPages: 1 })
          setSummary(summaryRes)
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

  function buildCategoryPayload() {
    const payload = { notes: form.notes.trim() }

    if (activeCategory === 'transportation') {
      payload.transportation = {
        mode: form.transportMode,
        distance: Number(form.transportDistance),
        unit: 'km',
      }
    } else if (activeCategory === 'energyConsumption') {
      payload.energyConsumption = {
        source: form.energySource,
        quantity: Number(form.energyQuantity),
        unit: form.energyUnit,
      }
    } else if (activeCategory === 'wasteDisposal') {
      payload.wasteDisposal = {
        type: form.wasteType,
        quantity: Number(form.wasteQuantity),
        unit: 'kg',
        method: form.wasteMethod,
      }
    } else if (activeCategory === 'otherActivities') {
      const opt = OTHER_TYPE_OPTIONS.find((o) => o.value === form.otherType)
      payload.otherActivities = {
        type: form.otherType,
        label: form.otherLabel.trim(),
        quantity: form.otherQuantity !== '' ? Number(form.otherQuantity) : 1,
        unit: opt?.unit || 'unit',
        ...(form.otherEmissionKg !== ''
          ? { carbonEmissionKg: Number(form.otherEmissionKg) }
          : {}),
      }
    }
    return payload
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice(null)
    setSubmitting(true)

    try {
      const payload = buildCategoryPayload()
      const res = editingId
        ? await updateCarbonFootprint(token, editingId, payload)
        : await createCarbonFootprint(token, payload)

      setNotice({ type: 'success', text: res.message })
      setForm(INITIAL_FORM)
      setEditingId(null)
      await loadData(1)
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setSubmitting(false)
    }
  }

  function startEdit(record) {
    setEditingId(record.id)
    if (record.transportation) {
      setActiveCategory('transportation')
    } else if (record.energyConsumption) {
      setActiveCategory('energyConsumption')
    } else if (record.wasteDisposal) {
      setActiveCategory('wasteDisposal')
    } else if (record.otherActivities || record.foodConsumption) {
      setActiveCategory('otherActivities')
    }

    setForm({
      transportMode: record.transportation?.mode || 'car',
      transportDistance: record.transportation ? String(record.transportation.distance ?? '') : '',
      energySource: record.energyConsumption?.source || 'electricity',
      energyQuantity: record.energyConsumption ? String(record.energyConsumption.quantity ?? '') : '',
      energyUnit: record.energyConsumption?.unit || 'kWh',
      wasteType: record.wasteDisposal?.type || 'general',
      wasteQuantity: record.wasteDisposal ? String(record.wasteDisposal.quantity ?? '') : '',
      wasteMethod: record.wasteDisposal?.method || 'recycle',
      otherType: record.otherActivities?.type || 'foodMeal',
      otherLabel: record.otherActivities?.label || '',
      otherQuantity: record.otherActivities
        ? String(record.otherActivities.quantity ?? '1')
        : record.foodConsumption
          ? String(record.foodConsumption.quantity ?? '1')
          : '1',
      otherEmissionKg:
        record.otherActivities?.carbonEmissionKg != null
          ? String(record.otherActivities.carbonEmissionKg)
          : record.emissions?.other
            ? String(record.emissions.other)
            : '',
      notes: record.notes || '',
    })
    setNotice(null)
  }

  async function handleDelete(id) {
    try {
      await deleteCarbonFootprint(token, id)
      await loadData(pagination.page)
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    }
  }

  const selectedEnergyOption =
    ENERGY_OPTIONS.find((e) => e.value === form.energySource) || ENERGY_OPTIONS[0]
  const availableEnergyUnits = selectedEnergyOption.units

  const tFactor = TRANSPORT_OPTIONS.find((t) => t.value === form.transportMode)?.factor ?? 0.192
  const eFactor = ENERGY_FACTORS[form.energySource]?.[form.energyUnit] ?? 0.475
  const wBase = WASTE_TYPE_OPTIONS.find((w) => w.value === form.wasteType)?.factor ?? 0.7
  const wMult = WASTE_METHOD_OPTIONS.find((m) => m.value === form.wasteMethod)?.multiplier ?? 1.0
  const selectedOtherOpt =
    OTHER_TYPE_OPTIONS.find((o) => o.value === form.otherType) || OTHER_TYPE_OPTIONS[0]

  const { activeEmissions, formulaText } = (() => {
    if (activeCategory === 'transportation') {
      return {
        activeEmissions: (Number(form.transportDistance) || 0) * tFactor,
        formulaText: `${form.transportDistance || 0} km × ${tFactor} kg CO₂e/km`,
      }
    }
    if (activeCategory === 'energyConsumption') {
      return {
        activeEmissions: (Number(form.energyQuantity) || 0) * eFactor,
        formulaText: `${form.energyQuantity || 0} ${form.energyUnit} × ${eFactor} kg CO₂e/${form.energyUnit}`,
      }
    }
    if (activeCategory === 'otherActivities') {
      const qty = Number(form.otherQuantity) || 0
      const hasDirect = form.otherEmissionKg !== ''
      const val = hasDirect ? Number(form.otherEmissionKg) || 0 : qty * selectedOtherOpt.factor
      return {
        activeEmissions: val,
        formulaText: hasDirect
          ? `Direct entry: ${val} kg CO₂e`
          : `${qty} ${selectedOtherOpt.unit} × ${selectedOtherOpt.factor} kg CO₂e/${selectedOtherOpt.unit}`,
      }
    }
    return {
      activeEmissions: (Number(form.wasteQuantity) || 0) * wBase * wMult,
      formulaText: `${form.wasteQuantity || 0} kg × ${wBase} × ${wMult}`,
    }
  })()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="eco-font-display text-[28px] font-semibold tracking-[-0.03em] text-[var(--eco-ink-900)]">
            Carbon Footprint Calculator
          </h1>
          <p className="text-[13px] text-[var(--eco-ink-500)]">
            Pick a single category below to calculate and log only what you used.
          </p>
        </div>

        {summary && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-[14px] border border-[var(--eco-border)] bg-white px-4 py-2 shadow-xs">
              <span className="block text-[9.5px] font-bold tracking-[0.08em] text-[var(--eco-ink-500)] uppercase">
                Total Logs
              </span>
              <span className="eco-font-display text-[18px] font-bold text-[var(--eco-ink-900)]">
                {summary.recordCount}
              </span>
            </div>
            <div className="rounded-[14px] border border-[var(--eco-success-border)] bg-[var(--eco-moss-100)] px-4.5 py-2 shadow-xs">
              <span className="block text-[9.5px] font-bold tracking-[0.08em] text-[var(--eco-forest-700)] uppercase">
                Lifetime Carbon Footprint
              </span>
              <span className="eco-font-display text-[22px] font-extrabold tracking-[-0.02em] text-[var(--eco-forest-900)]">
                {summary.emissions?.total ?? 0}{' '}
                <span className="text-[13px] font-semibold text-[var(--eco-forest-700)]">
                  kg CO₂e
                </span>
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Focused Single-Category Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 h-fit rounded-[20px] border border-[var(--eco-border)] bg-white p-5.5 shadow-[var(--eco-shadow-sm)] space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
              {editingId ? 'Edit activity log' : 'What would you like to log?'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null)
                  setForm(INITIAL_FORM)
                }}
                className="cursor-pointer border-0 bg-transparent text-[11.5px] font-semibold text-[var(--eco-ink-500)] hover:underline"
              >
                Cancel
              </button>
            )}
          </div>

          {/* Category Tabs (Progressive Disclosure) */}
          <div
            role="tablist"
            aria-label="Carbon activity category"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-[12px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-1"
          >
            {CATEGORY_TABS.map((tab) => {
              const selected = activeCategory === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveCategory(tab.id)
                    setNotice(null)
                  }}
                  className={`cursor-pointer rounded-[9px] py-2 px-2 text-center text-[12px] font-semibold transition-colors ${
                    selected
                      ? 'bg-[var(--eco-forest-700)] text-white shadow-xs'
                      : 'text-[var(--eco-ink-700)] hover:bg-white/70'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Active Category Fields ONLY */}
          {activeCategory === 'transportation' && (
            <div className="space-y-3.5 rounded-[14px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)]/55 p-4">
              <div>
                <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                  How did you travel?
                </label>
                <select
                  value={form.transportMode}
                  onChange={(e) => setForm((p) => ({ ...p, transportMode: e.target.value }))}
                  className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                >
                  {TRANSPORT_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label} ({m.factor} kg/km)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                  Distance (km)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  placeholder="Enter distance in km"
                  value={form.transportDistance}
                  onChange={(e) => setForm((p) => ({ ...p, transportDistance: e.target.value }))}
                  className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {TRANSPORT_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, transportDistance: preset.value }))}
                      className="cursor-pointer rounded-full border border-[var(--eco-border)] bg-white px-2.5 py-1 text-[10.5px] font-medium text-[var(--eco-ink-700)] hover:border-[var(--eco-sage-400)]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeCategory === 'energyConsumption' && (
            <div className="space-y-3.5 rounded-[14px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)]/55 p-4">
              <div>
                <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                  Home energy source
                </label>
                <select
                  value={form.energySource}
                  onChange={(e) => {
                    const nextSource = e.target.value
                    const nextOpt = ENERGY_OPTIONS.find((o) => o.value === nextSource)
                    setForm((p) => ({
                      ...p,
                      energySource: nextSource,
                      energyUnit: nextOpt?.units[0] || 'kWh',
                    }))
                  }}
                  className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                >
                  {ENERGY_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                    Amount used
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    placeholder="e.g. 12"
                    value={form.energyQuantity}
                    onChange={(e) => setForm((p) => ({ ...p, energyQuantity: e.target.value }))}
                    className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                    Unit
                  </label>
                  <select
                    value={form.energyUnit}
                    onChange={(e) => setForm((p) => ({ ...p, energyUnit: e.target.value }))}
                    className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-2.5 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                  >
                    {availableEnergyUnits.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {form.energyUnit === 'kWh' && (
                <div className="flex flex-wrap gap-1.5">
                  {ENERGY_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, energyQuantity: preset.value }))}
                      className="cursor-pointer rounded-full border border-[var(--eco-border)] bg-white px-2.5 py-1 text-[10.5px] font-medium text-[var(--eco-ink-700)] hover:border-[var(--eco-sage-400)]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeCategory === 'wasteDisposal' && (
            <div className="space-y-3.5 rounded-[14px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)]/55 p-4">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                    Waste type
                  </label>
                  <select
                    value={form.wasteType}
                    onChange={(e) => setForm((p) => ({ ...p, wasteType: e.target.value }))}
                    className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-2.5 text-[12.5px] outline-none focus:border-[var(--eco-sage-400)]"
                  >
                    {WASTE_TYPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                    Disposal method
                  </label>
                  <select
                    value={form.wasteMethod}
                    onChange={(e) => setForm((p) => ({ ...p, wasteMethod: e.target.value }))}
                    className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-2.5 text-[12.5px] outline-none focus:border-[var(--eco-sage-400)]"
                  >
                    {WASTE_METHOD_OPTIONS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  placeholder="e.g. 2.5"
                  value={form.wasteQuantity}
                  onChange={(e) => setForm((p) => ({ ...p, wasteQuantity: e.target.value }))}
                  className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {WASTE_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, wasteQuantity: preset.value }))}
                      className="cursor-pointer rounded-full border border-[var(--eco-border)] bg-white px-2.5 py-1 text-[10.5px] font-medium text-[var(--eco-ink-700)] hover:border-[var(--eco-sage-400)]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeCategory === 'otherActivities' && (
            <div className="space-y-4 rounded-[14px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-4">
              <div>
                <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                  Activity Type
                </label>
                <select
                  value={form.otherType}
                  onChange={(e) => {
                    const nextType = e.target.value
                    const opt = OTHER_TYPE_OPTIONS.find((o) => o.value === nextType)
                    const qty = Number(form.otherQuantity) || 1
                    const suggested = opt ? String(Math.round(qty * opt.factor * 100) / 100) : ''
                    setForm((p) => ({
                      ...p,
                      otherType: nextType,
                      otherEmissionKg: suggested,
                    }))
                  }}
                  className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                >
                  {OTHER_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.factor} kg CO₂e/{opt.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                  Activity Name (optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="e.g. Lunch meal, Winter jacket, Hotel stay"
                  value={form.otherLabel}
                  onChange={(e) => setForm((p) => ({ ...p, otherLabel: e.target.value }))}
                  className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                    Quantity ({selectedOtherOpt.unit}s)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="e.g. 1"
                    value={form.otherQuantity}
                    onChange={(e) => {
                      const nextQty = e.target.value
                      const suggested =
                        nextQty !== ''
                          ? String(
                              Math.round(Number(nextQty) * selectedOtherOpt.factor * 100) / 100
                            )
                          : ''
                      setForm((p) => ({
                        ...p,
                        otherQuantity: nextQty,
                        otherEmissionKg: suggested,
                      }))
                    }}
                    className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                    Carbon Emission (kg CO₂e)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    placeholder="e.g. 4.5"
                    value={form.otherEmissionKg}
                    onChange={(e) => setForm((p) => ({ ...p, otherEmissionKg: e.target.value }))}
                    className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-white px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {OTHER_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => {
                      const suggested = String(
                        Math.round(Number(preset.value) * selectedOtherOpt.factor * 100) / 100
                      )
                      setForm((p) => ({
                        ...p,
                        otherQuantity: preset.value,
                        otherEmissionKg: suggested,
                      }))
                    }}
                    className="cursor-pointer rounded-full border border-[var(--eco-border)] bg-white px-2.5 py-1 text-[10.5px] font-medium text-[var(--eco-ink-700)] hover:border-[var(--eco-sage-400)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="cf-notes"
              className="block text-[11.5px] font-semibold text-[var(--eco-ink-700)]"
            >
              Notes (optional)
            </label>
            <input
              id="cf-notes"
              type="text"
              maxLength={500}
              placeholder="e.g. Morning office commute"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="h-10 w-full rounded-[9px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-3 text-[12.5px] outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
            />
          </div>

          {notice && <AlertBanner type={notice.type} message={notice.text} />}

          {/* Live Calculated Output + Relatable Equivalent */}
          <div className="rounded-[16px] border border-[var(--eco-success-border)] bg-gradient-to-br from-[#eef6e6] to-[#e4f0d8] p-5 space-y-2.5 shadow-xs">
            <span className="block text-[10.5px] font-bold tracking-[0.1em] text-[var(--eco-forest-700)] uppercase">
              Calculated Carbon Footprint
            </span>
            <div className="flex items-baseline gap-2">
              <span className="eco-font-display text-[36px] font-extrabold leading-none tracking-[-0.03em] text-[var(--eco-forest-900)]">
                {activeEmissions.toFixed(2)}
              </span>
              <span className="eco-font-display text-[16px] font-bold text-[var(--eco-forest-700)]">
                kg CO₂e
              </span>
            </div>
            <p className="text-[11.5px] font-medium text-[var(--eco-ink-700)]">
              Formula: <span className="font-semibold">{formulaText}</span>
            </p>
            <p className="border-t border-[var(--eco-success-border)] pt-2.5 text-[11.5px] font-medium text-[var(--eco-forest-800)]">
              {getImpactEquivalent(activeEmissions)}
            </p>
          </div>

          <Button type="submit" loading={submitting} loadingText="Saving…">
            {editingId
              ? 'Update activity'
              : `Log ${CATEGORY_TABS.find((t) => t.id === activeCategory)?.label || 'Activity'}`}
          </Button>
        </form>

        {/* Records History (Shows only logged categories per card) */}
        <div className="lg:col-span-7 space-y-3.5">
          {records.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[var(--eco-border-strong)] bg-white p-12 text-center text-[13px] text-[var(--eco-ink-500)]">
              No carbon logs yet. Choose <strong>Travel</strong>, <strong>Home Energy</strong>,{' '}
              <strong>Waste</strong>, or <strong>Others</strong> on the left to calculate and save
              your first entry.
            </div>
          ) : (
            records.map((record) => (
              <div
                key={record.id}
                className="rounded-[18px] border border-[var(--eco-border)] bg-white p-5 shadow-[var(--eco-shadow-sm)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap flex-1 items-center gap-5">
                    {record.emissions && (
                      <div className="rounded-[12px] border border-[var(--eco-success-border)] bg-[var(--eco-moss-100)] px-3.5 py-2">
                        <span className="block text-[9.5px] font-bold tracking-[0.08em] text-[var(--eco-forest-700)] uppercase">
                          Emission
                        </span>
                        <span className="eco-font-display text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--eco-forest-900)]">
                          {record.emissions.total}{' '}
                          <span className="text-[12px] font-bold text-[var(--eco-forest-700)]">
                            kg CO₂e
                          </span>
                        </span>
                      </div>
                    )}

                    {record.transportation && (
                      <div>
                        <span className="block text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                          Travel · {getOptionLabel(TRANSPORT_OPTIONS, record.transportation.mode)}
                        </span>
                        <span className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
                          {record.transportation.distance} {record.transportation.unit}
                        </span>
                      </div>
                    )}

                    {record.energyConsumption && (
                      <div>
                        <span className="block text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                          Home · {getOptionLabel(ENERGY_OPTIONS, record.energyConsumption.source)}
                        </span>
                        <span className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
                          {record.energyConsumption.quantity} {record.energyConsumption.unit}
                        </span>
                      </div>
                    )}

                    {record.wasteDisposal && (
                      <div>
                        <span className="block text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                          Waste · {record.wasteDisposal.type} ({record.wasteDisposal.method})
                        </span>
                        <span className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
                          {record.wasteDisposal.quantity} {record.wasteDisposal.unit}
                        </span>
                      </div>
                    )}

                    {record.otherActivities && (
                      <div>
                        <span className="block text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                          Others ·{' '}
                          {record.otherActivities.label ||
                            getOptionLabel(OTHER_TYPE_OPTIONS, record.otherActivities.type)}
                        </span>
                        <span className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
                          {record.otherActivities.quantity} {record.otherActivities.unit}(s)
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(record)}
                      aria-label="Edit record"
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] border border-[var(--eco-border)] bg-white text-[var(--eco-ink-700)] hover:bg-[var(--eco-bg-subtle)]"
                    >
                      <Icon name="edit" size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(record.id)}
                      aria-label="Delete record"
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] border border-[var(--eco-border)] bg-white text-[var(--eco-error-text)] hover:bg-[var(--eco-error-bg)]"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>

                {record.notes && (
                  <p className="mt-3 text-[12.5px] text-[var(--eco-ink-700)]">{record.notes}</p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--eco-border)] pt-2.5 text-[11px] text-[var(--eco-ink-400)]">
                  <span>Logged {new Date(record.createdAt).toLocaleString()}</span>
                </div>
              </div>
            ))
          )}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                disabled={pagination.page <= 1}
                onClick={() => loadData(pagination.page - 1)}
                className="!w-auto !h-9 !px-3.5 !text-[12px]"
              >
                Previous
              </Button>
              <span className="text-[12px] text-[var(--eco-ink-500)]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => loadData(pagination.page + 1)}
                className="!w-auto !h-9 !px-3.5 !text-[12px]"
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
