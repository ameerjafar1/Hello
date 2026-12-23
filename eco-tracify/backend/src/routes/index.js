import { Router } from 'express'
import authRoutes from './auth.routes.js'
import profileRoutes from './profile.routes.js'
import carbonRoutes from './carbon.routes.js'
import goalRoutes from './goal.routes.js'
import practiceRoutes from './practice.routes.js'
import communityRoutes from './community.routes.js'
import notificationRoutes from './notification.routes.js'
import adminRoutes from './admin.routes.js'
import orgRoutes from './org.routes.js'

const router = Router()

router.use('/auth', authRoutes)
router.use('/profile', profileRoutes)
router.use('/carbon-footprint', carbonRoutes)
router.use('/sustainability-goals', goalRoutes)
router.use('/eco-friendly-practices', practiceRoutes)
router.use('/community', communityRoutes)
router.use('/notifications', notificationRoutes)
router.use('/admin', adminRoutes)
router.use('/org', orgRoutes)

export default router
