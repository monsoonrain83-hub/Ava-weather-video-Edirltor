import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

// Direct download of the complete Markdown code + prompt bundle
app.get('/api/download-code-md', (_req, res) => {
  const mdPath = path.resolve(__dirname, 'AVA_STUDIO_FULL_CODE.md');
  if (!fs.existsSync(mdPath)) {
    res.status(404).json({ error: 'فایل Markdown کدها یافت نشد.' });
    return;
  }
  res.download(mdPath, 'AVA_STUDIO_FULL_CODE.md');
});

// Direct download of exactly the 16 core source files in one Markdown file
app.get('/api/download-16-md', (_req, res) => {
  const mdPath = path.resolve(__dirname, 'AVA_STUDIO_16_FILES.md');
  if (!fs.existsSync(mdPath)) {
    res.status(404).json({ error: 'فایل ۱۶ قسمت کدها یافت نشد.' });
    return;
  }
  res.download(mdPath, 'AVA_STUDIO_16_FILES.md');
});

// Server-side AI Editing Assistant endpoint using @google/genai Interactions API
app.post('/api/ai-assistant', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error: 'کلید API سرویس هوشمند تنظیم نشده است. لطفاً کلید را در بخش Secrets پنل تنظیمات بررسی کنید.',
    });
    return;
  }

  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  const projectSummary = req.body?.projectSummary && typeof req.body.projectSummary === 'object'
    ? req.body.projectSummary
    : {};

  if (!prompt) {
    res.status(400).json({ error: 'متن دستور خالی است.' });
    return;
  }

  if (prompt.length > 2000) {
    res.status(400).json({ error: 'متن دستور بیش از حد طولانی است.' });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = `شما دستیار هوشمند تدوین و موشن‌گرافیک «آوا استودیو» هستید.
وظیفه شما تبدیل دستور فارسی کاربر به یک فهرست ساختاریافته از اکشن‌های قابل ویرایش روی تایم‌لاین، پنل‌ها، لایه‌های GIS هواشناسی، صدا و زیرنویس است.
قوانین مهم:
1. هیچ داده جغرافیایی، محدوده بارش، یا مسیر سامانه را بدون داده معتبر جعل نکنید. فقط از لایه‌های تعریف‌شده (fars_border, iran_border, storm_track, cities_fars, snow_zone, warning_zone, h_l_centers, contour_draw) استفاده کنید.
2. اکشن‌های مجاز:
   - "set_layout": تغییر چیدمان پنل‌ها (layoutPreset: "single" | "split_h" | "split_v" | "triple" | "quad" | "pip" | "asymmetric")
   - "zoom_panel": زوم و پن روی یک پنل مشخص (panelIndex: 0..3, zoom: 1..4, panX: -1..1, panY: -1..1, addKeyframe: true/false, targetTime: seconds)
   - "toggle_linked_view": همگام‌سازی دوربین دو یا چند پنل (enabled: boolean)
   - "enable_gis_layer": فعال/غیرفعال کردن لایه GIS (layerKey, animated: boolean)
   - "highlight_city": برجسته‌سازی یک شهر (cityName: "شیراز" | "استهبان" | "فسا" | "جهرم" | "مرودشت" | "کازرون" | "آباده" | "لار" | "داراب")
   - "set_aspect_ratio": تغییر نسبت تصویر بوم (aspectRatio: "9:16" | "16:9" | "1:1" | "4:5" | "4:3")
   - "audio_ducking": کاهش خودکار موسیقی هنگام گویندگی (duckDb: number)
   - "add_subtitle": افزودن یا برجسته‌سازی یک زیرنویس (text: string, startSec: number, durationSec: number)
   - "add_marker": افزودن نشانگر روی تایم‌لاین (label: string, timeSec: number)
   - "switch_panel_map": تغییر نقشه داخل پنل (panelIndex: number, mapKey: "synoptic_500" | "ecmwf" | "gfs" | "satellite" | "radar")
   - "apply_transition": اعمال ترنزیشن (transition: "dissolve" | "wipe" | "zoom" | "slide" | "fade")
3. پاسخ summary را کوتاه، روشن و به زبان فارسی بنویسید.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: JSON.stringify({
        userCommand: prompt,
        currentProject: projectSummary,
      }),
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description: 'توضیح کوتاه فارسی درباره اکشن‌های پیشنهادی',
            },
            actions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: {
                    type: 'string',
                    description: 'نوع اکشن از فهرست مجاز',
                  },
                  label: {
                    type: 'string',
                    description: 'عنوان فارسی کوتاه برای نمایش به کاربر',
                  },
                  layoutPreset: { type: 'string' },
                  panelIndex: { type: 'integer' },
                  zoom: { type: 'number' },
                  panX: { type: 'number' },
                  panY: { type: 'number' },
                  addKeyframe: { type: 'boolean' },
                  targetTime: { type: 'number' },
                  enabled: { type: 'boolean' },
                  layerKey: { type: 'string' },
                  animated: { type: 'boolean' },
                  cityName: { type: 'string' },
                  aspectRatio: { type: 'string' },
                  duckDb: { type: 'number' },
                  text: { type: 'string' },
                  startSec: { type: 'number' },
                  durationSec: { type: 'number' },
                  timeSec: { type: 'number' },
                  mapKey: { type: 'string' },
                  transition: { type: 'string' },
                },
                required: ['type', 'label'],
              },
            },
            warnings: {
              type: 'array',
              items: { type: 'string' },
              description: 'هشدار علمی یا یادآوری عدم جعل داده جغرافیایی در صورت لزوم',
            },
          },
          required: ['summary', 'actions'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'پاسخ معتبری از سرویس هوشمند دریافت نشد.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'خطای نامشخص در پردازش دستور هوشمند';
    res.status(500).json({
      error: `خطا در ارتباط با دستیار هوشمند: ${message}`,
    });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ava Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
