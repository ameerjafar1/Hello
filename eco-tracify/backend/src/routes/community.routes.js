import { Router } from 'express'
import {
  addComment,
  create,
  like,
  list,
  remove,
  removeComment,
  update,
} from '../controllers/community.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth)

router.get('/posts', list)
router.post('/posts', create)
router.put('/posts/:id', update)
router.delete('/posts/:id', remove)
router.post('/posts/:id/likes', like)
router.post('/posts/:id/comments', addComment)
router.delete('/posts/:id/comments/:commentId', removeComment)

export default router
