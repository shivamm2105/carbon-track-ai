import {
  calculateCommute,
  calculateEnergy,
  calculateDiet,
  calculateFootprint
} from '../src/services/calculatorService.js';

describe('Carbon Calculator Unit Tests', () => {
  
  test('calculateCommute computes accurate values based on emission factors', () => {
    // Petrol car: 10km/day * 365 days * 0.180 kg/km = 657 kg CO2e
    expect(calculateCommute(10, 'petrol_car')).toBe(657);
    
    // EV: 20km/day * 365 days * 0.045 kg/km = 329 kg CO2e
    expect(calculateCommute(20, 'electric_car')).toBe(329);

    // Active transit: any distance = 0
    expect(calculateCommute(50, 'walk_bicycle')).toBe(0);
  });

  test('calculateEnergy computes annual energy usage and accounts for solar offsets', () => {
    // Monthly electricity: 200 kWh, Monthly gas: 150 kWh, Solar: No
    // Electricity annual: 200 * 12 * 0.400 = 960 kg
    // Gas annual: 150 * 12 * 0.185 = 333 kg
    // Total = 1293 kg
    expect(calculateEnergy(200, 150, false)).toBe(1293);

    // Same values but Solar: Yes (Electricity offset by 40% -> Electricity is 60%)
    // Electricity annual: 960 * 0.60 = 576 kg
    // Gas annual: 333 kg
    // Total = 909 kg
    expect(calculateEnergy(200, 150, true)).toBe(909);
  });

  test('calculateDiet computes annual food emission and applies food waste penalty', () => {
    // Vegan: 2.9 kg/day * 365 = 1058.5 -> 1059 kg
    expect(calculateDiet('vegan', false)).toBe(1059);

    // Heavy Meat: 7.2 kg/day * 365 = 2628 kg
    expect(calculateDiet('heavy_meat', false)).toBe(2628);

    // Heavy Meat with high food waste (10% penalty) -> 2628 * 1.10 = 2890.8 -> 2891 kg
    expect(calculateDiet('heavy_meat', true)).toBe(2891);
  });

  test('calculateFootprint returns correct object schema and comparison details', () => {
    const inputs = {
      dailyDistanceKm: 10,
      vehicleType: 'petrol_car',
      monthlyElectricityKwh: 200,
      monthlyGasKwh: 150,
      hasSolar: false,
      dietType: 'vegan',
      highFoodWaste: false
    };

    const results = calculateFootprint(inputs);
    
    // Commute: 657 kg
    // Energy: 1293 kg
    // Diet: 1059 kg
    // Total: 657 + 1293 + 1059 = 3009 kg
    expect(results.total).toBe(3009);
    expect(results.breakdown.commute).toBe(657);
    expect(results.breakdown.energy).toBe(1293);
    expect(results.breakdown.diet).toBe(1059);
    
    // Trees: 3009 / 22 = 136.77 -> 137
    expect(results.treeEquivalents).toBe(137);
    
    // Comparators
    expect(results.comparisons.globalAverage).toBe(4700);
    expect(results.comparisons.parisTarget).toBe(2000);
  });
});
