import { COMMUTE_FACTORS, DIET_FACTORS } from '../services/calculatorService.js';

/**
 * Validates the request body for carbon footprint calculations
 * @param {Object} data - Express request body
 * @returns {Object} { isValid: boolean, errors: Array<string> }
 */
export function validateFootprintInputs(data) {
  const errors = [];

  // 1. Validate Commute Inputs
  if (data.dailyDistanceKm === undefined || data.dailyDistanceKm === null || isNaN(Number(data.dailyDistanceKm))) {
    errors.push('Daily commute distance must be a valid number.');
  } else {
    const dist = Number(data.dailyDistanceKm);
    if (dist < 0 || dist > 1000) {
      errors.push('Daily commute distance must be between 0 and 1,000 km.');
    }
  }

  const validVehicles = Object.keys(COMMUTE_FACTORS);
  if (!data.vehicleType || !validVehicles.includes(data.vehicleType)) {
    errors.push(`Vehicle type must be one of: ${validVehicles.join(', ')}.`);
  }

  // 2. Validate Energy Inputs
  if (data.monthlyElectricityKwh === undefined || data.monthlyElectricityKwh === null || isNaN(Number(data.monthlyElectricityKwh))) {
    errors.push('Monthly electricity usage must be a valid number.');
  } else {
    const electricity = Number(data.monthlyElectricityKwh);
    if (electricity < 0 || electricity > 100000) {
      errors.push('Monthly electricity usage must be between 0 and 100,000 kWh.');
    }
  }

  if (data.monthlyGasKwh === undefined || data.monthlyGasKwh === null || isNaN(Number(data.monthlyGasKwh))) {
    errors.push('Monthly gas usage must be a valid number.');
  } else {
    const gas = Number(data.monthlyGasKwh);
    if (gas < 0 || gas > 100000) {
      errors.push('Monthly gas usage must be between 0 and 100,000 kWh.');
    }
  }

  if (data.hasSolar !== undefined && typeof data.hasSolar !== 'boolean') {
    errors.push('Solar power option must be a boolean value.');
  }

  // 3. Validate Diet / Lifestyle Inputs
  const validDiets = Object.keys(DIET_FACTORS);
  if (!data.dietType || !validDiets.includes(data.dietType)) {
    errors.push(`Diet type must be one of: ${validDiets.join(', ')}.`);
  }

  if (data.highFoodWaste !== undefined && typeof data.highFoodWaste !== 'boolean') {
    errors.push('Food waste preference must be a boolean value.');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}
