import { Icon } from './Icon.jsx'

export function InputField({
  id,
  label,
  icon,
  error,
  labelAction,
  trailingAction,
  className = '',
  ...inputProps
}) {
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-[11.5px] font-semibold tracking-[0.01em] text-[var(--eco-ink-700)]"
        >
          {label}
        </label>
        {labelAction}
      </div>

      <div
        className={`group flex h-[48px] items-center gap-2.5 rounded-[10px] border bg-white px-3.5 transition-colors duration-150 ${
          error
            ? 'border-[#d98c82] text-[#a9584f] focus-within:border-[#c3685d] focus-within:shadow-[0_0_0_3.5px_rgba(195,104,93,0.14)]'
            : 'border-[var(--eco-border)] text-[#96a08f] hover:border-[var(--eco-border-strong)] focus-within:border-[var(--eco-sage-400)] focus-within:text-[var(--eco-forest-700)] focus-within:shadow-[0_0_0_3.5px_rgba(120,150,103,0.15)]'
        }`}
      >
        {icon && <Icon name={icon} size={18} className="shrink-0" />}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          className="w-full min-w-0 border-0 bg-transparent text-[13px] text-[var(--eco-ink-900)] outline-none placeholder:text-[#b3b8b0]"
          {...inputProps}
        />
        {trailingAction}
      </div>

      {error && (
        <p id={errorId} className="text-[11px] font-medium text-[var(--eco-error-text)]">
          {error}
        </p>
      )}
    </div>
  )
}
