import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import {
  getCarbonSummary,
  getProfile,
  getProfileStats,
} from '../../services/ecotrackifyService.js'
import { Icon } from '../../components/ui/Icon.jsx'
import { Button } from '../../components/ui/Button.jsx'

const SAMPLE_DAILY_FOOTPRINT = [
  { day: 'Mon', dateLabel: 'Monday', transportation: 8.2, energy: 5.4, waste: 2.1, other: 4.7 },
  { day: 'Tue', dateLabel: 'Tuesday', transportation: 6.1, energy: 6.8, waste: 1.9, other: 3.3 },
  { day: 'Wed', dateLabel: 'Wednesday', transportation: 4.5, energy: 5.1, waste: 1.6, other: 3.0 },
  { day: 'Thu', dateLabel: 'Thursday', transportation: 10.4, energy: 6.2, waste: 2.8, other: 6.7 },
  { day: 'Fri', dateLabel: 'Friday', transportation: 7.3, energy: 4.9, waste: 3.4, other: 5.4 },
  { day: 'Sat', dateLabel: 'Saturday', transportation: 3.8, energy: 7.9, waste: 2.5, other: 6.0 },
  { day: 'Sun', dateLabel: 'Sunday', transportation: 5.2, energy: 4.6, waste: 1.8, other: 3.2 },
]

const CURATED_SUSTAINABILITY_TIPS = [
  {
    category: 'Mobility',
    title: 'Batch errands into one trip',
    impact: 'Up to -2.8 kg/week',
    description: 'Combining short cold-start car trips cuts fuel waste and lowers daily transport emissions.',
  },
  {
    category: 'Home Energy',
    title: 'Use cold-water wash cycles',
    impact: 'Up to -1.9 kg/week',
    description: 'Heating water accounts for ~80% of laundry energy. Cold cycles clean effectively with less draw.',
  },
  {
    category: 'Zero Waste',
    title: 'Compost organic kitchen scraps',
    impact: 'Up to -1.4 kg/week',
    description: 'Diverting food waste from landfills prevents methane spikes and enriches local soil.',
  },
]

function getSmartTipForDay(dayData) {
  const { transportation, energy, waste, dateLabel } = dayData
  const total = transportation + energy + waste

  if (transportation >= energy && transportation >= waste && transportation >= 6.5) {
    return {
      category: 'Transportation',
      trigger: `${dateLabel}’s transport usage reached ${transportation.toFixed(1)} kg`,
      tip: 'Swap two short solo car trips for cycling, walking, or public transit.',
      savingKg: (transportation * 0.34).toFixed(1),
      savingPct: '34%',
      newTotal: (total - transportation * 0.34).toFixed(1),
    }
  }

  if (energy >= transportation && energy >= waste && energy >= 5.5) {
    return {
      category: 'Energy Consumption',
      trigger: `${dateLabel}’s energy usage reached ${energy.toFixed(1)} kg`,
      tip: 'Unplug phantom standby loads and shift heavy appliances to off-peak hours.',
      savingKg: (energy * 0.28).toFixed(1),
      savingPct: '28%',
      newTotal: (total - energy * 0.28).toFixed(1),
    }
  }

  if (waste >= 2.6) {
    return {
      category: 'Waste Disposal',
      trigger: `${dateLabel}’s waste footprint hit ${waste.toFixed(1)} kg`,
      tip: 'Switch to reusable containers and compost organic scraps to cut landfill methane.',
      savingKg: (waste * 0.4).toFixed(1),
      savingPct: '40%',
      newTotal: (total - waste * 0.4).toFixed(1),
    }
  }

  return {
    category: 'Balanced Day',
    trigger: `${dateLabel} stayed well-balanced at ${total.toFixed(1)} kg`,
    tip: 'Try one plant-forward meal tomorrow to push your daily footprint even lower.',
    savingKg: '1.6',
    savingPct: '14%',
    newTotal: Math.max(0, total - 1.6).toFixed(1),
  }
}

