import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import {
  createPractice,
  getPracticeRecommendations,
  listPractices,
} from '../../services/ecotrackifyService.js'
import { AlertBanner } from '../../components/ui/AlertBanner.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Icon } from '../../components/ui/Icon.jsx'

const CATEGORY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'transportation', label: 'Travel' },
  { id: 'energy', label: 'Home Energy' },
  { id: 'waste', label: 'Waste' },
  { id: 'other', label: 'Others' },
]

const GENERAL_ECO_PRACTICES = [
  {
    id: 'general-travel-1',
    category: 'transportation',
    categoryLabel: 'Travel',
    title: 'Walk, bike, or use public transit for short trips',
    tip: 'Replace solo car rides under 5 km with walking, cycling, metro, or bus to avoid high cold-start fuel emissions.',
    impact: 'Reduces ~4.5 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'general-travel-2',
    category: 'transportation',
    categoryLabel: 'Travel',
    title: 'Carpool or batch errands into one trip',
    tip: 'Combine grocery, school, and office errands into a single route or share rides with colleagues to cut fuel burn.',
    impact: 'Reduces ~3.2 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'general-travel-3',
    category: 'transportation',
    categoryLabel: 'Travel',
    title: 'Choose trains over short-haul flights',
    tip: 'Rail travel emits up to 80% less CO₂e per kilometer than air travel for regional and inter-city journeys.',
    impact: 'Reduces ~35+ kg CO₂e / trip',
    difficulty: 'Medium',
  },
  {
    id: 'general-energy-1',
    category: 'energy',
    categoryLabel: 'Home Energy',
    title: 'Switch to LED bulbs & unplug idle electronics',
    tip: 'Use LED lighting and turn off power strips overnight to stop phantom standby electricity draw from TVs and chargers.',
    impact: 'Reduces ~2.4 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'general-energy-2',
    category: 'energy',
    categoryLabel: 'Home Energy',
    title: 'Wash clothes in cold water & air-dry',
    tip: 'Cold wash cycles save ~80% of laundry heating energy, and line-drying avoids high-wattage tumble dryer use.',
    impact: 'Reduces ~2.1 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'general-energy-3',
    category: 'energy',
    categoryLabel: 'Home Energy',
    title: 'Optimize AC/heating & switch to clean power',
    tip: 'Adjust your thermostat by 1–2 °C, seal window drafts, and opt for rooftop solar or green utility tariffs where available.',
    impact: 'Reduces ~5.0 kg CO₂e / week',
    difficulty: 'Medium',
  },
  {
    id: 'general-waste-1',
    category: 'waste',
    categoryLabel: 'Waste',
    title: 'Compost food scraps & organic waste',
    tip: 'Separating kitchen scraps for composting prevents methane gas buildup in landfills and creates nutrient-rich soil.',
    impact: 'Reduces ~1.6 kg CO₂e / week',
    difficulty: 'Medium',
  },
  {
    id: 'general-waste-2',
    category: 'waste',
    categoryLabel: 'Waste',
    title: 'Use reusable bags, bottles & containers',
    tip: 'Carry a reusable water bottle, coffee cup, and cloth shopping bag to eliminate single-use plastics.',
    impact: 'Reduces ~1.2 kg CO₂e / week',
    difficulty: 'Easy',
  },
  {
    id: 'general-waste-3',
    category: 'waste',
    categoryLabel: 'Waste',
    title: 'Sort recyclables & recycle e-waste properly',
    tip: 'Clean and separate paper, glass, metal, and take old electronics to certified e-waste recovery drop-offs.',
    impact: 'Reduces ~3.5 kg CO₂e / item',
    difficulty: 'Easy',
  },
  {
    id: 'general-other-1',
    category: 'other',
    categoryLabel: 'Others',
    title: 'Eat more plant-forward meals',
    tip: 'Swapping red meat for plant-based or vegetarian meals 2–3 days a week significantly lowers food-related emissions.',
    impact: 'Reduces ~6.5 kg CO₂e / week',
    difficulty: 'Medium',
  },
  {
    id: 'general-other-2',
    category: 'other',
    categoryLabel: 'Others',
    title: 'Buy secondhand, repair & avoid fast fashion',
    tip: 'Extending the lifespan of clothes, furniture, and gadgets avoids heavy manufacturing and shipping emissions.',
    impact: 'Reduces ~15+ kg CO₂e / item',
    difficulty: 'Easy',
  },
  {
    id: 'general-other-3',
    category: 'other',
    categoryLabel: 'Others',
    title: 'Reduce digital clutter & unnecessary deliveries',
    tip: 'Bundle online orders to cut delivery trips and delete unused cloud backups to lower data-center energy use.',
    impact: 'Reduces ~1.0 kg CO₂e / week',
    difficulty: 'Easy',
  },
]

