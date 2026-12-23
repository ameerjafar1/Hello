import { useState } from 'react'
import { useAuth } from '../../../hooks/useAuth.js'
import { forgotPasswordRequest, resetPasswordRequest } from '../../../services/authService.js'
import { validateAuthForm } from '../../../utils/validation.js'
import { AlertBanner } from '../../../components/ui/AlertBanner.jsx'
import { Button } from '../../../components/ui/Button.jsx'
import { Icon } from '../../../components/ui/Icon.jsx'
import { InputField } from '../../../components/ui/InputField.jsx'
import { AuthTabs } from './AuthTabs.jsx'
import { PasswordStrengthMeter } from './PasswordStrengthMeter.jsx'

export function AuthForm() {
  const { login, register, deactivatedMessage, clearDeactivatedMessage } = useAuth()

  const [mode, setMode] = useState('register') // 'register' | 'login' | 'forgot' | 'reset'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [notice, setNotice] = useState(null)
  const [deactivatedPopup, setDeactivatedPopup] = useState('')
  const [otpPopup, setOtpPopup] = useState('')
  const [loading, setLoading] = useState(false)

  const isRegister = mode === 'register'
  const isLogin = mode === 'login'
  const isForgot = mode === 'forgot'
  const isReset = mode === 'reset'

  const switchMode = (nextMode) => {
    if (nextMode === mode) return
    setMode(nextMode)
    setFieldErrors({})
    setNotice(null)
    setPassword('')
    setShowPassword(false)
  }

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice(null)

    const errors = validateAuthForm({ mode, name, email, password, resetToken })
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setLoading(true)
    try {
      if (isRegister) {
        const response = await register({ name, email, password })
        setNotice({ type: 'success', text: response.message })
      } else if (isLogin) {
        const response = await login({ email, password })
        setNotice({ type: 'success', text: response.message })
      } else if (isForgot) {
        const response = await forgotPasswordRequest({ email })
        const receivedOtp = response.otp || response.resetToken
        if (receivedOtp) {
          setOtpPopup(receivedOtp)
          setMode('reset')
          setPassword('')
          setResetToken('')
          setNotice({
            type: 'success',
            text: `${response.message} Your 6-digit OTP is shown below.`,
          })
        } else {
          setNotice({ type: 'success', text: response.message })
        }
      } else if (isReset) {
        const response = await resetPasswordRequest({ token: resetToken, password })
        setOtpPopup('')
        setMode('login')
        setPassword('')
        setResetToken('')
        setNotice({ type: 'success', text: response.message })
      }
    } catch (error) {
      if (error.details && typeof error.details === 'object') {
        setFieldErrors(error.details)
      }
      if (error.code === 'ACCOUNT_DEACTIVATED' || error.code === 'ORG_DEACTIVATED') {
        setDeactivatedPopup(error.message)
      } else {
        setNotice({
          type: 'error',
          text: error.message || 'Something went wrong. Please try again.',
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const headingCopy = {
    register: {
      kicker: 'Your everyday, a little greener',
      title: (
        <>
          Make room for
          <br />
          <em className="eco-font-serif-italic text-[35px] sm:text-[41px] text-[#668054]">
            better habits.
          </em>
        </>
      ),
      subtitle: 'Start tracking the small things that make a meaningful difference.',
    },
    login: {
      kicker: 'Welcome back',
      title: (
        <>
          Good to see
          <br />
          <em className="eco-font-serif-italic text-[35px] sm:text-[41px] text-[#668054]">
            you again.
          </em>
        </>
      ),
      subtitle: 'Pick up where your greener journey left off.',
    },
    forgot: {
      kicker: 'Account recovery',
      title: (
        <>
          Reset your
          <br />
          <em className="eco-font-serif-italic text-[35px] sm:text-[41px] text-[#668054]">
            access key.
          </em>
        </>
      ),
      subtitle: 'Enter your email and we’ll generate a 6-digit OTP to reset your password.',
    },
    reset: {
      kicker: 'Set a new password',
      title: (
        <>
          Choose a fresh
          <br />
          <em className="eco-font-serif-italic text-[35px] sm:text-[41px] text-[#668054]">
            password.
          </em>
        </>
      ),
      subtitle: 'Use 8–72 characters with lowercase, uppercase, and a digit.',
    },
  }[mode]

  return (
    <div className="rounded-[20px] border border-[var(--eco-border)] bg-white/95 p-6 sm:p-8 shadow-[var(--eco-shadow-card)] backdrop-blur-md">
      <div className="space-y-2">
        <div className="flex items-center gap-2.5 text-[9.5px] font-bold tracking-[0.16em] text-[var(--eco-sage-500)] uppercase">
          <span aria-hidden="true" className="h-[1px] w-6 bg-[#95a985]" />
          <span>{headingCopy.kicker}</span>
        </div>

        <h2 className="eco-font-display pt-0.5 text-[32px] sm:text-[38px] font-medium leading-[1.12] tracking-[-0.045em] text-[var(--eco-ink-800)]">
          {headingCopy.title}
        </h2>

        <p className="max-w-[340px] text-[13px] leading-[1.6] text-[var(--eco-ink-500)]">
          {headingCopy.subtitle}
        </p>
      </div>

      {(isLogin || isRegister) && <AuthTabs mode={mode} onChange={switchMode} />}

      {otpPopup && (
        <div
          role="region"
          aria-labelledby="otp-dialog-title"
          className="mt-4 rounded-[16px] border border-[var(--eco-success-border)] bg-[var(--eco-moss-100)]/70 p-4 shadow-xs"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[var(--eco-forest-700)] shadow-2xs">
                <Icon name="shield" size={16} />
              </div>
              <div>
                <h3
                  id="otp-dialog-title"
                  className="eco-font-display text-[13.5px] font-bold text-[var(--eco-ink-900)]"
                >
                  Your Password Reset OTP
                </h3>
                <p className="mt-0.5 text-[11.5px] text-[var(--eco-ink-600)]">
                  Expires in 60 minutes
                </p>
              </div>
            </div>

            <span className="eco-font-display rounded-[8px] border border-[var(--eco-success-border)] bg-white px-3 py-1 text-[18px] font-extrabold tracking-[0.18em] text-[var(--eco-forest-900)]">
              {otpPopup}
            </span>
          </div>

          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOtpPopup('')}
              className="cursor-pointer rounded-[8px] border border-[var(--eco-border)] bg-white px-3 py-1 text-[11.5px] font-semibold text-[var(--eco-ink-700)] hover:bg-[var(--eco-bg-canvas)]"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => {
                setResetToken(otpPopup)
                clearFieldError('resetToken')
                setOtpPopup('')
              }}
              className="cursor-pointer rounded-[8px] bg-[var(--eco-forest-900)] px-3.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[var(--eco-forest-800)]"
            >
              Fill OTP
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {isRegister && (
          <div>
            <InputField
              id="name"
              name="name"
              type="text"
              label="Your name"
              icon="user"
              autoComplete="name"
              placeholder="Alex Rivera"
              value={name}
              error={fieldErrors.name}
              onChange={(e) => {
                setName(e.target.value)
                clearFieldError('name')
              }}
            />
          </div>
        )}

        {(isLogin || isRegister || isForgot) && (
          <InputField
            id="email"
            name="email"
            type="email"
            label="Email address"
            icon="mail"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={fieldErrors.email}
            onChange={(e) => {
              setEmail(e.target.value)
              clearFieldError('email')
            }}
            required
          />
        )}

        {isReset && (
          <div className="eco-animate-field">
            <InputField
              id="resetToken"
              name="resetToken"
              type="text"
              label="6-digit OTP"
              icon="shield"
              placeholder="Enter your 6-digit OTP"
              value={resetToken}
              error={fieldErrors.resetToken}
              onChange={(e) => {
                setResetToken(e.target.value)
                clearFieldError('resetToken')
              }}
              required
            />
          </div>
        )}

        {(isLogin || isRegister || isReset) && (
          <div>
            <InputField
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              label={isReset ? 'New password' : 'Password'}
              icon="lock"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              placeholder={
                isLogin ? 'Enter your password' : '8–72 chars, upper, lower & digit'
              }
              value={password}
              error={fieldErrors.password}
              minLength={8}
              maxLength={72}
              required
              onChange={(e) => {
                setPassword(e.target.value)
                clearFieldError('password')
              }}
              labelAction={
                isLogin && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="cursor-pointer border-0 bg-transparent p-0 text-[10.5px] font-semibold text-[#668054] transition-colors hover:text-[#304d35] hover:underline"
                  >
                    Forgot password?
                  </button>
                )
              }
              trailingAction={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="grid cursor-pointer place-items-center rounded p-1 text-[#969e93] transition-colors hover:text-[#3f6044]"
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} size={17} />
                </button>
              }
            />
            {(isRegister || isReset) && (
              <div>
                <PasswordStrengthMeter password={password} />
              </div>
            )}
          </div>
        )}

        {notice && <AlertBanner type={notice.type} message={notice.text} />}

        <div className="pt-1.5">
          <Button type="submit" loading={loading}>
            <span>
              {isRegister
                ? 'Create your account'
                : isLogin
                  ? 'Sign in to your account'
                  : isForgot
                    ? 'Send OTP'
                    : 'Update password'}
            </span>
            <Icon
              name="arrow"
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </Button>
        </div>
      </form>

      <div className="mt-5 text-center text-[11.5px] text-[var(--eco-ink-500)]">
        {isForgot || isReset ? (
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="cursor-pointer border-0 bg-transparent p-0 text-[11.5px] font-bold text-[#486a48] hover:underline"
            >
              Back to Sign in
            </button>
            {isForgot && (
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="cursor-pointer border-0 bg-transparent p-0 text-[11.5px] font-semibold text-[var(--eco-ink-500)] hover:text-[#24462e] hover:underline"
              >
                Have an OTP?
              </button>
            )}
          </div>
        ) : (
          <p>
            {isRegister ? 'Already growing with us?' : 'New to the greener side?'}{' '}
            <button
              type="button"
              onClick={() => switchMode(isRegister ? 'login' : 'register')}
              className="cursor-pointer border-0 bg-transparent p-0 text-[11.5px] font-bold text-[#486a48] transition-colors hover:text-[#24462e] hover:underline"
            >
              {isRegister ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        )}
      </div>

      <footer className="mt-6 flex items-center justify-between border-t border-[var(--eco-border)] pt-4 text-[10px] text-[var(--eco-ink-400)]">
        <span className="inline-flex items-center gap-1.5 text-[#7c8975]">
          <Icon name="globe" size={14} />
          A little better, every day.
        </span>
        <span className="hidden sm:flex items-center gap-1" aria-hidden="true">
          <i className="h-1 w-1 rounded-full bg-[#bbc7ae]" />
          <i className="h-1 w-1 rounded-full bg-[#839d74]" />
          <i className="h-1 w-1 rounded-full bg-[#bbc7ae]" />
        </span>
        <span>© 2026 Ecotrackify</span>
      </footer>

      {(deactivatedPopup || deactivatedMessage) && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="deactivated-dialog-title"
          className="fixed top-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-[380px]"
        >
          <div className="rounded-[18px] border border-[var(--eco-error-border)] bg-white p-5 shadow-[0_20px_50px_rgba(20,30,22,0.22)]">
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--eco-error-bg)] text-[var(--eco-error-text)]">
                <Icon name="shield" size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="deactivated-dialog-title"
                  className="eco-font-display text-[15.5px] font-bold text-[var(--eco-ink-900)]"
                >
                  Account Deactivated
                </h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--eco-ink-700)]">
                  {deactivatedPopup || deactivatedMessage}
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setDeactivatedPopup('')
                  clearDeactivatedMessage()
                }}
                className="cursor-pointer rounded-[9px] bg-[var(--eco-forest-900)] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[var(--eco-forest-800)]"
              >
                Okay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
