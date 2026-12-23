import { Router } from 'express'
import { create, list, recommendations } from '../controllers/practice.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth)

router.get('/', list)
router.get('/recommendations', recommendations)
router.post('/', create)

export default router
