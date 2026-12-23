import { Router } from 'express'
import {
  forgotPassword,
  login,
  logout,
  me,
  register,
  resetPassword,
} from '../controllers/auth.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { authRateLimiter } from '../middleware/rateLimit.middleware.js'

const router = Router()

router.use(authRateLimiter)

router.post('/register', register)
router.post('/login', login)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password/:token', resetPassword)
router.get('/me', requireAuth, me)
router.post('/logout', requireAuth, logout)

export default router