export function PracticesPage() {
  const { token } = useAuth()
  const [practices, setPractices] = useState([])
  const [personalized, setPersonalized] = useState([])
  const [curated, setCurated] = useState(GENERAL_ECO_PRACTICES)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 })
  const [search, setSearch] = useState('')
  const [tip, setTip] = useState('')
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const loadPractices = useCallback(
    async (page = 1, query = search) => {
      if (!token) return
      const data = await listPractices(token, { search: query, page, limit: 9 })
      setPractices(data.practices || [])
      setPagination(data.pagination || { page: 1, totalPages: 1 })
    },
    [token, search]
  )

  useEffect(() => {
    let active = true
    async function initRecommendations() {
      if (!token) return
      try {
        const data = await getPracticeRecommendations(token)
        if (active) {
          setPersonalized(data.personalized || [])
          if (data.curated && data.curated.length > 0) {
            setCurated(data.curated)
          }
        }
      } catch {
        // Ignore if backend is restarting
      }
    }
    initRecommendations()
    return () => {
      active = false
    }
  }, [token])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPractices(1, search).catch(() => {})
    }, 250)
    return () => clearTimeout(timer)
  }, [search, loadPractices])

  async function handleShare(event) {
    event.preventDefault()
    if (!tip.trim()) return
    setNotice(null)
    setSubmitting(true)
    try {
      const res = await createPractice(token, { tip: tip.trim() })
      setNotice({ type: 'success', text: res.message })
      setTip('')
      await loadPractices(1, search)
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setSubmitting(false)
    }
  }

  const normalizedSearch = search.trim().toLowerCase()
  const filteredCurated = curated.filter((item) => {
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter
    const matchesSearch =
      !normalizedSearch ||
      item.title.toLowerCase().includes(normalizedSearch) ||
      item.tip.toLowerCase().includes(normalizedSearch) ||
      item.categoryLabel.toLowerCase().includes(normalizedSearch)
    return matchesCategory && matchesSearch
  })

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="eco-font-display text-[28px] font-semibold tracking-[-0.03em] text-[var(--eco-ink-900)]">
            Eco-Friendly Practices
          </h1>
          <p className="text-[13px] text-[var(--eco-ink-500)]">
            Personalized recommendations based on your footprint, curated tips, and community ideas.
          </p>
        </div>

        <div className="relative w-full sm:w-[270px]">
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--eco-ink-400)]"
          />
          <input
            type="search"
            placeholder="Search tips &amp; practices…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-full border border-[var(--eco-border)] bg-white pr-4 pl-10 text-[12.5px] outline-none focus:border-[var(--eco-sage-400)]"
          />
        </div>
      </div>

      {/* Personalized Recommendations */}
      {personalized.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--eco-forest-700)] px-3 py-1 text-[10.5px] font-bold tracking-[0.06em] text-white uppercase">
              <Icon name="sparkles" size={12} />
              Recommended for You
            </span>
            <span className="text-[12px] text-[var(--eco-ink-500)]">
              Tailored to your logged carbon footprint
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {personalized.map((rec) => (
              <article
                key={rec.id}
                className="flex flex-col justify-between rounded-[18px] border border-[var(--eco-success-border)] bg-gradient-to-br from-[#f4faec] via-white to-[#edf5e3] p-5 shadow-[var(--eco-shadow-sm)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--eco-moss-100)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--eco-forest-800)] uppercase">
                      {rec.categoryLabel}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--eco-forest-700)]">
                      {rec.impact}
                    </span>
                  </div>
                  <h2 className="eco-font-display mt-2.5 text-[16px] font-bold text-[var(--eco-ink-900)]">
                    {rec.title}
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-[1.55] text-[var(--eco-ink-700)]">
                    {rec.tip}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--eco-success-border)]/70 pt-3 text-[11px] text-[var(--eco-forest-800)]">
                  <span className="font-medium">{rec.reason}</span>
                  <span className="rounded-full border border-[var(--eco-border)] bg-white px-2.5 py-0.5 font-semibold text-[var(--eco-ink-700)]">
                    {rec.difficulty}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* General Eco-Friendly Practices (What to Do to Reduce Carbon Emissions) */}
      {curated.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="eco-font-display text-[18px] font-bold text-[var(--eco-ink-900)]">
                General Eco-Friendly Practices
              </h2>
              <p className="text-[12px] text-[var(--eco-ink-500)]">
                Everyday actions you can take right now to lower your carbon emissions.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-[var(--eco-forest-700)] text-white'
                      : 'border border-[var(--eco-border)] bg-white text-[var(--eco-ink-700)] hover:bg-[var(--eco-bg-canvas)]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {filteredCurated.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-[var(--eco-border-strong)] bg-white p-8 text-center text-[13px] text-[var(--eco-ink-500)]">
              No curated tips matched your filter.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCurated.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-[18px] border border-[var(--eco-border)] bg-white p-5 shadow-[var(--eco-shadow-sm)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[var(--eco-bg-canvas)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--eco-forest-700)] uppercase">
                        {item.categoryLabel}
                      </span>
                      <span className="text-[10.5px] font-semibold text-[var(--eco-ink-500)]">
                        {item.difficulty}
                      </span>
                    </div>
                    <h3 className="eco-font-display mt-2.5 text-[15px] font-bold text-[var(--eco-ink-900)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-[1.55] text-[var(--eco-ink-700)]">
                      {item.tip}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-[var(--eco-border)] pt-3 text-[11.5px] font-bold text-[var(--eco-forest-700)]">
                    {item.impact}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Community Shared Practices */}
      <section className="space-y-4">
        <h2 className="eco-font-display text-[18px] font-bold text-[var(--eco-ink-900)]">
          Community Shared Tips
        </h2>

        <form
          onSubmit={handleShare}
          className="flex flex-col sm:flex-row gap-3 rounded-[18px] border border-[var(--eco-border)] bg-white p-4 shadow-[var(--eco-shadow-sm)]"
        >
          <input
            type="text"
            minLength={5}
            maxLength={500}
            required
            placeholder="Share a practical eco-friendly tip…"
            value={tip}
            onChange={(e) => setTip(e.target.value)}
            className="h-12 flex-1 rounded-[10px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-4 text-[13px] outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
          />
          <Button type="submit" loading={submitting} className="sm:!w-auto sm:px-6">
            <Icon name="sparkles" size={16} />
            <span>Share tip</span>
          </Button>
        </form>

        {notice && <AlertBanner type={notice.type} message={notice.text} />}

        {practices.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-[var(--eco-border-strong)] bg-white p-12 text-center text-[13px] text-[var(--eco-ink-500)]">
            No community-shared practices yet. Share the first tip above!
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {practices.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-[18px] border border-[var(--eco-border)] bg-white p-5 shadow-[var(--eco-shadow-sm)]"
              >
                <p className="text-[13.5px] leading-[1.6] text-[var(--eco-ink-900)]">{item.tip}</p>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--eco-border)] pt-3 text-[11px] text-[var(--eco-ink-500)]">
                  <span className="font-semibold text-[var(--eco-forest-700)]">
                    @{item.author?.displayName || 'member'}
                  </span>
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
              </article>
            ))}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              disabled={pagination.page <= 1}
              onClick={() => loadPractices(pagination.page - 1)}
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
              onClick={() => loadPractices(pagination.page + 1)}
              className="!w-auto !h-9 !px-3.5 !text-[12px]"
            >
              Next
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
