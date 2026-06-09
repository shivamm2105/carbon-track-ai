import { GoogleGenAI } from '@google/genai';

/**
 * Heuristic fallback recommendations based on user carbon footprint profile
 * @param {Object} inputs - Original user inputs
 * @param {Object} breakdown - Calculated footprint categories
 * @returns {Array<Object>} List of structured actionable advice
 */
function getLocalHeuristics(inputs, breakdown) {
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
 * Interfaces with Google Gemini API to retrieve structured, custom-tailored reduction ideas.
 * Falls back to local heuristic recommendations on API absence or failure.
 * @param {Object} inputs - User inputs
 * @param {Object} footprintResults - Outputs from the carbon calculator module
 * @returns {Promise<Array<Object>>} Actionable recommendations list
 */
export async function generateAIEngineInsights(inputs, footprintResults) {
  const hasApiKey = !!process.env.GEMINI_API_KEY && process.env.NODE_ENV !== 'test';

  if (!hasApiKey) {
    // Fall back to clean, dynamic rule-based insights
    return getLocalHeuristics(inputs, footprintResults.breakdown);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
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
        return parsed.insights;
      }
    }
    throw new Error('Invalid JSON format returned by Gemini.');
  } catch (error) {
    console.warn('Gemini API call failed or timed out. Falling back to local rules-based engine.', error.message);
    return getLocalHeuristics(inputs, footprintResults.breakdown);
  }
}
