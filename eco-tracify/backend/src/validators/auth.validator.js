import { AppError } from '../utils/appError.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/

export function validateEmailValue(rawEmail) {
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : ''
  if (!email) {
    throw new AppError('Please enter your email address.', 400, 'VALIDATION_ERROR')
  }
  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    throw new AppError('Please enter a valid email address.', 400, 'VALIDATION_ERROR')
  }
  return email
}

export function validatePasswordRule(password) {
  if (typeof password !== 'string' || !PASSWORD_COMPLEXITY_REGEX.test(password)) {
    return 'Password must be 8-72 characters and include lowercase, uppercase, and a digit.'
  }
  return ''
}

export function validateRegisterInput(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  const fieldErrors = {}

  if (name.length > 80) {
    fieldErrors.name = 'Name must be 80 characters or fewer.'
  }

  if (!email) {
    fieldErrors.email = 'Please enter your email address.'
  } else if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = 'Please enter a valid email address.'
  }

  const passwordError = validatePasswordRule(password)
  if (passwordError) {
    fieldErrors.password = passwordError
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(Object.values(fieldErrors)[0], 400, 'VALIDATION_ERROR', fieldErrors)
  }

  return { name, email, password }
}

export function validateLoginInput(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!email || !password || email.length > 254 || !EMAIL_REGEX.test(email)) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS')
  }

  return { email, password }
}

export function validateForgotPasswordInput(body) {
  const email = validateEmailValue(body?.email)
  return { email }
}

export function validateResetPasswordInput(body) {
  const password = typeof body?.password === 'string' ? body.password : ''
  const passwordError = validatePasswordRule(password)
  if (passwordError) {
    throw new AppError(passwordError, 400, 'VALIDATION_ERROR', { password: passwordError })
  }
  return { password }
}

export function validateChangePasswordInput(body) {
  const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : ''
  const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : ''

  if (!currentPassword) {
    throw new AppError('Please enter your previous password.', 400, 'VALIDATION_ERROR', {
      currentPassword: 'Please enter your previous password.',
    })
  }

  const newPasswordError = validatePasswordRule(newPassword)
  if (newPasswordError) {
    throw new AppError(newPasswordError, 400, 'VALIDATION_ERROR', {
      newPassword: newPasswordError,
    })
  }

  return { currentPassword, newPassword }
}
