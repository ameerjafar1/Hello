import mongoose from 'mongoose'

export const TRANSPORT_MODES = [
  'car',
  'electricCar',
  'hybridCar',
  'motorcycle',
  'bus',
  'train',
  'metro',
  'flight',
  'bicycle',
  'walking',
]

export const ENERGY_SOURCES = [
  'electricity',
  'solar',
  'wind',
  'nuclear',
  'hydro',
  'naturalGas',
  'lpg',
  'diesel',
  'petrol',
  'coal',
]

export const WASTE_TYPES = [
  'general',
  'organic',
  'plastic',
  'paper',
  'metal',
  'glass',
  'ewaste',
  'textile',
]

export const WASTE_METHODS = [
  'landfill',
  'recycle',
  'compost',
  'incinerate',
  'reuse',
  'ewasteRecovery',
]

export const FOOD_TYPES = [
  'beef',
  'lamb',
  'pork',
  'poultry',
  'seafood',
  'dairy',
  'vegetarian',
  'vegan',
  'foodDelivery',
]

export const OTHER_TYPES = [
  'foodMeal',
  'clothing',
  'electronics',
  'furniture',
  'shoppingSpend',
  'hotelStay',
  'digitalStreaming',
  'custom',
]

const transportationSubSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: TRANSPORT_MODES, required: true },
    distance: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ['km'], default: 'km', required: true },
  },
  { _id: false }
)

const energySubSchema = new mongoose.Schema(
  {
    source: { type: String, enum: ENERGY_SOURCES, required: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, trim: true, maxlength: 20 },
  },
  { _id: false }
)

const wasteSubSchema = new mongoose.Schema(
  {
    type: { type: String, enum: WASTE_TYPES, required: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ['kg'], default: 'kg', required: true },
    method: { type: String, enum: WASTE_METHODS, required: true },
  },
  { _id: false }
)

const foodSubSchema = new mongoose.Schema(
  {
    type: { type: String, enum: FOOD_TYPES, required: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: ['serving'], default: 'serving', required: true },
  },
  { _id: false }
)

const otherSubSchema = new mongoose.Schema(
  {
    type: { type: String, enum: OTHER_TYPES, default: 'custom', required: true },
    label: { type: String, trim: true, maxlength: 80, default: '' },
    quantity: { type: Number, default: 1, min: 0 },
    unit: { type: String, trim: true, maxlength: 20, default: 'unit', required: true },
    carbonEmissionKg: { type: Number, min: 0, default: null },
  },
  { _id: false }
)

const carbonFootprintSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    transportation: {
      type: transportationSubSchema,
      default: null,
    },
    energyConsumption: {
      type: energySubSchema,
      default: null,
    },
    wasteDisposal: {
      type: wasteSubSchema,
      default: null,
    },
    foodConsumption: {
      type: foodSubSchema,
      default: null,
    },
    otherActivities: {
      type: otherSubSchema,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
)

carbonFootprintSchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('CarbonFootprint', carbonFootprintSchema)
