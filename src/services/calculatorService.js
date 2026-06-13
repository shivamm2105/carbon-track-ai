/**
 * Carbon Footprint Calculation Core Service
 * Normalizes all calculations to annual kilograms of CO2 equivalent (kg CO2e)
 * Standards derived from EPA & DEFRA greenhouse gas reporting guidelines.
 */

// Daily commute emission factors per kilometer (kg CO2e/km)
// Sources: EPA & DEFRA greenhouse gas reporting guidelines
export const COMMUTE_FACTORS = {
  petrol_car: 0.180,    // Average petrol passenger vehicle
  diesel_car: 0.171,    // Average diesel passenger vehicle
  hybrid_car: 0.110,    // Hybrid vehicle
  electric_car: 0.045,  // EV charged on national average grid intensity
  motorcycle: 0.100,    // Average motorcycle
  public_transit: 0.060,// Weighted average of bus and rail transit
  walk_bicycle: 0.000   // Zero carbon transport (active travel)
};

// Monthly energy factors (kWh to kg CO2e)
// Sources: US EPA eGRID national average / UK DEFRA grid factors
export const ENERGY_FACTORS = {
  electricity_kwh: 0.400, // 0.4 kg CO2e per kWh
  gas_kwh: 0.185          // 0.185 kg CO2e per kWh of natural gas
};

// Dietary daily emission factors (kg CO2e/day)
// Source: University of Oxford study on dietary greenhouse gas footprints
export const DIET_FACTORS = {
  heavy_meat: 7.2,  // High meat consumption (>100g/day)
  medium_meat: 5.6, // Medium meat consumption (50-100g/day)
  low_meat: 4.6,    // Low meat/poultry consumption (<50g/day)
  vegetarian: 3.8,  // Vegetarian diet
  vegan: 2.9        // Fully plant-based diet
};

/**
 * Calculates annual transportation carbon footprint
 * @param {number} dailyDistanceKm - Daily commuting distance in km
 * @param {string} vehicleType - Type of vehicle used
 * @returns {number} Annual commute footprint in kg CO2e
 */
export function calculateCommute(dailyDistanceKm, vehicleType) {
  const factor = COMMUTE_FACTORS[vehicleType] ?? COMMUTE_FACTORS.petrol_car;
  // Convert daily commute to annual (assuming 365 commuting/travel days equivalent in a year)
  return Math.round(dailyDistanceKm * 365 * factor);
}

/**
 * Calculates annual home energy carbon footprint
 * @param {number} monthlyElectricityKwh - Monthly grid electricity usage in kWh
 * @param {number} monthlyGasKwh - Monthly natural gas usage in kWh
 * @param {boolean} hasSolar - True if user has active solar generation offset
 * @returns {number} Annual energy footprint in kg CO2e
 */
export function calculateEnergy(monthlyElectricityKwh, monthlyGasKwh, hasSolar) {
  let annualElectricity = monthlyElectricityKwh * 12 * ENERGY_FACTORS.electricity_kwh;
  const annualGas = monthlyGasKwh * 12 * ENERGY_FACTORS.gas_kwh;

  // Offset electricity carbon footprint by 40% if user has solar panels (runs on 60% grid energy)
  if (hasSolar) {
    annualElectricity *= 0.60;
  }

  return Math.round(annualElectricity + annualGas);
}

/**
 * Calculates annual dietary/lifestyle carbon footprint
 * @param {string} dietType - User's primary dietary profile
 * @param {boolean} highFoodWaste - True if the user struggles with high food waste
 * @returns {number} Annual diet footprint in kg CO2e
 */
export function calculateDiet(dietType, highFoodWaste) {
  const factor = DIET_FACTORS[dietType] ?? DIET_FACTORS.medium_meat;
  let annualDiet = factor * 365;

  // Add a 10% penalty for high food waste habits
  if (highFoodWaste) {
    annualDiet *= 1.10;
  }

  return Math.round(annualDiet);
}

/**
 * Computes consolidated carbon footprint data
 * @param {Object} inputs - Raw user inputs
 * @returns {Object} Calculated annual carbon data breakdown and comparisons
 */
export function calculateFootprint(inputs) {
  const commute = calculateCommute(Number(inputs.dailyDistanceKm), inputs.vehicleType);
  const energy = calculateEnergy(Number(inputs.monthlyElectricityKwh), Number(inputs.monthlyGasKwh), inputs.hasSolar === true);
  const diet = calculateDiet(inputs.dietType, inputs.highFoodWaste === true);

  const total = commute + energy + diet;

  // Calculate equivalent offset values (e.g. number of tree seedlings grown for 10 years)
  // US EPA standard: 1 tree offset is roughly 22 kg CO2 per year
  const treeEquivalents = Math.round(total / 22);

  // Compare against standard baselines (in kg CO2e/year)
  const comparisons = {
    globalAverage: 4700,    // Global per capita average (4.7 tons)
    nationalAverage: 15000, // US per capita average (15.0 tons)
    parisTarget: 2000       // Recommended target for 1.5C climate threshold (2.0 tons)
  };

  return {
    breakdown: {
      commute,
      energy,
      diet
    },
    total,
    treeEquivalents,
    comparisons
  };
}
