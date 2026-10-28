import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || '3000', 10);
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Server-side Gemini initialization with required User-Agent header
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Helper for delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Health check endpoint
app.get('/api/gemini/health', (_req, res) => {
  res.json({
    status: 'ok',
    hasKey: !!apiKey,
    models: {
      defaultChat: 'gemini-3.8-flash',
      fastChat: 'gemini-3.1-flash-lite',
      complexChat: 'gemini-4-argon',
      transcribe: 'gemini-3.5-transcribe',
    },
  });
});

// Multi-turn Gemini Chat endpoint
app.post('/api/gemini/chat', async (req, res) => {
  try {
    const { messages, systemInstruction, model } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required.' });
    }

    if (!apiKey) {
      return res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
    }

    // Model selection based on user request:
    // - gemini-3.8-flash (General tasks - default)
    // - gemini-3.1-flash-lite (Fast tasks)
    // - gemini-4-argon (Complex tasks)
    const preferredModel = model || 'gemini-3.8-flash';

    // Format conversation history for Gemini multi-turn
    const contents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === 'model' || m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const config: any = {};
    if (systemInstruction) {
      config.systemInstruction = systemInstruction;
    }

    // Execute with retry & fallback if temporary 503 spike occurs on primary model
    let replyText = '';
    let actualModel = preferredModel;
    let switched = false;

    try {
      const response = await ai.models.generateContent({
        model: preferredModel,
        contents,
        config,
      });
      replyText = response.text || '';
    } catch (primaryErr: any) {
      console.warn(`[Gemini API] Primary call with ${preferredModel} failed:`, primaryErr?.message || primaryErr);
      
      const isUnavailable =
        primaryErr?.status === 503 ||
        (typeof primaryErr?.message === 'string' && primaryErr.message.includes('503'));

      // If it's a 503 or transient failure and wasn't lite, retry once or fallback to gemini-3.1-flash-lite
      if (isUnavailable && preferredModel !== 'gemini-3.1-flash-lite') {
        console.log('[Gemini API] Retrying with fast model: gemini-3.1-flash-lite');
        await delay(500);
        try {
          const fallbackRes = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents,
            config,
          });
          replyText = fallbackRes.text || '';
          actualModel = 'gemini-3.1-flash-lite';
          switched = true;
        } catch (fallbackErr: any) {
          throw new Error(fallbackErr?.message || 'Gemini service temporarily unavailable. Please retry.');
        }
      } else {
        throw primaryErr;
      }
    }

    return res.json({
      reply: replyText,
      model: actualModel,
      switched,
    });
  } catch (error: any) {
    console.error('[Gemini Chat Error]:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate response from Gemini AI.',
    });
  }
});

// Audio Transcription endpoint using gemini-3.5-transcribe with robust audio part extraction
app.post('/api/gemini/transcribe', async (req, res) => {
  try {
    const { audioData, mimeType, prompt, format } = req.body;

    if (!audioData) {
      return res.status(400).json({ error: 'Audio data is required.' });
    }

    if (!apiKey) {
      return res.status(500).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
    }

    // Clean base64 string if it contains data URI prefix
    let cleanBase64 = audioData;
    if (audioData.includes('base64,')) {
      cleanBase64 = audioData.split('base64,')[1];
    }
    cleanBase64 = cleanBase64.replace(/\s+/g, '');

    // Normalize MIME type (strip parameters like ;codecs=opus)
    let resolvedMime = mimeType || 'audio/webm';
    if (resolvedMime.includes(';')) {
      resolvedMime = resolvedMime.split(';')[0].trim();
    }

    const audioPart = {
      inlineData: {
        mimeType: resolvedMime,
        data: cleanBase64,
      },
    };

    const instructionPrompt =
      prompt ||
      'Transcribe this audio recording accurately word-for-word. If medical terminology, medicine names, dosages, clinical symptoms, or Urdu/English terms are spoken, format them accurately with standard clinical terminology.';

    let transcription = '';
    let usedModel = 'gemini-3.5-transcribe';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [audioPart, { text: instructionPrompt }],
        },
      });

      // Extract transcription text: gemini-3.5-transcribe returns text inside candidate parts
      if (response.text) {
        transcription = response.text;
      } else if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if ((part as any).audioTranscription?.text) {
            transcription += (transcription ? ' ' : '') + (part as any).audioTranscription.text;
          } else if (part.text) {
            transcription += (transcription ? ' ' : '') + part.text;
          }
        }
      }
    } catch (primaryErr: any) {
      console.warn('[Gemini Transcribe primary model failed, attempting fallback]:', primaryErr?.message);
      // Fallback model if primary experiences transient issues
      try {
        usedModel = 'gemini-3.8-flash';
        const fallbackResponse = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: {
            parts: [audioPart, { text: instructionPrompt }],
          },
        });
        transcription = fallbackResponse.text || '';
      } catch (fallbackErr: any) {
        console.error('[Gemini Transcribe fallback failed]:', fallbackErr?.message);
        throw primaryErr;
      }
    }

    return res.json({
      transcription: transcription.trim(),
      model: usedModel,
    });
  } catch (error: any) {
    console.error('[Gemini Transcribe Error]:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to transcribe audio with Gemini 3.5.',
    });
  }
});

// Vite middleware in dev or static files in production
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AHC Cloud Hospital Full-Stack Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
