import { Icon } from './Icon.jsx'

export function BrandLogo({ variant = 'light', className = '' }) {
  const isLight = variant === 'light'

  return (
    <a
      href="#home"
      aria-label="Ecotrackify home"
      className={`inline-flex items-center gap-2.5 eco-font-display text-[18px] font-bold tracking-[-0.04em] ${
        isLight ? 'text-white' : 'text-[var(--eco-ink-800)]'
      } ${className}`}
    >
      <span
        className={`grid h-[34px] w-[34px] place-items-center rounded-[11px] -rotate-[7deg] transition-transform duration-200 hover:rotate-0 ${
          isLight
            ? 'bg-[rgba(225,238,210,0.95)] text-[#2e5737]'
            : 'bg-[var(--eco-moss-200)] text-[#2e5737]'
        }`}
      >
        <Icon name="leaf" size={19} className="rotate-[7deg]" />
      </span>
      <span>
        eco<span className="font-normal">trackify</span>
      </span>
    </a>
  )
}
