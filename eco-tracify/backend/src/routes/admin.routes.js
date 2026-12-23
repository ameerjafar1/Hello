import { Router } from 'express'
import {
  adminCreateOrg,
  adminListAccounts,
  adminListOrgs,
  adminToggleAccountStatus,
  adminToggleOrgStatus,
} from '../controllers/org.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth, requireRole('super_admin'))

router.get('/organizations', adminListOrgs)
router.post('/organizations', adminCreateOrg)
router.patch('/organizations/:orgId/status', adminToggleOrgStatus)
router.get('/users', adminListAccounts)
router.patch('/users/:userId/status', adminToggleAccountStatus)

export default router
