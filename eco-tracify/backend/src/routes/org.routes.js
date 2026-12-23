import { Router } from 'express'
import {
  addEmployee,
  employeeOverview,
  getMyOrg,
  removeEmployee,
} from '../controllers/org.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth, requireRole('org_admin'))

router.get('/', getMyOrg)
router.post('/employees', addEmployee)
router.delete('/employees/:employeeId', removeEmployee)
router.get('/employees/:employeeId/overview', employeeOverview)

export default router
