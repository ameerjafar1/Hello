import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import Organization from '../models/Organization.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/appError.js'
import { signAccessToken } from '../utils/jwt.js'

const BCRYPT_ROUNDS = 12
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000 // 60 minutes

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name || '',
    email: user.email,
    role: user.role || 'user',
    isActive: user.isActive !== false,
    organizationId: user.organization ? String(user.organization) : null,
    ecoGoal: user.ecoGoal,
    streakDays: user.streakDays,
    totalCo2SavedKg: user.totalCo2SavedKg,
    createdAt: user.createdAt,
  }
}

async function syncRoleAndOrg(user) {
  if (env.superAdminEmails.includes(user.email)) {
    if (user.role !== 'super_admin') {
      user.role = 'super_admin'
      await user.save({ validateBeforeSave: false })
    }
    return user
  }

  const managedOrg = await Organization.findOne({ adminEmail: user.email })
  if (managedOrg) {
    let changed = false
    if (user.role !== 'org_admin') {
      user.role = 'org_admin'
      changed = true
    }
    if (!user.organization || String(user.organization) !== String(managedOrg._id)) {
      user.organization = managedOrg._id
      changed = true
    }
    if (changed) {
      await user.save({ validateBeforeSave: false })
    }
    if (!managedOrg.adminUser || String(managedOrg.adminUser) !== String(user._id)) {
      managedOrg.adminUser = user._id
      await managedOrg.save()
    }
  }

  return user
}

export async function registerUser({ name, email, password }) {
  const existing = await User.exists({ email })
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS')
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  const user = await User.create({
    name,
    email,
    passwordHash,
    lastLoginAt: new Date(),
  })

  await syncRoleAndOrg(user)
  const token = signAccessToken(user.id)

  return {
    message: 'Your account is ready. Welcome to a lighter footprint.',
    token,
    user: sanitizeUser(user),
  }
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash')

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS')
  }

  if (user.isActive === false) {
    const message =
      user.role === 'employee'
        ? 'Your account has been deactivated. Please contact your Organization Admin (org_admin) to reactivate your account.'
        : 'Your account has been deactivated. Please contact the Super Admin to reactivate your account.'
    throw new AppError(message, 403, 'ACCOUNT_DEACTIVATED')
  }

  if (user.organization) {
    const org = await Organization.findById(user.organization).select('isActive')
    if (org && org.isActive === false) {
      const message =
        user.role === 'employee'
          ? 'Your organization has been deactivated. Please contact your Organization Admin (org_admin).'
          : 'Your organization has been deactivated. Please contact the Super Admin to reactivate your organization.'
      throw new AppError(message, 403, 'ORG_DEACTIVATED')
    }
  }

  user.lastLoginAt = new Date()
  await user.save({ validateBeforeSave: false })
  await syncRoleAndOrg(user)

  const token = signAccessToken(user.id)

  return {
    message: 'You’re signed in. Welcome back!',
    token,
    user: sanitizeUser(user),
  }
}

export async function getUserProfile(userId) {
  const user = await User.findById(userId)
  if (!user) {
    throw new AppError('Account not found.', 404, 'USER_NOT_FOUND')
  }
  await syncRoleAndOrg(user)
  return sanitizeUser(user)
}

export async function requestPasswordReset({ email }) {
  const user = await User.findOne({ email }).select('+resetPasswordTokenHash +resetPasswordExpiresAt')

  if (!user) {
    return {
      message: 'If an account exists for that email, a 6-digit OTP has been prepared.',
    }
  }

  const otp = String(crypto.randomInt(100000, 1000000))
  user.resetPasswordTokenHash = hashResetToken(otp)
  user.resetPasswordExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS)
  await user.save({ validateBeforeSave: false })

  const payload = {
    message: 'A 6-digit OTP has been generated for your account.',
  }

  if (!env.isProd) {
    payload.otp = otp
  }

  return payload
}

export async function resetPasswordWithToken(rawToken, { password }) {
  const trimmedToken = typeof rawToken === 'string' ? rawToken.trim() : ''
  if (!trimmedToken) {
    throw new AppError('Invalid or expired OTP.', 400, 'INVALID_RESET_TOKEN')
  }

  const tokenHash = hashResetToken(trimmedToken)
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt')

  if (!user) {
    throw new AppError('Invalid or expired OTP.', 400, 'INVALID_RESET_TOKEN')
  }

  user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  user.resetPasswordTokenHash = null
  user.resetPasswordExpiresAt = null
  await user.save({ validateBeforeSave: false })

  return {
    message: 'Your password has been reset. You can now sign in with your new password.',
  }
}
