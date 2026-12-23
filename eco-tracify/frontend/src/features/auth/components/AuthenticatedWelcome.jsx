import { useState } from 'react'
import { useAuth } from '../../../hooks/useAuth.js'
import { Button } from '../../../components/ui/Button.jsx'
import { Icon } from '../../../components/ui/Icon.jsx'

export function AuthenticatedWelcome() {
  const { user, logout } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  const displayName = user?.name?.trim() || user?.email?.split('@')[0] || 'Eco Explorer'

  async function handleLogout() {
    setSigningOut(true)
    try {
      await logout()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="w-full max-w-[410px] space-y-6">
      <div className="space-y-2.5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--eco-success-border)] bg-[var(--eco-success-bg)] px-3 py-1 text-[10px] font-bold tracking-[0.12em] text-[var(--eco-success-text)] uppercase">
          <Icon name="shield" size={13} />
          <span>Authenticated session</span>
        </div>

        <h2 className="eco-font-display pt-1 text-[34px] sm:text-[38px] font-medium leading-[1.15] tracking-[-0.04em] text-[var(--eco-ink-800)]">
          Welcome,{' '}
          <em className="eco-font-serif-italic text-[#668054]">{displayName}.</em>
        </h2>

        <p className="text-[13px] leading-[1.65] text-[var(--eco-ink-500)]">
          Your Ecotrackify account is verified and ready. Next up: your daily habit &amp; carbon
          impact dashboard.
        </p>
      </div>

      <div className="rounded-[12px] border border-[var(--eco-border)] bg-white p-5 shadow-[var(--eco-shadow-sm)] space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-[var(--eco-moss-100)] text-[var(--eco-forest-700)]">
            <Icon name="leaf" size={20} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-[var(--eco-ink-900)]">
              {displayName}
            </p>
            <p className="truncate text-[12px] text-[var(--eco-ink-500)]">{user?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-[var(--eco-border)] pt-4">
          <div className="rounded-[8px] bg-[var(--eco-bg-subtle)] p-3">
            <span className="block text-[10px] font-semibold tracking-[0.06em] text-[var(--eco-ink-500)] uppercase">
              Current streak
            </span>
            <span className="mt-1 block eco-font-display text-[20px] font-bold text-[var(--eco-ink-900)]">
              {user?.streakDays ?? 0} days
            </span>
          </div>
          <div className="rounded-[8px] bg-[var(--eco-bg-subtle)] p-3">
            <span className="block text-[10px] font-semibold tracking-[0.06em] text-[var(--eco-ink-500)] uppercase">
              CO₂ saved
            </span>
            <span className="mt-1 block eco-font-display text-[20px] font-bold text-[var(--eco-ink-900)]">
              {user?.totalCo2SavedKg ?? 0} kg
            </span>
          </div>
        </div>
      </div>

      <Button
        variant="secondary"
        loading={signingOut}
        loadingText="Signing out…"
        onClick={handleLogout}
      >
        <Icon name="logOut" size={16} />
        <span>Sign out</span>
      </Button>
    </div>
  )
}
