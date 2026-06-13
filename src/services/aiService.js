import { GoogleGenAI } from '@google/genai';

/**
 * Lightweight in-memory Cache implementation with Least Recently Used (LRU) eviction 
 * and Time-to-Live (TTL) expiration to prevent memory leaks and cache stale data.
 */
class SimpleLRUCache {
  constructor(maxSize = 100, ttlMs = 10 * 60 * 1000) {
    this.maxSize = maxSize;
    this.ttlMs = ttlMs;
    this.cache = new Map();
  }

  /**
   * Retrieves an item from the cache. Expired entries are removed automatically.
   * @param {string} key - Cache lookup key
   * @returns {*} Cached value or null if expired/non-existent
   */
  get(key) {
    if (!this.cache.has(key)) return null;

    const entry = this.cache.get(key);
    
    // Check if the cached entry has expired
    if (Date.now() - entry.timestamp > this.ttlMs) {
      this.cache.delete(key);
      return null;
    }

    // Refresh entry position in Map to mark it as recently used
    this.cache.delete(key);
    this.cache.set(key, entry);
    
    return entry.value;
  }

  /**
   * Stores an item in the cache. Evicts the oldest entry if size limit is reached.
   * @param {string} key - Cache storage key
   * @param {*} value - Value to cache
   */
  set(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      // Map keys iterator returns keys in insertion order. 
      // The first key is the oldest inserted/accessed entry.
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }

    this.cache.set(key, {
      value,
      timestamp: Date.now()
    });
  }

  /**
   * Clears the cache contents (mainly used for testing/resetting)
   */
  clear() {
    this.cache.clear();
  }
}

// Instantiate cache instance for AI insights queries
const insightsCache = new SimpleLRUCache();

// Module-level cached Gemini API client instance
let cachedAIClient = null;

/**
 * Lazily retrieves or instantiates the Google Gen AI client.
 * @returns {GoogleGenAI|null} The initialized client or null if key is missing
 */
function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  if (!cachedAIClient) {
    cachedAIClient = new GoogleGenAI({ apiKey });
  }
  return cachedAIClient;
}

/**
 * Heuristic fallback recommendations based on user carbon footprint profile.
 * Runs instantly when AI services are offline or disabled.
 * @param {Object} inputs - Original user inputs
 * @param {Object} breakdown - Calculated footprint categories
 * @returns {Array<Object>} List of structured actionable advice
 */
