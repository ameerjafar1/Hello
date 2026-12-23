import { Router } from 'express'
import {
  create,
  getById,
  list,
  patchProgress,
  remove,
  updateBatch,
} from '../controllers/goal.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth)

router.post('/', create)
router.get('/', list)
router.put('/', updateBatch)
router.get('/:id', getById)
router.patch('/:id/progress', patchProgress)
router.delete('/:id', remove)

export default router
