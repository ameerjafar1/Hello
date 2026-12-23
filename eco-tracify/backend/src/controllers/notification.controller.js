import { asyncHandler } from '../utils/asyncHandler.js'
import { listNotifications, markAllNotificationsRead } from '../services/notification.service.js'

export const list = asyncHandler(async (req, res) => {
  const result = await listNotifications(req.user.id, req.query)
  res.status(200).json(result)
})

export const readAll = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsRead(req.user.id)
  res.status(200).json(result)
})
