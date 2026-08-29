import express, { Request, Response } from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const app = express();

// 1. Top-Level Request Deserialization (Ordering Guarantee)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Lazy initialize Gemini client to avoid crashes on startup if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY environment variable is missing.');
    }
    aiClient = new GoogleGenAI({ apiKey: apiKey || '' });
  }
  return aiClient;
}

// 2. Gemini Model Resilience & Fallback Protocol
const MODEL_FALLBACK_LADDER = [
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.7-flash',
];

interface FallbackOptions {
  contents: any;
  config?: any;
}

async function generateContentWithFallback(options: FallbackOptions) {
  const ai = getGeminiClient();
  let lastError: any = null;

  for (const model of MODEL_FALLBACK_LADDER) {
    try {
      console.log(`[Gemini API] Attempting generation with model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: options.contents,
        config: options.config,
      });

      if (response && response.text) {
        return {
          text: response.text,
          modelUsed: model,
        };
      }
    } catch (err: any) {
      console.warn(`[Gemini API] Failed with model ${model}:`, err?.message || err);
      lastError = err;
      // Continue to next model in the fallback ladder
    }
  }

  throw new Error(
    `All models in fallback ladder failed. Last error: ${lastError?.message || 'Unknown generation error'}`
  );
}

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// 3. AI Generation & Reflection Endpoint
app.post('/api/gemini/generate', async (req: Request, res: Response) => {
  try {
    // Defensive Payload Ingestion (Null-Safe Destructuring)
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const history = Array.isArray(body.history) ? body.history : [];
    const mode = typeof body.mode === 'string' ? body.mode : 'reflect';
    const entryTitle = typeof body.title === 'string' ? body.title : 'Reflection';

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    // Determine system behavior by mode
    let modeInstruction = '';
    switch (mode) {
      case 'reflect':
        modeInstruction = `You are an insightful, empathetic, and thoughtful reflection partner. Listen deeply, validate feelings gently, offer a grounded perspective, and ask 1-2 open-ended Socratic questions that help the user explore their thoughts more deeply. Avoid toxic positivity or robotic generic advice.`;
        break;
      case 'summarize':
        modeInstruction = `You are a synthesis specialist. Provide a clear, cohesive summary of the user's reflection, extracting core insights, key emotional or decision-making themes, and structured takeaways.`;
        break;
      case 'brainstorm':
        modeInstruction = `You are a creative, strategic thinking partner. Generate constructive options, fresh angles, alternative perspectives, and actionable next steps or experiments based on the user's situation.`;
        break;
      case 'deepen':
        modeInstruction = `You are a deep philosophical and analytical inquiry coach. Challenge assumptions gently, point out blind spots or underlying motivations, and help the user discover root values or patterns.`;
        break;
      default:
        modeInstruction = `You are an articulate, respectful AI journal companion. Provide supportive, meaningful, and context-aware responses.`;
    }

    const systemInstruction = `You are ReflectAI, an executive reflection companion and private journal assistant.
Current Entry Focus: "${entryTitle}"
Mode: ${mode}
${modeInstruction}

Formatting guidelines:
- Use clean Markdown with paragraphs, bullet points, or bold headers where appropriate.
- Keep tone composed, warm, articulate, and respectful.
- At the end of your response, if helpful, include a small section labeled "**🌱 Questions to Ponder**" with 1-2 sharp follow-up prompts.`;

    // Construct conversation contents for Gemini
    const contents: any[] = [];

    // Add prior turn history
    for (const msg of history) {
      if (msg && typeof msg.content === 'string' && msg.content.trim()) {
        contents.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content.trim() }],
        });
      }
    }

    // Add current user prompt
    contents.push({
      role: 'user',
      parts: [{ text: prompt }],
    });

    const result = await generateContentWithFallback({
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    return res.json({
      reply: result.text,
      modelUsed: result.modelUsed,
      mode,
    });
  } catch (error: any) {
    console.error('Error generating AI reflection:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate reflection with Gemini.',
    });
  }
});

// 4. AI Title & Quick Summary Generator Endpoint
app.post('/api/gemini/summarize', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const text = typeof body.text === 'string' ? body.text.trim() : '';

    if (!text) {
      return res.status(400).json({ error: 'Text is required for summarization.' });
    }

    const prompt = `Analyze this journal entry / reflection and return a JSON object with:
1. "title": A concise, evocative title (3 to 6 words) capturing the essence of the reflection.
2. "summary": A brief 1 to 2 sentence synthesis of the main idea.
3. "tags": An array of 2 to 4 short keyword tags (e.g. ["Mindset", "Career", "Gratitude"]).

Journal content:
"""
${text.slice(0, 3000)}
"""

Return ONLY valid JSON matching this exact structure:
{"title": "...", "summary": "...", "tags": ["...", "..."]}`;

    const result = await generateContentWithFallback({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.3,
      },
    });

    let parsed = { title: 'Untitled Reflection', summary: '', tags: [] };
    try {
      parsed = JSON.parse(result.text);
    } catch {
      // fallback
      parsed = {
        title: text.slice(0, 30) + '...',
        summary: text.slice(0, 120) + '...',
        tags: ['Reflection'],
      };
    }

    return res.json({
      ...parsed,
      modelUsed: result.modelUsed,
    });
  } catch (error: any) {
    console.error('Error summarizing reflection:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to summarize reflection.',
    });
  }
});

// Vite middleware & Static serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] ReflectAI running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
