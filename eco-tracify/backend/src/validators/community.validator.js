import { AppError } from '../utils/appError.js'

export function validatePostContentInput(body) {
  const content = typeof body?.content === 'string' ? body.content.trim() : ''
  if (content.length < 3 || content.length > 1000) {
    throw new AppError('content must be between 3 and 1000 characters.', 400, 'VALIDATION_ERROR')
  }
  return { content }
}

export function validateCommentInput(body) {
  const content = typeof body?.content === 'string' ? body.content.trim() : ''
  if (content.length < 1 || content.length > 500) {
    throw new AppError('comment must be between 1 and 500 characters.', 400, 'VALIDATION_ERROR')
  }
  return { content }
}
