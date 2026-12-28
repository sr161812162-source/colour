import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface ResolvedColorPayload {
  recognized: boolean;
  hex: string;
  label: string;
  description: string;
}

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;
const colorCache = new Map<string, ResolvedColorPayload>();

async function resolveColorWithGemini(query: string): Promise<ResolvedColorPayload> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Color interpretation service is not configured.');
  }

  const cacheKey = query.toLowerCase();
  const cached = colorCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const interaction = await ai.interactions.create({
    model: 'gemini-3.5-flash-lite',
    system_instruction: [
      'You are an expert color scientist and pigment archivist.',
      'Given any word, typo, compound phrase, object, mood, or poetic description of a color,',
      'return the single most accurate representative sRGB hex code (#RRGGBB).',
      'Always correct spelling mistakes silently in the clean label (e.g., "electric magneta" -> "Electric Magenta").',
      'For vivid/electric/neon modifiers, choose high-saturation authentic sRGB hex values.',
      'Only set recognized=false if the input is pure random keyboard mash or completely unrelated to visual color (e.g., "asdfghjkl", "12345").',
      'Keep label concise (1-4 words, Title Case) and description to one short plain sentence (under 14 words).',
    ].join(' '),
    input: `Interpret this color description into a hex code: "${query}"`,
    generation_config: {
      thinking_level: 'minimal',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          recognized: {
            type: 'boolean',
            description: 'True if the text can be meaningfully interpreted as a color.',
          },
          hex: {
            type: 'string',
            description: 'Six-digit uppercase hex code starting with #, e.g. #C7EA46.',
          },
          label: {
            type: 'string',
            description: 'Clean 1-4 word Title Case name for the resolved color.',
          },
          description: {
            type: 'string',
            description: 'Short plain-language description of the hue, lightness, and saturation.',
          },
        },
        required: ['recognized', 'hex', 'label', 'description'],
      },
    },
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Color interpretation returned an empty response.');
  }

  const parsed = JSON.parse(text) as Partial<ResolvedColorPayload>;
  if (typeof parsed.recognized !== 'boolean') {
    throw new Error('Color interpretation returned invalid data.');
  }

  if (!parsed.recognized) {
    return {
      recognized: false,
      hex: '',
      label: query,
      description: 'Could not interpret that phrase as a color.',
    };
  }

  const hex = typeof parsed.hex === 'string' ? parsed.hex.trim() : '';
  if (!HEX_REGEX.test(hex)) {
    throw new Error('Color interpretation returned an invalid hex value.');
  }

  const resolvedPayload: ResolvedColorPayload = {
    recognized: true,
    hex: hex.toLowerCase(),
    label: typeof parsed.label === 'string' && parsed.label.trim() ? parsed.label.trim() : query,
    description: typeof parsed.description === 'string' ? parsed.description.trim() : '',
  };

  if (colorCache.size > 500) {
    const oldestKey = colorCache.keys().next().value;
    if (oldestKey) colorCache.delete(oldestKey);
  }
  colorCache.set(cacheKey, resolvedPayload);
  return resolvedPayload;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/resolve-color', async (req, res) => {
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!rawQuery) {
      res.status(400).json({ error: 'Please enter a color word or description.' });
      return;
    }
    if (rawQuery.length > 120) {
      res.status(400).json({ error: 'Please keep color descriptions under 120 characters.' });
      return;
    }

    try {
      const result = await resolveColorWithGemini(rawQuery);
      res.json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to interpret that color description right now.';
      console.error('[resolve-color] error:', message);
      res.status(502).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
