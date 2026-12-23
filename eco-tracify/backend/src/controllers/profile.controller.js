import { asyncHandler } from '../utils/asyncHandler.js'
import {
  validateChangePasswordInput,
  validateEmailValue,
} from '../validators/auth.validator.js'
import {
  changeUserPassword,
  getProfile,
  getProfileStats,
  updateProfile,
} from '../services/profile.service.js'

export const fetchProfile = asyncHandler(async (req, res) => {
  const profile = await getProfile(req.user.id)
  res.status(200).json(profile)
})

export const editProfile = asyncHandler(async (req, res) => {
  const email = validateEmailValue(req.body?.email)
  const profile = await updateProfile(req.user.id, { email })
  res.status(200).json(profile)
})

export const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = validateChangePasswordInput(req.body)
  const result = await changeUserPassword(req.user.id, { currentPassword, newPassword })
  res.status(200).json(result)
})

export const fetchProfileStats = asyncHandler(async (req, res) => {
  const stats = await getProfileStats(req.user.id)
  res.status(200).json(stats)
})
