export function AuthTabs({ mode, onChange }) {
  const isRegister = mode === 'register'

  return (
    <div
      role="tablist"
      aria-label="Account access"
      className="relative mt-6 grid grid-cols-2 rounded-[11px] border border-[var(--eco-border)] bg-[var(--eco-bg-subtle)] p-1"
    >
      {/* Static active pill indicator */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-[8px] bg-white shadow-[0_2px_8px_rgba(21,46,30,0.08)]"
        style={{
          transform: isRegister ? 'translateX(100%)' : 'translateX(0%)',
        }}
      />

      <button
        type="button"
        role="tab"
        aria-selected={!isRegister}
        onClick={() => onChange('login')}
        className={`relative z-10 cursor-pointer rounded-[8px] border-0 bg-transparent py-2.5 text-center text-[12.5px] font-semibold transition-colors duration-200 ${
          !isRegister
            ? 'text-[var(--eco-forest-700)]'
            : 'text-[var(--eco-ink-500)] hover:text-[var(--eco-ink-800)]'
        }`}
      >
        Sign in
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={isRegister}
        onClick={() => onChange('register')}
        className={`relative z-10 cursor-pointer rounded-[8px] border-0 bg-transparent py-2.5 text-center text-[12.5px] font-semibold transition-colors duration-200 ${
          isRegister
            ? 'text-[var(--eco-forest-700)]'
            : 'text-[var(--eco-ink-500)] hover:text-[var(--eco-ink-800)]'
        }`}
      >
        Create account
      </button>
    </div>
  )
}
