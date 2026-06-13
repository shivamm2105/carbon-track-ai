import { jest } from '@jest/globals';

// 1. Define the ES Module mock for @google/genai
const mockGenerateContent = jest.fn().mockImplementation(() => Promise.resolve({
  text: JSON.stringify({
    insights: [
      {
        category: 'commute',
        title: 'Mocked EV Swap',
        description: 'Mocked transition recommendation.',
        potentialSavingsKg: 500
      },
      {
        category: 'energy',
        title: 'Mocked Solar',
        description: 'Mocked solar recommendation.',
        potentialSavingsKg: 600
      },
      {
        category: 'diet',
        title: 'Mocked Veg',
        description: 'Mocked diet recommendation.',
        potentialSavingsKg: 200
      },
      {
        category: 'energy',
        title: 'Mocked LED',
        description: 'Mocked efficiency recommendation.',
        potentialSavingsKg: 100
      }
    ]
  })
}));

jest.unstable_mockModule('@google/genai', () => {
  return {
    GoogleGenAI: jest.fn().mockImplementation(() => {
      return {
        models: {
          generateContent: mockGenerateContent
        }
      };
    })
  };
});

// 2. Import the modules under test dynamically after declaring the mock
const { SimpleLRUCache, insightsCache, generateAIEngineInsights } = await import('../src/services/aiService.js');
const { GoogleGenAI } = await import('@google/genai');

describe('Cache Service & Performance Optimization Tests', () => {
  
  beforeEach(() => {
    // Reset cache and mocks
    insightsCache.clear();
    mockGenerateContent.mockClear();
  });

  describe('SimpleLRUCache Unit Tests', () => {
    
    test('Stores and retrieves cache values successfully', () => {
      const cache = new SimpleLRUCache(5, 10000);
      cache.set('key1', 'value1');
      expect(cache.get('key1')).toBe('value1');
    });

    test('Evicts least recently used items when size limit is exceeded', () => {
      const cache = new SimpleLRUCache(3, 10000);
      
      cache.set('k1', 'v1');
      cache.set('k2', 'v2');
      cache.set('k3', 'v3');
      
      // Access k1 to make it recently used
      cache.get('k1');
      
      // Add k4 (evicts k2)
      cache.set('k4', 'v4');
      
      expect(cache.get('k1')).toBe('v1');
      expect(cache.get('k2')).toBeNull(); // Evicted!
      expect(cache.get('k3')).toBe('v3');
      expect(cache.get('k4')).toBe('v4');
    });

    test('Expires stale cache entries based on TTL setting', () => {
      const cache = new SimpleLRUCache(5, 50); // 50ms TTL
      cache.set('temp', 'secret');
      
      expect(cache.get('temp')).toBe('secret');
      
      return new Promise(resolve => setTimeout(resolve, 60)).then(() => {
        expect(cache.get('temp')).toBeNull(); // Expired!
      });
    });
  });

  describe('AI Insights Cache Integration Tests', () => {
    const mockInputs = {
      dailyDistanceKm: 40,
      vehicleType: 'petrol_car',
      monthlyElectricityKwh: 300,
      monthlyGasKwh: 100,
      hasSolar: false,
      dietType: 'medium_meat',
      highFoodWaste: true
    };

    const mockFootprint = {
      total: 5000,
      breakdown: { commute: 1500, energy: 2500, diet: 1000 },
      treeEquivalents: 227
    };

    test('Subsequent requests with identical inputs hit cache and bypass AI API calls', async () => {
      const originalEnv = process.env.NODE_ENV;
      const originalApiKey = process.env.GEMINI_API_KEY;
      
      // Setup fake credentials to trigger API path
      process.env.NODE_ENV = 'production';
      process.env.GEMINI_API_KEY = 'mocked_gemini_key_for_testing';

      // First call (cache miss)
      const res1 = await generateAIEngineInsights(mockInputs, mockFootprint);
      expect(res1[0].title).toBe('Mocked EV Swap');
      
      // Second call (cache hit)
      const res2 = await generateAIEngineInsights(mockInputs, mockFootprint);
      expect(res2[0].title).toBe('Mocked EV Swap');

      // Verify that the mocked generateContent was only called once (since the second was a cache hit)
      expect(mockGenerateContent).toHaveBeenCalledTimes(1);

      // Restore env variables
      process.env.NODE_ENV = originalEnv;
      process.env.GEMINI_API_KEY = originalApiKey;
    });
  });
});
