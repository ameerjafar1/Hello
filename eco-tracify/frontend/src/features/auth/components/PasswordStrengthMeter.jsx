import { getPasswordStrength } from '../../../utils/validation.js'

export function PasswordStrengthMeter({ password }) {
  if (!password) return null

  const { score, label, tone } = getPasswordStrength(password)

  const toneColors = {
    weak: 'bg-[#c97a6e]',
    medium: 'bg-[#c79d4e]',
    strong: 'bg-[var(--eco-sage-600)]',
    neutral: 'bg-[var(--eco-border)]',
  }

  const labelColors = {
    weak: 'text-[#a3574c]',
    medium: 'text-[#8e6d2c]',
    strong: 'text-[var(--eco-forest-700)]',
    neutral: 'text-[var(--eco-ink-500)]',
  }

  return (
    <div className="mt-2 space-y-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={`h-1 rounded-full transition-colors duration-200 ${
              segment <= score ? toneColors[tone] : 'bg-[var(--eco-border)]'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[10.5px]">
        <span className={`font-semibold ${labelColors[tone]}`}>{label}</span>
        <span className="text-[var(--eco-ink-500)]">Use 8+ chars with letters & numbers</span>
      </div>
    </div>
  )
}
