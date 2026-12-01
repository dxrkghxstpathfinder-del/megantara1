import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

function getGeminiClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/ai/status', (_req, res) => {
  res.json({
    configured: isGeminiConfigured(),
    model: isGeminiConfigured() ? 'gemini-4-hydrogen' : null,
  });
});

app.post('/api/ai/analyze-audience', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      configured: false,
      error: 'API Gemini AI belum dikonfigurasi pada server. Sistem menggunakan mesin analisis aturan deterministik.',
    });
    return;
  }

  try {
    const body = req.body as {
      campaignName?: unknown;
      focus?: unknown;
      objective?: unknown;
      targetPlatforms?: unknown;
      summaryStats?: unknown;
    };

    if (
      typeof body?.campaignName !== 'string' ||
      typeof body?.focus !== 'string' ||
      typeof body?.objective !== 'string' ||
      !Array.isArray(body?.targetPlatforms) ||
      typeof body?.summaryStats !== 'object' ||
      body.summaryStats === null
    ) {
      res.status(400).json({ error: 'Payload analisis audiens tidak valid.' });
      return;
    }

    const prompt = `Analisis ringkasan data audiens kampanye digital berikut dalam Bahasa Indonesia yang ringkas, objektif, dan berbasis data:
Kampanye: ${body.campaignName.slice(0, 150)}
Fokus: ${body.focus.slice(0, 200)}
Tujuan: ${body.objective.slice(0, 400)}
Target Platform: ${body.targetPlatforms.slice(0, 10).map(String).join(', ')}
Statistik Agregat Audiens: ${JSON.stringify(body.summaryStats).slice(0, 2500)}

Berikan insight kelayakan audiens, pola perilaku utama, serta rekomendasi pendekatan komunikasi untuk setiap segmen dominan.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah analis strategi pemasaran digital senior. Jawab dalam Bahasa Indonesia profesional, terstruktur, tanpa hiperbola, dan berbasis angka statistik yang diberikan.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            readinessSummary: {
              type: Type.STRING,
              description: 'Ringkasan evaluasi kesesuaian data audiens terhadap target kampanye.',
            },
            keyPatterns: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Maksimal 4 temuan pola perilaku & minat utama.',
            },
            communicationAdvice: {
              type: Type.STRING,
              description: 'Rekomendasi pendekatan komunikasi utama.',
            },
          },
          required: ['readinessSummary', 'keyPatterns', 'communicationAdvice'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({ configured: true, analysis: parsed });
  } catch (err) {
    console.error('Gemini audience analysis error:', err);
    res.status(502).json({
      error: 'Gagal memproses analisis dengan layanan Gemini AI. Silakan gunakan analisis aturan lokal atau coba lagi.',
    });
  }
});

app.post('/api/ai/recommend-strategy', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      configured: false,
      error: 'API Gemini AI belum dikonfigurasi pada server.',
    });
    return;
  }

  try {
    const body = req.body as {
      campaignName?: unknown;
      focus?: unknown;
      objective?: unknown;
      productOrService?: unknown;
      segmentName?: unknown;
      characteristics?: unknown;
      interestsAndBehavior?: unknown;
      preferredPlatform?: unknown;
    };

    if (
      typeof body?.campaignName !== 'string' ||
      typeof body?.segmentName !== 'string' ||
      typeof body?.characteristics !== 'string'
    ) {
      res.status(400).json({ error: 'Payload rekomendasi strategi tidak valid.' });
      return;
    }

    const prompt = `Susun strategi pesan dan media kampanye digital dalam Bahasa Indonesia berdasarkan data berikut:
Kampanye: ${body.campaignName.slice(0, 150)}
Produk/Layanan: ${String(body.productOrService ?? '').slice(0, 150)}
Fokus: ${String(body.focus ?? '').slice(0, 200)}
Tujuan: ${String(body.objective ?? '').slice(0, 400)}
Segmen Target: ${body.segmentName.slice(0, 120)}
Karakteristik: ${body.characteristics.slice(0, 400)}
Minat & Perilaku: ${String(body.interestsAndBehavior ?? '').slice(0, 400)}
Preferensi Platform: ${String(body.preferredPlatform ?? '').slice(0, 60)}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'Anda adalah Digital Campaign Strategist. Buat rekomendasi pesan utama, gaya komunikasi, jenis konten, platform, jadwal publikasi, dan CTA yang spesifik dalam Bahasa Indonesia.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            keyMessage: { type: Type.STRING },
            communicationStyle: { type: Type.STRING },
            contentType: { type: Type.STRING },
            recommendedPlatform: { type: Type.STRING },
            recommendedSchedule: { type: Type.STRING },
            cta: { type: Type.STRING },
          },
          required: [
            'keyMessage',
            'communicationStyle',
            'contentType',
            'recommendedPlatform',
            'recommendedSchedule',
            'cta',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({ configured: true, recommendation: parsed });
  } catch (err) {
    console.error('Gemini strategy recommendation error:', err);
    res.status(502).json({
      error: 'Gagal menghasilkan rekomendasi strategi dari Gemini AI.',
    });
  }
});

async function startServer() {
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LensaAudiens server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
