import { Router } from 'express'
import { create, getById, list, remove, summary, update } from '../controllers/carbon.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth)

router.post('/', create)
router.get('/', list)
router.get('/summary', summary)
router.get('/:id', getById)
router.put('/:id', update)
router.delete('/:id', remove)

export default router
