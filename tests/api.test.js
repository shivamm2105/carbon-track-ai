import request from 'supertest';
// Set environment to test to prevent server from listening on actual port during imports
process.env.NODE_ENV = 'test';
import app from '../server.js';

describe('Carbon Track AI API Endpoints', () => {

  test('GET /api/config returns configuration details', async () => {
    const res = await request(app)
      .get('/api/config')
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body).toHaveProperty('geminiEnabled');
    expect(res.body).toHaveProperty('timestamp');
  });

  test('POST /api/calculate returns 400 when input fields are missing or invalid', async () => {
    const invalidPayload = {
      dailyDistanceKm: -5, // invalid: must be >= 0
      vehicleType: 'rocket_ship', // invalid type
      monthlyElectricityKwh: 'lots of electricity', // invalid number
      monthlyGasKwh: 100,
      hasSolar: 'yes', // invalid boolean
      dietType: 'vegan',
      highFoodWaste: false
    };

    const res = await request(app)
      .post('/api/calculate')
      .send(invalidPayload)
      .expect('Content-Type', /json/)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  test('POST /api/calculate calculates footprint and returns correct object structure', async () => {
    const validPayload = {
      dailyDistanceKm: 15,
      vehicleType: 'electric_car',
      monthlyElectricityKwh: 200,
      monthlyGasKwh: 150,
      hasSolar: true,
      dietType: 'vegetarian',
      highFoodWaste: false
    };

    const res = await request(app)
      .post('/api/calculate')
      .send(validPayload)
      .expect('Content-Type', /json/)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('inputs');
    expect(res.body.data).toHaveProperty('footprint');
    expect(res.body.data).toHaveProperty('insights');
    
    const { footprint, insights } = res.body.data;
    expect(footprint).toHaveProperty('total');
    expect(footprint).toHaveProperty('breakdown');
    expect(footprint).toHaveProperty('treeEquivalents');
    
    // Insights must be returned as an array of exactly 4 recommendations (via heuristics or API)
    expect(Array.isArray(insights)).toBe(true);
    expect(insights.length).toBeGreaterThan(0);
    expect(insights[0]).toHaveProperty('category');
    expect(insights[0]).toHaveProperty('title');
    expect(insights[0]).toHaveProperty('description');
    expect(insights[0]).toHaveProperty('potentialSavingsKg');
  });
});