export function getLocalHeuristics(inputs, breakdown) {
  const recommendations = [];
  const { commute, energy, diet } = breakdown;

  // 1. COMMUTE INSIGHTS
  if (inputs.vehicleType === 'petrol_car' || inputs.vehicleType === 'diesel_car') {
    const evSavings = Math.round(commute * (1 - 0.045 / 0.18)); // Savings by moving to EV
    recommendations.push({
      category: 'commute',
      title: 'Transition to an Electric Vehicle (EV)',
      description: `Switching from your current ${inputs.vehicleType.replace('_', ' ')} to an EV could reduce your transport emissions by up to 75% under standard grid configurations.`,
      potentialSavingsKg: evSavings
    });
  }

  if (Number(inputs.dailyDistanceKm) > 15) {
    const transitSavings = Math.round(commute * 0.5); // 50% savings by replacing half of travel
    recommendations.push({
      category: 'commute',
      title: 'Incorporate Public Transit or Carpooling',
      description: 'Replacing half of your daily driving distance with public transit or carpooling could substantially lower your transit footprint.',
      potentialSavingsKg: transitSavings
    });
  } else if (Number(inputs.dailyDistanceKm) > 0 && Number(inputs.dailyDistanceKm) <= 5) {
    recommendations.push({
      category: 'commute',
      title: 'Embrace Active Transportation',
      description: 'For short trips under 5km, consider walking or bicycling. This completely eliminates fossil fuel consumption for those commutes.',
      potentialSavingsKg: commute
    });
  }

  // 2. ENERGY INSIGHTS
  if (inputs.hasSolar === false && Number(inputs.monthlyElectricityKwh) > 150) {
    const solarSavings = Math.round(Number(inputs.monthlyElectricityKwh) * 12 * 0.40 * 0.40); // 40% offset
    recommendations.push({
      category: 'energy',
      title: 'Install Residential Solar Panels',
      description: 'Generating your own renewable power could offset your electricity carbon emissions by approximately 40% annually.',
      potentialSavingsKg: solarSavings
    });
  }

  if (Number(inputs.monthlyElectricityKwh) > 200 || Number(inputs.monthlyGasKwh) > 200) {
    const efficiencySavings = Math.round((energy) * 0.12); // 12% savings
    recommendations.push({
      category: 'energy',
      title: 'Optimize Home Heating and Cooling',
      description: 'Lowering your heating thermostat by just 1°C in winter and upgrading to energy-efficient LED lighting can reduce annual energy loads by up to 12%.',
      potentialSavingsKg: efficiencySavings
    });
  }

  // 3. DIET & LIFESTYLE INSIGHTS
  if (inputs.dietType === 'heavy_meat' || inputs.dietType === 'medium_meat') {
    // Difference between meat-diet and vegetarian/vegan
    const vegSavings = Math.round(365 * (inputs.dietType === 'heavy_meat' ? 7.2 - 3.8 : 5.6 - 3.8));
    recommendations.push({
      category: 'diet',
      title: 'Adopt a Low-Impact Diet (e.g., Vegetarian)',
      description: 'Transitioning to a vegetarian or flexitarian diet significantly reduces methane and agricultural land-use pressures.',
      potentialSavingsKg: vegSavings
    });
  }

  if (inputs.highFoodWaste === true) {
    const foodWasteSavings = Math.round(diet * 0.09); // Save 9% by eliminating waste penalty
    recommendations.push({
      category: 'diet',
      title: 'Implement Meal Planning to Reduce Food Waste',
      description: 'Up to 30% of household food purchases end up wasted. Planning grocery purchases and composting organic waste yields rapid environmental returns.',
      potentialSavingsKg: foodWasteSavings
    });
  } else {
    // General diet advice
    recommendations.push({
      category: 'diet',
      title: 'Prioritize Local and Seasonal Produce',
      description: 'Buying seasonal, locally sourced foods minimizes "food miles" associated with long-distance cargo flights and refrigeration.',
      potentialSavingsKg: 150
    });
  }

  // Sort by highest potential savings first, and return the top 4
  return recommendations.sort((a, b) => b.potentialSavingsKg - a.potentialSavingsKg).slice(0, 4);
}

/**
 * Generates a unique serialization key for request inputs to cache results.
 * @param {Object} inputs - User inputs
 * @returns {string} Stringified query state key
 */
function generateCacheKey(inputs) {
  return JSON.stringify({
    dailyDistanceKm: Number(inputs.dailyDistanceKm) || 0,
    vehicleType: inputs.vehicleType || '',
    monthlyElectricityKwh: Number(inputs.monthlyElectricityKwh) || 0,
    monthlyGasKwh: Number(inputs.monthlyGasKwh) || 0,
    hasSolar: !!inputs.hasSolar,
    dietType: inputs.dietType || '',
    highFoodWaste: !!inputs.highFoodWaste
  });
}

/**
 * Interfaces with Google Gemini API to retrieve structured, custom-tailored reduction ideas.
 * Falls back to local heuristic recommendations on API absence or failure.
 * @param {Object} inputs - User inputs
 * @param {Object} footprintResults - Outputs from the carbon calculator module
 * @returns {Promise<Array<Object>>} Actionable recommendations list
 */
