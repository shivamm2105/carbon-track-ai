import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Import core logic and helpers
import { calculateFootprint } from './src/services/calculatorService.js';
import { validateFootprintInputs } from './src/utils/validator.js';
import { generateAIEngineInsights } from './src/services/aiService.js';

// Initialize configuration environment
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Resolve paths for ESM static serving
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Middleware ---
app.use(express.json());

// Handle malformed JSON request bodies gracefully
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      errors: ['Malformed JSON payload. Please verify your request formatting.']
    });
  }
  next();
});

app.use(cors());

// Configure Helmet for secure HTTP headers with custom Content Security Policy (CSP)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https://*"],
        connectSrc: ["'self'", "https://cdnjs.cloudflare.com"]
      }
    }
  })
);

// Serve static frontend assets
app.use(express.static(path.join(__dirname, 'public')));

// --- API Endpoints ---

/**
 * @api {get} /api/config Check Engine Configuration
 * Returns status metadata regarding backend AI engines
 */
app.get('/api/config', (req, res) => {
  res.json({
    geminiEnabled: !!process.env.GEMINI_API_KEY,
    timestamp: new Date().toISOString()
  });
});

/**
 * @api {post} /api/calculate Calculate Footprint & Get AI Insights
 * Validates daily habit input, performs calculation, runs AI engine, and returns results
 */
app.post('/api/calculate', async (req, res) => {
  try {
    const inputs = req.body;

    // Validate inputs
    const { isValid, errors } = validateFootprintInputs(inputs);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        errors
      });
    }

    // Run core calculations
    const footprint = calculateFootprint(inputs);

    // Call dynamic AI Insights engine
    const insights = await generateAIEngineInsights(inputs, footprint);

    // Return compiled payload
    return res.json({
      success: true,
      data: {
        inputs,
        footprint,
        insights
      }
    });

  } catch (error) {
    console.error('Error handling calculate endpoint:', error);
    return res.status(500).json({
      success: false,
      errors: ['An internal server error occurred while calculating your footprint.']
    });
  }
});

// Fallback to serving the frontend index.html for undefined GET routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start listening if not running in a test environment
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Carbon Track AI Server started on port ${PORT}`);
    console.log(`Gemini Integration Status: ${process.env.GEMINI_API_KEY ? 'ACTIVE' : 'INACTIVE (Fallback rules enabled)'}`);
  });
}

export default app;
