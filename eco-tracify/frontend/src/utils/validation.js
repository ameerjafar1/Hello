const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/

export function validateEmail(email) {
  const value = email.trim()
  if (!value) return 'Please enter your email address.'
  if (value.length > 254 || !EMAIL_REGEX.test(value)) {
    return 'Please enter a valid email address.'
  }
  return ''
}

export function validateName(name) {
  const value = name.trim()
  if (value.length > 80) {
    return 'Name must be 80 characters or fewer.'
  }
  return ''
}

export function validatePassword(password, enforceComplexity = false) {
  if (!password) {
    return enforceComplexity ? 'Please create a password.' : 'Please enter your password.'
  }
  if (enforceComplexity && !PASSWORD_COMPLEXITY_REGEX.test(password)) {
    return 'Use 8–72 characters with lowercase, uppercase, and a digit.'
  }
  if (!enforceComplexity && (password.length < 8 || password.length > 72)) {
    return 'Password must be between 8 and 72 characters.'
  }
  return ''
}

export function getPasswordStrength(password) {
  if (!password) {
    return { score: 0, label: '', tone: 'neutral' }
  }

  let score = 0
  if (password.length >= 8 && password.length <= 72) score += 1
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1

  const levels = [
    { label: 'Needs work', tone: 'weak' },
    { label: 'Fair', tone: 'weak' },
    { label: 'Almost there', tone: 'medium' },
    { label: 'Strong', tone: 'strong' },
    { label: 'Very strong', tone: 'strong' },
  ]

  return { score, ...levels[score] }
}

export function validateAuthForm({ mode, name, email, password, resetToken }) {
  const errors = {}

  if (mode === 'register') {
    const nameError = validateName(name)
    if (nameError) errors.name = nameError
  }

  if (mode === 'login' || mode === 'register' || mode === 'forgot') {
    const emailError = validateEmail(email)
    if (emailError) errors.email = emailError
  }

  if (mode === 'login' || mode === 'register' || mode === 'reset') {
    const passwordError = validatePassword(password, mode === 'register' || mode === 'reset')
    if (passwordError) errors.password = passwordError
  }

  if (mode === 'reset' && (!resetToken || !resetToken.trim())) {
    errors.resetToken = 'Please enter the 6-digit OTP.'
  }

  return errors
}
