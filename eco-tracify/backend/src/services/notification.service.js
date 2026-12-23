import Notification from '../models/Notification.js'
import { buildPagination, parsePagination } from '../utils/pagination.js'

export function serializeNotification(doc) {
  return {
    id: String(doc._id),
    type: doc.type,
    message: doc.message,
    read: Boolean(doc.read),
    createdAt: doc.createdAt,
  }
}

export async function createNotification({ userId, type, message }) {
  const notification = await Notification.create({
    user: userId,
    type,
    message,
  })
  return serializeNotification(notification)
}

export async function listNotifications(userId, query) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 15, maxLimit: 50 })

  const [docs, total, unreadCount] = await Promise.all([
    Notification.find({ user: userId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments({ user: userId }),
    Notification.countDocuments({ user: userId, read: false }),
  ])

  return {
    notifications: docs.map(serializeNotification),
    unreadCount,
    pagination: buildPagination(total, page, limit),
  }
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany(
    { user: userId, read: false },
    { $set: { read: true } }
  )
  return {
    updated: result.modifiedCount || 0,
  }
}
