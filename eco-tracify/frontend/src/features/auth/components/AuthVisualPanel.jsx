import { BrandLogo } from '../../../components/ui/BrandLogo.jsx'
import { Icon } from '../../../components/ui/Icon.jsx'

const SAMPLE_HABITS = [
  { label: 'Bike commute', impact: '-1.8 kg' },
  { label: 'Zero-waste lunch', impact: '-0.9 kg' },
  { label: 'Cold-water wash', impact: '-0.6 kg' },
]

export function AuthVisualPanel() {
  return (
    <section
      aria-label="Ecotrackify platform preview"
      className="relative overflow-hidden bg-[#102418] text-white lg:min-h-screen"
    >
      {/* Layered atmospheric forest mesh */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 15% 18%, rgba(114, 162, 99, 0.28) 0%, transparent 48%), radial-gradient(circle at 85% 78%, rgba(169, 206, 132, 0.18) 0%, transparent 46%), linear-gradient(155deg, #102418 0%, #173322 52%, #0c1b12 100%)',
        }}
      />

      {/* Subtle architectural dot-grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage: 'radial-gradient(rgba(220, 232, 203, 0.55) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-10 flex h-full flex-col justify-between gap-8 px-6 py-7 sm:px-10 sm:py-9 lg:px-12 lg:py-11 xl:px-16">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4">
          <BrandLogo variant="light" />

          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-[#d8e8c3] backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#bbd698]" />
            <span>Carbon-neutral platform</span>
          </div>
        </div>

        {/* Editorial Headline */}
        <div className="max-w-[460px]">
          <span className="inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] text-[#b8d39a] uppercase">
            <span className="h-[1px] w-5 bg-[#8ab06f]" aria-hidden="true" />
            Mindful impact studio
          </span>

          <h1 className="eco-font-display mt-3.5 text-[32px] sm:text-[42px] xl:text-[48px] font-semibold leading-[1.08] tracking-[-0.04em]">
            Turn everyday habits into{' '}
            <em className="eco-font-serif-italic text-[#c9e1a9]">measurable</em>{' '}
            change.
          </h1>

          <p className="mt-3 max-w-[380px] text-[13.5px] leading-[1.65] text-white/72">
            Log small daily choices, watch your carbon footprint shrink, and build streaks that
            actually stick.
          </p>
        </div>

        {/* Interactive Bento Preview */}
        <div className="hidden sm:grid grid-cols-12 gap-3.5 max-w-[500px]">
          {/* Card 1: Weekly Footprint Sparkline */}
          <div className="col-span-12 rounded-[18px] border border-white/14 bg-white/[0.07] p-4.5 backdrop-blur-xl shadow-[0_20px_44px_rgba(0,0,0,0.22)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-semibold tracking-[0.12em] text-[#bfd8a3] uppercase">
                  Weekly footprint
                </span>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="eco-font-display text-[26px] font-bold tracking-[-0.03em] text-white">
                    14.2 kg
                  </span>
                  <span className="rounded-full bg-[#b7dc8c]/20 px-2 py-0.5 text-[10.5px] font-semibold text-[#cbe9a6]">
                    ↓ 18.4% vs last week
                  </span>
                </div>
              </div>
              <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-white/10 text-[#cde4af]">
                <Icon name="globe" size={16} />
              </span>
            </div>

            {/* Animated SVG Sparkline */}
            <div className="mt-3.5">
              <svg viewBox="0 0 260 54" className="h-[52px] w-full overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="ecoSparkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#bce08e" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#bce08e" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M4 14 C 38 14, 52 26, 86 24 C 118 22, 134 36, 168 32 C 198 28, 224 44, 254 42 L 254 54 L 4 54 Z"
                  fill="url(#ecoSparkFill)"
                />
                <path
                  d="M4 14 C 38 14, 52 26, 86 24 C 118 22, 134 36, 168 32 C 198 28, 224 44, 254 42"
                  fill="none"
                  stroke="#c5e49d"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="254" cy="42" r="4" fill="#dff3c1" />
                <circle cx="254" cy="42" r="8" fill="#c5e49d" opacity="0.24" />
              </svg>
            </div>
          </div>

          {/* Card 2: Daily Eco Habits */}
          <div className="col-span-7 rounded-[18px] border border-white/14 bg-white/[0.06] p-4 backdrop-blur-xl">
            <span className="block text-[10px] font-semibold tracking-[0.12em] text-[#bfd8a3] uppercase">
              Today’s wins
            </span>
            <ul className="mt-3 space-y-2">
              {SAMPLE_HABITS.map((habit) => (
                <li
                  key={habit.label}
                  className="flex items-center justify-between gap-2 rounded-[10px] bg-white/[0.06] px-2.5 py-1.5 text-[11.5px]"
                >
                  <span className="flex items-center gap-2 text-white/90">
                    <span className="grid h-4 w-4 place-items-center rounded-full bg-[#b7dc8c]/25 text-[#d4efb1]">
                      <Icon name="check" size={10} />
                    </span>
                    {habit.label}
                  </span>
                  <span className="font-semibold text-[#c5e49d]">{habit.impact}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Card 3: Streak Ring */}
          <div className="col-span-5 flex flex-col justify-between rounded-[18px] border border-[#c5e49d]/25 bg-[#d9ecc1]/[0.10] p-4 backdrop-blur-xl">
            <span className="text-[10px] font-semibold tracking-[0.12em] text-[#d5e9bc] uppercase">
              Habit streak
            </span>

            <div className="my-2 flex items-center justify-center">
              <div className="relative grid h-20 w-20 place-items-center">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="2.8"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke="#cce8a6"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeDasharray="76 100"
                    pathLength="100"
                  />
                </svg>
                <div className="text-center">
                  <span className="eco-font-display block text-[18px] font-bold leading-none text-white">
                    14d
                  </span>
                  <span className="text-[9px] text-white/70">active</span>
                </div>
              </div>
            </div>

            <p className="text-center text-[11px] text-white/80">Top 10% this month</p>
          </div>
        </div>
      </div>
    </section>
  )
}
