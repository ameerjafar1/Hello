export function Button({
  children,
  variant = 'primary',
  loading = false,
  loadingText = 'Just a moment…',
  className = '',
  disabled,
  type = 'button',
  ...props
}) {
  const variants = {
    primary:
      'bg-[var(--eco-forest-700)] text-white shadow-[var(--eco-shadow-btn)] hover:bg-[var(--eco-forest-800)] hover:shadow-[var(--eco-shadow-btn-hover)]',
    secondary:
      'border border-[var(--eco-border-strong)] bg-white text-[var(--eco-ink-800)] hover:bg-[var(--eco-bg-subtle)] hover:border-[var(--eco-sage-400)]',
    ghost:
      'bg-transparent text-[var(--eco-forest-700)] hover:bg-[var(--eco-moss-100)]',
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`group inline-flex h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[10px] px-4 text-[13px] font-semibold tracking-[0.01em] transition-colors duration-150 disabled:cursor-wait disabled:opacity-70 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/35 border-t-white"
          />
          <span>{loadingText}</span>
        </>
      ) : (
        children
      )}
    </button>
  )
}
