import { asyncHandler } from '../utils/asyncHandler.js'
import {
  validateForgotPasswordInput,
  validateLoginInput,
  validateRegisterInput,
  validateResetPasswordInput,
} from '../validators/auth.validator.js'
import {
  getUserProfile,
  loginUser,
  registerUser,
  requestPasswordReset,
  resetPasswordWithToken,
} from '../services/auth.service.js'

export const register = asyncHandler(async (req, res) => {
  const input = validateRegisterInput(req.body)
  const result = await registerUser(input)
  res.status(201).json(result)
})

export const login = asyncHandler(async (req, res) => {
  const input = validateLoginInput(req.body)
  const result = await loginUser(input)
  res.status(200).json(result)
})

export const forgotPassword = asyncHandler(async (req, res) => {
  const input = validateForgotPasswordInput(req.body)
  const result = await requestPasswordReset(input)
  res.status(200).json(result)
})

export const resetPassword = asyncHandler(async (req, res) => {
  const input = validateResetPasswordInput(req.body)
  const result = await resetPasswordWithToken(req.params.token, input)
  res.status(200).json(result)
})

export const me = asyncHandler(async (req, res) => {
  const user = await getUserProfile(req.user.id)
  res.status(200).json({ user })
})

export const logout = asyncHandler(async (_req, res) => {
  res.status(200).json({ message: 'You have been signed out cleanly.' })
})
