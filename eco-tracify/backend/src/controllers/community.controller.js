import { asyncHandler } from '../utils/asyncHandler.js'
import {
  validateCommentInput,
  validatePostContentInput,
} from '../validators/community.validator.js'
import {
  addPostComment,
  createPost,
  deletePost,
  deletePostComment,
  listPosts,
  togglePostLike,
  updatePost,
} from '../services/community.service.js'

export const list = asyncHandler(async (req, res) => {
  const result = await listPosts(req.user.id, req.query)
  res.status(200).json(result)
})

export const create = asyncHandler(async (req, res) => {
  const payload = validatePostContentInput(req.body)
  const result = await createPost(req.user.id, payload)
  res.status(201).json(result)
})

export const update = asyncHandler(async (req, res) => {
  const payload = validatePostContentInput(req.body)
  const result = await updatePost(req.user.id, req.params.id, payload)
  res.status(200).json(result)
})

export const remove = asyncHandler(async (req, res) => {
  await deletePost(req.user.id, req.params.id)
  res.status(204).send()
})

export const like = asyncHandler(async (req, res) => {
  const result = await togglePostLike(req.user.id, req.params.id)
  res.status(200).json(result)
})

export const addComment = asyncHandler(async (req, res) => {
  const payload = validateCommentInput(req.body)
  const result = await addPostComment(req.user.id, req.params.id, payload)
  res.status(201).json(result)
})

export const removeComment = asyncHandler(async (req, res) => {
  const result = await deletePostComment(req.user.id, req.params.id, req.params.commentId)
  res.status(200).json(result)
})
