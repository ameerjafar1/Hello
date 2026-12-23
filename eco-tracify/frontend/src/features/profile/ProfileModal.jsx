import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import {
  changeProfilePassword,
  getProfile,
  getProfileStats,
  updateProfile,
} from '../../services/ecotrackifyService.js'
import { validateEmail, validatePassword } from '../../utils/validation.js'
import { AlertBanner } from '../../components/ui/AlertBanner.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { InputField } from '../../components/ui/InputField.jsx'
import { PasswordStrengthMeter } from '../auth/components/PasswordStrengthMeter.jsx'

export function ProfileModal({ open, onClose }) {
  const { token, user, logout } = useAuth()
  const [activeTab, setActiveTab] = useState('profile') // 'profile' | 'password'
  const [email, setEmail] = useState(user?.email || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [stats, setStats] = useState(null)
  const [notice, setNotice] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || !token) return
    let active = true

    Promise.all([getProfile(token), getProfileStats(token)])
      .then(([profileData, statsData]) => {
        if (!active) return
        setEmail(profileData.email)
        setStats(statsData)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [open, token])

  if (!open) return null

  async function handleSaveEmail(event) {
    event.preventDefault()
    setNotice(null)
    const err = validateEmail(email)
    if (err) {
      setNotice({ type: 'error', text: err })
      return
    }
    setSaving(true)
    try {
      const updated = await updateProfile(token, { email: email.trim() })
      setEmail(updated.email)
      setNotice({ type: 'success', text: 'Email address updated.' })
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setSaving(false)
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault()
    setNotice(null)

    if (!currentPassword) {
      setNotice({ type: 'error', text: 'Please enter your previous password.' })
      return
    }
    const pwdErr = validatePassword(newPassword, true)
    if (pwdErr) {
      setNotice({ type: 'error', text: pwdErr })
      return
    }
    if (newPassword !== confirmPassword) {
      setNotice({ type: 'error', text: 'New password and confirmation do not match.' })
      return
    }

    setSaving(true)
    try {
      const res = await changeProfilePassword(token, { currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setNotice({ type: 'success', text: res.message || 'Password updated.' })
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Profile settings"
      className="fixed inset-0 z-50 grid place-items-center bg-[#102418]/45 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-[20px] border border-[var(--eco-border)] bg-white p-6 shadow-[var(--eco-shadow-card)]">
        <div className="flex items-center justify-between border-b border-[var(--eco-border)] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-[var(--eco-moss-100)] text-[var(--eco-forest-700)]">
              <Icon name="user" size={18} />
            </span>
            <div>
              <h2 className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
                Your Profile
              </h2>
              <p className="text-[11.5px] text-[var(--eco-ink-500)]">
                Manage account email, password &amp; lifetime stats
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-[var(--eco-ink-500)] hover:bg-[var(--eco-bg-subtle)]"
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-[12px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('profile')
              setNotice(null)
            }}
            className={`cursor-pointer rounded-[9px] py-1.5 text-[12px] font-semibold transition-colors ${
              activeTab === 'profile'
                ? 'bg-[var(--eco-forest-700)] text-white'
                : 'text-[var(--eco-ink-700)] hover:bg-white/70'
            }`}
          >
            Account Details
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('password')
              setNotice(null)
            }}
            className={`cursor-pointer rounded-[9px] py-1.5 text-[12px] font-semibold transition-colors ${
              activeTab === 'password'
                ? 'bg-[var(--eco-forest-700)] text-white'
                : 'text-[var(--eco-ink-700)] hover:bg-white/70'
            }`}
          >
            Change Password
          </button>
        </div>

        {activeTab === 'profile' ? (
          <>
            {stats && (
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-[10px] bg-[var(--eco-bg-canvas)] p-3 text-center">
                  <span className="eco-font-display block text-[18px] font-bold text-[var(--eco-ink-900)]">
                    {stats.goalsCompleted}/{stats.goalsTotal}
                  </span>
                  <span className="text-[10px] text-[var(--eco-ink-500)]">Goals done</span>
                </div>
                <div className="rounded-[10px] bg-[var(--eco-bg-canvas)] p-3 text-center">
                  <span className="eco-font-display block text-[18px] font-bold text-[var(--eco-ink-900)]">
                    {stats.carbonRecords}
                  </span>
                  <span className="text-[10px] text-[var(--eco-ink-500)]">Carbon logs</span>
                </div>
                <div className="rounded-[10px] bg-[var(--eco-bg-canvas)] p-3 text-center">
                  <span className="eco-font-display block text-[18px] font-bold text-[var(--eco-ink-900)]">
                    {stats.likesReceived}
                  </span>
                  <span className="text-[10px] text-[var(--eco-ink-500)]">Likes received</span>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveEmail} className="mt-5 space-y-4">
              <InputField
                id="profile-email"
                type="email"
                label="Account email"
                icon="mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              {notice && <AlertBanner type={notice.type} message={notice.text} />}

              <div className="flex gap-3 pt-1">
                <Button type="submit" loading={saving} loadingText="Saving…">
                  Save email
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={logout}
                  className="max-w-[130px]"
                >
                  <Icon name="logOut" size={15} />
                  <span>Sign out</span>
                </Button>
              </div>
            </form>
          </>
        ) : (
          <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
            <InputField
              id="profile-current-password"
              type="password"
              label="Previous password"
              icon="lock"
              autoComplete="current-password"
              placeholder="Enter your current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />

            <div>
              <InputField
                id="profile-new-password"
                type="password"
                label="New password"
                icon="lock"
                autoComplete="new-password"
                placeholder="8–72 chars, upper, lower & digit"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                maxLength={72}
                required
              />
              <PasswordStrengthMeter password={newPassword} />
            </div>

            <InputField
              id="profile-confirm-password"
              type="password"
              label="Confirm new password"
              icon="shield"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
            />

            {notice && <AlertBanner type={notice.type} message={notice.text} />}

            <div className="flex gap-3 pt-1">
              <Button type="submit" loading={saving} loadingText="Updating…">
                Update password
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