export async function generateAIEngineInsights(inputs, footprintResults) {
  const isTest = process.env.NODE_ENV === 'test';
  const hasApiKey = !!process.env.GEMINI_API_KEY && !isTest;

  // Fallback immediately if no key is configured
  if (!hasApiKey) {
    return getLocalHeuristics(inputs, footprintResults.breakdown);
  }

  // Generate cache key and verify cache status
  const cacheKey = generateCacheKey(inputs);
  const cachedVal = insightsCache.get(cacheKey);
  if (cachedVal) {
    return cachedVal;
  }

  try {
    const ai = getAIClient();
    if (!ai) {
      throw new Error('GoogleGenAI client failed to initialize.');
    }

    const { total, breakdown } = footprintResults;

    const systemInstruction = `
You are a Senior Environmental Sustainability Consultant and Carbon Audit AI.
Analyze the user's annual carbon footprint breakdown and recommend exactly 4 highly personalized, actionable reduction tips.
Each tip must include:
1. "category": String ('commute', 'energy', or 'diet')
2. "title": String (Short, engaging action item)
3. "description": String (A specific, educational explanation of why it helps and how to do it)
4. "potentialSavingsKg": Integer (Scientifically reasonable annual CO2 saving in kg based on the user's data)

Respond strictly in valid JSON format matching this schema:
{
  "insights": [
    {
      "category": "commute" | "energy" | "diet",
      "title": "string",
      "description": "string",
      "potentialSavingsKg": number
    }
  ]
}
Do not return any conversational text, markdown formatting outside of JSON, or markdown blocks (like \`\`\`json). Return pure JSON text.
`;

    const promptText = `
User Profile & Inputs:
- Commute: ${inputs.dailyDistanceKm} km/day using a ${inputs.vehicleType.replace('_', ' ')}. (Category Footprint: ${breakdown.commute} kg CO2e/year)
- Energy: ${inputs.monthlyElectricityKwh} kWh electricity/month, ${inputs.monthlyGasKwh} kWh gas/month. Solar Offset: ${inputs.hasSolar ? 'Yes' : 'No'}. (Category Footprint: ${breakdown.energy} kg CO2e/year)
- Diet: ${inputs.dietType.replace('_', ' ')} diet. High Food Waste: ${inputs.highFoodWaste ? 'Yes' : 'No'}. (Category Footprint: ${breakdown.diet} kg CO2e/year)
- Consolidated Annual Emissions: ${total} kg CO2e/year.

Generate exactly 4 customized recommendations optimized for high environmental impact. Ensure potentialSavingsKg values are mathematically plausible relative to their category footprints.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: promptText,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
      }
    });

    const resultText = response.text;
    if (resultText) {
      const parsed = JSON.parse(resultText.trim());
      if (parsed && Array.isArray(parsed.insights)) {
        // Map and sanitize the AI response to guarantee correct payload shapes
        const validatedInsights = parsed.insights.map(item => ({
          category: ['commute', 'energy', 'diet'].includes(item.category) ? item.category : 'diet',
          title: typeof item.title === 'string' && item.title ? item.title : 'General Reduction Tip',
          description: typeof item.description === 'string' && item.description ? item.description : 'Implement small carbon reduction habit adjustments.',
          potentialSavingsKg: typeof item.potentialSavingsKg === 'number' && !isNaN(item.potentialSavingsKg) ? Math.round(item.potentialSavingsKg) : 0
        })).slice(0, 4);

        if (validatedInsights.length > 0) {
          // Cache output before returning
          insightsCache.set(cacheKey, validatedInsights);
          return validatedInsights;
        }
      }
    }
    throw new Error('Invalid JSON format returned by Gemini API.');
  } catch (error) {
    console.warn('Gemini API call failed or timed out. Falling back to local rules-based engine.', error.message);
    return getLocalHeuristics(inputs, footprintResults.breakdown);
  }
}

// Export the cache class and instance so that tests can inspect/mock them
export { SimpleLRUCache, insightsCache };
