import { Router } from 'express'
import {
  editProfile,
  fetchProfile,
  fetchProfileStats,
  updatePassword,
} from '../controllers/profile.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth)

router.get('/', fetchProfile)
router.put('/', editProfile)
router.put('/password', updatePassword)
router.get('/stats', fetchProfileStats)

export default router