function buildSmoothPath(points) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`

  let path = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]
    const p1 = points[i + 1]
    const midX = (p0.x + p1.x) / 2
    path += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return path
}

export function OverviewPage({ onNavigate }) {
  const { token, user } = useAuth()
  const [stats, setStats] = useState(null)
  const [summary, setSummary] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedDayIndex, setSelectedDayIndex] = useState(3) // Thursday peak by default
  const [metricView, setMetricView] = useState('total') // 'total' | 'transportation' | 'energy' | 'waste'

  useEffect(() => {
    let active = true
    async function loadOverview() {
      if (!token) return
      try {
        const [statsRes, summaryRes, profileRes] = await Promise.all([
          getProfileStats(token),
          getCarbonSummary(token),
          getProfile(token),
        ])
        if (active) {
          setStats(statsRes)
          setSummary(summaryRes)
          setProfile(profileRes)
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    loadOverview()
    return () => {
      active = false
    }
  }, [token])

  const displayName = user?.name?.trim() || user?.email?.split('@')[0] || 'Explorer'
  const hasLiveRecords = (summary?.recordCount || 0) > 0
  const chartData = SAMPLE_DAILY_FOOTPRINT
  const selectedDay = chartData[selectedDayIndex] || chartData[0]
  const selectedTotal =
    selectedDay.transportation + selectedDay.energy + selectedDay.waste + selectedDay.other

  const smartTip = getSmartTipForDay(selectedDay)

  // Line chart geometry (SVG viewBox 0 0 560 210)
  const svgWidth = 560
  const svgHeight = 210
  const padLeft = 36
  const padRight = 18
  const padTop = 20
  const padBottom = 30
  const plotW = svgWidth - padLeft - padRight
  const plotH = svgHeight - padTop - padBottom

  const getValue = (d) =>
    metricView === 'total'
      ? d.transportation + d.energy + d.waste + d.other
      : d[metricView]

  const values = chartData.map(getValue)
  const maxVal = Math.max(10, Math.ceil(Math.max(...values) / 5) * 5)

  const points = chartData.map((d, idx) => {
    const val = getValue(d)
    const x = padLeft + (idx / (chartData.length - 1)) * plotW
    const y = padTop + plotH - (val / maxVal) * plotH
    return { x, y, val, day: d.day, dateLabel: d.dateLabel }
  })

  const linePath = buildSmoothPath(points)
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${padTop + plotH} Z`
  const selectedPoint = points[selectedDayIndex] || points[0]

  // Category Donut Totals
  const categoryTotals = hasLiveRecords
    ? {
        transportation: summary.totals.transportation,
        energy: summary.totals.energyConsumption,
        waste: summary.totals.wasteDisposal,
      }
    : {
        transportation: chartData.reduce((acc, d) => acc + d.transportation, 0),
        energy: chartData.reduce((acc, d) => acc + d.energy, 0),
        waste: chartData.reduce((acc, d) => acc + d.waste, 0),
      }

  const grandTotal = Math.max(
    0.1,
    categoryTotals.transportation + categoryTotals.energy + categoryTotals.waste
  )
  const tPct = Math.round((categoryTotals.transportation / grandTotal) * 100)
  const ePct = Math.round((categoryTotals.energy / grandTotal) * 100)
  const wPct = Math.max(0, 100 - tPct - ePct)

  return (
    <div className="space-y-7">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-[24px] bg-[#102418] p-6 sm:p-8 text-white shadow-[var(--eco-shadow-card)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 86% 18%, rgba(169, 206, 132, 0.28), transparent 50%), linear-gradient(135deg, #102418 0%, #193825 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] text-[#c3dfa2] uppercase">
              <Icon name="leaf" size={13} />
              Daily sustainability studio
            </span>
            <h1 className="eco-font-display mt-2.5 text-[28px] sm:text-[36px] font-semibold tracking-[-0.04em]">
              Welcome back,{' '}
              <em className="eco-font-serif-italic text-[#cbe0ad]">{displayName}.</em>
            </h1>
            <p className="mt-1.5 max-w-[520px] text-[13.5px] text-white/75">
              Track your daily carbon footprint curve, spot peaks early, and apply targeted
              reduction tips.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-[14px] border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-md">
              <span className="block text-[9.5px] font-bold tracking-[0.12em] text-[#cbe0ad] uppercase">
                {selectedDay.dateLabel}’s footprint
              </span>
              <span className="eco-font-display text-[22px] font-bold text-white">
                {selectedTotal.toFixed(1)} kg
              </span>
            </div>

            <Button
              variant="secondary"
              onClick={() => onNavigate('carbon')}
              className="!w-auto !h-11 !border-[#c5e49d]/30 !bg-[#c5e49d] !text-[#102418] hover:!bg-[#d5efa9]"
            >
              <Icon name="plus" size={15} />
              <span>Log today’s carbon</span>
            </Button>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Goals completed',
            value: loading ? '—' : `${stats?.goalsCompleted ?? 0} / ${stats?.goalsTotal ?? 0}`,
            sub: `${stats?.averageGoalProgress ?? 0}% avg progress`,
            icon: 'target',
          },
          {
            label: 'Carbon records',
            value: loading ? '—' : stats?.carbonRecords ?? 0,
            sub: hasLiveRecords ? 'Live logs synced' : 'Showing 7-day sample',
            icon: 'globe',
          },
          {
            label: 'Practices shared',
            value: loading ? '—' : stats?.practicesShared ?? 0,
            sub: 'Community eco-tips',
            icon: 'sparkles',
          },
          {
            label: 'Community likes',
            value: loading ? '—' : stats?.likesReceived ?? 0,
            sub: `${stats?.postsPublished ?? 0} posts published`,
            icon: 'heart',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-[18px] border border-[var(--eco-border)] bg-white p-5 shadow-[var(--eco-shadow-sm)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-[0.04em] text-[var(--eco-ink-500)] uppercase">
                {card.label}
              </span>
              <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-[var(--eco-moss-100)] text-[var(--eco-forest-700)]">
                <Icon name={card.icon} size={15} />
              </span>
            </div>
            <p className="eco-font-display mt-3 text-[26px] font-bold tracking-[-0.03em] text-[var(--eco-ink-900)]">
              {card.value}
            </p>
            <p className="mt-1 text-[11.5px] text-[var(--eco-ink-500)]">{card.sub}</p>
          </div>
        ))}
      </section>

      {/* Interactive Daily Line Graph + "Tip You Might Notice" */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Smooth Animated Line Chart */}
        <div className="lg:col-span-7 rounded-[20px] border border-[var(--eco-border)] bg-white p-6 shadow-[var(--eco-shadow-sm)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="eco-font-display text-[18px] font-bold text-[var(--eco-ink-900)]">
                  Daily Carbon Footprint
                </h2>
                <span className="rounded-full bg-[var(--eco-moss-100)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--eco-forest-700)]">
                  Sample baseline
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[var(--eco-ink-500)]">
                Click or hover any point on the curve to inspect that day’s usage
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1 rounded-full border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-1">
              {[
                { id: 'total', label: 'Total' },
                { id: 'transportation', label: 'Transport' },
                { id: 'energy', label: 'Energy' },
                { id: 'waste', label: 'Waste' },
                { id: 'other', label: 'Others' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMetricView(tab.id)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    metricView === tab.id
                      ? 'bg-[var(--eco-forest-700)] text-white'
                      : 'text-[var(--eco-ink-700)] hover:text-[var(--eco-ink-900)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive SVG Line Chart */}
          <div className="mt-5">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label="7-day carbon footprint line graph"
            >
              <defs>
                <linearGradient id="ecoLineArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#31553a" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#31553a" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines + Y-axis labels */}
              {[0, 0.5, 1].map((ratio) => {
                const y = padTop + plotH - ratio * plotH
                const labelVal = Math.round(ratio * maxVal)
                return (
                  <g key={ratio}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke="#e4e7df"
                      strokeDasharray={ratio === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-[#8f968a] text-[10px] font-medium"
                    >
                      {labelVal}
                    </text>
                  </g>
                )
              })}

              {/* Vertical Focus Guide Line */}
              <line
                x1={selectedPoint.x}
                y1={padTop}
                x2={selectedPoint.x}
                y2={padTop + plotH}
                stroke="#8ca27d"
                strokeDasharray="3 3"
                strokeWidth="1.2"
              />

              {/* Area Fill */}
              <path d={areaPath} fill="url(#ecoLineArea)" />

              {/* Smooth Curve */}
              <path
                d={linePath}
                fill="none"
                stroke="#2f5539"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Interactive Nodes + X-axis Labels */}
              {points.map((pt, idx) => {
                const isSelected = idx === selectedDayIndex
                return (
                  <g
                    key={pt.day}
                    className="cursor-pointer"
                    onClick={() => setSelectedDayIndex(idx)}
                    onMouseEnter={() => setSelectedDayIndex(idx)}
                  >
                    {/* Invisible larger hit target */}
                    <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />

                    {isSelected && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="10"
                        fill="#7ca46b"
                        opacity="0.25"
                      />
                    )}

                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 6 : 4}
                      fill={isSelected ? '#2f5539' : '#ffffff'}
                      stroke="#2f5539"
                      strokeWidth="2.5"
                    />

                    {/* Value label above selected node */}
                    {isSelected && (
                      <g transform={`translate(${pt.x}, ${pt.y - 14})`}>
                        <rect
                          x="-22"
                          y="-14"
                          width="44"
                          height="18"
                          rx="6"
                          fill="#102418"
                        />
                        <text
                          x="0"
                          y="-2"
                          textAnchor="middle"
                          className="fill-white text-[10px] font-bold"
                        >
                          {pt.val.toFixed(1)} kg
                        </text>
                      </g>
                    )}

                    {/* Day Label */}
                    <text
                      x={pt.x}
                      y={svgHeight - 6}
                      textAnchor="middle"
                      className={`text-[11px] font-semibold ${
                        isSelected ? 'fill-[#2f5539]' : 'fill-[#7c8478]'
                      }`}
                    >
                      {pt.day}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          {/* Selected Day Readout Strip */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-[14px] bg-[var(--eco-bg-canvas)] p-3.5">
            <div>
              <span className="block text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                Transportation
              </span>
              <span className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
                {selectedDay.transportation.toFixed(1)} kg
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                Energy
              </span>
              <span className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
                {selectedDay.energy.toFixed(1)} kg
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                Waste
              </span>
              <span className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
                {selectedDay.waste.toFixed(1)} kg
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                Others
              </span>
              <span className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
                {selectedDay.other.toFixed(1)} kg
              </span>
            </div>
          </div>
        </div>

        {/* "Tip You Might Notice" Smart Insight + Category Donut */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Smart Tip Card */}
          <div className="relative overflow-hidden rounded-[20px] border border-[#c5df9f] bg-gradient-to-br from-[#f3f9eb] via-white to-[#edf4e5] p-6 shadow-[var(--eco-shadow-sm)]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--eco-forest-700)] px-3 py-1 text-[10px] font-bold tracking-[0.08em] text-white uppercase">
                <Icon name="sparkles" size={12} />
                Tip you might notice
              </span>
              <span className="text-[11px] font-bold text-[var(--eco-forest-700)]">
                {smartTip.category}
              </span>
            </div>

            <p className="mt-3.5 text-[12px] font-semibold text-[var(--eco-ink-700)]">
              {smartTip.trigger}
            </p>
            <p className="mt-1.5 eco-font-display text-[16px] font-bold leading-snug text-[var(--eco-ink-900)]">
              {smartTip.tip}
            </p>

            <div className="mt-4 flex items-center justify-between rounded-[12px] border border-[var(--eco-success-border)] bg-white/90 px-4 py-3">
              <div>
                <span className="block text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                  Projected reduction
                </span>
                <span className="eco-font-display text-[18px] font-bold text-[var(--eco-forest-700)]">
                  -{smartTip.savingKg} kg / day ({smartTip.savingPct})
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[10px] text-[var(--eco-ink-500)]">New day total</span>
                <span className="eco-font-display text-[15px] font-bold text-[var(--eco-ink-900)]">
                  {smartTip.newTotal} kg
                </span>
              </div>
            </div>

            <div className="mt-4 flex gap-2.5">
              <Button
                type="button"
                onClick={() => onNavigate('goals')}
                className="!h-9 !text-[12px]"
              >
                Add as a goal
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => onNavigate('practices')}
                className="!h-9 !text-[12px]"
              >
                Explore tips
              </Button>
            </div>
          </div>

          {/* Category Share Donut Card */}
          <div className="rounded-[20px] border border-[var(--eco-border)] bg-white p-5 shadow-[var(--eco-shadow-sm)]">
            <h3 className="eco-font-display text-[15px] font-bold text-[var(--eco-ink-900)]">
              Footprint Mix
            </h3>
            <div className="mt-3 flex items-center gap-5">
              <div className="relative grid h-24 w-24 shrink-0 place-items-center">
                <svg viewBox="0 0 36 36" className="h-24 w-24 -rotate-90" aria-hidden="true">
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#c5df9f" strokeWidth="5" />
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="#6d975e"
                    strokeWidth="5"
                    strokeDasharray={`${tPct + ePct} 100`}
                    pathLength="100"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="#2f5539"
                    strokeWidth="5"
                    strokeDasharray={`${tPct} 100`}
                    pathLength="100"
                  />
                </svg>
                <span className="eco-font-display text-[13px] font-bold text-[var(--eco-ink-900)]">
                  100%
                </span>
              </div>

              <div className="flex-1 space-y-2 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--eco-ink-700)]">
                    <i className="h-2.5 w-2.5 rounded-full bg-[#2f5539]" /> Transportation
                  </span>
                  <span className="font-bold">{tPct}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--eco-ink-700)]">
                    <i className="h-2.5 w-2.5 rounded-full bg-[#6d975e]" /> Energy
                  </span>
                  <span className="font-bold">{ePct}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--eco-ink-700)]">
                    <i className="h-2.5 w-2.5 rounded-full bg-[#c5df9f]" /> Waste
                  </span>
                  <span className="font-bold">{wPct}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Sustainability Tips & Active Goals */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-[20px] border border-[var(--eco-border)] bg-white p-6 shadow-[var(--eco-shadow-sm)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="eco-font-display text-[17px] font-bold text-[var(--eco-ink-900)]">
                High-Impact Sustainability Tips
              </h2>
              <p className="text-[12px] text-[var(--eco-ink-500)]">
                Small adjustments with measurable weekly carbon savings
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('practices')}
              className="cursor-pointer border-0 bg-transparent text-[12px] font-semibold text-[var(--eco-forest-700)] hover:underline"
            >
              All practices →
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {CURATED_SUSTAINABILITY_TIPS.map((item) => (
              <div
                key={item.title}
                className="flex flex-col justify-between rounded-[14px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-4"
              >
                <div>
                  <span className="text-[10px] font-bold tracking-[0.08em] text-[var(--eco-forest-700)] uppercase">
                    {item.category}
                  </span>
                  <h3 className="mt-1.5 eco-font-display text-[13.5px] font-bold text-[var(--eco-ink-900)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--eco-ink-500)]">
                    {item.description}
                  </p>
                </div>
                <span className="mt-3 inline-block rounded-full bg-[var(--eco-moss-200)]/70 px-2.5 py-1 text-[10.5px] font-bold text-[var(--eco-forest-900)] w-fit">
                  {item.impact}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[20px] border border-[var(--eco-border)] bg-white p-6 shadow-[var(--eco-shadow-sm)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="eco-font-display text-[17px] font-bold text-[var(--eco-ink-900)]">
                Active Goals
              </h2>
              <p className="text-[12px] text-[var(--eco-ink-500)]">
                Your latest sustainability milestones
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="cursor-pointer border-0 bg-transparent text-[12px] font-semibold text-[var(--eco-forest-700)] hover:underline"
            >
              Manage →
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {!profile?.sustainabilityGoals?.length ? (
              <div className="rounded-[12px] border border-dashed border-[var(--eco-border-strong)] bg-[var(--eco-bg-canvas)] py-10 text-center">
                <p className="text-[13px] text-[var(--eco-ink-500)]">
                  No goals set yet. Turn a tip into your first goal!
                </p>
              </div>
            ) : (
              profile.sustainabilityGoals.slice(0, 4).map((goal) => (
                <div
                  key={goal.id}
                  className="rounded-[12px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[var(--eco-ink-900)]">
                    <span className="truncate">{goal.goal}</span>
                    <span className="shrink-0 text-[var(--eco-forest-700)]">{goal.progress}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--eco-border)]">
                    <div
                      className="h-full rounded-full bg-[var(--eco-forest-700)] transition-all duration-300"
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
