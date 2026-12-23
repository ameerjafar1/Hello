import mongoose from 'mongoose'

export const GOAL_CATEGORIES = ['transportation', 'energy', 'waste', 'food', 'other', 'general']
export const GOAL_TIMEFRAMES = ['weekly', 'monthly']
export const GOAL_DIFFICULTIES = ['easy', 'medium', 'hard']

const sustainabilityGoalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    goal: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200,
    },
    goalNormalized: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: GOAL_CATEGORIES,
      default: 'transportation',
    },
    timeframe: {
      type: String,
      enum: GOAL_TIMEFRAMES,
      default: 'weekly',
    },
    carbonLimitKg: {
      type: Number,
      min: 0,
      default: 20,
    },
    difficulty: {
      type: String,
      enum: GOAL_DIFFICULTIES,
      default: 'medium',
    },
    startDate: {
      type: Date,
      default: () => new Date(),
    },
    endDate: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
)

sustainabilityGoalSchema.index({ user: 1, goalNormalized: 1 }, { unique: true })
sustainabilityGoalSchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('SustainabilityGoal', sustainabilityGoalSchema)
