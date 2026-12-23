import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import CarbonFootprint from '../models/CarbonFootprint.js'
import SustainabilityGoal from '../models/SustainabilityGoal.js'
import EcoPractice from '../models/EcoPractice.js'
import CommunityPost from '../models/CommunityPost.js'
import { AppError } from '../utils/appError.js'
import { serializeCarbonFootprint } from './carbon.service.js'
import { serializeGoal } from './goal.service.js'

export async function getProfile(userId) {
  const [user, latestCarbon, goals] = await Promise.all([
    User.findById(userId),
    CarbonFootprint.findOne({ user: userId }).sort({ createdAt: -1 }),
    SustainabilityGoal.find({ user: userId }).sort({ createdAt: -1 }),
  ])

  if (!user) {
    throw new AppError('Account not found.', 404, 'USER_NOT_FOUND')
  }

  return {
    email: user.email,
    carbonFootprint: serializeCarbonFootprint(latestCarbon),
    sustainabilityGoals: goals.map(serializeGoal),
  }
}

export async function updateProfile(userId, { email }) {
  const existing = await User.findOne({ email, _id: { $ne: userId } })
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS')
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { email } },
    { new: true, runValidators: true }
  )

  if (!user) {
    throw new AppError('Account not found.', 404, 'USER_NOT_FOUND')
  }

  return getProfile(userId)
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash')
  if (!user) {
    throw new AppError('Account not found.', 404, 'USER_NOT_FOUND')
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash)
  if (!isMatch) {
    throw new AppError('Previous password is incorrect.', 400, 'INVALID_CURRENT_PASSWORD')
  }

  if (currentPassword === newPassword) {
    throw new AppError(
      'New password must be different from your previous password.',
      400,
      'VALIDATION_ERROR'
    )
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12)
  await user.save({ validateBeforeSave: false })

  return { message: 'Your password has been updated.' }
}

export async function getProfileStats(userId) {
  const userObjectId = new mongoose.Types.ObjectId(userId)

  const [goalStats, carbonRecords, practicesShared, postStats] = await Promise.all([
    SustainabilityGoal.aggregate([
      { $match: { user: userObjectId } },
      {
        $group: {
          _id: null,
          goalsTotal: { $sum: 1 },
          goalsCompleted: { $sum: { $cond: ['$completed', 1, 0] } },
          averageGoalProgress: { $avg: '$progress' },
        },
      },
    ]),
    CarbonFootprint.countDocuments({ user: userId }),
    EcoPractice.countDocuments({ user: userId }),
    CommunityPost.aggregate([
      { $match: { author: userObjectId } },
      {
        $group: {
          _id: null,
          postsPublished: { $sum: 1 },
          likesReceived: { $sum: { $size: { $ifNull: ['$likes', []] } } },
        },
      },
    ]),
  ])

  const goals = goalStats[0] || { goalsTotal: 0, goalsCompleted: 0, averageGoalProgress: 0 }
  const posts = postStats[0] || { postsPublished: 0, likesReceived: 0 }

  return {
    goalsTotal: goals.goalsTotal,
    goalsCompleted: goals.goalsCompleted,
    averageGoalProgress: Math.round((goals.averageGoalProgress || 0) * 10) / 10,
    carbonRecords,
    practicesShared,
    postsPublished: posts.postsPublished,
    likesReceived: posts.likesReceived,
  }
}
