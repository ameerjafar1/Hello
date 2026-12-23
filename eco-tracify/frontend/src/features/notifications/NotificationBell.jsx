import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { listNotifications, markAllNotificationsRead } from '../../services/ecotrackifyService.js'
import { Icon } from '../../components/ui/Icon.jsx'

export function NotificationBell({ refreshKey = 0 }) {
  const { token } = useAuth()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const panelRef = useRef(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!token) return
      try {
        const data = await listNotifications(token, { page: 1, limit: 12 })
        if (active) {
          setNotifications(data.notifications || [])
          setUnreadCount(data.unreadCount || 0)
        }
      } catch {
        // Silent background refresh
      }
    }
    load()
    return () => {
      active = false
    }
  }, [token, refreshKey])

  useEffect(() => {
    function handleClickOutside(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  async function handleReadAll() {
    if (!token || unreadCount === 0) return
    setLoading(true)
    try {
      await markAllNotificationsRead(token)
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      setUnreadCount(0)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-[var(--eco-border)] bg-white text-[var(--eco-ink-700)] transition-all hover:border-[var(--eco-sage-400)] hover:text-[var(--eco-forest-700)]"
      >
        <Icon name="bell" size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-[var(--eco-forest-700)] px-1 text-[10px] font-bold text-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2.5 w-[320px] sm:w-[350px] rounded-[16px] border border-[var(--eco-border)] bg-white p-4 shadow-[var(--eco-shadow-card)]">
          <div className="flex items-center justify-between border-b border-[var(--eco-border)] pb-3">
            <span className="eco-font-display text-[14px] font-bold text-[var(--eco-ink-900)]">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={loading}
                onClick={handleReadAll}
                className="cursor-pointer border-0 bg-transparent p-0 text-[11.5px] font-semibold text-[var(--eco-forest-700)] hover:underline disabled:opacity-50"
              >
                {loading ? 'Marking…' : 'Mark all read'}
              </button>
            )}
          </div>

          <div className="mt-3 max-h-[300px] space-y-2 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-[12px] text-[var(--eco-ink-500)]">
                No notifications yet. Complete a goal or engage in the community!
              </p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start gap-2.5 rounded-[10px] p-2.5 text-[12px] transition-colors ${
                    item.read
                      ? 'bg-[var(--eco-bg-canvas)] text-[var(--eco-ink-700)]'
                      : 'border border-[var(--eco-success-border)] bg-[var(--eco-moss-100)] text-[var(--eco-ink-900)]'
                  }`}
                >
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-[var(--eco-forest-700)] shadow-xs">
                    <Icon
                      name={item.type === 'goal_completed' ? 'target' : 'heart'}
                      size={12}
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug">{item.message}</p>
                    <span className="mt-1 block text-[10px] text-[var(--eco-ink-400)]">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
