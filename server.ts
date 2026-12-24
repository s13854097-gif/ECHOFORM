import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json({ limit: '50mb' }));

const PORT = 3000;

// Initialize Gemini API if key is available
const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// AI Analysis endpoint
app.post('/api/ai/analyze', async (req, res) => {
  try {
    const { prompt, context } = req.body;
    
    if (!ai) {
      // Fallback response when GEMINI_API_KEY is not configured
      return res.json({
        success: true,
        fallback: true,
        analysis: {
          summary: "An immersive captured living experience featuring rich environmental context, authentic audio landscapes, and spatial depth.",
          suggestedTitle: context?.title || "Captured Living Moment",
          categories: ["Ambient", "Immersive", "Field Record"],
          sceneSuggestions: [
            { title: "Opening Perspective", durationSec: 15, transition: "cinematic" },
            { title: "Environmental Shift", durationSec: 20, transition: "dissolve" }
          ],
          audioNotes: "Clean ambient background recorded with spatial clarity."
        }
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `You are ECHOFORM AI, an advanced spatial media intelligence engine. Analyze the following experience metadata and return a JSON object with: summary (string), suggestedTitle (string), categories (array of strings), sceneSuggestions (array of objects with title, durationSec, transition), and audioNotes (string).\n\nContext: ${JSON.stringify(context || {})}\nPrompt: ${prompt || 'Analyze this experience capsule and provide professional living experience enhancements.'}`
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json'
      }
    });

    const resultText = response.text || '{}';
    const parsed = JSON.parse(resultText);

    res.json({
      success: true,
      fallback: false,
      analysis: parsed
    });
  } catch (error: any) {
    console.error('AI Analysis Error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'AI processing failed',
      fallback: {
        summary: "Captured living experience with authentic atmosphere and spatial depth.",
        suggestedTitle: "Captured Moment",
        categories: ["Immersive"],
        sceneSuggestions: [{ title: "Primary Scene", durationSec: 15, transition: "cinematic" }]
      }
    });
  }
});

// Cloud publishing sync simulation endpoint
app.post('/api/capsules/sync', (req, res) => {
  const capsule = req.body;
  if (!capsule || !capsule.id) {
    return res.status(400).json({ success: false, error: 'Invalid capsule payload' });
  }
  // Simulate successful cloud publish / sync
  res.json({
    success: true,
    message: 'Capsule successfully synced to ECHOFORM global cloud node.',
    cloudId: capsule.id,
    syncedAt: new Date().toISOString()
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_VITE_MIDDLEWARE === 'true') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false }
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ECHOFORM server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
