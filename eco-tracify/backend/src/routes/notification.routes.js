import { Router } from 'express'
import { list, readAll } from '../controllers/notification.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth)

router.get('/', list)
router.patch('/read-all', readAll)

export default router
