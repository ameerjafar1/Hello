import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { BrandLogo } from '../ui/BrandLogo.jsx'
import { Icon } from '../ui/Icon.jsx'
import { NotificationBell } from '../../features/notifications/NotificationBell.jsx'
import { ProfileModal } from '../../features/profile/ProfileModal.jsx'

const BASE_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: 'chart' },
  { id: 'carbon', label: 'Carbon', icon: 'globe' },
  { id: 'goals', label: 'Goals', icon: 'target' },
  { id: 'practices', label: 'Practices', icon: 'sparkles' },
  { id: 'community', label: 'Community', icon: 'users' },
]

export function AppShell({ activeTab, onTabChange, notificationRefreshKey, children }) {
  const { user } = useAuth()
  const [profileOpen, setProfileOpen] = useState(false)

  const isSuperAdmin = user?.role === 'super_admin'
  const isOrgAdmin = user?.role === 'org_admin'

  const navItems = isSuperAdmin
    ? [{ id: 'organization', label: 'Admin', icon: 'shield' }]
    : isOrgAdmin
      ? [...BASE_NAV_ITEMS, { id: 'organization', label: 'Organization', icon: 'shield' }]
      : BASE_NAV_ITEMS

  const displayName = user?.name?.trim() || user?.email?.split('@')[0] || 'Member'

  return (
    <div className="eco-mesh-canvas min-h-screen text-[var(--eco-ink-900)]">
      {/* Top Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--eco-border)] bg-white/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
          <BrandLogo variant="dark" />

          {/* Desktop Navigation Pills */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1 rounded-full border border-[var(--eco-border)] bg-white p-1 shadow-xs">
            {navItems.map((item) => {
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-[var(--eco-forest-700)] text-white shadow-xs'
                      : 'text-[var(--eco-ink-700)] hover:bg-[var(--eco-bg-subtle)] hover:text-[var(--eco-ink-900)]'
                  }`}
                >
                  <Icon name={item.icon} size={15} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2.5">
            <NotificationBell refreshKey={notificationRefreshKey} />

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-full border border-[var(--eco-border)] bg-white pr-3.5 pl-1.5 text-[12.5px] font-semibold text-[var(--eco-ink-800)] transition-all hover:border-[var(--eco-sage-400)]"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--eco-moss-200)] text-[11px] font-bold text-[var(--eco-forest-900)] uppercase">
                {displayName.slice(0, 2)}
              </span>
              <span className="hidden sm:inline max-w-[120px] truncate">{displayName}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <nav
          aria-label="Mobile navigation"
          className="flex md:hidden items-center gap-1.5 overflow-x-auto border-t border-[var(--eco-border)] px-4 py-2"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--eco-forest-700)] text-white'
                    : 'bg-white text-[var(--eco-ink-700)] border border-[var(--eco-border)]'
                }`}
              >
                <Icon name={item.icon} size={14} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-[1220px] px-4 py-7 sm:px-8 sm:py-9">{children}</main>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  )
}
