import { AppError } from '../utils/appError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { verifyAccessToken } from '../utils/jwt.js'
import User from '../models/User.js'
import Organization from '../models/Organization.js'
import { env } from '../config/env.js'

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || ''
  const [scheme, token] = authHeader.split(' ')

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED')
  }

  let payload
  try {
    payload = verifyAccessToken(token)
  } catch {
    throw new AppError('Your session has expired. Please sign in again.', 401, 'INVALID_TOKEN')
  }

  const user = await User.findById(payload.sub)
  if (!user) {
    throw new AppError('Your account could not be found.', 401, 'UNAUTHORIZED')
  }

  const role = env.superAdminEmails.includes(user.email) ? 'super_admin' : user.role || 'user'

  if (role !== 'super_admin') {
    if (user.isActive === false) {
      const message =
        role === 'employee'
          ? 'Your account has been deactivated. Please contact your Organization Admin (org_admin) to reactivate your account.'
          : 'Your account has been deactivated. Please contact the Super Admin to reactivate your account.'
      throw new AppError(message, 403, 'ACCOUNT_DEACTIVATED')
    }
    if (user.organization) {
      const org = await Organization.findById(user.organization).select('isActive')
      if (org && org.isActive === false) {
        const message =
          role === 'employee'
            ? 'Your organization has been deactivated. Please contact your Organization Admin (org_admin).'
            : 'Your organization has been deactivated. Please contact the Super Admin to reactivate your organization.'
        throw new AppError(message, 403, 'ORG_DEACTIVATED')
      }
    }
  }

  req.user = {
    id: user.id,
    email: user.email,
    role,
    organizationId: user.organization ? String(user.organization) : null,
  }
  next()
})

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN'))
    }
    return next()
  }
}
