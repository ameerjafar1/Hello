export const CATEGORY_TABS = [
  { id: 'transportation', label: 'Travel', hint: 'Commute, transit & flights' },
  { id: 'energyConsumption', label: 'Home Energy', hint: 'Electricity, solar & cooking gas' },
  { id: 'wasteDisposal', label: 'Waste', hint: 'Trash, recycling & compost' },
  { id: 'otherActivities', label: 'Others', hint: 'Food, shopping, services & custom' },
]

export const TRANSPORT_OPTIONS = [
  { value: 'car', label: 'Petrol / Diesel Car', factor: 0.192 },
  { value: 'electricCar', label: 'Electric Car (EV)', factor: 0.053 },
  { value: 'hybridCar', label: 'Hybrid Car', factor: 0.11 },
  { value: 'motorcycle', label: 'Motorcycle / Scooter', factor: 0.103 },
  { value: 'bus', label: 'City Bus', factor: 0.089 },
  { value: 'train', label: 'Train / Rail', factor: 0.041 },
  { value: 'metro', label: 'Metro / Subway', factor: 0.035 },
  { value: 'flight', label: 'Flight (Air Travel)', factor: 0.255 },
  { value: 'bicycle', label: 'Bicycle', factor: 0 },
  { value: 'walking', label: 'Walking', factor: 0 },
]

export const TRANSPORT_PRESETS = [
  { label: 'Short trip (5 km)', value: '5' },
  { label: 'Commute (15 km)', value: '15' },
  { label: 'Long drive (40 km)', value: '40' },
]

export const ENERGY_OPTIONS = [
  { value: 'electricity', label: 'Home Grid Electricity', units: ['kWh', 'MWh'] },
  { value: 'solar', label: 'Rooftop Solar Power', units: ['kWh', 'MWh'] },
  { value: 'wind', label: 'Wind Power', units: ['kWh', 'MWh'] },
  { value: 'nuclear', label: 'Nuclear Power', units: ['kWh', 'MWh'] },
  { value: 'hydro', label: 'Hydroelectric Power', units: ['kWh', 'MWh'] },
  { value: 'naturalGas', label: 'Home Natural Gas', units: ['m3', 'kWh', 'therms'] },
  { value: 'lpg', label: 'Cooking Gas (LPG)', units: ['kg', 'L'] },
  { value: 'diesel', label: 'Home Generator (Diesel)', units: ['L', 'gal'] },
  { value: 'petrol', label: 'Generator (Petrol)', units: ['L', 'gal'] },
  { value: 'coal', label: 'Coal Heating', units: ['kg', 'kWh'] },
]

export const ENERGY_FACTORS = {
  electricity: { kWh: 0.475, MWh: 475 },
  solar: { kWh: 0.041, MWh: 41 },
  wind: { kWh: 0.011, MWh: 11 },
  nuclear: { kWh: 0.012, MWh: 12 },
  hydro: { kWh: 0.024, MWh: 24 },
  naturalGas: { m3: 2.02, kWh: 0.184, therms: 5.3 },
  lpg: { kg: 2.983, L: 1.555 },
  diesel: { L: 2.68, gal: 10.15 },
  petrol: { L: 2.31, gal: 8.74 },
  coal: { kg: 2.42, kWh: 0.82 },
}

export const ENERGY_PRESETS = [
  { label: 'Small apt (8 kWh)', value: '8' },
  { label: 'Avg home (14 kWh)', value: '14' },
  { label: 'Large home (25 kWh)', value: '25' },
]

export const WASTE_TYPE_OPTIONS = [
  { value: 'general', label: 'General Household Trash', factor: 0.7 },
  { value: 'organic', label: 'Food & Organic Scraps', factor: 0.62 },
  { value: 'plastic', label: 'Plastic Packaging', factor: 0.95 },
  { value: 'paper', label: 'Paper & Cardboard', factor: 0.48 },
  { value: 'metal', label: 'Metal & Cans', factor: 0.35 },
  { value: 'glass', label: 'Glass Bottles & Jars', factor: 0.25 },
  { value: 'ewaste', label: 'Electronics (E-Waste)', factor: 1.35 },
  { value: 'textile', label: 'Clothes & Textiles', factor: 0.85 },
]

export const WASTE_METHOD_OPTIONS = [
  { value: 'landfill', label: 'Landfill', multiplier: 1.0 },
  { value: 'incinerate', label: 'Incineration', multiplier: 0.85 },
  { value: 'recycle', label: 'Recycled (-78%)', multiplier: 0.22 },
  { value: 'compost', label: 'Composted (-88%)', multiplier: 0.12 },
  { value: 'reuse', label: 'Reused (-95%)', multiplier: 0.05 },
  { value: 'ewasteRecovery', label: 'E-Waste Recovery', multiplier: 0.18 },
]

export const WASTE_PRESETS = [
  { label: 'Light bag (1 kg)', value: '1' },
  { label: 'Daily bin (2.5 kg)', value: '2.5' },
  { label: 'Cleanout (6 kg)', value: '6' },
]

export const OTHER_TYPE_OPTIONS = [
  { value: 'foodMeal', label: 'Food & Diet / Meal', unit: 'meal', factor: 1.8 },
  { value: 'clothing', label: 'Clothing & Apparel', unit: 'item', factor: 15.0 },
  { value: 'electronics', label: 'Electronics & Gadgets', unit: 'item', factor: 45.0 },
  { value: 'furniture', label: 'Furniture & Home Goods', unit: 'item', factor: 35.0 },
  { value: 'shoppingSpend', label: 'General Shopping (Spend)', unit: 'USD', factor: 0.45 },
  { value: 'hotelStay', label: 'Hotel / Accommodation', unit: 'night', factor: 14.5 },
  { value: 'digitalStreaming', label: 'Digital / Cloud & Streaming', unit: 'hour', factor: 0.055 },
  { value: 'custom', label: 'Custom / Any Activity', unit: 'unit', factor: 1.0 },
]

export const OTHER_PRESETS = [
  { label: '1 unit', value: '1' },
  { label: '2 units', value: '2' },
  { label: '5 units', value: '5' },
]

export function getOptionLabel(options, value) {
  return options.find((o) => o.value === value)?.label || value
}

export function getImpactEquivalent(kgCo2e) {
  if (!kgCo2e || kgCo2e <= 0) {
    return 'Zero-emission choice — great for the planet!'
  }
  const phoneCharges = Math.max(1, Math.round(kgCo2e / 0.008))
  const treeDays = Math.max(1, Math.round(kgCo2e / 0.06))
  return `≈ ${phoneCharges.toLocaleString()} smartphone charges · ${treeDays} tree-days to absorb`
}
