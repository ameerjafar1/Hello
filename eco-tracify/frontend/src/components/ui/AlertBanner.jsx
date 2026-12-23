import { Icon } from './Icon.jsx'

export function AlertBanner({ type = 'info', message, className = '' }) {
  if (!message) return null

  const isError = type === 'error'
  const isSuccess = type === 'success'

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-[8px] border px-3 py-2.5 text-[12px] leading-relaxed ${
        isError
          ? 'border-[var(--eco-error-border)] bg-[var(--eco-error-bg)] text-[var(--eco-error-text)]'
          : isSuccess
            ? 'border-[var(--eco-success-border)] bg-[var(--eco-success-bg)] text-[var(--eco-success-text)]'
            : 'border-[var(--eco-border)] bg-[var(--eco-bg-subtle)] text-[var(--eco-ink-700)]'
      } ${className}`}
    >
      <span
        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
          isError
            ? 'bg-[#944a42]/10'
            : isSuccess
              ? 'bg-[#3e6241]/10'
              : 'bg-[var(--eco-ink-500)]/10'
        }`}
      >
        <Icon name={isSuccess ? 'check' : isError ? 'alert' : 'leaf'} size={13} />
      </span>
      <span>{message}</span>
    </div>
  )
}
