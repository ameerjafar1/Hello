import mongoose from 'mongoose'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const USER_ROLES = ['user', 'employee', 'org_admin', 'super_admin']

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: [EMAIL_REGEX, 'Please provide a valid email address.'],
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'user',
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      default: null,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    resetPasswordTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    resetPasswordExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    ecoGoal: {
      type: String,
      enum: ['reduce_carbon', 'zero_waste', 'mindful_energy', 'plant_forward'],
      default: 'reduce_carbon',
    },
    streakDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalCo2SavedKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id)
        delete ret._id
        delete ret.__v
        delete ret.passwordHash
        delete ret.resetPasswordTokenHash
        delete ret.resetPasswordExpiresAt
        return ret
      },
    },
  }
)

export default mongoose.model('User', userSchema)
