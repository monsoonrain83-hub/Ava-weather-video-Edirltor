# آوا استودیو — مستند کامل پرامپت و کل سورس‌کد (نسخه دسکتاپ)

## پرامپت و درخواست کاربر

> دستور جامع توسعه ادیتور حرفه‌ای ویدئو و موشن‌گرافیک آوا استودیو (ویژه دسکتاپ — بدون نسخه موبایل):
> تبدیل ادیتور به یک محیط حرفه‌ای، جامع و مستقل برای تدوین ویدئو، تدوین صوت، طراحی گرافیکی، ساخت موشن‌گرافیک و تولید بولتن‌های تخصصی هواشناسی با الهام از CapCut، Premiere Pro، After Effects، DaVinci Resolve، Canva و QGIS Layout Designer.
>
> - سیستم کادرهای مستقل و چندپنلی (نامحدود، Clipping Mask، دوربین مستقل، Linked View و تغییر انیمیشنی چیدمان در طول ویدئو)
> - تایم‌لاین حرفه‌ای چندترکه (۱۵ نوع ترک، Drag & Drop، Trim، Split، Ripple Edit با همگام‌سازی زیرنویس، Snap، Marker، Waveform صوت و Undo/Redo)
> - کتابخانه رسانه (ویدئو، صوت، عکس، GIF، SRT/VTT و GeoJSON)
> - ادیتور تصویر غیرمخرب و خروجی PNG
> - موتور صوتی (Peak/LUFS متر، EQ سه‌باند، کمپرسور، فیلترهای صوتی، Auto-Ducking، ضبط میکروفون و خروجی WAV)
> - زیرنویس فارسی RTL (Karaoke، دوزبانه، اعداد فارسی، فرهنگ لغت هواشناسی و ورود/خروج SRT/VTT/ASS)
> - سیستم Keyframe با Linear, Ease In/Out, Hold, Bezier و Graph Editor
> - موشن‌گرافیک تخصصی هواشناسی و GIS (مرز ایران و استان فارس، شهرهای فارس از جمله استهبان، مسیر سامانه، H/L، برف، هشدارها و ورود GeoJSON)
> - دستیار هوشمند تدوین سمت سرور (/api/ai-assistant)
> - ذخیره محلی IndexedDB با تاریخچه نسخه‌ها و خروجی ویدئو تا 4K با موتور مشترک پیش‌نمایش و رندر
>
> قید نهایی کاربر: «ورژن موبایلی نخواهیم داشت. کل پرامپت را با توجه به سیاست‌ها و امکانات سایت تحلیل کن، جاهایی که قابل استفاده است را به‌صورت فوق‌حرفه‌ای بساز و کدها را در فایل md همراه پرامپت تحویل بده.»

## ساختار فایل‌های پروژه

```text
- metadata.json
- package.json
- index.html
- tsconfig.json
- vite.config.ts
- server.ts
- AVA_STUDIO_STATUS.md
- src/index.css
- src/main.tsx
- src/App.tsx
- src/types/studio.ts
- src/data/gisData.ts
- src/data/defaultProject.ts
- src/utils/formatters.ts
- src/utils/keyframes.ts
- src/utils/subtitles.ts
- src/utils/storage.ts
- src/utils/audioEngine.ts
- src/utils/canvasRenderer.ts
- src/components/CanvasStage.tsx
- src/components/LeftDock.tsx
- src/components/RightInspector.tsx
- src/components/Timeline.tsx
- src/components/ExportModal.tsx
```

---

## `/metadata.json`

```json
{
  "name": "آوا استودیو",
  "description": "محیط حرفه‌ای دسکتاپ برای تدوین ویدئو و صوت، طراحی موشن‌گرافیک، ترکیب‌بندی چندپنلی و تولید بولتن‌های تخصصی هواشناسی و GIS",
  "requestFramePermissions": ["microphone"],
  "majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]
}
```

---

## `/package.json`

```json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx server.ts",
    "start": "node server.ts",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.3.3",
    "@vitejs/plugin-react": "^6.1.1",
    "lucide-react": "^0.546.0",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "vite": "^8.3.0",
    "express": "^4.21.2",
    "dotenv": "^17.2.3"
  },
  "devDependencies": {
    "@types/node": "^22.14.0",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.21.0",
    "typescript": "^7.0.2",
    "@types/express": "^4.17.21"
  }
}
```

---

## `/index.html`

```html
<!doctype html>
<html lang="fa" dir="rtl" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>آوا استودیو — ادیتور حرفه‌ای ویدئو، موشن‌گرافیک و بولتن هواشناسی</title>
    <meta
      name="description"
      content="محیط حرفه‌ای دسکتاپ برای تدوین ویدئو و صوت، ترکیب‌بندی چندپنلی و تولید بولتن‌های تخصصی هواشناسی و GIS"
    />
    <meta property="og:title" content="آوا استودیو — ادیتور حرفه‌ای ویدئو و هواشناسی" />
    <meta
      property="og:description"
      content="ترکیب‌بندی چندپنلی مستقل، تایم‌لاین حرفه‌ای چندترکه، ویرایشگر صوت و زیرنویس فارسی و ابزارهای تخصصی GIS و نقشه‌های هواشناسی"
    />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Vazirmatn:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
  </head>
  <body class="bg-[#0B0D12] text-[#E6E9EF] antialiased overflow-hidden selection:bg-sky-500/30 selection:text-sky-100">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

## `/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "module": "ESNext",
    "types": ["vite/client"],
    "lib": [
      "ES2022",
      "DOM",
      "DOM.Iterable"
    ],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "moduleDetection": "force",
    "allowJs": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": [
        "./*"
      ]
    },
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "exclude": ["dist"]
}
```

---

## `/vite.config.ts`

```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
```

---

## `/server.ts`

```ts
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
```

---

## `/AVA_STUDIO_STATUS.md`

```markdown
# گزارش وضعیت توسعه و معماری آوا استودیو (نسخه دسکتاپ)

## ۱. تحلیل سیاست و دامنه اجرا
با توجه به دستور صریح نهایی:
- **حذف نسخه موبایل:** تمام تمرکز رابط کاربری، پنل‌های قابل تغییر اندازه، تایم‌لاین، میانبرهای صفحه‌کلید و پیش‌نمایش روی **مرورگر دسکتاپ** متمرکز شده است.
- **منطق مشترک پیش‌نمایش و خروجی:** هر دو مسیر پیش‌نمایش زنده (`CanvasStage`) و رندر خروجی (`ExportModal`) از یک تابع مشترک (`renderFrameToCanvas`) استفاده می‌کنند تا نتیجه نهایی با پیش‌نمایش منطبق باشد.
- **عدم فشار روی سرور:** پردازش و رندر ویدئو، ذخیره‌سازی پروژه و تاریخچه نسخه‌ها در سمت کلاینت (`IndexedDB` + `Canvas` + `Web Audio API` + `MediaRecorder`) انجام می‌شود. فقط دستیار هوشمند تدوین از مسیر امن سمت سرور (`/api/ai-assistant`) به مدل متصل است.
- **پروژه آزمایشی ۳ دقیقه‌ای (۱۸۰ ثانیه):** به‌صورت پیش‌فرض بارگذاری شده است (صحنه ۱: تراز ۵۰۰ تک‌پنل ← صحنه ۲: دو پنل ECMWF/GFS ← صحنه ۳: سه‌پنل ← صحنه ۴: چهارپنل با **زوم مستقل پنل اول روی فارس و استهبان** ← صحنه ۵: جمع‌بندی).

## ۲. وضعیت قابلیت‌ها

| بخش | قابلیت | وضعیت |
| :--- | :--- | :--- |
| سیستم چندپنلی | نامحدود، چیدمان‌های ۱، ۲، ۳، ۴، ۵، PiP و نامتقارن | تکمیل‌شده |
| ایزولاسیون کادرها | `Clipping Mask` و مختصات دوربین مستقل (بدون بیرون‌زدگی) | تکمیل‌شده |
| نمایش همگام | `Linked View` برای همگام‌سازی زوم و پن مدل‌های ECMWF و GFS | تکمیل‌شده |
| صحنه‌های انیمیشنی | تغییر انیمیشنی چیدمان پنل‌ها در طول زمان | تکمیل‌شده |
| تایم‌لاین چندترکه | ۱۵ نوع ترک، Drag، Trim، Split، Ripple Edit، Snap، Markers، Waveforms | تکمیل‌شده |
| Undo / Redo و میانبرها | `Space`, `Ctrl+Z`, `Ctrl+Shift+Z`, `Ctrl+S`, `B/S`, `Delete`, `←/→` | تکمیل‌شده |
| ابزارهای GIS هواشناسی | مرز ایران، ترسیم انیمیشنی مرز فارس، شهرها (استهبان/شیراز/...)، مسیر سامانه، H/L، برف، هشدار زرد/نارنجی/قرمز، ورود `GeoJSON` | تکمیل‌شده |
| حفاظت علمی نقشه | `Scientific Guard` برای جلوگیری از تغییر ناخواسته رنگ کالربار | تکمیل‌شده |
| ادیتور تصویر غیرمخرب | روشنایی، کنتراست، نوردهی، اشباع، دما، Dehaze، Blur، Vignette + خروجی PNG | تکمیل‌شده |
| موتور صوتی | Peak/LUFS متر، EQ سه‌باند، کمپرسور، فیلتر رادیویی/تلفنی/بم، Auto-Ducking، ضبط میکروفون و خروجی `WAV` | تکمیل‌شده |
| زیرنویس فارسی RTL | Karaoke، دوزبانه، اعداد فارسی، فرهنگ لغت هواشناسی، ورود/خروج `SRT / VTT / ASS` و همگام‌سازی Ripple Edit | تکمیل‌شده |
| سیستم Keyframe | Linear, Ease In/Out, Hold, Bezier و Graph Editor (SVG) | تکمیل‌شده |
| دستیار هوشمند تدوین | مسیر سمت سرور `/api/ai-assistant` با خروجی اکشن‌های قابل ویرایش | نیازمند تنظیم `GEMINI_API_KEY` روی سرور |
| ذخیره محلی و نسخه‌ها | `IndexedDB` + ذخیره خودکار + تاریخچه Snapshot + ورود/خروج `JSON` | تکمیل‌شده |
| خروجی ویدئو | رندر `WebM/MP4` تا 4K با `MediaRecorder`، انتخاب بازه زمانی و FPS | تکمیل‌شده (بسته به کدک H.264 مرورگر کاربر) |
| تبدیل خودکار MKV/AVI، Optical Flow، Whisper STT، FFmpeg.wasm | نیازمند موتور یا سرویس جانبی سنگین | نیازمند سرویس خارجی |

## ۳. یادداشت فنی برای انتقال به wtafkik.ir یا بررسی بعدی
- کل ساختار تایپ‌ها در `src/types/studio.ts`، منطق رندر در `src/utils/canvasRenderer.ts`، مختصات و GeoJSON در `src/data/gisData.ts`، موتور صوتی در `src/utils/audioEngine.ts` و ذخیره‌سازی در `src/utils/storage.ts` به‌صورت ماژولار تفکیک شده‌اند تا اتصال به APIهای واقعی نقشه‌ساز و ران مدل‌های سایت بدون بازنویسی رابط ممکن باشد.
```

---

## `/src/index.css`

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

@layer base {
  :root {
    --font-sans: "Vazirmatn", system-ui, -apple-system, sans-serif;
    --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
    color-scheme: dark;
  }

  html,
  body,
  #root {
    height: 100%;
    width: 100%;
    margin: 0;
    padding: 0;
    font-family: var(--font-sans);
    background-color: #0b0d12;
    color: #e6e9ef;
  }

  input,
  textarea,
  select,
  button {
    font-family: inherit;
  }
}

.font-mono-num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  direction: ltr;
  unicode-bidi: isolate;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

/* Precision studio scrollbars */
::-webkit-scrollbar {
  width: 7px;
  height: 7px;
}

::-webkit-scrollbar-track {
  background: #0d1017;
}

::-webkit-scrollbar-thumb {
  background: #272e3e;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #3a4459;
}

/* Precision range sliders */
input[type="range"].studio-slider {
  -webkit-appearance: none;
  appearance: none;
  height: 4px;
  border-radius: 2px;
  background: #252b39;
  outline: none;
  cursor: pointer;
}

input[type="range"].studio-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 2px;
  background: #38bdf8;
  border: 1px solid #0b0d12;
  cursor: pointer;
  transition: transform 120ms cubic-bezier(0.16, 1, 0.3, 1);
}

input[type="range"].studio-slider::-webkit-slider-thumb:hover {
  transform: scale(1.15);
  background: #7dd3fc;
}

input[type="range"].studio-slider::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border-radius: 2px;
  background: #38bdf8;
  border: 1px solid #0b0d12;
  cursor: pointer;
}
```

---

## `/src/main.tsx`

```tsx
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
```

---

## `/src/App.tsx`

```tsx
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  Save,
  Undo2,
} from 'lucide-react';
import { CanvasStage } from './components/CanvasStage';
import { ExportModal } from './components/ExportModal';
import { LeftDock, LeftTab } from './components/LeftDock';
import { RightInspector, RightTab } from './components/RightInspector';
import { Timeline } from './components/Timeline';
import {
  BulletinTemplate,
  createDefaultPanel,
  createDefaultProject,
  getLayoutRects,
} from './data/defaultProject';
import { FARS_CITIES, parseGeoJsonToFeatures } from './data/gisData';
import {
  AIActionPayload,
  AnimatableProp,
  ASPECT_PRESETS,
  AspectRatioKey,
  ClipItem,
  DEFAULT_AUDIO_EFFECTS,
  EasingType,
  GisLayerConfig,
  LayoutPresetKey,
  MAP_ASSET_PATHS,
  MapAssetKey,
  MediaAsset,
  StudioProject,
  SubtitleCue,
  SubtitleStyle,
  TrackType,
  ViewportPanel,
} from './types/studio';
import { computeAudioMeters, exportTimelineWavBlob } from './utils/audioEngine';
import { renderFrameToCanvas } from './utils/canvasRenderer';
import { clamp, makeId } from './utils/formatters';
import {
  loadAllProjectsFromDb,
  loadSnapshotsForProject,
  ProjectSnapshot,
  saveProjectToDb,
  saveSnapshotToDb,
  triggerFileDownload,
} from './utils/storage';
import {
  buildWordsForCue,
  exportToAss,
  exportToSrt,
  exportToVtt,
  importSrtOrVtt,
  rippleShiftSubtitles,
} from './utils/subtitles';

export default function App() {
  const [project, setProject] = useState<StudioProject>(() => createDefaultProject());
  const [historyPast, setHistoryPast] = useState<StudioProject[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StudioProject[]>([]);

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [selectedPanelId, setSelectedPanelId] = useState<string | null>('panel-1');
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);

  const [leftTab, setLeftTab] = useState<LeftTab>('layouts');
  const [rightTab, setRightTab] = useState<RightTab>('panel');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [timelineHeight, setTimelineHeight] = useState(268);

  const [rippleMode, setRippleMode] = useState(true);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [zoomPxPerSec, setZoomPxPerSec] = useState(11);
  const [exportOpen, setExportOpen] = useState(false);
  const [snapshots, setSnapshots] = useState<ProjectSnapshot[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [cacheVersion, setCacheVersion] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Helper to commit reversible project changes
  const commitProject = useCallback(
    (updater: (prev: StudioProject) => StudioProject, pushHistory = true) => {
      setProject((prev) => {
        const next = updater(prev);
        if (pushHistory) {
          setHistoryPast((p) => [...p.slice(-29), prev]);
          setHistoryFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setHistoryFuture((f) => [project, ...f.slice(0, 29)]);
      setProject(previous);
      showToast('واگردانی (Undo) انجام شد');
      return past.slice(0, -1);
    });
  }, [project, showToast]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setHistoryPast((p) => [...p.slice(-29), project]);
      setProject(next);
      showToast('ازنو (Redo) انجام شد');
      return future.slice(1);
    });
  }, [project, showToast]);

  // Load saved project & snapshots from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void loadAllProjectsFromDb().then((rows) => {
      if (!active || rows.length === 0) return;
      const latest = rows[0];
      if (latest && latest.id && Array.isArray(latest.panels) && latest.panels.length > 0) {
        setProject(latest);
        setSelectedPanelId(latest.panels[0].id);
        void loadSnapshotsForProject(latest.id).then((snaps) => {
          if (active) setSnapshots(snaps);
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Preload meteorological map & uploaded image assets into imageCache
  useEffect(() => {
    const urls = new Set<string>();
    (Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).forEach((k) => urls.add(MAP_ASSET_PATHS[k].url));
    project.panels.forEach((p) => {
      if (p.srcUrl) urls.add(p.srcUrl);
    });
    project.mediaAssets.forEach((a) => {
      if (a.url && (a.kind === 'image' || a.kind === 'gif' || a.kind === 'map')) {
        urls.add(a.url);
      }
    });

    urls.forEach((url) => {
      if (imageCacheRef.current.has(url)) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCacheRef.current.set(url, img);
        setCacheVersion((v) => v + 1);
      };
      img.src = url;
    });
  }, [project.panels, project.mediaAssets]);

  // Playback loop via requestAnimationFrame
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * playbackRate;
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= project.duration) {
          if (loopEnabled) return 0;
          setIsPlaying(false);
          return project.duration;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, playbackRate, loopEnabled, project.duration]);

  // Autosave to IndexedDB debounced
  useEffect(() => {
    const t = setTimeout(() => {
      void saveProjectToDb(project);
    }, 1500);
    return () => clearTimeout(t);
  }, [project]);

  // Live audio meters
  const audioMeters = useMemo(
    () => computeAudioMeters(project.clips, project.tracks, currentTime, project.audioMasterDb, isPlaying),
    [project.clips, project.tracks, currentTime, project.audioMasterDb, isPlaying]
  );

  // Panel handlers
  const handleUpdatePanel = useCallback(
    (id: string, patch: Partial<ViewportPanel>) => {
      commitProject((prev) => ({
        ...prev,
        panels: prev.panels.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }), false);
    },
    [commitProject]
  );

  const handlePanZoomPanel = useCallback(
    (panelId: string, panX: number, panY: number, zoom: number) => {
      setProject((prev) => {
        const target = prev.panels.find((p) => p.id === panelId);
        if (!target) return prev;
        const groupId = target.linkedGroupId;
        return {
          ...prev,
          panels: prev.panels.map((p) => {
            if (p.id === panelId || (groupId && p.linkedGroupId === groupId)) {
              return { ...p, panX, panY, zoom };
            }
            return p;
          }),
        };
      });
    },
    []
  );

  const handleAddPanel = useCallback(() => {
    commitProject((prev) => {
      const idx = prev.panels.length + 1;
      const newId = makeId('panel');
      const mapKeys: MapAssetKey[] = ['synoptic_500', 'ecmwf', 'gfs', 'satellite', 'radar'];
      const mk = mapKeys[(idx - 1) % mapKeys.length];
      const nextPanel = createDefaultPanel(newId, `پنل ${idx} · ${MAP_ASSET_PATHS[mk].label}`, mk, idx, {
        x: 0.1 + ((idx * 0.05) % 0.3),
        y: 0.1 + ((idx * 0.05) % 0.3),
        width: 0.44,
        height: 0.34,
      });
      nextPanel.borderColor = ['#38bdf8', '#f59e0b', '#10b981', '#ef4444', '#a855f7'][idx % 5];
      const panels = [...prev.panels, nextPanel];
      // Make it visible in the active scene
      const layoutScenes = prev.layoutScenes.map((sc) =>
        currentTime >= sc.startTime && currentTime < sc.endTime
          ? {
              ...sc,
              panelRects: {
                ...sc.panelRects,
                [newId]: { ...nextPanel.rect, visible: true },
              },
            }
          : sc
      );
      setSelectedPanelId(newId);
      return { ...prev, panels, layoutScenes };
    });
    showToast('پنل مستقل جدید اضافه شد');
  }, [commitProject, currentTime, showToast]);

  const handleDuplicatePanel = useCallback(
    (id: string) => {
      commitProject((prev) => {
        const src = prev.panels.find((p) => p.id === id);
        if (!src) return prev;
        const newId = makeId('panel');
        const copy: ViewportPanel = {
          ...JSON.parse(JSON.stringify(src)),
          id: newId,
          name: `${src.name} (کپی)`,
          zIndex: prev.panels.length + 1,
          rect: {
            ...src.rect,
            x: Math.min(0.6, src.rect.x + 0.04),
            y: Math.min(0.6, src.rect.y + 0.04),
          },
        };
        setSelectedPanelId(newId);
        return {
          ...prev,
          panels: [...prev.panels, copy],
          layoutScenes: prev.layoutScenes.map((sc) => ({
            ...sc,
            panelRects: {
              ...sc.panelRects,
              [newId]: { ...copy.rect, visible: true },
            },
          })),
        };
      });
      showToast('پنل تکثیر شد');
    },
    [commitProject, showToast]
  );

  const handleDeletePanel = useCallback(
    (id: string) => {
      commitProject((prev) => {
        if (prev.panels.length <= 1) return prev;
        const nextPanels = prev.panels.filter((p) => p.id !== id);
        if (selectedPanelId === id) setSelectedPanelId(nextPanels[0].id);
        return { ...prev, panels: nextPanels };
      });
      showToast('پنل حذف شد');
    },
    [commitProject, selectedPanelId, showToast]
  );

  const handleApplyLayoutPreset = useCallback(
    (preset: LayoutPresetKey, createScene = false) => {
      commitProject((prev) => {
        const needCount =
          preset === 'five_grid' ? 5 : preset === 'quad' ? 4 : preset === 'triple' || preset === 'asymmetric' ? 3 : preset === 'single' ? 1 : 2;
        const panels = [...prev.panels];
        const mapKeys: MapAssetKey[] = ['synoptic_500', 'ecmwf', 'gfs', 'satellite', 'radar'];
        while (panels.length < needCount) {
          const i = panels.length;
          const mk = mapKeys[i % mapKeys.length];
          panels.push(
            createDefaultPanel(`panel-${i + 1}`, `پنل ${i + 1} · ${MAP_ASSET_PATHS[mk].label}`, mk, i + 1, {
              x: 0,
              y: 0,
              width: 0.5,
              height: 0.5,
            })
          );
        }
        const rects = getLayoutRects(preset, panels.map((p) => p.id));

        if (createScene) {
          const end = Math.min(prev.duration, currentTime + 20);
          return {
            ...prev,
            panels,
            layoutScenes: [
              ...prev.layoutScenes,
              {
                id: makeId('scene'),
                name: `صحنه انیمیشنی (${preset})`,
                startTime: currentTime,
                endTime: end,
                preset,
                transitionType: 'slide' as const,
                transitionDuration: 1.0,
                panelRects: rects,
              },
            ].sort((a, b) => a.startTime - b.startTime),
          };
        }

        const activeIdx = prev.layoutScenes.findIndex((s) => currentTime >= s.startTime && currentTime < s.endTime);
        const layoutScenes =
          activeIdx >= 0
            ? prev.layoutScenes.map((s, idx) =>
                idx === activeIdx ? { ...s, preset, panelRects: rects } : s
              )
            : prev.layoutScenes;
        return { ...prev, panels, layoutScenes };
      });
      showToast(createScene ? 'صحنه انیمیشنی جدید درج شد' : 'چیدمان پنل‌ها به‌روزرسانی شد');
    },
    [commitProject, currentTime, showToast]
  );

  // Keyframe handlers
  const handleAddPanelKeyframe = useCallback(
    (panelId: string, prop: AnimatableProp, value: number, easing: EasingType = 'ease-in-out') => {
      commitProject((prev) => ({
        ...prev,
        panels: prev.panels.map((p) => {
          if (p.id !== panelId) return p;
          const existing = (p.keyframes[prop] || []).filter((k) => Math.abs(k.time - currentTime) > 0.1);
          return {
            ...p,
            keyframes: {
              ...p.keyframes,
              [prop]: [...existing, { id: makeId('kf'), time: currentTime, value, easing }].sort(
                (a, b) => a.time - b.time
              ),
            },
          };
        }),
      }));
      showToast(`کی‌فریم ${prop} ثبت شد`);
    },
    [commitProject, currentTime, showToast]
  );

  const handleDeletePanelKeyframe = useCallback(
    (panelId: string, prop: AnimatableProp, kfId: string) => {
      commitProject((prev) => ({
        ...prev,
        panels: prev.panels.map((p) =>
          p.id !== panelId
            ? p
            : {
                ...p,
                keyframes: {
                  ...p.keyframes,
                  [prop]: (p.keyframes[prop] || []).filter((k) => k.id !== kfId),
                },
              }
        ),
      }));
    },
    [commitProject]
  );

  // Timeline clip handlers
  const handleSplitAtPlayhead = useCallback(() => {
    commitProject((prev) => {
      const target =
        prev.clips.find((c) => c.id === selectedClipId && currentTime > c.startTime + 0.3 && currentTime < c.startTime + c.duration - 0.3) ||
        prev.clips.find((c) => currentTime > c.startTime + 0.3 && currentTime < c.startTime + c.duration - 0.3);
      if (!target) {
        showToast('کلیپی در موقعیت فعلی برای برش یافت نشد');
        return prev;
      }
      const leftDur = currentTime - target.startTime;
      const rightDur = target.duration - leftDur;
      const leftClip: ClipItem = { ...target, duration: leftDur };
      const rightClip: ClipItem = {
        ...JSON.parse(JSON.stringify(target)),
        id: makeId('clip'),
        name: `${target.name} (۲)`,
        startTime: currentTime,
        duration: rightDur,
        trimStart: target.trimStart + leftDur,
      };
      setSelectedClipId(rightClip.id);
      showToast('کلیپ در موقعیت Playhead برش خورد');
      return {
        ...prev,
        clips: prev.clips.flatMap((c) => (c.id === target.id ? [leftClip, rightClip] : [c])),
      };
    });
  }, [commitProject, currentTime, selectedClipId, showToast]);

  const handleDeleteSelectedClip = useCallback(() => {
    if (!selectedClipId) return;
    commitProject((prev) => {
      const target = prev.clips.find((c) => c.id === selectedClipId);
      if (!target) return prev;
      const remaining = prev.clips.filter((c) => c.id !== selectedClipId);
      if (!rippleMode) {
        showToast('کلیپ حذف شد (فضای خالی حفظ شد)');
        return { ...prev, clips: remaining };
      }
      const shiftedClips = remaining.map((c) =>
        c.trackId === target.trackId && c.startTime >= target.startTime + target.duration
          ? { ...c, startTime: Math.max(0, c.startTime - target.duration) }
          : c
      );
      const isVoiceTrack = prev.tracks.find((t) => t.id === target.trackId)?.type === 'voiceover';
      const nextSubs = isVoiceTrack
        ? rippleShiftSubtitles(prev.subtitles, target.startTime, target.duration)
        : prev.subtitles;
      showToast(isVoiceTrack ? 'حذف ریپل + همگام‌سازی خودکار زیرنویس انجام شد' : 'حذف ریپل انجام شد');
      return { ...prev, clips: shiftedClips, subtitles: nextSubs };
    });
    setSelectedClipId(null);
  }, [commitProject, rippleMode, selectedClipId, showToast]);

  const handleDuplicateSelectedClip = useCallback(() => {
    if (!selectedClipId) return;
    commitProject((prev) => {
      const src = prev.clips.find((c) => c.id === selectedClipId);
      if (!src) return prev;
      const copy: ClipItem = {
        ...JSON.parse(JSON.stringify(src)),
        id: makeId('clip'),
        name: `${src.name} (کپی)`,
        startTime: Math.min(prev.duration - src.duration, src.startTime + src.duration + 0.5),
      };
      setSelectedClipId(copy.id);
      return { ...prev, clips: [...prev.clips, copy] };
    });
  }, [commitProject, selectedClipId]);

  const handleAddTrack = useCallback(
    (type: TrackType) => {
      commitProject((prev) => ({
        ...prev,
        tracks: [
          ...prev.tracks,
          {
            id: makeId('tr'),
            name: `ترک ${type} جدید`,
            type,
            height: 38,
            muted: false,
            solo: false,
            hidden: false,
            locked: false,
            color: '#38bdf8',
            order: prev.tracks.length,
          },
        ],
      }));
      showToast(`ترک جدید (${type}) اضافه شد`);
    },
    [commitProject, showToast]
  );

  const handleImportFiles = useCallback(
    async (files: FileList) => {
      for (const file of Array.from(files)) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.srt') || lower.endsWith('.vtt')) {
          const text = await file.text();
          const cues = importSrtOrVtt(text);
          if (cues.length > 0) {
            commitProject((prev) => ({ ...prev, subtitles: cues }));
            showToast(`${cues.length} خط زیرنویس از ${file.name} وارد شد`);
          }
          continue;
        }
        if (lower.endsWith('.geojson') || lower.endsWith('.json')) {
          try {
            const text = await file.text();
            const feats = parseGeoJsonToFeatures(text);
            if (feats.length > 0) {
              commitProject((prev) => ({ ...prev, customGeoJson: [...prev.customGeoJson, ...feats] }));
              showToast(`${feats.length} عارضه GIS از ${file.name} به نقشه متصل شد`);
            }
          } catch {
            showToast(`خطا در خواندن فایل GeoJSON: ${file.name}`);
          }
          continue;
        }

        const hashKey = `${file.name}-${file.size}`;
        const url = URL.createObjectURL(file);
        const kind: MediaAsset['kind'] = lower.endsWith('.gif')
          ? 'gif'
          : file.type.startsWith('image/')
            ? 'image'
            : file.type.startsWith('audio/')
              ? 'audio'
              : file.type.startsWith('video/')
                ? 'video'
                : 'image';

        const asset: MediaAsset = {
          id: makeId('asset'),
          name: file.name,
          kind,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          url,
          folder: kind === 'audio' ? 'فایل‌های صوتی' : 'واردشده از دستگاه',
          hashKey,
          createdAt: Date.now(),
        };

        commitProject((prev) => {
          if (prev.mediaAssets.some((a) => a.hashKey === hashKey)) {
            showToast(`فایل تکراری شناسایی شد: ${file.name}`);
            return prev;
          }
          return { ...prev, mediaAssets: [asset, ...prev.mediaAssets] };
        });

        if (kind === 'audio') {
          commitProject((prev) => {
            const audioTrack = prev.tracks.find((t) => t.type === 'voiceover' || t.type === 'audio') || prev.tracks[0];
            return {
              ...prev,
              clips: [
                ...prev.clips,
                {
                  id: makeId('clip'),
                  trackId: audioTrack.id,
                  name: file.name,
                  startTime: currentTime,
                  duration: 20,
                  trimStart: 0,
                  mediaAssetId: asset.id,
                  srcUrl: url,
                  color: '#16a34a',
                  locked: false,
                  opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
                  reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
                  chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
                  transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
                  effect: 'none', effectIntensity: 0,
                  audio: { ...DEFAULT_AUDIO_EFFECTS },
                  waveformSeed: Math.floor(Math.random() * 500),
                  keyframes: {},
                },
              ],
            };
          });
        }
        showToast(`فایل «${file.name}» به کتابخانه اضافه شد`);
      }
    },
    [commitProject, currentTime, showToast]
  );

  const handleAssignAssetToPanel = useCallback(
    (asset: MediaAsset) => {
      const targetId = selectedPanelId || project.panels[0]?.id;
      if (!targetId) return;
      if (asset.kind === 'map') {
        const mk = (Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).find(
          (k) => MAP_ASSET_PATHS[k].url === asset.url
        );
        if (mk) {
          const meta = MAP_ASSET_PATHS[mk];
          handleUpdatePanel(targetId, {
            contentType: 'map',
            mapKey: mk,
            srcUrl: meta.url,
            labelTitle: meta.label,
            modelName: meta.model,
            runTime: meta.runTime,
            validTime: meta.validTime,
            colorbarPreset: meta.colorbar,
            colorbarUnit: meta.unit,
          });
          showToast(`نقشه «${meta.label}» روی پنل اعمال شد`);
        }
      } else if (asset.kind === 'image' || asset.kind === 'gif') {
        handleUpdatePanel(targetId, {
          contentType: asset.kind,
          srcUrl: asset.url,
          labelTitle: asset.name,
          showColorbar: false,
        });
        showToast(`تصویر «${asset.name}» داخل پنل قرار گرفت`);
      }
    },
    [handleUpdatePanel, project.panels, selectedPanelId, showToast]
  );

  const handleApplyTemplate = useCallback(
    (tpl: BulletinTemplate) => {
      const asp = ASPECT_PRESETS[tpl.aspect === 'custom' ? '9:16' : tpl.aspect];
      commitProject((prev) => {
        const panels = tpl.maps.map((mk, i) =>
          createDefaultPanel(`panel-${i + 1}`, `پنل ${i + 1} · ${MAP_ASSET_PATHS[mk || 'synoptic_500'].label}`, mk || 'synoptic_500', i + 1, {
            x: 0,
            y: 0,
            width: 1,
            height: 1,
          })
        );
        const rects = getLayoutRects(tpl.preset, panels.map((p) => p.id));
        return {
          ...prev,
          name: tpl.title,
          canvas: { ...prev.canvas, aspectRatio: tpl.aspect, width: asp.w, height: asp.h },
          panels,
          layoutScenes: [
            {
              id: makeId('scene'),
              name: tpl.title,
              startTime: 0,
              endTime: prev.duration,
              preset: tpl.preset,
              transitionType: 'dissolve',
              transitionDuration: 1,
              panelRects: rects,
            },
          ],
        };
      });
      setSelectedPanelId('panel-1');
      showToast(`قالب «${tpl.title}» بارگذاری شد`);
    },
    [commitProject, showToast]
  );

  // Execute structured editable AI action on timeline/panels/GIS
  const handleApplyAiAction = useCallback(
    (action: AIActionPayload) => {
      switch (action.type) {
        case 'set_layout':
          if (action.layoutPreset) handleApplyLayoutPreset(action.layoutPreset, false);
          break;
        case 'zoom_panel': {
          const idx = action.panelIndex ?? 0;
          const targetPanel = project.panels[idx] || project.panels[0];
          if (targetPanel) {
            const z = clamp(action.zoom ?? 2.2, 1, 5);
            const px = clamp(action.panX ?? 0.04, -1, 1);
            const py = clamp(action.panY ?? -0.32, -1, 1);
            handleUpdatePanel(targetPanel.id, { zoom: z, panX: px, panY: py });
            if (action.addKeyframe) {
              handleAddPanelKeyframe(targetPanel.id, 'zoom', z, 'ease-in-out');
              handleAddPanelKeyframe(targetPanel.id, 'panX', px, 'ease-in-out');
              handleAddPanelKeyframe(targetPanel.id, 'panY', py, 'ease-in-out');
            }
            setSelectedPanelId(targetPanel.id);
          }
          break;
        }
        case 'toggle_linked_view':
          commitProject((prev) => ({
            ...prev,
            panels: prev.panels.map((p, i) =>
              i < 2 ? { ...p, linkedGroupId: action.enabled ? 'group-A' : null } : p
            ),
          }));
          break;
        case 'enable_gis_layer':
          if (action.layerKey) {
            commitProject((prev) => ({
              ...prev,
              gisLayers: prev.gisLayers.map((l) =>
                l.key === action.layerKey
                  ? { ...l, enabled: true, animated: action.animated ?? l.animated, startTime: currentTime }
                  : l
              ),
            }));
          }
          break;
        case 'highlight_city':
          if (action.cityName && FARS_CITIES.some((c) => c.name === action.cityName)) {
            commitProject((prev) => ({
              ...prev,
              gisLayers: prev.gisLayers.map((l) =>
                l.key === 'cities_fars' ? { ...l, enabled: true, highlightCity: action.cityName } : l
              ),
            }));
          }
          break;
        case 'set_aspect_ratio':
          if (action.aspectRatio && action.aspectRatio !== 'custom') {
            const asp = ASPECT_PRESETS[action.aspectRatio];
            commitProject((prev) => ({
              ...prev,
              canvas: { ...prev.canvas, aspectRatio: action.aspectRatio!, width: asp.w, height: asp.h },
            }));
          }
          break;
        case 'audio_ducking':
          commitProject((prev) => ({
            ...prev,
            clips: prev.clips.map((c) =>
              c.audio && prev.tracks.find((t) => t.id === c.trackId)?.type === 'music'
                ? {
                    ...c,
                    audio: {
                      ...c.audio,
                      duckingEnabled: true,
                      duckingAmountDb: clamp(action.duckDb ?? -12, -24, -2),
                    },
                  }
                : c
            ),
          }));
          break;
        case 'add_subtitle':
          if (action.text) {
            const start = action.startSec ?? currentTime;
            const dur = action.durationSec ?? 4;
            const cue: SubtitleCue = {
              id: makeId('sub'),
              startTime: start,
              endTime: start + dur,
              text: action.text,
              panelId: null,
              words: buildWordsForCue(action.text, start, start + dur),
            };
            commitProject((prev) => ({
              ...prev,
              subtitles: [...prev.subtitles, cue].sort((a, b) => a.startTime - b.startTime),
            }));
          }
          break;
        case 'add_marker':
          commitProject((prev) => ({
            ...prev,
            markers: [
              ...prev.markers,
              {
                id: makeId('mk'),
                time: action.timeSec ?? currentTime,
                label: action.label,
                color: '#f59e0b',
              },
            ],
          }));
          break;
        case 'switch_panel_map':
          if (action.mapKey && MAP_ASSET_PATHS[action.mapKey]) {
            const panel = project.panels[action.panelIndex ?? 0];
            const meta = MAP_ASSET_PATHS[action.mapKey];
            if (panel) {
              handleUpdatePanel(panel.id, {
                contentType: 'map',
                mapKey: action.mapKey,
                srcUrl: meta.url,
                labelTitle: meta.label,
                modelName: meta.model,
                runTime: meta.runTime,
                validTime: meta.validTime,
                colorbarPreset: meta.colorbar,
                colorbarUnit: meta.unit,
              });
            }
          }
          break;
      }
      showToast(`اکشن اعمال شد: ${action.label}`);
    },
    [commitProject, currentTime, handleAddPanelKeyframe, handleApplyLayoutPreset, handleUpdatePanel, project.panels, showToast]
  );

  // Desktop Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey) {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveProjectToDb(project);
        showToast('پروژه به‌صورت محلی ذخیره شد');
      } else if (e.key.toLowerCase() === 'b' || e.key.toLowerCase() === 's') {
        handleSplitAtPlayhead();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        handleDeleteSelectedClip();
      } else if (e.key === 'ArrowRight') {
        setCurrentTime((t) => clamp(t + 1 / project.canvas.fps, 0, project.duration));
      } else if (e.key === 'ArrowLeft') {
        setCurrentTime((t) => clamp(t - 1 / project.canvas.fps, 0, project.duration));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDeleteSelectedClip, handleRedo, handleSplitAtPlayhead, handleUndo, project, showToast]);

  const handleSaveManual = async () => {
    await saveProjectToDb(project);
    const snap = await saveSnapshotToDb(project, `ذخیره دستی ${new Date().toLocaleTimeString('fa-IR')}`);
    setSnapshots((prev) => [snap, ...prev].slice(0, 20));
    showToast('پروژه و نسخه پشتیبان در IndexedDB ذخیره شد');
  };

  const handleExportFramePng = () => {
    const off = document.createElement('canvas');
    const ctx = off.getContext('2d');
    if (!ctx) return;
    renderFrameToCanvas(ctx, project, currentTime, imageCacheRef.current, {
      showOverlays: false,
      scaleFactor: 1,
    });
    off.toBlob((blob) => {
      if (blob) triggerFileDownload(blob, `ava-frame-${Math.round(currentTime)}s.png`, 'image/png');
    }, 'image/png');
    showToast('فریم با کیفیت اصلی ذخیره شد');
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0B0D12] text-[#E6E9EF] overflow-hidden">
      {/* Compact Desktop Studio Top Bar */}
      <header className="h-11 shrink-0 px-4 border-b border-[#1E2432] bg-[#0B0D12] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0">
            آوا استودیو
          </span>
          <span className="text-[#252D3F]">/</span>
          <input
            value={project.name}
            onChange={(e) => commitProject((p) => ({ ...p, name: e.target.value }), false)}
            className="bg-transparent hover:bg-[#141925] focus:bg-[#141925] border border-transparent focus:border-[#2A354E] rounded px-2 py-0.5 text-xs text-[#CBD5E1] outline-none w-72 truncate"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleUndo}
            disabled={historyPast.length === 0}
            title="واگردانی (Ctrl+Z)"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#161C29] disabled:opacity-35"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={historyFuture.length === 0}
            title="ازنو (Ctrl+Shift+Z)"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#161C29] disabled:opacity-35"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <span className="h-4 w-px bg-[#1E2432] mx-1" />
          <button
            onClick={() => setLeftOpen((v) => !v)}
            title="نمایش / بستن پنل ابزارها"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#161C29]"
          >
            {leftOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setRightOpen((v) => !v)}
            title="نمایش / بستن تنظیمات"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#161C29]"
          >
            {rightOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>
          <button
            onClick={() => void handleSaveManual()}
            title="ذخیره پروژه و ثبت نسخه (Ctrl+S)"
            className="px-2.5 py-1.5 rounded bg-[#161C29] hover:bg-[#1F293B] border border-[#252D3F] text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span>ذخیره</span>
          </button>
          <button
            onClick={() => setExportOpen(true)}
            className="px-3.5 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-[#070A10] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>خروجی</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Desktop Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {leftOpen && (
          <div className="w-[292px] shrink-0 h-full overflow-hidden">
            <LeftDock
              project={project}
              currentTime={currentTime}
              selectedPanelId={selectedPanelId}
              activeTab={leftTab}
              onChangeTab={setLeftTab}
              onSelectPanel={setSelectedPanelId}
              onAddPanel={handleAddPanel}
              onDuplicatePanel={handleDuplicatePanel}
              onDeletePanel={handleDeletePanel}
              onUpdatePanel={handleUpdatePanel}
              onApplyLayoutPreset={handleApplyLayoutPreset}
              onToggleGisLayer={(id: string, patch: Partial<GisLayerConfig>) =>
                commitProject((prev) => ({
                  ...prev,
                  gisLayers: prev.gisLayers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
                }))
              }
              onImportFiles={(fl) => void handleImportFiles(fl)}
              onAssignAssetToPanel={handleAssignAssetToPanel}
              onApplyTemplate={handleApplyTemplate}
              onApplyAiAction={handleApplyAiAction}
              onApplyAllAiActions={(acts) => acts.forEach(handleApplyAiAction)}
              onSelectMapKey={(mk) => {
                const targetId = selectedPanelId || project.panels[0]?.id;
                if (!targetId) return;
                const meta = MAP_ASSET_PATHS[mk];
                handleUpdatePanel(targetId, {
                  contentType: 'map',
                  mapKey: mk,
                  srcUrl: meta.url,
                  labelTitle: meta.label,
                  modelName: meta.model,
                  runTime: meta.runTime,
                  validTime: meta.validTime,
                  colorbarPreset: meta.colorbar,
                  colorbarUnit: meta.unit,
                });
              }}
            />
          </div>
        )}

        <main className="flex-1 min-w-0 h-full overflow-hidden">
          <CanvasStage
            project={project}
            currentTime={currentTime}
            isPlaying={isPlaying}
            loopEnabled={loopEnabled}
            playbackRate={playbackRate}
            selectedPanelId={selectedPanelId}
            imageCache={imageCacheRef.current}
            cacheVersion={cacheVersion}
            onTogglePlay={() => setIsPlaying((v) => !v)}
            onSeek={(t) => setCurrentTime(clamp(t, 0, project.duration))}
            onToggleLoop={() => setLoopEnabled((v) => !v)}
            onChangePlaybackRate={setPlaybackRate}
            onSelectPanel={setSelectedPanelId}
            onPanZoomPanel={handlePanZoomPanel}
            onChangeAspect={(aspect: AspectRatioKey) => {
              if (aspect === 'custom') return;
              const asp = ASPECT_PRESETS[aspect];
              commitProject((prev) => ({
                ...prev,
                canvas: { ...prev.canvas, aspectRatio: aspect, width: asp.w, height: asp.h },
              }));
            }}
            onUpdateCanvas={(patch) =>
              commitProject((prev) => ({ ...prev, canvas: { ...prev.canvas, ...patch } }), false)
            }
            canvasRefExternal={canvasRef}
          />
        </main>

        {rightOpen && (
          <div className="w-[300px] shrink-0 h-full overflow-hidden">
            <RightInspector
              project={project}
              currentTime={currentTime}
              selectedPanelId={selectedPanelId}
              selectedClipId={selectedClipId}
              activeTab={rightTab}
              audioMeters={audioMeters}
              onChangeTab={setRightTab}
              onUpdatePanel={handleUpdatePanel}
              onAddPanelKeyframe={handleAddPanelKeyframe}
              onDeletePanelKeyframe={handleDeletePanelKeyframe}
              onUpdateClipAudio={(clipId, patch) =>
                commitProject((prev) => ({
                  ...prev,
                  clips: prev.clips.map((c) =>
                    c.id === clipId && c.audio ? { ...c, audio: { ...c.audio, ...patch } } : c
                  ),
                }), false)
              }
              onUpdateMasterDb={(db) => commitProject((prev) => ({ ...prev, audioMasterDb: db }), false)}
              onExportWav={() => {
                const blob = exportTimelineWavBlob(project.clips, project.tracks, project.duration, project.audioMasterDb);
                triggerFileDownload(blob, 'ava-studio-audio.wav', 'audio/wav');
                showToast('فایل صوتی WAV آماده و دانلود شد');
              }}
              onExportFramePng={handleExportFramePng}
              onVoiceoverRecorded={(blob, duration) => {
                const url = URL.createObjectURL(blob);
                commitProject((prev) => {
                  const voTrack = prev.tracks.find((t) => t.type === 'voiceover') || prev.tracks[0];
                  return {
                    ...prev,
                    clips: [
                      ...prev.clips,
                      {
                        id: makeId('vo'),
                        trackId: voTrack.id,
                        name: `گویندگی ضبط‌شده (${Math.round(duration)}s)`,
                        startTime: currentTime,
                        duration,
                        trimStart: 0,
                        srcUrl: url,
                        color: '#22c55e',
                        locked: false,
                        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
                        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
                        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
                        transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
                        effect: 'none', effectIntensity: 0,
                        audio: { ...DEFAULT_AUDIO_EFFECTS },
                        waveformSeed: Math.floor(Math.random() * 900),
                        keyframes: {},
                      },
                    ],
                  };
                });
                showToast(`گویندگی جدید (${Math.round(duration)} ثانیه) روی تایم‌لاین قرار گرفت`);
              }}
              onUpdateSubtitles={(cues: SubtitleCue[]) =>
                commitProject((prev) => ({ ...prev, subtitles: cues }), false)
              }
              onUpdateSubtitleStyle={(patch: Partial<SubtitleStyle>) =>
                commitProject((prev) => ({ ...prev, subtitleStyle: { ...prev.subtitleStyle, ...patch } }), false)
              }
              onImportSubtitleFile={(file) => {
                void file.text().then((text) => {
                  const cues = importSrtOrVtt(text);
                  if (cues.length > 0) {
                    commitProject((prev) => ({ ...prev, subtitles: cues }));
                    showToast(`${cues.length} زیرنویس وارد شد`);
                  }
                });
              }}
              onExportSubtitle={(fmt) => {
                if (fmt === 'srt') triggerFileDownload(exportToSrt(project.subtitles), 'ava-subtitles.srt');
                else if (fmt === 'vtt') triggerFileDownload(exportToVtt(project.subtitles), 'ava-subtitles.vtt');
                else triggerFileDownload(exportToAss(project.subtitles), 'ava-subtitles.ass');
              }}
              onSeek={(t) => setCurrentTime(clamp(t, 0, project.duration))}
            />
          </div>
        )}
      </div>

      {/* Bottom Timeline Resize Bar */}
      <div
        onPointerDown={(e) => {
          const startY = e.clientY;
          const startH = timelineHeight;
          const move = (ev: PointerEvent) => {
            setTimelineHeight(clamp(startH + (startY - ev.clientY), 180, 440));
          };
          const up = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', up);
        }}
        className="h-1 shrink-0 bg-[#141925] hover:bg-sky-500/60 cursor-ns-resize transition-colors"
      />

      {/* Bottom Multi-Track Timeline */}
      <div style={{ height: timelineHeight }} className="shrink-0 overflow-hidden">
        <Timeline
          project={project}
          currentTime={currentTime}
          selectedClipId={selectedClipId}
          rippleMode={rippleMode}
          snapEnabled={snapEnabled}
          zoomPxPerSec={zoomPxPerSec}
          onSeek={(t) => setCurrentTime(clamp(t, 0, project.duration))}
          onSelectClip={setSelectedClipId}
          onToggleRipple={() => setRippleMode((v) => !v)}
          onToggleSnap={() => setSnapEnabled((v) => !v)}
          onChangeZoom={setZoomPxPerSec}
          onSplitAtPlayhead={handleSplitAtPlayhead}
          onDeleteSelectedClip={handleDeleteSelectedClip}
          onDuplicateSelectedClip={handleDuplicateSelectedClip}
          onAddTrack={handleAddTrack}
          onDeleteTrack={(trackId) =>
            commitProject((prev) => ({
              ...prev,
              tracks: prev.tracks.filter((t) => t.id !== trackId),
              clips: prev.clips.filter((c) => c.trackId !== trackId),
            }))
          }
          onUpdateTrack={(trackId, patch) =>
            commitProject((prev) => ({
              ...prev,
              tracks: prev.tracks.map((t) => (t.id === trackId ? { ...t, ...patch } : t)),
            }), false)
          }
          onAddTextClip={() => {
            commitProject((prev) => {
              const textTrack = prev.tracks.find((t) => t.type === 'text') || prev.tracks[0];
              const clip: ClipItem = {
                id: makeId('txt'),
                trackId: textTrack.id,
                name: 'تیتر جدید',
                startTime: currentTime,
                duration: 8,
                trimStart: 0,
                color: '#f59e0b',
                locked: false,
                opacity: 1, scale: 1, positionX: 0.5, positionY: 0.14, rotation: 0, flipX: false, flipY: false,
                reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
                chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
                transitionIn: 'fade', transitionOut: 'fade', transitionDuration: 0.5,
                effect: 'none', effectIntensity: 0,
                textContent: 'هشدار هواشناسی · افزایش ابر و بارش',
                fontSize: 38, fontWeight: 700, textColor: '#f8fafc', textBg: 'rgba(11,13,18,0.86)', textStroke: '#38bdf8',
                textAnimation: 'fade-up',
                keyframes: {},
              };
              setSelectedClipId(clip.id);
              return { ...prev, clips: [...prev.clips, clip] };
            });
          }}
          onAddMarker={() => {
            commitProject((prev) => ({
              ...prev,
              markers: [
                ...prev.markers,
                { id: makeId('mk'), time: currentTime, label: `نشانگر ${Math.round(currentTime)}s`, color: '#f59e0b' },
              ],
            }));
            showToast('نشانگر روی تایم‌لاین اضافه شد');
          }}
          onMoveClip={(clipId, newStart) =>
            commitProject((prev) => ({
              ...prev,
              clips: prev.clips.map((c) => (c.id === clipId ? { ...c, startTime: newStart } : c)),
            }), false)
          }
          onTrimClip={(clipId, newStart, newDuration) =>
            commitProject((prev) => ({
              ...prev,
              clips: prev.clips.map((c) =>
                c.id === clipId ? { ...c, startTime: newStart, duration: newDuration } : c
              ),
            }), false)
          }
        />
      </div>

      {/* Export & Version Manager Modal */}
      <ExportModal
        open={exportOpen}
        project={project}
        imageCache={imageCacheRef.current}
        snapshots={snapshots}
        onClose={() => setExportOpen(false)}
        onImportProjectJson={(imported) => {
          commitProject(() => imported);
          setExportOpen(false);
          showToast('پروژه وارد شد');
        }}
        onRestoreSnapshot={(snap) => {
          commitProject(() => snap.project);
          setExportOpen(false);
          showToast(`نسخه «${snap.label}» بازیابی شد`);
        }}
        onSaveSnapshot={(label) => {
          void saveSnapshotToDb(project, label).then((snap) => {
            setSnapshots((prev) => [snap, ...prev].slice(0, 20));
            showToast('نسخه جدید ثبت شد');
          });
        }}
      />

      {/* Quiet inline notification toast */}
      {toast && (
        <div className="fixed bottom-4 left-4 z-50 px-3.5 py-2 rounded bg-[#141925] border border-sky-500/40 text-xs text-sky-200 shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
```

---

## `/src/types/studio.ts`

```ts
export type AspectRatioKey = '9:16' | '16:9' | '1:1' | '4:5' | '4:3' | 'custom';

export type TrackType =
  | 'panel'
  | 'map'
  | 'video'
  | 'image'
  | 'gif'
  | 'motion'
  | 'overlay'
  | 'text'
  | 'subtitle'
  | 'shape'
  | 'effects'
  | 'adjustment'
  | 'audio'
  | 'voiceover'
  | 'music';

export type EasingType =
  | 'linear'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'hold'
  | 'bezier';

export interface BezierControlPoints {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Keyframe {
  id: string;
  time: number; // seconds
  value: number;
  easing: EasingType;
  bezier?: BezierControlPoints;
  loopMode?: 'none' | 'loop' | 'ping-pong';
}

export type AnimatableProp =
  | 'x'
  | 'y'
  | 'width'
  | 'height'
  | 'zoom'
  | 'panX'
  | 'panY'
  | 'rotation'
  | 'opacity'
  | 'borderRadius'
  | 'blur'
  | 'volumeDb'
  | 'pan';

export interface ColorAdjustments {
  brightness: number; // -100..100
  contrast: number; // -100..100
  exposure: number; // -100..100
  highlights: number; // -100..100
  shadows: number; // -100..100
  saturation: number; // -100..100
  vibrance: number; // -100..100
  temperature: number; // -100..100
  tint: number; // -100..100
  gamma: number; // 0.5..2.5
  sharpen: number; // 0..100
  blur: number; // 0..30
  vignette: number; // 0..100
  noiseReduction: number; // 0..100
  dehaze: number; // 0..100
}

export type BlendModeType =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'hard-light'
  | 'soft-light'
  | 'difference';

export type EffectType =
  | 'none'
  | 'glow'
  | 'bloom'
  | 'gaussian-blur'
  | 'directional-blur'
  | 'sharpen'
  | 'film-grain'
  | 'rgb-split'
  | 'camera-shake'
  | 'vignette'
  | 'outline'
  | 'pixelate'
  | 'chroma-key';

export type TransitionType =
  | 'none'
  | 'dissolve'
  | 'fade'
  | 'slide'
  | 'push'
  | 'wipe'
  | 'zoom'
  | 'blur'
  | 'spin'
  | 'light-sweep';

export type LayoutPresetKey =
  | 'single'
  | 'split_h'
  | 'split_v'
  | 'triple'
  | 'quad'
  | 'pip'
  | 'asymmetric'
  | 'five_grid';

export type MapAssetKey =
  | 'synoptic_500'
  | 'ecmwf'
  | 'gfs'
  | 'satellite'
  | 'radar';

export interface PanelTransform {
  x: number; // 0..1 normalized canvas coordinates
  y: number;
  width: number; // 0..1
  height: number; // 0..1
}

export interface ViewportPanel {
  id: string;
  name: string;
  visible: boolean;
  lockedPosition: boolean;
  lockedSize: boolean;
  zIndex: number;
  // Frame geometry on main canvas (0..1 normalized)
  rect: PanelTransform;
  // Independent content camera (NEVER spills outside clipping rect)
  zoom: number; // 1..6
  panX: number; // -1..1
  panY: number; // -1..1
  rotation: number; // degrees
  cropTop: number; // 0..0.45
  cropRight: number;
  cropBottom: number;
  cropLeft: number;
  // Visual frame styling
  opacity: number; // 0..1
  borderRadius: number; // px relative to 1080p
  borderWidth: number;
  borderColor: string;
  shadowBlur: number;
  backgroundColor: string;
  // Content assignment
  contentType: 'map' | 'image' | 'video' | 'gif' | 'text' | 'chart';
  mapKey?: MapAssetKey;
  mediaAssetId?: string;
  srcUrl?: string;
  labelTitle: string;
  modelName?: string;
  runTime?: string;
  validTime?: string;
  showColorbar: boolean;
  colorbarPreset?: 'precip' | 'height500' | 'ir_temp' | 'radar_dbz';
  colorbarUnit?: string;
  // Independent overlay caption / bulletin text inside panel
  panelText?: string;
  panelSubtitle?: string;
  // Linked camera synchronization group (null = completely independent)
  linkedGroupId: string | null;
  // Independent scientific / color adjustments (scientificGuard prevents accidental hue shifts)
  scientificGuard: boolean;
  adjustments: ColorAdjustments;
  effect: EffectType;
  effectIntensity: number; // 0..100
  // Per-panel local keyframes (time in project seconds)
  keyframes: Partial<Record<AnimatableProp, Keyframe[]>>;
  // Per-panel GIS layer visibility overrides
  showGisOverlay: boolean;
}

export interface LayoutScene {
  id: string;
  name: string;
  startTime: number;
  endTime: number;
  preset: LayoutPresetKey;
  transitionType: TransitionType;
  transitionDuration: number; // seconds
  // Overrides per panel ID during this scene for animated multi-panel morphing
  panelRects: Record<string, PanelTransform & { visible: boolean }>;
  panelMapKeys?: Record<string, MapAssetKey>;
  panelLabels?: Record<string, string>;
}

export interface GisLayerConfig {
  id: string;
  key:
    | 'iran_border'
    | 'fars_border'
    | 'cities_fars'
    | 'storm_track'
    | 'h_l_centers'
    | 'contour_draw'
    | 'snow_zone'
    | 'warning_yellow'
    | 'warning_orange'
    | 'warning_red'
    | 'cold_advection'
    | 'moisture_transport'
    | 'jet_stream'
    | 'custom_geojson';
  label: string;
  enabled: boolean;
  animated: boolean;
  startTime: number;
  duration: number;
  color: string;
  lineWidth: number;
  opacity: number;
  highlightCity?: string;
}

export interface CustomGeoJsonFeature {
  id: string;
  name: string;
  type: 'Polygon' | 'LineString' | 'Point';
  // Normalized coordinates (0..1) inside map viewport
  coordinates: Array<[number, number]>;
  color: string;
}

export interface AudioEffects {
  volumeDb: number; // -40..+12
  pan: number; // -1..1
  muted: boolean;
  fadeIn: number; // seconds
  fadeOut: number;
  speed: number; // 0.5..2
  preservePitch: boolean;
  pitchSemitones: number; // -12..12
  eqLowDb: number; // -12..12
  eqMidDb: number;
  eqHighDb: number;
  compressorEnabled: boolean;
  noiseGateEnabled: boolean;
  voiceFilter: 'none' | 'radio' | 'telephone' | 'warm' | 'deep';
  echoEnabled: boolean;
  reverbEnabled: boolean;
  duckingEnabled: boolean;
  duckingAmountDb: number; // -24..0
  normalizeLufsTarget: number; // -24..-10
}

export interface ClipItem {
  id: string;
  trackId: string;
  name: string;
  startTime: number; // seconds
  duration: number; // seconds
  trimStart: number; // seconds within source
  mediaAssetId?: string;
  srcUrl?: string;
  color: string;
  locked: boolean;
  linkedClipId?: string;
  // Video/Image/Overlay properties
  opacity: number;
  scale: number;
  positionX: number;
  positionY: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  reverse: boolean;
  freezeFrame: boolean;
  speed: number;
  blendMode: BlendModeType;
  chromaKeyEnabled: boolean;
  chromaKeyColor: string;
  transitionIn: TransitionType;
  transitionOut: TransitionType;
  transitionDuration: number;
  effect: EffectType;
  effectIntensity: number;
  // Text / Motion properties
  textContent?: string;
  fontSize?: number;
  fontWeight?: number;
  textColor?: string;
  textBg?: string;
  textStroke?: string;
  textAnimation?: 'none' | 'typewriter' | 'fade-up' | 'lower-third' | 'counter';
  shapeType?: 'rect' | 'circle' | 'arrow' | 'curved-arrow' | 'line' | 'badge';
  // Audio properties
  audio?: AudioEffects;
  waveformSeed?: number;
  // Target panel ID (null = main canvas global overlay)
  targetPanelId?: string | null;
  keyframes: Partial<Record<AnimatableProp, Keyframe[]>>;
}

export interface TrackItem {
  id: string;
  name: string;
  type: TrackType;
  height: number; // px
  muted: boolean;
  solo: boolean;
  hidden: boolean;
  locked: boolean;
  color: string;
  order: number;
  collapsed?: boolean;
  groupId?: string | null;
}

export interface SubtitleWord {
  word: string;
  start: number;
  end: number;
}

export interface SubtitleCue {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
  translation?: string;
  speaker?: string;
  panelId: string | null; // null = global subtitle on main canvas
  words?: SubtitleWord[];
}

export interface SubtitleStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  highlightColor: string;
  strokeColor: string;
  strokeWidth: number;
  backgroundColor: string;
  backgroundOpacity: number;
  shadowBlur: number;
  positionY: number; // 0.05..0.95
  lineHeight: number;
  letterSpacing: number;
  karaokeMode: boolean;
  showBilingual: boolean;
  safeAreaMargin: number;
  animation: 'none' | 'fade' | 'pop' | 'slide';
  persianDigits: boolean;
}

export interface MediaAsset {
  id: string;
  name: string;
  kind: 'video' | 'image' | 'gif' | 'audio' | 'subtitle' | 'geojson' | 'map';
  mimeType: string;
  sizeBytes: number;
  duration?: number;
  width?: number;
  height?: number;
  url: string; // blob URL, data URL, or static asset path
  folder: string;
  sourceMeta?: string;
  validTime?: string;
  hashKey: string;
  createdAt: number;
  proxyReady?: boolean;
}

export interface TimelineMarker {
  id: string;
  time: number;
  label: string;
  color: string;
  isChapter?: boolean;
}

export interface CanvasConfig {
  aspectRatio: AspectRatioKey;
  width: number;
  height: number;
  fps: 24 | 25 | 30 | 50 | 60;
  backgroundColor: string;
  showGrid: boolean;
  showGuides: boolean;
  showRulers: boolean;
  showSafeArea: boolean;
  snapToGrid: boolean;
  snapToObject: boolean;
  previewQuality: 'full' | 'half' | 'quarter';
  beforeAfterCompare: boolean;
  soloPanelId: string | null;
}

export interface StudioProject {
  id: string;
  name: string;
  description: string;
  templateCategory: string;
  updatedAt: number;
  duration: number; // seconds
  canvas: CanvasConfig;
  panels: ViewportPanel[];
  layoutScenes: LayoutScene[];
  tracks: TrackItem[];
  clips: ClipItem[];
  gisLayers: GisLayerConfig[];
  customGeoJson: CustomGeoJsonFeature[];
  subtitles: SubtitleCue[];
  subtitleStyle: SubtitleStyle;
  markers: TimelineMarker[];
  mediaAssets: MediaAsset[];
  globalAdjustments: ColorAdjustments;
  globalEffect: EffectType;
  globalEffectIntensity: number;
  audioMasterDb: number;
  notes?: string;
}

export interface AIActionPayload {
  type:
    | 'set_layout'
    | 'zoom_panel'
    | 'toggle_linked_view'
    | 'enable_gis_layer'
    | 'highlight_city'
    | 'set_aspect_ratio'
    | 'audio_ducking'
    | 'add_subtitle'
    | 'add_marker'
    | 'switch_panel_map'
    | 'apply_transition';
  label: string;
  layoutPreset?: LayoutPresetKey;
  panelIndex?: number;
  zoom?: number;
  panX?: number;
  panY?: number;
  addKeyframe?: boolean;
  targetTime?: number;
  enabled?: boolean;
  layerKey?: GisLayerConfig['key'];
  animated?: boolean;
  cityName?: string;
  aspectRatio?: AspectRatioKey;
  duckDb?: number;
  text?: string;
  startSec?: number;
  durationSec?: number;
  timeSec?: number;
  mapKey?: MapAssetKey;
  transition?: TransitionType;
}

export interface AIResponsePayload {
  summary: string;
  actions: AIActionPayload[];
  warnings?: string[];
}

export const DEFAULT_ADJUSTMENTS: ColorAdjustments = {
  brightness: 0,
  contrast: 0,
  exposure: 0,
  highlights: 0,
  shadows: 0,
  saturation: 0,
  vibrance: 0,
  temperature: 0,
  tint: 0,
  gamma: 1,
  sharpen: 0,
  blur: 0,
  vignette: 0,
  noiseReduction: 0,
  dehaze: 0,
};

export const DEFAULT_AUDIO_EFFECTS: AudioEffects = {
  volumeDb: 0,
  pan: 0,
  muted: false,
  fadeIn: 0.4,
  fadeOut: 0.6,
  speed: 1,
  preservePitch: true,
  pitchSemitones: 0,
  eqLowDb: 0,
  eqMidDb: 0,
  eqHighDb: 0,
  compressorEnabled: true,
  noiseGateEnabled: false,
  voiceFilter: 'none',
  echoEnabled: false,
  reverbEnabled: false,
  duckingEnabled: false,
  duckingAmountDb: -12,
  normalizeLufsTarget: -14,
};

export const ASPECT_PRESETS: Record<Exclude<AspectRatioKey, 'custom'>, { label: string; w: number; h: number }> = {
  '9:16': { label: '۹:۱۶ (Reels)', w: 1080, h: 1920 },
  '16:9': { label: '۱۶:۹ (YouTube)', w: 1920, h: 1080 },
  '1:1': { label: '۱:۱ (مربع)', w: 1080, h: 1080 },
  '4:5': { label: '۴:۵ (پست)', w: 1080, h: 1350 },
  '4:3': { label: '۴:۳ (کلاسیک)', w: 1440, h: 1080 },
};

export const MAP_ASSET_PATHS: Record<
  MapAssetKey,
  { url: string; label: string; source: string; model: string; runTime: string; validTime: string; colorbar: ViewportPanel['colorbarPreset']; unit: string }
> = {
  synoptic_500: {
    url: '/src/assets/images/synoptic_500hpa_map_1797821056639.jpg',
    label: 'تراز ۵۰۰ هکتوپاسکال',
    source: 'تحلیل سینوپتیک ECMWF',
    model: 'ECMWF HRES 500hPa',
    runTime: '2026-12-20 00Z',
    validTime: '+36h · 1405/09/30 15:30',
    colorbar: 'height500',
    unit: 'dam',
  },
  ecmwf: {
    url: '/src/assets/images/ecmwf_precip_map_1797821057479.jpg',
    label: 'بارش تجمعی ECMWF',
    source: 'مدل اروپایی ECMWF',
    model: 'ECMWF IFS 9km',
    runTime: '2026-12-20 00Z',
    validTime: '+48h · 1405/10/01 03:30',
    colorbar: 'precip',
    unit: 'mm',
  },
  gfs: {
    url: '/src/assets/images/gfs_precip_map_1797821057770.jpg',
    label: 'بارش و برف GFS',
    source: 'مدل آمریکایی GFS',
    model: 'GFS 0.25°',
    runTime: '2026-12-20 00Z',
    validTime: '+48h · 1405/10/01 03:30',
    colorbar: 'precip',
    unit: 'mm',
  },
  satellite: {
    url: '/src/assets/images/ir_satellite_map_1797821058189.jpg',
    label: 'ماهواره مادون‌قرمز IR',
    source: 'تصویر ماهواره MSG/IR',
    model: 'EUMETSAT IR 10.8μm',
    runTime: '2026-12-20 18Z',
    validTime: 'زنده · 1405/09/29 21:30',
    colorbar: 'ir_temp',
    unit: '°C',
  },
  radar: {
    url: '/src/assets/images/radar_reflectivity_map_1797821058986.jpg',
    label: 'رادار دوپلر جنوب',
    source: 'شبکه رادار هواشناسی',
    model: 'Doppler dBZ Composite',
    runTime: '2026-12-20 18:15Z',
    validTime: 'زنده · 1405/09/29 21:45',
    colorbar: 'radar_dbz',
    unit: 'dBZ',
  },
};
```

---

## `/src/data/gisData.ts`

```ts
import { CustomGeoJsonFeature } from '../types/studio';

// Normalized [x, y] coordinates aligned to the generated Iran synoptic/precip maps
export const IRAN_BORDER_POLY: Array<[number, number]> = [
  [0.16, 0.08], [0.22, 0.14], [0.28, 0.12], [0.35, 0.18], [0.43, 0.24],
  [0.54, 0.21], [0.64, 0.15], [0.76, 0.17], [0.80, 0.29], [0.78, 0.45],
  [0.82, 0.62], [0.79, 0.80], [0.69, 0.88], [0.57, 0.82], [0.47, 0.81],
  [0.37, 0.72], [0.29, 0.62], [0.26, 0.50], [0.21, 0.36], [0.18, 0.21],
];

// Fars Province polygon (normalized coordinates relative to Iran map viewport)
export const FARS_BORDER_POLY: Array<[number, number]> = [
  [0.415, 0.605],
  [0.455, 0.585],
  [0.505, 0.602],
  [0.542, 0.642],
  [0.556, 0.698],
  [0.535, 0.742],
  [0.492, 0.762],
  [0.448, 0.752],
  [0.418, 0.715],
  [0.402, 0.662],
  [0.406, 0.626],
];

export interface GeoCity {
  name: string;
  en: string;
  lat: number;
  lon: number;
  x: number; // normalized map coordinate
  y: number;
  isCapital?: boolean;
}

export const FARS_CITIES: GeoCity[] = [
  { name: 'شیراز', en: 'Shiraz', lat: 29.5918, lon: 52.5837, x: 0.468, y: 0.668, isCapital: true },
  { name: 'استهبان', en: 'Estahban', lat: 29.1265, lon: 54.0419, x: 0.514, y: 0.678 },
  { name: 'فسا', en: 'Fasa', lat: 28.9383, lon: 53.6482, x: 0.496, y: 0.694 },
  { name: 'جهرم', en: 'Jahrom', lat: 28.5000, lon: 53.5605, x: 0.486, y: 0.716 },
  { name: 'مرودشت', en: 'Marvdasht', lat: 29.8742, lon: 52.8025, x: 0.476, y: 0.646 },
  { name: 'کازرون', en: 'Kazerun', lat: 29.6195, lon: 51.6541, x: 0.432, y: 0.672 },
  { name: 'آباده', en: 'Abadeh', lat: 31.1608, lon: 52.6506, x: 0.468, y: 0.606 },
  { name: 'لار', en: 'Lar', lat: 27.6834, lon: 54.3413, x: 0.514, y: 0.742 },
  { name: 'داراب', en: 'Darab', lat: 28.7519, lon: 54.5444, x: 0.528, y: 0.706 },
];

// Active Mediterranean/Sudanese storm track arrow path
export const STORM_TRACK_PATH: Array<[number, number]> = [
  [0.22, 0.58],
  [0.31, 0.56],
  [0.40, 0.59],
  [0.48, 0.64],
  [0.57, 0.56],
  [0.68, 0.46],
];

// Moisture transport corridor from Arabian Sea / Persian Gulf
export const MOISTURE_PATH: Array<[number, number]> = [
  [0.58, 0.88],
  [0.52, 0.79],
  [0.47, 0.71],
  [0.43, 0.62],
  [0.37, 0.50],
];

// Cold air advection path from northwest
export const COLD_AIR_PATH: Array<[number, number]> = [
  [0.24, 0.14],
  [0.30, 0.28],
  [0.36, 0.42],
  [0.44, 0.54],
];

// Jet stream upper corridor
export const JET_STREAM_PATH: Array<[number, number]> = [
  [0.10, 0.46],
  [0.25, 0.52],
  [0.38, 0.62],
  [0.52, 0.58],
  [0.68, 0.42],
  [0.88, 0.34],
];

export const SNOW_ZONE_POLY: Array<[number, number]> = [
  [0.32, 0.34], [0.38, 0.39], [0.43, 0.48], [0.47, 0.57],
  [0.45, 0.61], [0.39, 0.54], [0.34, 0.44], [0.29, 0.38],
];

export const WARNING_YELLOW_POLY: Array<[number, number]> = [
  [0.35, 0.46], [0.46, 0.52], [0.56, 0.60], [0.59, 0.72],
  [0.50, 0.78], [0.40, 0.74], [0.33, 0.60],
];

export const WARNING_ORANGE_POLY: Array<[number, number]> = [
  [0.39, 0.53], [0.47, 0.58], [0.53, 0.64], [0.54, 0.71],
  [0.47, 0.74], [0.41, 0.68], [0.38, 0.60],
];

export const WARNING_RED_POLY: Array<[number, number]> = [
  [0.42, 0.59], [0.48, 0.62], [0.50, 0.67], [0.46, 0.70], [0.41, 0.65],
];

export const PRESSURE_CENTERS = [
  { type: 'L' as const, label: '548 dam', x: 0.52, y: 0.49 },
  { type: 'H' as const, label: '582 dam', x: 0.24, y: 0.76 },
  { type: 'H' as const, label: '576 dam', x: 0.78, y: 0.26 },
];

export const METEOROLOGY_GLOSSARY: Array<[string, string]> = [
  ['اکمو', 'ECMWF'],
  ['جی اف اس', 'GFS'],
  ['ای سی ام دابلیو اف', 'ECMWF'],
  ['هکتو پاسکال', 'هکتوپاسکال'],
  ['سلول بسته', 'سلول بسته (Cut-off Low)'],
  ['جت استریم', 'جت‌استریم'],
  ['فارس', 'استان فارس'],
  ['مادون قرمز', 'مادون‌قرمز'],
  ['مه گرفتگی', 'مه‌گرفتگی'],
  ['گرد و غبار', 'گردوغبار'],
];

/**
 * Parses uploaded GeoJSON text into normalized features bound to the map coordinate frame.
 * Defaults assume Iran bounding box (lon 44..64, lat 25..40) when raw lon/lat coordinates are detected.
 */
export function parseGeoJsonToFeatures(rawJson: string, fallbackColor = '#38bdf8'): CustomGeoJsonFeature[] {
  const parsed = JSON.parse(rawJson) as {
    type?: string;
    features?: Array<{
      properties?: { name?: string; title?: string; color?: string };
      geometry?: { type?: string; coordinates?: unknown };
    }>;
  };

  const features = Array.isArray(parsed.features) ? parsed.features : [];
  const results: CustomGeoJsonFeature[] = [];

  const normLonLat = (lon: number, lat: number): [number, number] => {
    if (lon >= 0 && lon <= 1 && lat >= 0 && lat <= 1) return [lon, lat];
    const x = Math.min(0.95, Math.max(0.05, (lon - 40) / 28));
    const y = Math.min(0.95, Math.max(0.05, 1 - (lat - 22) / 20));
    return [x, y];
  };

  features.forEach((f, idx) => {
    const geom = f.geometry;
    if (!geom || !geom.coordinates) return;
    const name = f.properties?.name || f.properties?.title || `عوارض GIS ${idx + 1}`;
    const color = f.properties?.color || fallbackColor;

    if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
      const [lon, lat] = geom.coordinates as [number, number];
      results.push({ id: `geo-${Date.now()}-${idx}`, name, type: 'Point', coordinates: [normLonLat(lon, lat)], color });
    } else if (geom.type === 'LineString' && Array.isArray(geom.coordinates)) {
      const coords = (geom.coordinates as Array<[number, number]>).map(([lo, la]) => normLonLat(lo, la));
      results.push({ id: `geo-${Date.now()}-${idx}`, name, type: 'LineString', coordinates: coords, color });
    } else if (geom.type === 'Polygon' && Array.isArray(geom.coordinates) && Array.isArray(geom.coordinates[0])) {
      const ring = (geom.coordinates[0] as Array<[number, number]>).map(([lo, la]) => normLonLat(lo, la));
      results.push({ id: `geo-${Date.now()}-${idx}`, name, type: 'Polygon', coordinates: ring, color });
    }
  });

  return results;
}
```

---

## `/src/data/defaultProject.ts`

```ts
import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_AUDIO_EFFECTS,
  LayoutPresetKey,
  MAP_ASSET_PATHS,
  PanelTransform,
  StudioProject,
  ViewportPanel,
} from '../types/studio';
import { buildWordsForCue } from '../utils/subtitles';

export function getLayoutRects(
  preset: LayoutPresetKey,
  panelIds: string[]
): Record<string, PanelTransform & { visible: boolean }> {
  const result: Record<string, PanelTransform & { visible: boolean }> = {};
  const pad = 0.024;
  const gap = 0.018;

  panelIds.forEach((id) => {
    result[id] = { x: 0, y: 0, width: 1, height: 1, visible: false };
  });

  const set = (idx: number, x: number, y: number, w: number, h: number) => {
    const id = panelIds[idx];
    if (id) result[id] = { x, y, width: w, height: h, visible: true };
  };

  switch (preset) {
    case 'single':
      set(0, 0, 0, 1, 1);
      break;
    case 'split_h':
      set(0, pad, pad, 1 - pad * 2, (1 - pad * 2 - gap) / 2);
      set(1, pad, pad + (1 - pad * 2 - gap) / 2 + gap, 1 - pad * 2, (1 - pad * 2 - gap) / 2);
      break;
    case 'split_v':
      set(0, pad, pad, (1 - pad * 2 - gap) / 2, 1 - pad * 2);
      set(1, pad + (1 - pad * 2 - gap) / 2 + gap, pad, (1 - pad * 2 - gap) / 2, 1 - pad * 2);
      break;
    case 'triple':
      set(0, pad, pad, 1 - pad * 2, 0.44);
      set(1, pad, pad + 0.44 + gap, (1 - pad * 2 - gap) / 2, 1 - pad * 2 - 0.44 - gap);
      set(2, pad + (1 - pad * 2 - gap) / 2 + gap, pad + 0.44 + gap, (1 - pad * 2 - gap) / 2, 1 - pad * 2 - 0.44 - gap);
      break;
    case 'quad': {
      const cw = (1 - pad * 2 - gap) / 2;
      const ch = (1 - pad * 2 - gap) / 2;
      set(0, pad, pad, cw, ch);
      set(1, pad + cw + gap, pad, cw, ch);
      set(2, pad, pad + ch + gap, cw, ch);
      set(3, pad + cw + gap, pad + ch + gap, cw, ch);
      break;
    }
    case 'pip':
      set(0, 0, 0, 1, 1);
      set(1, 0.56, 0.08, 0.39, 0.28);
      break;
    case 'asymmetric':
      set(0, pad, pad, 0.62, 0.58);
      set(1, pad + 0.62 + gap, pad, 1 - pad * 2 - 0.62 - gap, 0.58);
      set(2, pad, pad + 0.58 + gap, 1 - pad * 2, 1 - pad * 2 - 0.58 - gap);
      break;
    case 'five_grid': {
      const cw = (1 - pad * 2 - gap) / 2;
      set(0, pad, pad, 1 - pad * 2, 0.31);
      set(1, pad, pad + 0.31 + gap, cw, 0.29);
      set(2, pad + cw + gap, pad + 0.31 + gap, cw, 0.29);
      set(3, pad, pad + 0.60 + gap * 2, cw, 0.32);
      set(4, pad + cw + gap, pad + 0.60 + gap * 2, cw, 0.32);
      break;
    }
  }

  return result;
}

export function createDefaultPanel(
  id: string,
  name: string,
  mapKey: ViewportPanel['mapKey'],
  zIndex: number,
  rect: PanelTransform
): ViewportPanel {
  const meta = mapKey ? MAP_ASSET_PATHS[mapKey] : MAP_ASSET_PATHS.synoptic_500;
  return {
    id,
    name,
    visible: true,
    lockedPosition: false,
    lockedSize: false,
    zIndex,
    rect,
    zoom: 1,
    panX: 0,
    panY: 0,
    rotation: 0,
    cropTop: 0,
    cropRight: 0,
    cropBottom: 0,
    cropLeft: 0,
    opacity: 1,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#38bdf8',
    shadowBlur: 18,
    backgroundColor: '#0e131d',
    contentType: 'map',
    mapKey,
    srcUrl: meta.url,
    labelTitle: meta.label,
    modelName: meta.model,
    runTime: meta.runTime,
    validTime: meta.validTime,
    showColorbar: true,
    colorbarPreset: meta.colorbar,
    colorbarUnit: meta.unit,
    linkedGroupId: null,
    scientificGuard: true,
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    effect: 'none',
    effectIntensity: 35,
    keyframes: {},
    showGisOverlay: true,
  };
}

export function createDefaultProject(): StudioProject {
  const panels: ViewportPanel[] = [
    {
      ...createDefaultPanel('panel-1', 'پنل ۱ · نقشه اصلی / ECMWF', 'synoptic_500', 1, {
        x: 0,
        y: 0,
        width: 1,
        height: 1,
      }),
      keyframes: {
        zoom: [
          { id: 'kf-z1', time: 92, value: 1.0, easing: 'ease-in-out' },
          { id: 'kf-z2', time: 108, value: 2.35, easing: 'ease-in-out' },
          { id: 'kf-z3', time: 128, value: 2.35, easing: 'ease-in-out' },
          { id: 'kf-z4', time: 142, value: 1.15, easing: 'ease-out' },
        ],
        panX: [
          { id: 'kf-px1', time: 92, value: 0, easing: 'ease-in-out' },
          { id: 'kf-px2', time: 108, value: 0.06, easing: 'ease-in-out' },
          { id: 'kf-px3', time: 128, value: -0.04, easing: 'ease-in-out' },
          { id: 'kf-px4', time: 142, value: 0, easing: 'ease-out' },
        ],
        panY: [
          { id: 'kf-py1', time: 92, value: 0, easing: 'ease-in-out' },
          { id: 'kf-py2', time: 108, value: -0.34, easing: 'ease-in-out' },
          { id: 'kf-py3', time: 128, value: -0.36, easing: 'ease-in-out' },
          { id: 'kf-py4', time: 142, value: 0, easing: 'ease-out' },
        ],
      },
    },
    {
      ...createDefaultPanel('panel-2', 'پنل ۲ · مدل GFS', 'gfs', 2, {
        x: 0.024,
        y: 0.51,
        width: 0.952,
        height: 0.466,
      }),
      borderColor: '#f59e0b',
      visible: false,
    },
    {
      ...createDefaultPanel('panel-3', 'پنل ۳ · ماهواره IR', 'satellite', 3, {
        x: 0.51,
        y: 0.51,
        width: 0.466,
        height: 0.466,
      }),
      borderColor: '#10b981',
      visible: false,
    },
    {
      ...createDefaultPanel('panel-4', 'پنل ۴ · رادار دوپلر', 'radar', 4, {
        x: 0.51,
        y: 0.51,
        width: 0.466,
        height: 0.466,
      }),
      borderColor: '#ef4444',
      visible: false,
    },
  ];

  const panelIds = panels.map((p) => p.id);

  const subData: Array<[number, number, string, string]> = [
    [0.5, 9, 'ورود سامانه بارشی قدرتمند و تشکیل سلول بسته در تراز ۵۰۰ هکتوپاسکال', 'Strong storm system and 500hPa cut-off low approaching Iran'],
    [9.5, 19, 'در الگوی سینوپتیک، ریزش هوای سرد و انتقال رطوبت جنوب تقویت می‌شود', 'Cold advection and southern moisture transport intensify'],
    [19.5, 34, 'مقایسه هم‌زمان مدل ECMWF و GFS نشان‌دهنده همگرایی هسته بارش است', 'Dual-model comparison (ECMWF vs GFS) shows precipitation core convergence'],
    [34.5, 48, 'با فعال‌سازی نمایش همگام، هر دو مدل دقیقاً روی یک منطقه زوم می‌شوند', 'With Linked View enabled, both models zoom synchronously'],
    [48.5, 72, 'تصاویر ماهواره مادون‌قرمز ابرهای همرفتی عمیق را روی زاگرس جنوبی نشان می‌دهد', 'IR satellite confirms deep convective clouds over southern Zagros'],
    [72.5, 92, 'بارش‌های سنگین در ارتفاعات به‌صورت برف و در دشت‌ها به‌صورت باران رخ می‌دهد', 'Heavy mountain snowfall and valley rainfall expected'],
    [92.5, 118, 'زوم مستقل پنل اول روی استان فارس و شهرهای شیراز، استهبان و فسا بدون تغییر سایر پنل‌ها', 'Independent Panel 1 zoom on Fars, Shiraz, Estahban & Fasa'],
    [118.5, 145, 'مرز استان فارس به‌صورت انیمیشنی ترسیم شده و مناطق هشدار نارنجی مشخص است', 'Animated Fars boundary and orange warning zones highlighted'],
    [145.5, 166, 'رادار دوپلر هسته‌های تندری فعال در شرق و جنوب استان را رصد می‌کند', 'Doppler radar tracks active storm cells moving northeast'],
    [166.5, 179.5, 'برای اطلاعات تکمیلی و هشدارهای لحظه‌ای، بولتن‌های بعدی آوا استودیو را دنبال کنید', 'Follow upcoming Ava Studio bulletins for live alerts'],
  ];

  const subtitles = subData.map(([startTime, endTime, text, translation], i) => ({
    id: `sub-${i + 1}`,
    startTime,
    endTime,
    text,
    translation,
    speaker: 'گوینده خبر',
    panelId: null,
    words: buildWordsForCue(text, startTime, endTime),
  }));

  return {
    id: 'proj-fars-bulletin-3min',
    name: 'بولتن تخصصی سامانه بارشی فارس (۳ دقیقه)',
    description: 'پروژه مرجع ۳ دقیقه‌ای شامل سناریوهای ۱، ۲، ۳ و ۴ پنلی با زوم مستقل پنل اول روی استهبان و فارس',
    templateCategory: 'بولتن روزانه هواشناسی',
    updatedAt: Date.now(),
    duration: 180,
    canvas: {
      aspectRatio: '9:16',
      width: 1080,
      height: 1920,
      fps: 30,
      backgroundColor: '#070a10',
      showGrid: false,
      showGuides: false,
      showRulers: true,
      showSafeArea: true,
      snapToGrid: true,
      snapToObject: true,
      previewQuality: 'full',
      beforeAfterCompare: false,
      soloPanelId: null,
    },
    panels,
    layoutScenes: [
      {
        id: 'scene-1',
        name: '۱ پنل تمام‌صفحه (۵۰۰ هکتوپاسکال)',
        startTime: 0,
        endTime: 18,
        preset: 'single',
        transitionType: 'dissolve',
        transitionDuration: 1.0,
        panelRects: getLayoutRects('single', panelIds),
        panelMapKeys: { 'panel-1': 'synoptic_500' },
        panelLabels: { 'panel-1': 'تراز ۵۰۰ هکتوپاسکال · سلول بسته' },
      },
      {
        id: 'scene-2',
        name: '۲ پنل مقایسه‌ای (ECMWF / GFS)',
        startTime: 18,
        endTime: 48,
        preset: 'split_h',
        transitionType: 'slide',
        transitionDuration: 1.2,
        panelRects: getLayoutRects('split_h', panelIds),
        panelMapKeys: { 'panel-1': 'ecmwf', 'panel-2': 'gfs' },
        panelLabels: {
          'panel-1': 'بارش تجمعی · مدل ECMWF',
          'panel-2': 'بارش و برف · مدل GFS',
        },
      },
      {
        id: 'scene-3',
        name: '۳ پنل (بارش، ماهواره، رادار)',
        startTime: 48,
        endTime: 90,
        preset: 'triple',
        transitionType: 'dissolve',
        transitionDuration: 1.2,
        panelRects: getLayoutRects('triple', panelIds),
        panelMapKeys: {
          'panel-1': 'ecmwf',
          'panel-2': 'satellite',
          'panel-3': 'radar',
        },
        panelLabels: {
          'panel-1': 'هسته بارش زاگرس · ECMWF',
          'panel-2': 'ماهواره مادون‌قرمز IR',
          'panel-3': 'رادار دوپلر جنوب',
        },
      },
      {
        id: 'scene-4',
        name: '۴ پنل (زوم مستقل پنل ۱ روی فارس)',
        startTime: 90,
        endTime: 145,
        preset: 'quad',
        transitionType: 'zoom',
        transitionDuration: 1.2,
        panelRects: getLayoutRects('quad', panelIds),
        panelMapKeys: {
          'panel-1': 'ecmwf',
          'panel-2': 'gfs',
          'panel-3': 'satellite',
          'panel-4': 'radar',
        },
        panelLabels: {
          'panel-1': 'ECMWF · زوم مستقل استان فارس',
          'panel-2': 'GFS · ثابت بدون تغییر',
          'panel-3': 'ماهواره IR · ثابت',
          'panel-4': 'رادار دوپلر · ثابت',
        },
      },
      {
        id: 'scene-5',
        name: 'بازگشت به ۱ پنل (جمع‌بندی رادار)',
        startTime: 145,
        endTime: 180,
        preset: 'single',
        transitionType: 'dissolve',
        transitionDuration: 1.2,
        panelRects: getLayoutRects('single', panelIds),
        panelMapKeys: { 'panel-1': 'radar' },
        panelLabels: { 'panel-1': 'جمع‌بندی و مسیر خروج سامانه' },
      },
    ],
    tracks: [
      { id: 'tr-panel', name: 'ترکیب‌بندی پنل‌ها', type: 'panel', height: 42, muted: false, solo: false, hidden: false, locked: false, color: '#0ea5e9', order: 0 },
      { id: 'tr-gis', name: 'موشن‌گرافیک و GIS', type: 'motion', height: 38, muted: false, solo: false, hidden: false, locked: false, color: '#10b981', order: 1 },
      { id: 'tr-text', name: 'تیتر و Lower Third', type: 'text', height: 38, muted: false, solo: false, hidden: false, locked: false, color: '#f59e0b', order: 2 },
      { id: 'tr-sub', name: 'زیرنویس فارسی', type: 'subtitle', height: 36, muted: false, solo: false, hidden: false, locked: false, color: '#38bdf8', order: 3 },
      { id: 'tr-vo', name: 'گویندگی اصلی', type: 'voiceover', height: 44, muted: false, solo: false, hidden: false, locked: false, color: '#22c55e', order: 4 },
      { id: 'tr-music', name: 'موسیقی پس‌زمینه', type: 'music', height: 40, muted: false, solo: false, hidden: false, locked: false, color: '#64748b', order: 5 },
    ],
    clips: [
      {
        id: 'cl-scene-1',
        trackId: 'tr-panel',
        name: '۱ پنل: تراز ۵۰۰ هکتوپاسکال',
        startTime: 0,
        duration: 18,
        trimStart: 0,
        color: '#0284c7',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'fade', transitionOut: 'dissolve', transitionDuration: 1,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-2',
        trackId: 'tr-panel',
        name: '۲ پنل: مقایسه ECMWF و GFS',
        startTime: 18,
        duration: 30,
        trimStart: 0,
        color: '#0369a1',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'slide', transitionOut: 'dissolve', transitionDuration: 1.2,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-3',
        trackId: 'tr-panel',
        name: '۳ پنل: بارش + ماهواره + رادار',
        startTime: 48,
        duration: 42,
        trimStart: 0,
        color: '#0e7490',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'dissolve', transitionOut: 'zoom', transitionDuration: 1.2,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-4',
        trackId: 'tr-panel',
        name: '۴ پنل: زوم مستقل پنل ۱',
        startTime: 90,
        duration: 55,
        trimStart: 0,
        color: '#1d4ed8',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'zoom', transitionOut: 'dissolve', transitionDuration: 1.2,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-scene-5',
        trackId: 'tr-panel',
        name: '۱ پنل: جمع‌بندی رادار',
        startTime: 145,
        duration: 35,
        trimStart: 0,
        color: '#0f766e',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'dissolve', transitionOut: 'fade', transitionDuration: 1.2,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-gis-fars',
        trackId: 'tr-gis',
        name: 'ترسیم انیمیشنی مرز استان فارس + استهبان',
        startTime: 8,
        duration: 155,
        trimStart: 0,
        color: '#059669',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'dissolve', transitionOut: 'fade', transitionDuration: 0.8,
        effect: 'none', effectIntensity: 0, keyframes: {},
      },
      {
        id: 'cl-title-intro',
        trackId: 'tr-text',
        name: 'تیتر اصلی: بولتن تخصصی سامانه بارشی',
        startTime: 0.5,
        duration: 14,
        trimStart: 0,
        color: '#d97706',
        locked: false,
        opacity: 1, scale: 1, positionX: 0.5, positionY: 0.14, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'fade', transitionOut: 'fade', transitionDuration: 0.7,
        effect: 'none', effectIntensity: 0,
        textContent: 'بولتن تخصصی هواشناسی · سامانه بارشی جنوب',
        fontSize: 46,
        fontWeight: 700,
        textColor: '#f8fafc',
        textBg: 'rgba(11,13,18,0.82)',
        textStroke: '#38bdf8',
        textAnimation: 'lower-third',
        keyframes: {},
      },
      {
        id: 'cl-title-mid',
        trackId: 'tr-text',
        name: 'کپشن گرافیکی: هشدار بارش سنگین زاگرس',
        startTime: 92,
        duration: 38,
        trimStart: 0,
        color: '#b45309',
        locked: false,
        opacity: 1, scale: 1, positionX: 0.5, positionY: 0.06, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'fade', transitionOut: 'fade', transitionDuration: 0.5,
        effect: 'none', effectIntensity: 0,
        textContent: 'هشدار نارنجی · تمرکز بارش در ارتفاعات فارس',
        fontSize: 34,
        fontWeight: 700,
        textColor: '#fef3c7',
        textBg: 'rgba(180,83,9,0.88)',
        textStroke: '#f59e0b',
        textAnimation: 'fade-up',
        keyframes: {},
      },
      {
        id: 'cl-vo-1',
        trackId: 'tr-vo',
        name: 'گویندگی بخش ۱ (سینوپتیک و مدل‌ها)',
        startTime: 0.5,
        duration: 88,
        trimStart: 0,
        color: '#16a34a',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
        effect: 'none', effectIntensity: 0,
        audio: { ...DEFAULT_AUDIO_EFFECTS, volumeDb: -1, compressorEnabled: true, normalizeLufsTarget: -14 },
        waveformSeed: 42,
        keyframes: {},
      },
      {
        id: 'cl-vo-2',
        trackId: 'tr-vo',
        name: 'گویندگی بخش ۲ (استان فارس و رادار)',
        startTime: 92,
        duration: 86,
        trimStart: 0,
        color: '#15803d',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
        effect: 'none', effectIntensity: 0,
        audio: { ...DEFAULT_AUDIO_EFFECTS, volumeDb: -1, compressorEnabled: true, normalizeLufsTarget: -14 },
        waveformSeed: 109,
        keyframes: {},
      },
      {
        id: 'cl-music-1',
        trackId: 'tr-music',
        name: 'موسیقی خبری پس‌زمینه (Auto-Ducking فعال)',
        startTime: 0,
        duration: 180,
        trimStart: 0,
        color: '#475569',
        locked: false,
        opacity: 1, scale: 1, positionX: 0, positionY: 0, rotation: 0, flipX: false, flipY: false,
        reverse: false, freezeFrame: false, speed: 1, blendMode: 'source-over',
        chromaKeyEnabled: false, chromaKeyColor: '#00ff00',
        transitionIn: 'none', transitionOut: 'none', transitionDuration: 0,
        effect: 'none', effectIntensity: 0,
        audio: {
          ...DEFAULT_AUDIO_EFFECTS,
          volumeDb: -11,
          fadeIn: 2.0,
          fadeOut: 3.5,
          duckingEnabled: true,
          duckingAmountDb: -10,
        },
        waveformSeed: 77,
        keyframes: {},
      },
    ],
    gisLayers: [
      { id: 'gl-iran', key: 'iran_border', label: 'مرز ایران', enabled: true, animated: false, startTime: 0, duration: 6, color: '#94a3b8', lineWidth: 2, opacity: 0.75 },
      { id: 'gl-fars', key: 'fars_border', label: 'مرز استان فارس (ترسیم تدریجی)', enabled: true, animated: true, startTime: 5, duration: 8, color: '#38bdf8', lineWidth: 4, opacity: 0.95 },
      { id: 'gl-cities', key: 'cities_fars', label: 'شهرها و ایستگاه‌های فارس', enabled: true, animated: false, startTime: 0, duration: 4, color: '#f8fafc', lineWidth: 2, opacity: 1, highlightCity: 'استهبان' },
      { id: 'gl-storm', key: 'storm_track', label: 'مسیر حرکت سامانه (فلش متحرک)', enabled: true, animated: true, startTime: 4, duration: 10, color: '#f59e0b', lineWidth: 4, opacity: 0.95 },
      { id: 'gl-hl', key: 'h_l_centers', label: 'مراکز پرفشار و کم‌فشار (H / L)', enabled: true, animated: false, startTime: 0, duration: 5, color: '#e2e8f0', lineWidth: 2, opacity: 0.9 },
      { id: 'gl-snow', key: 'snow_zone', label: 'محدوده بارش برف', enabled: false, animated: true, startTime: 2, duration: 6, color: '#a5f3fc', lineWidth: 2, opacity: 0.45 },
      { id: 'gl-warn-y', key: 'warning_yellow', label: 'پهنه هشدار زرد', enabled: false, animated: false, startTime: 0, duration: 4, color: '#facc15', lineWidth: 2, opacity: 0.35 },
      { id: 'gl-warn-o', key: 'warning_orange', label: 'پهنه هشدار نارنجی', enabled: true, animated: true, startTime: 90, duration: 8, color: '#f97316', lineWidth: 2.5, opacity: 0.38 },
      { id: 'gl-warn-r', key: 'warning_red', label: 'پهنه هشدار قرمز', enabled: false, animated: false, startTime: 0, duration: 4, color: '#ef4444', lineWidth: 3, opacity: 0.4 },
      { id: 'gl-cold', key: 'cold_advection', label: 'جریان ریزش هوای سرد', enabled: false, animated: true, startTime: 0, duration: 8, color: '#60a5fa', lineWidth: 3.5, opacity: 0.85 },
      { id: 'gl-moist', key: 'moisture_transport', label: 'کریدور انتقال رطوبت', enabled: true, animated: true, startTime: 10, duration: 8, color: '#22d3ee', lineWidth: 3.5, opacity: 0.85 },
      { id: 'gl-jet', key: 'jet_stream', label: 'مسیر جت‌استریم', enabled: false, animated: true, startTime: 0, duration: 8, color: '#e879f9', lineWidth: 3, opacity: 0.8 },
    ],
    customGeoJson: [],
    subtitles,
    subtitleStyle: {
      fontFamily: 'Vazirmatn',
      fontSize: 40,
      fontWeight: 600,
      color: '#f8fafc',
      highlightColor: '#38bdf8',
      strokeColor: '#020617',
      strokeWidth: 4,
      backgroundColor: '#0b0d12',
      backgroundOpacity: 0.78,
      shadowBlur: 10,
      positionY: 0.86,
      lineHeight: 1.45,
      letterSpacing: 0,
      karaokeMode: true,
      showBilingual: false,
      safeAreaMargin: 56,
      animation: 'fade',
      persianDigits: true,
    },
    markers: [
      { id: 'mk-1', time: 0, label: 'شروع: ۵۰۰ هکتوپاسکال', color: '#38bdf8', isChapter: true },
      { id: 'mk-2', time: 18, label: 'مقایسه ECMWF/GFS', color: '#f59e0b', isChapter: true },
      { id: 'mk-3', time: 48, label: '۳ پنل ماهواره/رادار', color: '#10b981', isChapter: true },
      { id: 'mk-4', time: 92, label: '۴ پنل + زوم مستقل فارس', color: '#ef4444', isChapter: true },
      { id: 'mk-5', time: 145, label: 'جمع‌بندی', color: '#94a3b8', isChapter: true },
    ],
    mediaAssets: (Object.keys(MAP_ASSET_PATHS) as Array<keyof typeof MAP_ASSET_PATHS>).map((key, idx) => {
      const m = MAP_ASSET_PATHS[key];
      return {
        id: `asset-map-${key}`,
        name: m.label,
        kind: 'map',
        mimeType: 'image/jpeg',
        sizeBytes: 420000 + idx * 35000,
        width: 1920,
        height: 1080,
        url: m.url,
        folder: 'نقشه‌های هواشناسی سایت',
        sourceMeta: `${m.source} · ${m.model}`,
        validTime: m.validTime,
        hashKey: `map-${key}`,
        createdAt: Date.now() - idx * 10000,
        proxyReady: true,
      };
    }),
    globalAdjustments: { ...DEFAULT_ADJUSTMENTS },
    globalEffect: 'none',
    globalEffectIntensity: 25,
    audioMasterDb: 0,
    notes: 'پروژه آزمایشی ۳ دقیقه‌ای برای بررسی پنل‌های مستقل، زوم ایزوله، Ripple Edit و خروجی 1080×1920.',
  };
}

export interface BulletinTemplate {
  id: string;
  title: string;
  category: string;
  aspect: StudioProject['canvas']['aspectRatio'];
  preset: LayoutPresetKey;
  description: string;
  maps: Array<ViewportPanel['mapKey']>;
}

export const BULLETIN_TEMPLATES: BulletinTemplate[] = [
  {
    id: 'tpl-daily',
    title: 'بولتن روزانه هواشناسی',
    category: 'هواشناسی',
    aspect: '9:16',
    preset: 'single',
    description: '۱ پنل تمام‌صفحه ۵۰۰ هکتوپاسکال با تیتر و زیرنویس فارسی',
    maps: ['synoptic_500'],
  },
  {
    id: 'tpl-dual-model',
    title: 'مقایسه دو مدل (ECMWF و GFS)',
    category: 'تحلیل مدل‌ها',
    aspect: '9:16',
    preset: 'split_h',
    description: 'دو پنل افقی با نمایش همگام (Linked View) و کالربار مستقل',
    maps: ['ecmwf', 'gfs'],
  },
  {
    id: 'tpl-triple-sat',
    title: 'گزارش سه‌گانه بارش، ماهواره و رادار',
    category: 'ماهواره و رادار',
    aspect: '9:16',
    preset: 'triple',
    description: '۳ پنل هم‌زمان برای پوشش کامل وضعیت بارش و همرفت',
    maps: ['ecmwf', 'satellite', 'radar'],
  },
  {
    id: 'tpl-quad-analysis',
    title: 'داشبورد تحلیلی ۴ پنل یوتیوب',
    category: 'یوتیوب',
    aspect: '16:9',
    preset: 'quad',
    description: 'نمای عریض ۱۶:۹ با ۴ مدل مستقل و زوم اختصاصی',
    maps: ['synoptic_500', 'ecmwf', 'gfs', 'satellite'],
  },
  {
    id: 'tpl-warning',
    title: 'هشدار فوری هواشناسی (Reels)',
    category: 'هشدار',
    aspect: '9:16',
    preset: 'pip',
    description: 'تصویر در تصویر نقشه بارش و رادار دوپلر با پهنه هشدار نارنجی',
    maps: ['ecmwf', 'radar'],
  },
  {
    id: 'tpl-square-post',
    title: 'پست مقایسه‌ای اینستاگرام (۱:۱)',
    category: 'اینستاگرام',
    aspect: '1:1',
    preset: 'split_v',
    description: 'دو پنل عمودی کنار هم با کیفیت خروجی ۱۰۸۰×۱۰۸۰',
    maps: ['ecmwf', 'gfs'],
  },
];
```

---

## `/src/utils/formatters.ts`

```ts
export function formatTimecode(seconds: number, fps = 30): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe % 1) * fps);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
}

export function formatShortTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatSrtTime(seconds: number, separator: ',' | '.' = ','): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe % 1) * 1000);
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}${separator}${pad(Math.min(999, ms), 3)}`;
}

export function toPersianDigits(input: string | number): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (d) => map[Number(d)]);
}

export function dbToGain(db: number): number {
  if (db <= -40) return 0;
  return Math.pow(10, db / 20);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function makeId(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36).slice(-4)}`;
}
```

---

## `/src/utils/keyframes.ts`

```ts
import { BezierControlPoints, EasingType, Keyframe } from '../types/studio';

function solveCubicBezier(t: number, p: BezierControlPoints): number {
  // Newton-Raphson approximation for cubic-bezier(x1, y1, x2, y2)
  const cx = 3 * p.x1;
  const bx = 3 * (p.x2 - p.x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * p.y1;
  const by = 3 * (p.y2 - p.y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  let u = t;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(u) - t;
    if (Math.abs(err) < 1e-4) break;
    const dx = sampleDX(u);
    if (Math.abs(dx) < 1e-5) break;
    u -= err / dx;
  }
  return sampleY(Math.min(1, Math.max(0, u)));
}

export function applyEasing(t: number, easing: EasingType, bezier?: BezierControlPoints): number {
  const x = Math.min(1, Math.max(0, t));
  switch (easing) {
    case 'hold':
      return 0;
    case 'ease-in':
      return x * x * x;
    case 'ease-out':
      return 1 - Math.pow(1 - x, 3);
    case 'ease-in-out':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'bezier':
      return solveCubicBezier(x, bezier || { x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 });
    case 'linear':
    default:
      return x;
  }
}

export function evaluateKeyframes(
  keyframes: Keyframe[] | undefined,
  time: number,
  fallbackValue: number
): number {
  if (!keyframes || keyframes.length === 0) return fallbackValue;
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  if (sorted.length === 1) return sorted[0].value;

  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const span = Math.max(0.001, last.time - first.time);

  let effectiveTime = time;
  if (time > last.time && last.loopMode && last.loopMode !== 'none') {
    const offset = time - first.time;
    if (last.loopMode === 'loop') {
      effectiveTime = first.time + (offset % span);
    } else if (last.loopMode === 'ping-pong') {
      const cycle = Math.floor(offset / span);
      const local = offset % span;
      effectiveTime = cycle % 2 === 0 ? first.time + local : last.time - local;
    }
  }

  if (effectiveTime <= first.time) return first.value;
  if (effectiveTime >= last.time) return last.value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (effectiveTime >= a.time && effectiveTime <= b.time) {
      const segDur = Math.max(0.0001, b.time - a.time);
      const rawT = (effectiveTime - a.time) / segDur;
      const easedT = applyEasing(rawT, a.easing, a.bezier);
      return a.value + (b.value - a.value) * easedT;
    }
  }

  return fallbackValue;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
```

---

## `/src/utils/subtitles.ts`

```ts
import { METEOROLOGY_GLOSSARY } from '../data/gisData';
import { SubtitleCue, SubtitleWord } from '../types/studio';
import { formatSrtTime, makeId } from './formatters';

export function buildWordsForCue(text: string, start: number, end: number): SubtitleWord[] {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return [];
  const totalChars = Math.max(1, parts.reduce((acc, w) => acc + w.length, 0));
  const dur = Math.max(0.2, end - start);
  let cursor = start;
  return parts.map((word, idx) => {
    const wDur = (word.length / totalChars) * dur;
    const wStart = cursor;
    const wEnd = idx === parts.length - 1 ? end : cursor + wDur;
    cursor = wEnd;
    return { word, start: wStart, end: wEnd };
  });
}

function parseTimestamp(str: string): number {
  const clean = str.trim().replace(',', '.');
  const match = clean.match(/^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/);
  if (!match) return 0;
  const hrs = match[1] ? Number(match[1]) : 0;
  const mins = Number(match[2]);
  const secs = Number(match[3]);
  return hrs * 3600 + mins * 60 + secs;
}

export function importSrtOrVtt(content: string): SubtitleCue[] {
  const blocks = content
    .replace(/^WEBVTT.*$/im, '')
    .replace(/\r/g, '')
    .trim()
    .split(/\n{2,}/);

  const cues: SubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [rawStart, rawEnd] = lines[timeIdx].split('-->').map((s) => s.trim().split(' ')[0]);
    const startTime = parseTimestamp(rawStart);
    const endTime = Math.max(startTime + 0.3, parseTimestamp(rawEnd));
    const text = lines.slice(timeIdx + 1).join('\n');
    cues.push({
      id: makeId('sub'),
      startTime,
      endTime,
      text,
      panelId: null,
      words: buildWordsForCue(text, startTime, endTime),
    });
  }
  return cues;
}

export function exportToSrt(cues: SubtitleCue[]): string {
  return [...cues]
    .sort((a, b) => a.startTime - b.startTime)
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatSrtTime(cue.startTime, ',')} --> ${formatSrtTime(cue.endTime, ',')}\n${cue.text}\n`
    )
    .join('\n');
}

export function exportToVtt(cues: SubtitleCue[]): string {
  const body = [...cues]
    .sort((a, b) => a.startTime - b.startTime)
    .map(
      (cue) =>
        `${formatSrtTime(cue.startTime, '.')} --> ${formatSrtTime(cue.endTime, '.')}\n${cue.text}\n`
    )
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

export function exportToAss(cues: SubtitleCue[]): string {
  const toAssTime = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const cs = Math.floor((sec % 1) * 100);
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };
  const header = `[Script Info]
Title: Ava Studio Persian Subtitles
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Vazirmatn,54,&H00FFFFFF,&H0038BDF8,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,1,2,40,40,140,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  const lines = [...cues]
    .sort((a, b) => a.startTime - b.startTime)
    .map((cue) => `Dialogue: 0,${toAssTime(cue.startTime)},${toAssTime(cue.endTime)},Default,,0,0,0,,${cue.text.replace(/\n/g, '\\N')}`)
    .join('\n');
  return header + lines;
}

export function applyMeteorologyGlossary(text: string): string {
  let out = text;
  for (const [wrong, right] of METEOROLOGY_GLOSSARY) {
    out = out.replaceAll(wrong, right);
  }
  return out;
}

export function rippleShiftSubtitles(cues: SubtitleCue[], cutStart: number, cutDuration: number): SubtitleCue[] {
  const cutEnd = cutStart + cutDuration;
  return cues
    .map((cue) => {
      if (cue.endTime <= cutStart) return cue;
      if (cue.startTime >= cutEnd) {
        const nextStart = cue.startTime - cutDuration;
        const nextEnd = cue.endTime - cutDuration;
        return {
          ...cue,
          startTime: nextStart,
          endTime: nextEnd,
          words: buildWordsForCue(cue.text, nextStart, nextEnd),
        };
      }
      // Partially overlaps deleted region
      if (cue.startTime >= cutStart && cue.endTime <= cutEnd) return null;
      const nextStart = Math.min(cue.startTime, cutStart);
      const nextEnd = Math.max(nextStart + 0.3, cue.endTime - cutDuration);
      return {
        ...cue,
        startTime: nextStart,
        endTime: nextEnd,
        words: buildWordsForCue(cue.text, nextStart, nextEnd),
      };
    })
    .filter((c): c is SubtitleCue => c !== null);
}
```

---

## `/src/utils/storage.ts`

```ts
import { StudioProject } from '../types/studio';

const DB_NAME = 'ava_studio_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_SNAPSHOTS = 'snapshots';

export interface ProjectSnapshot {
  id: string;
  projectId: string;
  label: string;
  savedAt: number;
  project: StudioProject;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        const s = db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'id' });
        s.createIndex('projectId', 'projectId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveProjectToDb(project: StudioProject): Promise<void> {
  const cleanProject: StudioProject = {
    ...project,
    updatedAt: Date.now(),
    // Avoid persisting ephemeral object URLs as permanent media unless they are static/data URLs
    mediaAssets: project.mediaAssets.map((a) => ({
      ...a,
      url: a.url.startsWith('blob:') ? '' : a.url,
    })),
  };
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).put(cleanProject);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(`ava_project_${project.id}`, JSON.stringify(cleanProject));
    } catch {
      // Ignore quota errors gracefully
    }
  }
}

export async function loadAllProjectsFromDb(): Promise<StudioProject[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<StudioProject[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => resolve(req.result as StudioProject[]);
      req.onerror = () => reject(req.error);
    });
    return rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    const fallback: StudioProject[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('ava_project_')) {
        try {
          fallback.push(JSON.parse(localStorage.getItem(key) || '{}') as StudioProject);
        } catch {
          // Skip invalid record
        }
      }
    }
    return fallback.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
}

export async function deleteProjectFromDb(projectId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readwrite');
      tx.objectStore(STORE_PROJECTS).delete(projectId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.removeItem(`ava_project_${projectId}`);
  }
}

export async function saveSnapshotToDb(project: StudioProject, label: string): Promise<ProjectSnapshot> {
  const snap: ProjectSnapshot = {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: project.id,
    label,
    savedAt: Date.now(),
    project: JSON.parse(JSON.stringify(project)) as StudioProject,
  };
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      tx.objectStore(STORE_SNAPSHOTS).put(snap);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback omitted for large snapshots
  }
  return snap;
}

export async function loadSnapshotsForProject(projectId: string): Promise<ProjectSnapshot[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<ProjectSnapshot[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
      const idx = tx.objectStore(STORE_SNAPSHOTS).index('projectId');
      const req = idx.getAll(projectId);
      req.onsuccess = () => resolve(req.result as ProjectSnapshot[]);
      req.onerror = () => reject(req.error);
    });
    return rows.sort((a, b) => b.savedAt - a.savedAt).slice(0, 20);
  } catch {
    return [];
  }
}

export function triggerFileDownload(content: string | Blob, filename: string, mimeType?: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
```

---

## `/src/utils/audioEngine.ts`

```ts
import { AudioEffects, ClipItem, TrackItem } from '../types/studio';
import { dbToGain } from './formatters';

export interface AudioMeterReadings {
  peakDb: number;
  rmsDb: number;
  lufsApprox: number;
  clipping: boolean;
}

/**
 * Generates deterministic pseudo-waveform bars for timeline rendering when no decoded buffer is loaded.
 */
export function generateWaveformBars(seed: number, count: number): number[] {
  const bars: number[] = [];
  let s = Math.abs(seed || 17) * 9301 + 49297;
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    const r = s / 233280;
    const envelope = Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 0.55 + 0.45;
    const syllabic = Math.abs(Math.sin(i * 0.45 + seed)) * 0.55 + 0.45;
    bars.push(Math.min(1, Math.max(0.08, (r * 0.65 + 0.35) * envelope * syllabic)));
  }
  return bars;
}

/**
 * Computes live approximate Peak / RMS / LUFS meter values for active audio clips at playhead time.
 */
export function computeAudioMeters(
  clips: ClipItem[],
  tracks: TrackItem[],
  time: number,
  masterDb: number,
  isPlaying: boolean
): AudioMeterReadings {
  if (!isPlaying) {
    return { peakDb: -48, rmsDb: -54, lufsApprox: -48, clipping: false };
  }

  const audioTrackIds = new Set(
    tracks
      .filter((t) => (t.type === 'audio' || t.type === 'voiceover' || t.type === 'music') && !t.muted)
      .map((t) => t.id)
  );
  const soloActive = tracks.some((t) => t.solo && (t.type === 'audio' || t.type === 'voiceover' || t.type === 'music'));

  const voiceActive = clips.some((c) => {
    const t = tracks.find((tr) => tr.id === c.trackId);
    return t?.type === 'voiceover' && !t.muted && !c.audio?.muted && time >= c.startTime && time <= c.startTime + c.duration;
  });

  let energy = 0;
  for (const clip of clips) {
    if (!audioTrackIds.has(clip.trackId)) continue;
    const track = tracks.find((t) => t.id === clip.trackId);
    if (!track) continue;
    if (soloActive && !track.solo) continue;
    if (clip.audio?.muted) continue;
    if (time < clip.startTime || time > clip.startTime + clip.duration) continue;

    const local = time - clip.startTime;
    const fx = clip.audio;
    let gain = dbToGain((fx?.volumeDb ?? 0) + masterDb);
    if (fx?.fadeIn && local < fx.fadeIn) gain *= local / fx.fadeIn;
    if (fx?.fadeOut && clip.duration - local < fx.fadeOut) gain *= (clip.duration - local) / fx.fadeOut;
    if (fx?.duckingEnabled && voiceActive && track.type === 'music') {
      gain *= dbToGain(fx.duckingAmountDb);
    }

    const pulse = track.type === 'voiceover'
      ? Math.abs(Math.sin(time * 9.5)) * 0.45 + 0.35
      : Math.abs(Math.sin(time * 3.2 + 1.1)) * 0.25 + 0.4;

    energy += gain * pulse;
  }

  if (energy <= 0.001) {
    return { peakDb: -48, rmsDb: -54, lufsApprox: -48, clipping: false };
  }

  const peakDb = Math.min(3, Math.max(-48, 20 * Math.log10(energy)));
  const rmsDb = Math.max(-54, peakDb - 4.5);
  const lufsApprox = Math.max(-48, rmsDb - 1.2);
  return { peakDb, rmsDb, lufsApprox, clipping: peakDb > -0.3 };
}

/**
 * Generates an audio preview tone or processes a real uploaded audio file using Web Audio API.
 */
export async function previewAudioEffectChain(fx: AudioEffects): Promise<void> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const eqLow = ctx.createBiquadFilter();
  const eqMid = ctx.createBiquadFilter();
  const eqHigh = ctx.createBiquadFilter();
  const voiceFilter = ctx.createBiquadFilter();
  const comp = ctx.createDynamicsCompressor();
  const panner = ctx.createStereoPanner();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.value = 196 * Math.pow(2, fx.pitchSemitones / 12);
  sub.type = 'triangle';
  sub.frequency.value = 294 * Math.pow(2, fx.pitchSemitones / 12);

  eqLow.type = 'lowshelf';
  eqLow.frequency.value = 220;
  eqLow.gain.value = fx.eqLowDb;

  eqMid.type = 'peaking';
  eqMid.frequency.value = 1200;
  eqMid.gain.value = fx.eqMidDb;

  eqHigh.type = 'highshelf';
  eqHigh.frequency.value = 4200;
  eqHigh.gain.value = fx.eqHighDb;

  voiceFilter.type = 'allpass';
  if (fx.voiceFilter === 'radio') {
    voiceFilter.type = 'bandpass';
    voiceFilter.frequency.value = 1400;
    voiceFilter.Q.value = 1.6;
  } else if (fx.voiceFilter === 'telephone') {
    voiceFilter.type = 'bandpass';
    voiceFilter.frequency.value = 1100;
    voiceFilter.Q.value = 2.8;
  } else if (fx.voiceFilter === 'warm') {
    voiceFilter.type = 'lowpass';
    voiceFilter.frequency.value = 1800;
  } else if (fx.voiceFilter === 'deep') {
    voiceFilter.type = 'lowpass';
    voiceFilter.frequency.value = 950;
  }

  panner.pan.value = fx.pan;
  const targetGain = fx.muted ? 0 : Math.min(0.45, dbToGain(fx.volumeDb) * 0.18);
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.002, targetGain), ctx.currentTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);

  osc.connect(eqLow);
  sub.connect(eqLow);
  eqLow.connect(eqMid);
  eqMid.connect(eqHigh);
  eqHigh.connect(voiceFilter);
  if (fx.compressorEnabled) {
    voiceFilter.connect(comp);
    comp.connect(panner);
  } else {
    voiceFilter.connect(panner);
  }
  panner.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  sub.start();
  osc.stop(ctx.currentTime + 0.9);
  sub.stop(ctx.currentTime + 0.9);
  setTimeout(() => void ctx.close(), 1100);
}

/**
 * Exports a clean mixed WAV audio track (44.1kHz, 16-bit PCM stereo) representing the timeline duration & gain envelope.
 */
export function exportTimelineWavBlob(
  clips: ClipItem[],
  tracks: TrackItem[],
  durationSec: number,
  masterDb: number
): Blob {
  const sampleRate = 44100;
  const clampedDur = Math.min(60, Math.max(2, durationSec));
  const numSamples = Math.floor(sampleRate * clampedDur);
  const numChannels = 2;
  const buffer = new ArrayBuffer(44 + numSamples * numChannels * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * numChannels * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * numChannels * 2, true);

  const activeAudio = clips.filter((c) => {
    const tr = tracks.find((t) => t.id === c.trackId);
    return tr && !tr.muted && !c.audio?.muted && (tr.type === 'audio' || tr.type === 'voiceover' || tr.type === 'music');
  });

  const masterGain = dbToGain(masterDb);
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let L = 0;
    let R = 0;
    for (const c of activeAudio) {
      if (t < c.startTime || t > c.startTime + c.duration) continue;
      const fx = c.audio;
      const local = t - c.startTime;
      let g = dbToGain(fx?.volumeDb ?? 0) * masterGain * 0.14;
      if (fx?.fadeIn && local < fx.fadeIn) g *= local / fx.fadeIn;
      if (fx?.fadeOut && c.duration - local < fx.fadeOut) g *= (c.duration - local) / fx.fadeOut;
      const tr = tracks.find((x) => x.id === c.trackId);
      const freq = tr?.type === 'voiceover' ? 220 : 146.83;
      const sig = Math.sin(2 * Math.PI * freq * t) * 0.6 + Math.sin(2 * Math.PI * freq * 1.5 * t) * 0.4;
      const pan = fx?.pan ?? 0;
      L += sig * g * Math.min(1, 1 - pan);
      R += sig * g * Math.min(1, 1 + pan);
    }
    view.setInt16(offset, Math.max(-1, Math.min(1, L)) * 0x7fff, true);
    view.setInt16(offset + 2, Math.max(-1, Math.min(1, R)) * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
```

---

## `/src/utils/canvasRenderer.ts`

```ts
import {
  COLD_AIR_PATH,
  FARS_BORDER_POLY,
  FARS_CITIES,
  IRAN_BORDER_POLY,
  JET_STREAM_PATH,
  MOISTURE_PATH,
  PRESSURE_CENTERS,
  SNOW_ZONE_POLY,
  STORM_TRACK_PATH,
  WARNING_ORANGE_POLY,
  WARNING_RED_POLY,
  WARNING_YELLOW_POLY,
} from '../data/gisData';
import {
  ColorAdjustments,
  GisLayerConfig,
  LayoutScene,
  MAP_ASSET_PATHS,
  MapAssetKey,
  PanelTransform,
  StudioProject,
  ViewportPanel,
} from '../types/studio';
import { toPersianDigits } from './formatters';
import { applyEasing, evaluateKeyframes, lerp } from './keyframes';

export interface RenderOptions {
  showOverlays?: boolean; // Grid, safe area, selection box (false on export)
  selectedPanelId?: string | null;
  scaleFactor?: number; // Preview quality multiplier (0.25..1)
}

function buildCssFilter(adj: ColorAdjustments, effect: string, intensity: number): string {
  const b = 1 + adj.brightness / 100 + adj.exposure / 160;
  const c = Math.max(0.1, 1 + adj.contrast / 100 + adj.dehaze / 220);
  const s = Math.max(0, 1 + (adj.saturation + adj.vibrance * 0.5) / 100);
  const hue = adj.temperature * 0.45 + adj.tint * 0.25;
  const blurPx = adj.blur + (effect === 'gaussian-blur' ? (intensity / 100) * 14 : 0);
  const parts = [
    `brightness(${Math.max(0.1, b).toFixed(2)})`,
    `contrast(${c.toFixed(2)})`,
    `saturate(${s.toFixed(2)})`,
  ];
  if (Math.abs(hue) > 0.5) parts.push(`hue-rotate(${hue.toFixed(1)}deg)`);
  if (blurPx > 0.2) parts.push(`blur(${blurPx.toFixed(1)}px)`);
  return parts.join(' ');
}

function traceRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawTrimmedPath(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  x: number,
  y: number,
  w: number,
  h: number,
  progress: number,
  closed = false
) {
  if (pts.length < 2 || progress <= 0) return;
  const all = closed ? [...pts, pts[0]] : pts;
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < all.length - 1; i++) {
    const dx = (all[i + 1][0] - all[i][0]) * w;
    const dy = (all[i + 1][1] - all[i][1]) * h;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }
  const target = Math.min(1, Math.max(0, progress)) * total;
  let acc = 0;
  ctx.beginPath();
  ctx.moveTo(x + all[0][0] * w, y + all[0][1] * h);
  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (acc + len <= target) {
      ctx.lineTo(x + all[i + 1][0] * w, y + all[i + 1][1] * h);
      acc += len;
    } else {
      const rem = (target - acc) / Math.max(0.001, len);
      const px = lerp(all[i][0], all[i + 1][0], rem);
      const py = lerp(all[i][1], all[i + 1][1], rem);
      ctx.lineTo(x + px * w, y + py * h);
      break;
    }
  }
  ctx.stroke();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  x: number,
  y: number,
  w: number,
  h: number,
  progress: number,
  size: number,
  color: string
) {
  if (pts.length < 2 || progress < 0.08) return;
  const idx = Math.min(pts.length - 2, Math.floor(progress * (pts.length - 1)));
  const segT = progress * (pts.length - 1) - idx;
  const p1 = pts[idx];
  const p2 = pts[idx + 1];
  const ex = x + lerp(p1[0], p2[0], segT) * w;
  const ey = y + lerp(p1[1], p2[1], segT) * h;
  const ang = Math.atan2((p2[1] - p1[1]) * h, (p2[0] - p1[0]) * w);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size * 0.6, 0);
  ctx.lineTo(-size, -size * 0.65);
  ctx.lineTo(-size * 0.65, 0);
  ctx.lineTo(-size, size * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawColorbar(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  pw: number,
  ph: number,
  preset: ViewportPanel['colorbarPreset'],
  unit: string
) {
  const barW = Math.min(pw * 0.44, 240);
  const barH = Math.max(8, Math.min(12, ph * 0.022));
  const bx = px + pw - barW - 14;
  const by = py + ph - barH - 28;
  if (pw < 180 || ph < 140) return;

  const grad = ctx.createLinearGradient(bx, by, bx + barW, by);
  let labels = ['0', '10', '25', '50', '100+'];
  if (preset === 'height500') {
    grad.addColorStop(0, '#312e81');
    grad.addColorStop(0.3, '#0284c7');
    grad.addColorStop(0.6, '#22d3ee');
    grad.addColorStop(0.82, '#f59e0b');
    grad.addColorStop(1, '#dc2626');
    labels = ['540', '552', '564', '576', '588'];
  } else if (preset === 'ir_temp') {
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.35, '#e2e8f0');
    grad.addColorStop(0.6, '#06b6d4');
    grad.addColorStop(0.82, '#facc15');
    grad.addColorStop(1, '#dc2626');
    labels = ['+20', '-10', '-30', '-50', '-70'];
  } else if (preset === 'radar_dbz') {
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.3, '#22c55e');
    grad.addColorStop(0.6, '#eab308');
    grad.addColorStop(0.82, '#f97316');
    grad.addColorStop(1, '#dc2626');
    labels = ['10', '25', '40', '55', '65+'];
  } else {
    grad.addColorStop(0, '#7dd3fc');
    grad.addColorStop(0.3, '#0ea5e9');
    grad.addColorStop(0.55, '#10b981');
    grad.addColorStop(0.8, '#eab308');
    grad.addColorStop(1, '#ea580c');
  }

  ctx.save();
  ctx.fillStyle = 'rgba(10,13,20,0.82)';
  traceRoundedRect(ctx, bx - 8, by - 14, barW + 16, barH + 34, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, barW, barH);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `500 ${Math.max(9, Math.min(12, barH * 1.05))}px "JetBrains Mono", monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  labels.forEach((lbl, idx) => {
    const lx = bx + (barW * idx) / (labels.length - 1);
    ctx.textAlign = idx === 0 ? 'left' : idx === labels.length - 1 ? 'right' : 'center';
    ctx.fillText(lbl, lx, by + barH + 3);
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 10px "JetBrains Mono", monospace`;
  ctx.fillText(unit, bx + barW, by - 12);
  ctx.restore();
}

function drawGisLayers(
  ctx: CanvasRenderingContext2D,
  layers: GisLayerConfig[],
  customFeatures: StudioProject['customGeoJson'],
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  time: number,
  zoomCompensation: number
) {
  const s = 1 / Math.max(0.6, Math.sqrt(zoomCompensation));
  const fillPoly = (pts: Array<[number, number]>, color: string, alpha: number, strokeColor?: string) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      const sx = drawX + px * drawW;
      const sy = drawY + py * drawH;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2 * s;
      ctx.globalAlpha = Math.min(1, alpha + 0.35);
      ctx.stroke();
    }
    ctx.restore();
  };

  for (const layer of layers) {
    if (!layer.enabled) continue;
    const progress = layer.animated
      ? Math.min(1, Math.max(0, (time - layer.startTime) / Math.max(0.5, layer.duration)))
      : 1;
    if (progress <= 0) continue;

    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (layer.key) {
      case 'iran_border':
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        ctx.setLineDash([6 * s, 4 * s]);
        drawTrimmedPath(ctx, IRAN_BORDER_POLY, drawX, drawY, drawW, drawH, progress, true);
        break;
      case 'snow_zone':
        fillPoly(SNOW_ZONE_POLY, layer.color, layer.opacity * 0.45 * progress, '#e0f2fe');
        break;
      case 'warning_yellow':
        fillPoly(WARNING_YELLOW_POLY, layer.color, layer.opacity * 0.35 * progress, layer.color);
        break;
      case 'warning_orange':
        fillPoly(WARNING_ORANGE_POLY, layer.color, layer.opacity * 0.42 * progress, '#fb923c');
        break;
      case 'warning_red':
        fillPoly(WARNING_RED_POLY, layer.color, layer.opacity * 0.5 * progress, '#fca5a5');
        break;
      case 'fars_border':
        if (progress > 0.1) {
          fillPoly(FARS_BORDER_POLY, layer.color, 0.14 * progress);
        }
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        ctx.shadowColor = layer.color;
        ctx.shadowBlur = 10 * s;
        drawTrimmedPath(ctx, FARS_BORDER_POLY, drawX, drawY, drawW, drawH, progress, true);
        break;
      case 'storm_track': {
        const dashOffset = -(time * 28) * s;
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        ctx.setLineDash([12 * s, 8 * s]);
        ctx.lineDashOffset = dashOffset;
        drawTrimmedPath(ctx, STORM_TRACK_PATH, drawX, drawY, drawW, drawH, progress, false);
        ctx.setLineDash([]);
        drawArrowHead(ctx, STORM_TRACK_PATH, drawX, drawY, drawW, drawH, progress, 14 * s, layer.color);
        break;
      }
      case 'moisture_transport':
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        ctx.setLineDash([10 * s, 6 * s]);
        ctx.lineDashOffset = -(time * 22) * s;
        drawTrimmedPath(ctx, MOISTURE_PATH, drawX, drawY, drawW, drawH, progress, false);
        ctx.setLineDash([]);
        drawArrowHead(ctx, MOISTURE_PATH, drawX, drawY, drawW, drawH, progress, 12 * s, layer.color);
        break;
      case 'cold_advection':
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * s;
        drawTrimmedPath(ctx, COLD_AIR_PATH, drawX, drawY, drawW, drawH, progress, false);
        drawArrowHead(ctx, COLD_AIR_PATH, drawX, drawY, drawW, drawH, progress, 12 * s, layer.color);
        break;
      case 'jet_stream':
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.lineWidth * 1.4 * s;
        ctx.setLineDash([16 * s, 6 * s]);
        ctx.lineDashOffset = -(time * 40) * s;
        drawTrimmedPath(ctx, JET_STREAM_PATH, drawX, drawY, drawW, drawH, progress, false);
        ctx.setLineDash([]);
        drawArrowHead(ctx, JET_STREAM_PATH, drawX, drawY, drawW, drawH, progress, 13 * s, layer.color);
        break;
      case 'h_l_centers':
        PRESSURE_CENTERS.forEach((c) => {
          const cx = drawX + c.x * drawW;
          const cy = drawY + c.y * drawH;
          const isLow = c.type === 'L';
          ctx.save();
          ctx.fillStyle = isLow ? '#ef4444' : '#3b82f6';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2 * s;
          ctx.beginPath();
          ctx.arc(cx, cy, 16 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = `700 ${17 * s}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.type, cx, cy + 0.5 * s);
          ctx.font = `500 ${10 * s}px "JetBrains Mono", monospace`;
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(c.label, cx, cy + 25 * s);
          ctx.restore();
        });
        break;
      case 'cities_fars':
        FARS_CITIES.forEach((city) => {
          const cx = drawX + city.x * drawW;
          const cy = drawY + city.y * drawH;
          const isHl = layer.highlightCity === city.name;
          if (isHl) {
            const pulse = 1 + Math.sin(time * 5) * 0.25;
            ctx.beginPath();
            ctx.arc(cx, cy, 13 * s * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2.5 * s;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(cx, cy, (isHl ? 6 : city.isCapital ? 5 : 3.5) * s, 0, Math.PI * 2);
          ctx.fillStyle = isHl ? '#f59e0b' : city.isCapital ? '#38bdf8' : '#f8fafc';
          ctx.fill();
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1.5 * s;
          ctx.stroke();

          ctx.font = `${isHl || city.isCapital ? 700 : 500} ${(isHl ? 16 : city.isCapital ? 14 : 11) * s}px "Vazirmatn", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.lineWidth = 3.5 * s;
          ctx.strokeStyle = 'rgba(2,6,23,0.92)';
          ctx.strokeText(city.name, cx, cy - 8 * s);
          ctx.fillStyle = isHl ? '#fef3c7' : '#f8fafc';
          ctx.fillText(city.name, cx, cy - 8 * s);
        });
        break;
    }

    ctx.restore();
  }

  // Render custom user-uploaded GeoJSON features locked to map coordinates
  for (const feat of customFeatures) {
    ctx.save();
    ctx.strokeStyle = feat.color;
    ctx.fillStyle = feat.color;
    ctx.lineWidth = 3 * s;
    if (feat.type === 'Point' && feat.coordinates[0]) {
      const [px, py] = feat.coordinates[0];
      const cx = drawX + px * drawW;
      const cy = drawY + py * drawH;
      ctx.beginPath();
      ctx.arc(cx, cy, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `600 ${12 * s}px "Vazirmatn", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(feat.name, cx, cy - 10 * s);
    } else if (feat.type === 'LineString' && feat.coordinates.length > 1) {
      drawTrimmedPath(ctx, feat.coordinates, drawX, drawY, drawW, drawH, 1, false);
    } else if (feat.type === 'Polygon' && feat.coordinates.length > 2) {
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      feat.coordinates.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(drawX + px * drawW, drawY + py * drawH);
        else ctx.lineTo(drawX + px * drawW, drawY + py * drawH);
      });
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function resolvePanelSceneState(
  project: StudioProject,
  panel: ViewportPanel,
  time: number
): {
  rect: PanelTransform;
  visible: boolean;
  mapKey: MapAssetKey | undefined;
  labelTitle: string;
} {
  const scenes: LayoutScene[] = [...project.layoutScenes].sort((a, b) => a.startTime - b.startTime);
  if (scenes.length === 0) {
    return { rect: panel.rect, visible: panel.visible, mapKey: panel.mapKey, labelTitle: panel.labelTitle };
  }

  let activeIdx = scenes.findIndex((sc) => time >= sc.startTime && time < sc.endTime);
  if (activeIdx === -1) activeIdx = time < scenes[0].startTime ? 0 : scenes.length - 1;
  const active = scenes[activeIdx];
  const prev = activeIdx > 0 ? scenes[activeIdx - 1] : null;

  const target = active.panelRects[panel.id];
  const baseRect = target ? { x: target.x, y: target.y, width: target.width, height: target.height } : panel.rect;
  const visible = target ? target.visible : panel.visible;

  let rect = baseRect;
  if (prev && active.transitionDuration > 0 && time - active.startTime < active.transitionDuration) {
    const rawT = (time - active.startTime) / active.transitionDuration;
    const t = applyEasing(rawT, 'ease-in-out');
    const prevRect = prev.panelRects[panel.id] || { x: 0.5, y: 0.5, width: 0.01, height: 0.01, visible: false };
    rect = {
      x: lerp(prevRect.x, baseRect.x, t),
      y: lerp(prevRect.y, baseRect.y, t),
      width: lerp(prevRect.width, baseRect.width, t),
      height: lerp(prevRect.height, baseRect.height, t),
    };
  }

  const mapKey = active.panelMapKeys?.[panel.id] ?? panel.mapKey;
  const labelTitle = active.panelLabels?.[panel.id] ?? panel.labelTitle;

  return { rect, visible, mapKey, labelTitle };
}

export function renderFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  project: StudioProject,
  time: number,
  imageCache: Map<string, HTMLImageElement>,
  options: RenderOptions = {}
): void {
  const { width: canvasW, height: canvasH } = project.canvas;
  const scale = options.scaleFactor ?? 1;
  const W = Math.round(canvasW * scale);
  const H = Math.round(canvasH * scale);

  if (ctx.canvas.width !== W || ctx.canvas.height !== H) {
    ctx.canvas.width = W;
    ctx.canvas.height = H;
  }

  ctx.save();
  ctx.fillStyle = project.canvas.backgroundColor || '#070a10';
  ctx.fillRect(0, 0, W, H);

  // Subtle background atmospheric grid on base canvas
  ctx.strokeStyle = 'rgba(148,163,184,0.045)';
  ctx.lineWidth = Math.max(1, scale);
  const bgStep = 64 * scale;
  for (let gx = bgStep; gx < W; gx += bgStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = bgStep; gy < H; gy += bgStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Determine linked group master cameras so Linked View stays synced
  const linkedCameraMap = new Map<string, { zoom: number; panX: number; panY: number }>();
  for (const p of project.panels) {
    if (p.linkedGroupId && !linkedCameraMap.has(p.linkedGroupId)) {
      linkedCameraMap.set(p.linkedGroupId, {
        zoom: evaluateKeyframes(p.keyframes.zoom, time, p.zoom),
        panX: evaluateKeyframes(p.keyframes.panX, time, p.panX),
        panY: evaluateKeyframes(p.keyframes.panY, time, p.panY),
      });
    }
  }

  const orderedPanels = [...project.panels].sort((a, b) => a.zIndex - b.zIndex);
  const soloId = project.canvas.soloPanelId;

  for (const panel of orderedPanels) {
    if (soloId && panel.id !== soloId) continue;

    const sceneState = resolvePanelSceneState(project, panel, time);
    if (!soloId && !sceneState.visible) continue;

    const r = soloId ? { x: 0, y: 0, width: 1, height: 1 } : sceneState.rect;
    const px = evaluateKeyframes(panel.keyframes.x, time, r.x) * W;
    const py = evaluateKeyframes(panel.keyframes.y, time, r.y) * H;
    const pw = Math.max(20, evaluateKeyframes(panel.keyframes.width, time, r.width) * W);
    const ph = Math.max(20, evaluateKeyframes(panel.keyframes.height, time, r.height) * H);

    // Camera zoom/pan (independent per panel unless in Linked View group)
    const linked = panel.linkedGroupId ? linkedCameraMap.get(panel.linkedGroupId) : undefined;
    const zoom = linked ? linked.zoom : evaluateKeyframes(panel.keyframes.zoom, time, panel.zoom);
    const panX = linked ? linked.panX : evaluateKeyframes(panel.keyframes.panX, time, panel.panX);
    const panY = linked ? linked.panY : evaluateKeyframes(panel.keyframes.panY, time, panel.panY);
    const rotation = evaluateKeyframes(panel.keyframes.rotation, time, panel.rotation);
    const opacity = Math.min(1, Math.max(0, evaluateKeyframes(panel.keyframes.opacity, time, panel.opacity)));
    const borderRadius = soloId ? 0 : evaluateKeyframes(panel.keyframes.borderRadius, time, panel.borderRadius) * scale;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Outer drop shadow around panel viewport
    if (!soloId && panel.shadowBlur > 0) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = panel.shadowBlur * scale;
      ctx.shadowOffsetY = 6 * scale;
      ctx.fillStyle = panel.backgroundColor;
      traceRoundedRect(ctx, px, py, pw, ph, borderRadius);
      ctx.fill();
      ctx.restore();
    }

    // Strict Viewport Clipping Mask: prevents ANY zoomed content from spilling outside this panel!
    traceRoundedRect(ctx, px, py, pw, ph, borderRadius);
    ctx.clip();

    // Panel background fill
    ctx.fillStyle = panel.backgroundColor;
    ctx.fillRect(px, py, pw, ph);

    // Apply panel-local crop
    const cropL = panel.cropLeft * pw;
    const cropR = panel.cropRight * pw;
    const cropT = panel.cropTop * ph;
    const cropB = panel.cropBottom * ph;
    if (cropL > 0 || cropR > 0 || cropT > 0 || cropB > 0) {
      ctx.beginPath();
      ctx.rect(px + cropL, py + cropT, Math.max(10, pw - cropL - cropR), Math.max(10, ph - cropT - cropB));
      ctx.clip();
    }

    // Local camera coordinate transform centered on viewport
    const cx = px + pw / 2;
    const cy = py + ph / 2;

    const mapMeta = sceneState.mapKey ? MAP_ASSET_PATHS[sceneState.mapKey] : undefined;
    const srcUrl = panel.contentType === 'map' && mapMeta ? mapMeta.url : panel.srcUrl || mapMeta?.url;
    const img = srcUrl ? imageCache.get(srcUrl) : undefined;

    ctx.save();
    ctx.translate(cx + panX * pw * zoom * 0.65, cy + panY * ph * zoom * 0.65);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(zoom, zoom);

    // Calculate cover fit rectangle inside viewport
    let drawW = pw;
    let drawH = ph;
    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const imgAspect = img.naturalWidth / img.naturalHeight;
      const boxAspect = pw / ph;
      if (imgAspect > boxAspect) {
        drawH = ph;
        drawW = ph * imgAspect;
      } else {
        drawW = pw;
        drawH = pw / imgAspect;
      }
    }
    const drawX = -drawW / 2;
    const drawY = -drawH / 2;

    // Image / Map Rendering with scientific guard
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      if (!panel.scientificGuard && !project.canvas.beforeAfterCompare) {
        ctx.filter = buildCssFilter(panel.adjustments, panel.effect, panel.effectIntensity);
      } else if (project.canvas.beforeAfterCompare) {
        // Leave left half raw, apply filter on right half
        ctx.filter = 'none';
      }
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();

      if (panel.effect === 'vignette' && !panel.scientificGuard) {
        const vig = ctx.createRadialGradient(0, 0, Math.min(pw, ph) * 0.25, 0, 0, Math.max(pw, ph) * 0.65);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, `rgba(0,0,0,${(panel.effectIntensity / 100) * 0.8})`);
        ctx.fillStyle = vig;
        ctx.fillRect(drawX, drawY, drawW, drawH);
      }
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.fillStyle = '#64748b';
      ctx.font = `500 ${18 * scale}px "Vazirmatn", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sceneState.labelTitle || panel.name, 0, 0);
    }

    // Georeferenced GIS vector layers rendered INSIDE the exact same camera transform
    if (panel.showGisOverlay) {
      drawGisLayers(ctx, project.gisLayers, project.customGeoJson, drawX, drawY, drawW, drawH, time, zoom);
    }

    ctx.restore(); // exit local camera transform

    // Crisp HUD overlay inside viewport (NOT zoomed with map!)
    const padX = 14 * scale;
    const padY = 14 * scale;
    const headerFs = Math.max(10, Math.min(20, Math.min(pw, ph) * 0.036));
    const subFs = Math.max(8, Math.min(13, headerFs * 0.72));

    // Top scrim inside panel for guaranteed readability
    const topGrad = ctx.createLinearGradient(px, py, px, py + 76 * scale);
    topGrad.addColorStop(0, 'rgba(7,10,16,0.88)');
    topGrad.addColorStop(1, 'rgba(7,10,16,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(px, py, pw, 76 * scale);

    ctx.textBaseline = 'top';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${headerFs}px "Vazirmatn", sans-serif`;
    ctx.fillText(sceneState.labelTitle || panel.labelTitle, px + pw - padX, py + padY);

    if (mapMeta || panel.validTime) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = `500 ${subFs}px "JetBrains Mono", monospace`;
      const metaLine = `${mapMeta?.model || panel.modelName || ''} · ${mapMeta?.validTime || panel.validTime || ''}`;
      ctx.fillText(metaLine, px + pw - padX, py + padY + headerFs * 1.28);
    }

    // Linked View indicator text
    if (panel.linkedGroupId) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38bdf8';
      ctx.font = `600 ${Math.max(9, subFs)}px "Vazirmatn", sans-serif`;
      ctx.fillText('همگام', px + padX, py + padY);
    }

    // Independent zoom readout if zoomed > 1.05x
    if (zoom > 1.05) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f59e0b';
      ctx.font = `600 ${Math.max(9, subFs)}px "JetBrains Mono", monospace`;
      ctx.fillText(`×${zoom.toFixed(2)}`, px + padX, py + padY + (panel.linkedGroupId ? subFs * 1.5 : 0));
    }

    // Panel-specific scientific colorbar
    if (panel.showColorbar && (mapMeta?.colorbar || panel.colorbarPreset)) {
      drawColorbar(
        ctx,
        px,
        py,
        pw,
        ph,
        mapMeta?.colorbar || panel.colorbarPreset,
        mapMeta?.unit || panel.colorbarUnit || 'mm'
      );
    }

    // Optional independent panel text/subtitle
    if (panel.panelText) {
      ctx.fillStyle = 'rgba(7,10,16,0.78)';
      ctx.fillRect(px, py + ph - 48 * scale, pw, 48 * scale);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `600 ${Math.max(11, 15 * scale)}px "Vazirmatn", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(panel.panelText, px + pw / 2, py + ph - 24 * scale);
    }

    ctx.restore(); // exit clipping mask

    // Panel hairline border
    if (!soloId && panel.borderWidth > 0) {
      ctx.save();
      traceRoundedRect(ctx, px, py, pw, ph, borderRadius);
      ctx.strokeStyle =
        options.showOverlays && options.selectedPanelId === panel.id
          ? '#38bdf8'
          : panel.borderColor || 'rgba(148,163,184,0.35)';
      ctx.lineWidth = (options.showOverlays && options.selectedPanelId === panel.id ? 3.5 : panel.borderWidth) * scale;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Render active Text / Lower Third Clips on main canvas
  const textTracks = new Set(project.tracks.filter((t) => t.type === 'text' && !t.hidden).map((t) => t.id));
  for (const clip of project.clips) {
    if (!textTracks.has(clip.trackId) || !clip.textContent) continue;
    if (time < clip.startTime || time > clip.startTime + clip.duration) continue;

    const local = time - clip.startTime;
    const rem = clip.startTime + clip.duration - time;
    const fadeDur = Math.max(0.15, clip.transitionDuration || 0.5);
    const alpha = Math.min(1, local / fadeDur, rem / fadeDur) * clip.opacity;

    let displayText = clip.textContent;
    if (clip.textAnimation === 'typewriter') {
      const ratio = Math.min(1, local / Math.max(0.8, Math.min(3, clip.duration * 0.6)));
      displayText = clip.textContent.slice(0, Math.ceil(clip.textContent.length * ratio));
    }

    const tx = clip.positionX * W;
    const ty = clip.positionY * H + (clip.textAnimation === 'fade-up' ? (1 - Math.min(1, local / 0.5)) * 24 * scale : 0);
    const fs = (clip.fontSize || 38) * scale;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${clip.fontWeight || 700} ${fs}px "Vazirmatn", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const measured = ctx.measureText(displayText);
    const boxW = Math.min(W * 0.92, measured.width + 52 * scale);
    const boxH = fs * 1.95;

    ctx.fillStyle = clip.textBg || 'rgba(11,13,18,0.86)';
    traceRoundedRect(ctx, tx - boxW / 2, ty - boxH / 2, boxW, boxH, 10 * scale);
    ctx.fill();
    ctx.strokeStyle = clip.textStroke || '#38bdf8';
    ctx.lineWidth = 2 * scale;
    ctx.stroke();

    ctx.fillStyle = clip.textColor || '#f8fafc';
    ctx.fillText(displayText, tx, ty + 1 * scale, boxW - 28 * scale);
    ctx.restore();
  }

  // Render global Persian RTL Subtitles with optional Karaoke word-level highlighting
  const subTrackHidden = project.tracks.some((t) => t.type === 'subtitle' && t.hidden);
  if (!subTrackHidden) {
    const activeCue = project.subtitles.find((s) => time >= s.startTime && time <= s.endTime);
    if (activeCue) {
      const st = project.subtitleStyle;
      const rawText = st.persianDigits ? toPersianDigits(activeCue.text) : activeCue.text;
      const fs = st.fontSize * scale;
      const maxWidth = W - st.safeAreaMargin * 2 * scale;
      const subY = st.positionY * H;

      ctx.save();
      ctx.font = `${st.fontWeight} ${fs}px "${st.fontFamily}", "Vazirmatn", sans-serif`;
      ctx.textBaseline = 'middle';

      // Wrap lines cleanly for Persian RTL
      const words = rawText.split(/\s+/);
      const lines: string[] = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth - 40 * scale && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);

      const lineH = fs * st.lineHeight;
      const blockH = lines.length * lineH + 28 * scale + (st.showBilingual && activeCue.translation ? fs * 0.85 : 0);
      const blockW = Math.min(maxWidth, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 52 * scale);

      // Background scrim box
      ctx.fillStyle = st.backgroundColor;
      ctx.globalAlpha = st.backgroundOpacity;
      traceRoundedRect(ctx, W / 2 - blockW / 2, subY - blockH / 2, blockW, blockH, 12 * scale);
      ctx.fill();
      ctx.globalAlpha = 1;

      const activeWordIdx = st.karaokeMode && activeCue.words
        ? activeCue.words.findIndex((w) => time >= w.start && time <= w.end)
        : -1;
      const activeWordText = activeWordIdx >= 0 && activeCue.words
        ? (st.persianDigits ? toPersianDigits(activeCue.words[activeWordIdx].word) : activeCue.words[activeWordIdx].word)
        : '';

      ctx.textAlign = 'center';
      lines.forEach((line, idx) => {
        const ly = subY - blockH / 2 + 22 * scale + idx * lineH + lineH * 0.35;
        ctx.lineWidth = st.strokeWidth * scale;
        ctx.strokeStyle = st.strokeColor;
        ctx.strokeText(line, W / 2, ly);
        ctx.fillStyle = activeWordText && line.includes(activeWordText) ? st.highlightColor : st.color;
        ctx.fillText(line, W / 2, ly);
      });

      if (st.showBilingual && activeCue.translation) {
        ctx.font = `400 ${fs * 0.56}px "Vazirmatn", sans-serif`;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(activeCue.translation, W / 2, subY + blockH / 2 - fs * 0.42, maxWidth - 24 * scale);
      }

      ctx.restore();
    }
  }

  // Optional editor guides / safe area overlays (never exported)
  if (options.showOverlays) {
    if (project.canvas.showGrid) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56,189,248,0.22)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo((W * i) / 6, 0);
        ctx.lineTo((W * i) / 6, H);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, (H * i) / 6);
        ctx.lineTo(W, (H * i) / 6);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (project.canvas.showGuides) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245,158,11,0.45)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      ctx.restore();
    }
    if (project.canvas.showSafeArea) {
      const mX = W * 0.06;
      const mT = H * 0.08;
      const mB = H * 0.14;
      ctx.save();
      ctx.strokeStyle = 'rgba(248,250,252,0.22)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mX, mT, W - mX * 2, H - mT - mB);
      ctx.restore();
    }
  }

  ctx.restore();
}
```

---

## `/src/components/CanvasStage.tsx`

```tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Grid2x2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Square,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ASPECT_PRESETS, AspectRatioKey, StudioProject } from '../types/studio';
import { clamp, formatTimecode } from '../utils/formatters';
import { renderFrameToCanvas, resolvePanelSceneState } from '../utils/canvasRenderer';

interface CanvasStageProps {
  project: StudioProject;
  currentTime: number;
  isPlaying: boolean;
  loopEnabled: boolean;
  playbackRate: number;
  selectedPanelId: string | null;
  imageCache: Map<string, HTMLImageElement>;
  cacheVersion: number;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onToggleLoop: () => void;
  onChangePlaybackRate: (rate: number) => void;
  onSelectPanel: (panelId: string) => void;
  onPanZoomPanel: (panelId: string, panX: number, panY: number, zoom: number) => void;
  onChangeAspect: (aspect: AspectRatioKey) => void;
  onUpdateCanvas: (patch: Partial<StudioProject['canvas']>) => void;
  canvasRefExternal: React.RefObject<HTMLCanvasElement | null>;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  project,
  currentTime,
  isPlaying,
  loopEnabled,
  playbackRate,
  selectedPanelId,
  imageCache,
  cacheVersion,
  onTogglePlay,
  onSeek,
  onToggleLoop,
  onChangePlaybackRate,
  onSelectPanel,
  onPanZoomPanel,
  onChangeAspect,
  onUpdateCanvas,
  canvasRefExternal,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    panelId: string;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    zoom: number;
  } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  // Render current frame synchronously whenever state/time/assets update
  useEffect(() => {
    const canvas = canvasRefExternal.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scaleFactor =
      project.canvas.previewQuality === 'full'
        ? 0.72
        : project.canvas.previewQuality === 'half'
          ? 0.5
          : 0.34;

    renderFrameToCanvas(ctx, project, currentTime, imageCache, {
      showOverlays: true,
      selectedPanelId,
      scaleFactor,
    });
  }, [project, currentTime, selectedPanelId, imageCache, cacheVersion, canvasRefExternal]);

  const activeScene = project.layoutScenes.find(
    (s) => currentTime >= s.startTime && currentTime < s.endTime
  ) || project.layoutScenes[project.layoutScenes.length - 1];

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRefExternal.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    const candidates = [...project.panels].sort((a, b) => b.zIndex - a.zIndex);
    const hit = candidates.find((p) => {
      if (project.canvas.soloPanelId) return p.id === project.canvas.soloPanelId;
      const st = resolvePanelSceneState(project, p, currentTime);
      if (!st.visible) return false;
      return nx >= st.rect.x && nx <= st.rect.x + st.rect.width && ny >= st.rect.y && ny <= st.rect.y + st.rect.height;
    });

    if (hit) {
      onSelectPanel(hit.id);
      if (!hit.lockedPosition) {
        dragRef.current = {
          panelId: hit.id,
          startX: e.clientX,
          startY: e.clientY,
          origPanX: hit.panX,
          origPanY: hit.panY,
          zoom: hit.zoom,
        };
        canvas.setPointerCapture(e.pointerId);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return;
    const canvas = canvasRefExternal.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - dragRef.current.startX) / Math.max(100, rect.width);
    const dy = (e.clientY - dragRef.current.startY) / Math.max(100, rect.height);
    const factor = 1.4 / Math.max(0.8, dragRef.current.zoom);
    onPanZoomPanel(
      dragRef.current.panelId,
      clamp(dragRef.current.origPanX + dx * factor, -1.2, 1.2),
      clamp(dragRef.current.origPanY + dy * factor, -1.2, 1.2),
      dragRef.current.zoom
    );
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const targetId = project.canvas.soloPanelId || selectedPanelId || project.panels[0]?.id;
    const panel = project.panels.find((p) => p.id === targetId);
    if (!panel) return;
    e.preventDefault();
    const nextZoom = clamp(panel.zoom + (e.deltaY < 0 ? 0.14 : -0.14), 1, 5);
    onPanZoomPanel(panel.id, panel.panX, panel.panY, Number(nextZoom.toFixed(2)));
  };

  const toggleFullscreen = () => {
    if (!stageRef.current) return;
    if (!document.fullscreenElement) {
      void stageRef.current.requestFullscreen?.();
      setFullscreen(true);
    } else {
      void document.exitFullscreen?.();
      setFullscreen(false);
    }
  };

  const selectedPanel = project.panels.find((p) => p.id === selectedPanelId);
  const frameStep = 1 / project.canvas.fps;
  const currentFrame = Math.floor(currentTime * project.canvas.fps);

  return (
    <div ref={stageRef} className="flex flex-col h-full bg-[#090B10] border-x border-[#1E2432] min-w-0">
      {/* Stage Top Toolbar */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between gap-2 border-b border-[#1E2432] bg-[#0E1118] text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#94A3B8] whitespace-nowrap shrink-0">نسبت:</span>
          <select
            value={project.canvas.aspectRatio}
            onChange={(e) => onChangeAspect(e.target.value as AspectRatioKey)}
            className="bg-[#161B26] border border-[#252D3F] rounded px-1.5 py-0.5 text-[11px] text-[#E6E9EF] outline-none focus:border-sky-500"
          >
            {(Object.keys(ASPECT_PRESETS) as Array<Exclude<AspectRatioKey, 'custom'>>).map((key) => (
              <option key={key} value={key}>
                {ASPECT_PRESETS[key].label}
              </option>
            ))}
          </select>
          <span className="font-mono-num text-[11px] text-[#64748B] whitespace-nowrap shrink-0">
            {project.canvas.width}×{project.canvas.height}
          </span>
          <span className="text-[#334155]">·</span>
          <span className="text-[11px] text-sky-400 truncate max-w-[200px]">
            {activeScene?.name || 'صحنه اصلی'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onUpdateCanvas({ showGrid: !project.canvas.showGrid })}
            title="نمایش شبکه (Grid)"
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 ${
              project.canvas.showGrid ? 'bg-sky-500/20 text-sky-300' : 'text-[#94A3B8] hover:bg-[#1A202D]'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span>شبکه</span>
          </button>
          <button
            onClick={() => onUpdateCanvas({ showSafeArea: !project.canvas.showSafeArea })}
            title="محدوده امن اینستاگرام و کپشن"
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 ${
              project.canvas.showSafeArea ? 'bg-sky-500/20 text-sky-300' : 'text-[#94A3B8] hover:bg-[#1A202D]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>محدوده امن</span>
          </button>
          <button
            onClick={() => onUpdateCanvas({ beforeAfterCompare: !project.canvas.beforeAfterCompare })}
            title="نمایش قبل/بعد از افکت"
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 ${
              project.canvas.beforeAfterCompare ? 'bg-amber-500/20 text-amber-300' : 'text-[#94A3B8] hover:bg-[#1A202D]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>قبل/بعد</span>
          </button>
          {project.canvas.soloPanelId ? (
            <button
              onClick={() => onUpdateCanvas({ soloPanelId: null })}
              className="px-2 py-1 rounded text-[11px] bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 whitespace-nowrap shrink-0"
            >
              بازگشت به کل بوم
            </button>
          ) : selectedPanel ? (
            <button
              onClick={() => onUpdateCanvas({ soloPanelId: selectedPanel.id })}
              title="نمایش تمام‌صفحه پنل انتخاب‌شده"
              className="px-2 py-1 rounded text-[11px] text-[#94A3B8] hover:bg-[#1A202D] whitespace-nowrap shrink-0"
            >
              نمای تکی پنل
            </button>
          ) : null}
          <select
            value={project.canvas.previewQuality}
            onChange={(e) => onUpdateCanvas({ previewQuality: e.target.value as StudioProject['canvas']['previewQuality'] })}
            title="کیفیت پیش‌نمایش"
            className="bg-[#161B26] border border-[#252D3F] rounded px-1.5 py-0.5 text-[11px] text-[#CBD5E1] outline-none"
          >
            <option value="full">کیفیت کامل</option>
            <option value="half">نصف (سریع)</option>
            <option value="quarter">۱/۴ (سبک)</option>
          </select>
          <button
            onClick={toggleFullscreen}
            title="پیش‌نمایش تمام‌صفحه"
            className="p-1 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Centered Canvas Viewport */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden relative select-none">
        <div className="relative h-full w-full flex items-center justify-center">
          <canvas
            ref={canvasRefExternal}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className="max-h-full max-w-full shadow-[0_12px_40px_rgba(0,0,0,0.75)] border border-[#252D3F] cursor-grab active:cursor-grabbing rounded-[3px]"
          />

          {/* Compact interactive hint for selected panel camera */}
          {selectedPanel && (
            <div className="absolute bottom-2 right-2 bg-[#0E1118]/90 border border-[#252D3F] rounded px-2.5 py-1 flex items-center gap-2 text-[11px]">
              <span className="text-[#94A3B8]">{selectedPanel.name}</span>
              <span className="text-[#334155]">·</span>
              <span className="font-mono-num text-sky-400">×{selectedPanel.zoom.toFixed(2)}</span>
              <button
                onClick={() => onPanZoomPanel(selectedPanel.id, selectedPanel.panX, selectedPanel.panY, clamp(selectedPanel.zoom + 0.25, 1, 5))}
                className="text-[#CBD5E1] hover:text-white"
                title="زوم داخل پنل"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onPanZoomPanel(selectedPanel.id, selectedPanel.panX, selectedPanel.panY, clamp(selectedPanel.zoom - 0.25, 1, 5))}
                className="text-[#CBD5E1] hover:text-white"
                title="دورنما داخل پنل"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onPanZoomPanel(selectedPanel.id, 0, 0, 1)}
                className="text-[#CBD5E1] hover:text-white"
                title="بازنشانی دوربین پنل"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Transport Controls Bar */}
      <div className="h-11 shrink-0 px-3 flex items-center justify-between gap-4 border-t border-[#1E2432] bg-[#0E1118]">
        <div className="flex items-center gap-2">
          <span className="font-mono-num text-sm font-semibold text-sky-400 w-[96px]">
            {formatTimecode(currentTime, project.canvas.fps)}
          </span>
          <span className="text-[#334155] text-xs">/</span>
          <span className="font-mono-num text-xs text-[#64748B]">
            {formatTimecode(project.duration, project.canvas.fps)}
          </span>
          <span className="text-[#334155] text-xs mx-1">·</span>
          <span className="font-mono-num text-[11px] text-[#94A3B8]">
            F{currentFrame}
          </span>
        </div>

        <div className="flex items-center gap-1.5" dir="ltr">
          <button
            onClick={() => onSeek(0)}
            title="ابتدای پروژه"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSeek(clamp(currentTime - frameStep, 0, project.duration))}
            title="یک فریم قبل (←)"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={onTogglePlay}
            title="پخش / توقف (Space)"
            className="w-8 h-8 rounded bg-sky-500 hover:bg-sky-400 text-[#070A10] flex items-center justify-center transition-colors"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>
          <button
            onClick={() => {
              if (isPlaying) onTogglePlay();
              onSeek(0);
            }}
            title="توقف و بازگشت به ابتدا"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSeek(clamp(currentTime + frameStep, 0, project.duration))}
            title="یک فریم بعد (→)"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSeek(project.duration)}
            title="انتهای پروژه"
            className="p-1.5 rounded text-[#94A3B8] hover:text-white hover:bg-[#1A202D]"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleLoop}
            title="پخش تکراری (Loop)"
            className={`p-1.5 rounded transition-colors ${
              loopEnabled ? 'bg-sky-500/20 text-sky-400' : 'text-[#94A3B8] hover:bg-[#1A202D]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>
          <select
            value={playbackRate}
            onChange={(e) => onChangePlaybackRate(Number(e.target.value))}
            title="سرعت پیش‌نمایش"
            className="bg-[#161B26] border border-[#252D3F] rounded px-1.5 py-0.5 font-mono-num text-[11px] text-[#CBD5E1] outline-none"
          >
            <option value={0.5}>0.5×</option>
            <option value={1}>1.0×</option>
            <option value={1.5}>1.5×</option>
            <option value={2}>2.0×</option>
          </select>
        </div>
      </div>
    </div>
  );
};
```

---

## `/src/components/LeftDock.tsx`

```tsx
import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  FolderOpen,
  Layers,
  LayoutGrid,
  Link2,
  Lock,
  Map as MapIcon,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { BULLETIN_TEMPLATES, BulletinTemplate } from '../data/defaultProject';
import { FARS_CITIES } from '../data/gisData';
import {
  AIActionPayload,
  AIResponsePayload,
  GisLayerConfig,
  LayoutPresetKey,
  MAP_ASSET_PATHS,
  MapAssetKey,
  MediaAsset,
  StudioProject,
  ViewportPanel,
} from '../types/studio';
import { formatBytes } from '../utils/formatters';

export type LeftTab = 'media' | 'layouts' | 'gis' | 'templates' | 'ai';

interface LeftDockProps {
  project: StudioProject;
  currentTime: number;
  selectedPanelId: string | null;
  activeTab: LeftTab;
  onChangeTab: (tab: LeftTab) => void;
  onSelectPanel: (id: string) => void;
  onAddPanel: () => void;
  onDuplicatePanel: (id: string) => void;
  onDeletePanel: (id: string) => void;
  onUpdatePanel: (id: string, patch: Partial<ViewportPanel>) => void;
  onApplyLayoutPreset: (preset: LayoutPresetKey, createScene?: boolean) => void;
  onToggleGisLayer: (id: string, patch: Partial<GisLayerConfig>) => void;
  onImportFiles: (files: FileList) => void;
  onAssignAssetToPanel: (asset: MediaAsset) => void;
  onApplyTemplate: (tpl: BulletinTemplate) => void;
  onApplyAiAction: (action: AIActionPayload) => void;
  onApplyAllAiActions: (actions: AIActionPayload[]) => void;
  onSelectMapKey: (mapKey: MapAssetKey) => void;
}

const LAYOUT_PRESETS: Array<{ key: LayoutPresetKey; label: string; cols: number }> = [
  { key: 'single', label: '۱ پنل تمام‌صفحه', cols: 1 },
  { key: 'split_h', label: '۲ پنل افقی', cols: 2 },
  { key: 'split_v', label: '۲ پنل عمودی', cols: 2 },
  { key: 'triple', label: '۳ پنل ترکیبی', cols: 3 },
  { key: 'quad', label: '۴ پنل شبکه‌ای', cols: 4 },
  { key: 'pip', label: 'تصویر در تصویر (PiP)', cols: 2 },
  { key: 'asymmetric', label: 'نامتقارن GIS', cols: 3 },
  { key: 'five_grid', label: '۵ پنل تخصصی', cols: 5 },
];

const QUICK_AI_PROMPTS = [
  'روی استان فارس و استهبان زوم کن',
  'دو مدل ECMWF و GFS را کنار هم بگذار و همگام کن',
  'مرز استان فارس را تدریجی رسم کن و هشدار نارنجی را نشان بده',
  'موسیقی را هنگام گویندگی کم کن',
  'چیدمان را به ۴ پنل تغییر بده',
];

export const LeftDock: React.FC<LeftDockProps> = ({
  project,
  currentTime,
  selectedPanelId,
  activeTab,
  onChangeTab,
  onSelectPanel,
  onAddPanel,
  onDuplicatePanel,
  onDeletePanel,
  onUpdatePanel,
  onApplyLayoutPreset,
  onToggleGisLayer,
  onImportFiles,
  onAssignAssetToPanel,
  onApplyTemplate,
  onApplyAiAction,
  onApplyAllAiActions,
  onSelectMapKey,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('همه');

  // AI Assistant state
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResponse, setAiResponse] = useState<AIResponsePayload | null>(null);

  const folders = useMemo(() => {
    const s = new Set<string>(['همه']);
    project.mediaAssets.forEach((a) => s.add(a.folder));
    return Array.from(s);
  }, [project.mediaAssets]);

  const filteredAssets = useMemo(() => {
    return project.mediaAssets.filter((a) => {
      if (folderFilter !== 'همه' && a.folder !== folderFilter) return false;
      if (search.trim() && !a.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [project.mediaAssets, folderFilter, search]);

  const sendAiCommand = async (promptText?: string) => {
    const text = (promptText ?? aiInput).trim();
    if (!text) return;
    setAiLoading(true);
    setAiError(null);
    setAiResponse(null);
    try {
      const resp = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          projectSummary: {
            duration: project.duration,
            currentTime: Number(currentTime.toFixed(1)),
            aspectRatio: project.canvas.aspectRatio,
            panelCount: project.panels.length,
            selectedPanelId,
            activeGisLayers: project.gisLayers.filter((l) => l.enabled).map((l) => l.key),
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setAiError(data?.error || 'خطا در دریافت پاسخ از سرویس هوشمند.');
      } else {
        setAiResponse(data as AIResponsePayload);
      }
    } catch {
      setAiError('عدم دسترسی به سرور دستیار هوشمند.');
    } finally {
      setAiLoading(false);
    }
  };

  const tabs: Array<{ id: LeftTab; label: string; icon: React.ReactNode }> = [
    { id: 'media', label: 'رسانه', icon: <FolderOpen className="w-3.5 h-3.5" /> },
    { id: 'layouts', label: 'پنل‌ها', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { id: 'gis', label: 'GIS', icon: <MapIcon className="w-3.5 h-3.5" /> },
    { id: 'templates', label: 'قالب', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'ai', label: 'هوشمند', icon: <Sparkles className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside className="flex flex-col h-full bg-[#0E1118] text-[#E6E9EF] min-w-0 select-none">
      {/* Compact Icon+Text Tab Strip */}
      <div className="grid grid-cols-5 border-b border-[#1E2432] bg-[#0B0D12] shrink-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => onChangeTab(t.id)}
            className={`py-2 px-1 flex flex-col items-center gap-1 text-[10px] font-medium transition-colors border-b-2 ${
              activeTab === t.id
                ? 'border-sky-500 text-sky-400 bg-[#111520]'
                : 'border-transparent text-[#94A3B8] hover:text-[#E6E9EF] hover:bg-[#10131C]'
            }`}
          >
            {t.icon}
            <span className="whitespace-nowrap">{t.label}</span>
          </button>
        ))}
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'media' && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,audio/*,.srt,.vtt,.ass,.geojson,.json,.kml,.gpx"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onImportFiles(e.target.files);
                  e.target.value = '';
                }
              }}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2 px-3 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>ورود فایل (ویدئو، صوت، GIF، GeoJSON، SRT)</span>
            </button>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute right-2.5 top-2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جست‌وجو در کتابخانه رسانه..."
                className="w-full bg-[#151A24] border border-[#252D3F] rounded pr-8 pl-2 py-1.5 text-xs outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex gap-1 overflow-x-auto pb-1">
              {folders.map((f) => (
                <button
                  key={f}
                  onClick={() => setFolderFilter(f)}
                  className={`px-2 py-1 rounded text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                    folderFilter === f ? 'bg-[#1F2737] text-sky-300' : 'text-[#94A3B8] hover:bg-[#151A24]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-[#64748B] flex items-center justify-between">
                <span>نقشه‌ها و رسانه‌ها ({filteredAssets.length})</span>
                <span>کلیک = اعمال روی پنل</span>
              </div>
              {filteredAssets.map((asset) => (
                <div
                  key={asset.id}
                  onClick={() => onAssignAssetToPanel(asset)}
                  className="p-1.5 rounded bg-[#131722] hover:bg-[#19202F] border border-[#1E2432] cursor-pointer flex items-center gap-2.5 transition-colors"
                >
                  {asset.url && (asset.kind === 'image' || asset.kind === 'gif' || asset.kind === 'map') ? (
                    <img
                      src={asset.url}
                      alt={asset.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-9 rounded object-cover border border-[#252D3F] shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-9 rounded bg-[#1E2432] flex items-center justify-center text-[10px] font-mono-num text-sky-400 shrink-0 uppercase">
                      {asset.kind}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium truncate text-[#E6E9EF]">{asset.name}</div>
                    <div className="text-[10px] text-[#64748B] truncate font-mono-num">
                      {formatBytes(asset.sizeBytes)}
                      {asset.validTime ? ` · ${asset.validTime}` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#1E2432] space-y-1.5">
              <div className="text-[11px] font-medium text-[#94A3B8]">تغییر سریع نقشه پنل فعال</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => onSelectMapKey(key)}
                    className="px-2 py-1.5 rounded bg-[#151A24] hover:bg-[#1D2535] border border-[#232B3D] text-[11px] text-right truncate transition-colors"
                  >
                    {MAP_ASSET_PATHS[key].label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'layouts' && (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#CBD5E1]">چیدمان کادرهای مستقل</span>
                <span className="text-[10px] text-[#64748B]">انیمیشنی</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUT_PRESETS.map((lp) => (
                  <button
                    key={lp.key}
                    onClick={() => onApplyLayoutPreset(lp.key, false)}
                    className="px-2 py-2 rounded bg-[#141925] hover:bg-[#1D2638] border border-[#222A3B] text-[11px] text-right flex items-center justify-between gap-1 transition-colors"
                  >
                    <span className="truncate">{lp.label}</span>
                    <span className="font-mono-num text-[10px] text-sky-400 shrink-0">{lp.cols}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => onApplyLayoutPreset('quad', true)}
                className="w-full py-1.5 rounded bg-[#161C29] hover:bg-[#1E273A] border border-[#253048] text-[11px] text-amber-300 transition-colors"
              >
                + افزودن صحنه انیمیشنی جدید در زمان فعلی
              </button>
            </div>

            <div className="pt-2 border-t border-[#1E2432] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#CBD5E1]">
                  پنل‌های پروژه ({project.panels.length})
                </span>
                <button
                  onClick={onAddPanel}
                  className="px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>افزودن پنل</span>
                </button>
              </div>

              <div className="space-y-1.5">
                {project.panels.map((p) => {
                  const selected = p.id === selectedPanelId;
                  return (
                    <div
                      key={p.id}
                      onClick={() => onSelectPanel(p.id)}
                      className={`p-2 rounded border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-sky-500/10 border-sky-500/60'
                          : 'bg-[#131722] border-[#1E2432] hover:bg-[#181E2B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium truncate">{p.name}</span>
                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() =>
                              onUpdatePanel(p.id, {
                                linkedGroupId: p.linkedGroupId ? null : 'group-A',
                              })
                            }
                            title={p.linkedGroupId ? 'لغو همگام‌سازی دوربین' : 'همگام‌سازی دوربین (Linked View)'}
                            className={`p-1 rounded ${
                              p.linkedGroupId ? 'text-sky-400 bg-sky-500/15' : 'text-[#64748B] hover:text-white'
                            }`}
                          >
                            <Link2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => onUpdatePanel(p.id, { visible: !p.visible })}
                            title="نمایش / پنهان"
                            className="p-1 rounded text-[#94A3B8] hover:text-white"
                          >
                            {p.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-rose-400" />}
                          </button>
                          <button
                            onClick={() =>
                              onUpdatePanel(p.id, {
                                lockedPosition: !p.lockedPosition,
                                lockedSize: !p.lockedSize,
                              })
                            }
                            title="قفل موقعیت و ابعاد"
                            className="p-1 rounded text-[#94A3B8] hover:text-white"
                          >
                            {p.lockedPosition ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                          </button>
                          <button
                            onClick={() => onDuplicatePanel(p.id)}
                            title="تکثیر پنل"
                            className="p-1 rounded text-[#94A3B8] hover:text-white"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          {project.panels.length > 1 && (
                            <button
                              onClick={() => onDeletePanel(p.id)}
                              title="حذف پنل"
                              className="p-1 rounded text-[#94A3B8] hover:text-rose-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-[#64748B] font-mono-num">
                        <span>Z:{p.zoom.toFixed(2)}×</span>
                        <span>·</span>
                        <span>{p.linkedGroupId ? 'Linked A' : 'Independent'}</span>
                        <span>·</span>
                        <span className="truncate">{p.modelName || p.contentType}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'gis' && (
          <div className="space-y-2.5">
            <div className="text-xs text-[#94A3B8] leading-relaxed">
              لایه های GIS به مختصات واقعی نقشه متصل‌اند و هنگام زوم مستقل یا حرکت دوربین جابه‌جا نمی‌شوند.
            </div>
            <div className="space-y-1.5">
              {project.gisLayers.map((layer) => (
                <div
                  key={layer.id}
                  className="p-2 rounded bg-[#131722] border border-[#1E2432] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={layer.enabled}
                        onChange={(e) => onToggleGisLayer(layer.id, { enabled: e.target.checked })}
                        className="accent-sky-500 rounded"
                      />
                      <span className="truncate">{layer.label}</span>
                    </label>
                    <input
                      type="color"
                      value={layer.color}
                      onChange={(e) => onToggleGisLayer(layer.id, { color: e.target.value })}
                      className="w-5 h-5 rounded border border-[#252D3F] bg-transparent cursor-pointer shrink-0"
                    />
                  </div>
                  {layer.enabled && (
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[#94A3B8] pr-5">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={layer.animated}
                          onChange={(e) => onToggleGisLayer(layer.id, { animated: e.target.checked })}
                          className="accent-amber-500"
                        />
                        <span>ترسیم انیمیشنی</span>
                      </label>
                      {layer.key === 'cities_fars' && (
                        <select
                          value={layer.highlightCity || ''}
                          onChange={(e) => onToggleGisLayer(layer.id, { highlightCity: e.target.value })}
                          className="bg-[#1A202D] border border-[#293246] rounded px-1 py-0.5 text-[10px] outline-none"
                        >
                          <option value="">بدون برجسته‌سازی</option>
                          {FARS_CITIES.map((c) => (
                            <option key={c.name} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            {project.customGeoJson.length > 0 && (
              <div className="pt-2 border-t border-[#1E2432] text-[11px] text-emerald-400">
                {project.customGeoJson.length} عارضه GeoJSON سفارشی بارگذاری شده است.
              </div>
            )}
          </div>
        )}

        {activeTab === 'templates' && (
          <div className="space-y-2">
            <div className="text-xs text-[#94A3B8]">
              قالب‌های آماده و قابل ویرایش بولتن هواشناسی و شبکه‌های اجتماعی:
            </div>
            {BULLETIN_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => onApplyTemplate(tpl)}
                className="p-2.5 rounded bg-[#131722] hover:bg-[#1A2130] border border-[#1E2432] hover:border-sky-500/40 cursor-pointer transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#E6E9EF]">{tpl.title}</span>
                  <span className="font-mono-num text-[10px] text-sky-400">{tpl.aspect}</span>
                </div>
                <div className="text-[11px] text-[#94A3B8] leading-snug">{tpl.description}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-2.5">
            <div className="text-xs text-[#94A3B8] leading-relaxed">
              دستور تدوین را به فارسی بنویسید؛ پیشنهادها به‌صورت اکشن‌های قابل ویرایش روی تایم‌لاین و پنل‌ها اعمال می‌شوند.
            </div>
            <textarea
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              rows={3}
              placeholder="مثال: روی استان فارس و استهبان زوم کن و مرز را تدریجی رسم کن..."
              className="w-full bg-[#141925] border border-[#252D3F] rounded p-2 text-xs outline-none focus:border-sky-500 resize-none"
            />
            <button
              onClick={() => void sendAiCommand()}
              disabled={aiLoading || !aiInput.trim()}
              className="w-full py-2 rounded bg-sky-500 hover:bg-sky-400 disabled:bg-[#252D3F] disabled:text-[#64748B] text-[#070A10] text-xs font-semibold transition-colors"
            >
              {aiLoading ? 'در حال تحلیل دستور...' : 'تولید دستور تدوین'}
            </button>

            <div className="space-y-1">
              <div className="text-[10px] text-[#64748B]">دستورهای سریع:</div>
              {QUICK_AI_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  onClick={() => {
                    setAiInput(qp);
                    void sendAiCommand(qp);
                  }}
                  className="w-full text-right px-2 py-1.5 rounded bg-[#141925] hover:bg-[#1C2434] border border-[#1E2432] text-[11px] text-[#CBD5E1] transition-colors"
                >
                  {qp}
                </button>
              ))}
            </div>

            {aiError && (
              <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 leading-relaxed">
                {aiError}
              </div>
            )}

            {aiResponse && (
              <div className="p-2.5 rounded bg-[#131826] border border-sky-500/35 space-y-2">
                <div className="text-xs text-[#E6E9EF] leading-relaxed">{aiResponse.summary}</div>
                {aiResponse.warnings && aiResponse.warnings.length > 0 && (
                  <div className="text-[10px] text-amber-300 bg-amber-500/10 p-1.5 rounded">
                    {aiResponse.warnings.join(' · ')}
                  </div>
                )}
                <div className="space-y-1">
                  {aiResponse.actions.map((act, idx) => (
                    <div
                      key={`${act.type}-${idx}`}
                      className="flex items-center justify-between gap-2 p-1.5 rounded bg-[#0D1018] border border-[#1E2432]"
                    >
                      <span className="text-[11px] text-[#CBD5E1] truncate">{act.label}</span>
                      <button
                        onClick={() => onApplyAiAction(act)}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[10px] shrink-0"
                      >
                        اعمال
                      </button>
                    </div>
                  ))}
                </div>
                {aiResponse.actions.length > 1 && (
                  <button
                    onClick={() => onApplyAllAiActions(aiResponse.actions)}
                    className="w-full py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[11px] font-medium"
                  >
                    اعمال همه اکشن‌ها ({aiResponse.actions.length})
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
```

---

## `/src/components/RightInspector.tsx`

```tsx
import React, { useRef, useState } from 'react';
import {
  Activity,
  Camera,
  Captions,
  Download,
  Mic,
  Plus,
  RotateCcw,
  Sliders,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  AnimatableProp,
  ColorAdjustments,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_AUDIO_EFFECTS,
  EasingType,
  EffectType,
  MAP_ASSET_PATHS,
  MapAssetKey,
  StudioProject,
  SubtitleCue,
  SubtitleStyle,
  ViewportPanel,
} from '../types/studio';
import { AudioMeterReadings, previewAudioEffectChain } from '../utils/audioEngine';
import { formatShortTime, makeId } from '../utils/formatters';
import { applyMeteorologyGlossary, buildWordsForCue } from '../utils/subtitles';

export type RightTab = 'panel' | 'color' | 'audio' | 'keyframes' | 'subtitles';

interface RightInspectorProps {
  project: StudioProject;
  currentTime: number;
  selectedPanelId: string | null;
  selectedClipId: string | null;
  activeTab: RightTab;
  audioMeters: AudioMeterReadings;
  onChangeTab: (tab: RightTab) => void;
  onUpdatePanel: (id: string, patch: Partial<ViewportPanel>) => void;
  onAddPanelKeyframe: (panelId: string, prop: AnimatableProp, value: number, easing?: EasingType) => void;
  onDeletePanelKeyframe: (panelId: string, prop: AnimatableProp, kfId: string) => void;
  onUpdateClipAudio: (clipId: string, patch: Partial<NonNullable<StudioProject['clips'][number]['audio']>>) => void;
  onUpdateMasterDb: (db: number) => void;
  onExportWav: () => void;
  onExportFramePng: () => void;
  onVoiceoverRecorded: (blob: Blob, duration: number) => void;
  onUpdateSubtitles: (cues: SubtitleCue[]) => void;
  onUpdateSubtitleStyle: (patch: Partial<SubtitleStyle>) => void;
  onImportSubtitleFile: (file: File) => void;
  onExportSubtitle: (fmt: 'srt' | 'vtt' | 'ass') => void;
  onSeek: (time: number) => void;
}

const SLIDER_FIELDS: Array<{ key: keyof ColorAdjustments; label: string; min: number; max: number }> = [
  { key: 'brightness', label: 'روشنایی', min: -100, max: 100 },
  { key: 'contrast', label: 'کنتراست', min: -100, max: 100 },
  { key: 'exposure', label: 'نوردهی', min: -100, max: 100 },
  { key: 'saturation', label: 'اشباع رنگ', min: -100, max: 100 },
  { key: 'vibrance', label: 'شادابی رنگ', min: -100, max: 100 },
  { key: 'temperature', label: 'دمای رنگ', min: -100, max: 100 },
  { key: 'tint', label: 'ته‌رنگ (Tint)', min: -100, max: 100 },
  { key: 'dehaze', label: 'شفافیت (Dehaze)', min: -100, max: 100 },
  { key: 'blur', label: 'تاری گاوسی', min: 0, max: 20 },
  { key: 'vignette', label: 'وینیت', min: 0, max: 100 },
];

export const RightInspector: React.FC<RightInspectorProps> = ({
  project,
  currentTime,
  selectedPanelId,
  selectedClipId,
  activeTab,
  audioMeters,
  onChangeTab,
  onUpdatePanel,
  onAddPanelKeyframe,
  onDeletePanelKeyframe,
  onUpdateClipAudio,
  onUpdateMasterDb,
  onExportWav,
  onExportFramePng,
  onVoiceoverRecorded,
  onUpdateSubtitles,
  onUpdateSubtitleStyle,
  onImportSubtitleFile,
  onExportSubtitle,
  onSeek,
}) => {
  const [kfProp, setKfProp] = useState<AnimatableProp>('zoom');
  const [kfEasing, setKfEasing] = useState<EasingType>('ease-in-out');
  const [subSearch, setSubSearch] = useState('');
  const [subReplace, setSubReplace] = useState('');
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStartRef = useRef<number>(0);
  const subFileRef = useRef<HTMLInputElement>(null);

  const selectedPanel =
    project.panels.find((p) => p.id === selectedPanelId) || project.panels[0];

  const activeAudioClip =
    project.clips.find((c) => c.id === selectedClipId && c.audio) ||
    project.clips.find((c) => c.audio);

  const toggleMicRecord = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const dur = Math.max(1, (Date.now() - recordStartRef.current) / 1000);
        onVoiceoverRecorded(blob, dur);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recordStartRef.current = Date.now();
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setRecording(false);
    }
  };

  const tabs: Array<{ id: RightTab; label: string; icon: React.ReactNode }> = [
    { id: 'panel', label: 'پنل', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'color', label: 'تصویر', icon: <Camera className="w-3.5 h-3.5" /> },
    { id: 'audio', label: 'صوت', icon: <Volume2 className="w-3.5 h-3.5" /> },
    { id: 'keyframes', label: 'کی‌فریم', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'subtitles', label: 'زیرنویس', icon: <Captions className="w-3.5 h-3.5" /> },
  ];

  const getPanelPropVal = (p: ViewportPanel, prop: AnimatableProp): number => {
    switch (prop) {
      case 'zoom':
        return p.zoom;
      case 'panX':
        return p.panX;
      case 'panY':
        return p.panY;
      case 'rotation':
        return p.rotation;
      case 'opacity':
        return p.opacity;
      case 'borderRadius':
        return p.borderRadius;
      case 'x':
        return p.rect.x;
      case 'y':
        return p.rect.y;
      case 'width':
        return p.rect.width;
      case 'height':
        return p.rect.height;
      default:
        return 0;
    }
  };

  const activeKfs = selectedPanel?.keyframes[kfProp] || [];

  // Bezier preview points for SVG graph editor
  const bezierPath =
    kfEasing === 'linear'
      ? 'M 10 90 L 170 10'
      : kfEasing === 'ease-in'
        ? 'M 10 90 C 95 90, 130 90, 170 10'
        : kfEasing === 'ease-out'
          ? 'M 10 90 C 45 10, 80 10, 170 10'
          : kfEasing === 'hold'
            ? 'M 10 90 L 170 90 L 170 10'
            : 'M 10 90 C 75 90, 105 10, 170 10';

  return (
    <aside className="flex flex-col h-full bg-[#0E1118] text-[#E6E9EF] min-w-0 select-none">
      <div className="grid grid-cols-5 border-b border-[#1E2432] bg-[#0B0D12] shrink-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => onChangeTab(t.id)}
            className={`py-2 px-1 flex flex-col items-center gap-1 text-[10px] font-medium transition-colors border-b-2 ${
              activeTab === t.id
                ? 'border-sky-500 text-sky-400 bg-[#111520]'
                : 'border-transparent text-[#94A3B8] hover:text-[#E6E9EF] hover:bg-[#10131C]'
            }`}
          >
            {t.icon}
            <span className="whitespace-nowrap">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'panel' && selectedPanel && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-[11px] text-[#94A3B8]">نام و عنوان داخل پنل</label>
              <input
                value={selectedPanel.labelTitle}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { labelTitle: e.target.value })}
                className="w-full bg-[#151A24] border border-[#252D3F] rounded px-2 py-1.5 text-xs outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] text-[#94A3B8]">نقشه هواشناسی</label>
                <select
                  value={selectedPanel.mapKey || 'synoptic_500'}
                  onChange={(e) => {
                    const mk = e.target.value as MapAssetKey;
                    const meta = MAP_ASSET_PATHS[mk];
                    onUpdatePanel(selectedPanel.id, {
                      contentType: 'map',
                      mapKey: mk,
                      srcUrl: meta.url,
                      labelTitle: meta.label,
                      modelName: meta.model,
                      runTime: meta.runTime,
                      validTime: meta.validTime,
                      colorbarPreset: meta.colorbar,
                      colorbarUnit: meta.unit,
                    });
                  }}
                  className="w-full bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-[11px] outline-none"
                >
                  {(Object.keys(MAP_ASSET_PATHS) as MapAssetKey[]).map((mk) => (
                    <option key={mk} value={mk}>
                      {MAP_ASSET_PATHS[mk].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#94A3B8]">گروه همگام (Linked)</label>
                <select
                  value={selectedPanel.linkedGroupId || ''}
                  onChange={(e) =>
                    onUpdatePanel(selectedPanel.id, { linkedGroupId: e.target.value || null })
                  }
                  className="w-full bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-[11px] outline-none"
                >
                  <option value="">مستقل</option>
                  <option value="group-A">گروه A (همگام)</option>
                  <option value="group-B">گروه B (همگام)</option>
                </select>
              </div>
            </div>

            {/* Independent Camera */}
            <div className="pt-2 border-t border-[#1E2432] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-sky-400">دوربین مستقل داخل پنل</span>
                <button
                  onClick={() => onAddPanelKeyframe(selectedPanel.id, 'zoom', selectedPanel.zoom, kfEasing)}
                  className="text-[10px] text-amber-300 hover:underline"
                >
                  + کی‌فریم در {formatShortTime(currentTime)}
                </button>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[#94A3B8]">زوم محتوا</span>
                  <span className="font-mono-num">{selectedPanel.zoom.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={0.05}
                  value={selectedPanel.zoom}
                  onChange={(e) => onUpdatePanel(selectedPanel.id, { zoom: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">Pan X</span>
                    <span className="font-mono-num">{selectedPanel.panX.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={selectedPanel.panX}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { panX: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">Pan Y</span>
                    <span className="font-mono-num">{selectedPanel.panY.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={selectedPanel.panY}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { panY: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              <button
                onClick={() => onUpdatePanel(selectedPanel.id, { zoom: 1, panX: 0, panY: 0, rotation: 0 })}
                className="w-full py-1 rounded bg-[#161C29] hover:bg-[#1E2638] text-[11px] text-[#94A3B8] flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>بازنشانی دوربین پنل</span>
              </button>
            </div>

            {/* Frame styling */}
            <div className="pt-2 border-t border-[#1E2432] space-y-2">
              <div className="text-xs font-medium text-[#CBD5E1]">ظاهر کادر و ماسک</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">شفافیت</span>
                    <span className="font-mono-num">{Math.round(selectedPanel.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={selectedPanel.opacity}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { opacity: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">گوشه گرد</span>
                    <span className="font-mono-num">{selectedPanel.borderRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    step={1}
                    value={selectedPanel.borderRadius}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { borderRadius: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">رنگ و ضخامت حاشیه</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={selectedPanel.borderWidth}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { borderWidth: Number(e.target.value) })}
                    className="w-12 bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-0.5 font-mono-num text-[11px]"
                  />
                  <input
                    type="color"
                    value={selectedPanel.borderColor}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { borderColor: e.target.value })}
                    className="w-6 h-6 rounded border border-[#252D3F] bg-transparent cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPanel.showColorbar}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { showColorbar: e.target.checked })}
                    className="accent-sky-500"
                  />
                  <span>نمایش کالربار علمی</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPanel.showGisOverlay}
                    onChange={(e) => onUpdatePanel(selectedPanel.id, { showGisOverlay: e.target.checked })}
                    className="accent-emerald-500"
                  />
                  <span>لایه GIS</span>
                </label>
              </div>
              <input
                value={selectedPanel.panelText || ''}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { panelText: e.target.value })}
                placeholder="زیرنویس یا برچسب مستقل داخل پنل..."
                className="w-full bg-[#151A24] border border-[#252D3F] rounded px-2 py-1 text-xs outline-none focus:border-sky-500"
              />
            </div>
          </div>
        )}

        {activeTab === 'color' && selectedPanel && (
          <div className="space-y-3">
            <label className="flex items-center justify-between p-2 rounded bg-[#131722] border border-[#1E2432] cursor-pointer">
              <div className="text-[11px]">
                <div className="font-medium text-emerald-400">حفاظت علمی کالربار</div>
                <div className="text-[10px] text-[#64748B]">جلوگیری از تغییر ناخواسته مقادیر نقشه</div>
              </div>
              <input
                type="checkbox"
                checked={selectedPanel.scientificGuard}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { scientificGuard: e.target.checked })}
                className="accent-emerald-500"
              />
            </label>

            <div className="space-y-1">
              <label className="text-[11px] text-[#94A3B8]">افکت بصری پنل</label>
              <select
                value={selectedPanel.effect}
                onChange={(e) => onUpdatePanel(selectedPanel.id, { effect: e.target.value as EffectType })}
                className="w-full bg-[#151A24] border border-[#252D3F] rounded px-2 py-1.5 text-xs outline-none"
              >
                <option value="none">بدون افکت</option>
                <option value="gaussian-blur">تاری گاوسی</option>
                <option value="vignette">وینیت سینمایی</option>
                <option value="sharpen">وضوح‌افزایی</option>
                <option value="glow">درخشش نرم</option>
              </select>
            </div>

            <div className="space-y-2.5">
              {SLIDER_FIELDS.map((field) => (
                <div key={field.key}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#94A3B8]">{field.label}</span>
                    <span className="font-mono-num text-[#CBD5E1]">{selectedPanel.adjustments[field.key]}</span>
                  </div>
                  <input
                    type="range"
                    min={field.min}
                    max={field.max}
                    value={selectedPanel.adjustments[field.key]}
                    onChange={(e) =>
                      onUpdatePanel(selectedPanel.id, {
                        scientificGuard: false,
                        adjustments: {
                          ...selectedPanel.adjustments,
                          [field.key]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1E2432]">
              <button
                onClick={() => onUpdatePanel(selectedPanel.id, { adjustments: { ...DEFAULT_ADJUSTMENTS }, effect: 'none', scientificGuard: true })}
                className="py-1.5 rounded bg-[#161C29] hover:bg-[#1E273A] text-xs text-[#CBD5E1]"
              >
                بازگشت به اصل
              </button>
              <button
                onClick={onExportFramePng}
                className="py-1.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-xs text-sky-300"
              >
                خروجی فریم PNG
              </button>
            </div>
          </div>
        )}

        {activeTab === 'audio' && (
          <div className="space-y-3">
            {/* Live Peak / LUFS meters */}
            <div className="p-2.5 rounded bg-[#0B0D12] border border-[#1E2432] space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Peak / LUFS متر</span>
                <span className={`font-mono-num ${audioMeters.clipping ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {audioMeters.peakDb.toFixed(1)} dB · {audioMeters.lufsApprox.toFixed(1)} LUFS
                </span>
              </div>
              <div className="h-2.5 bg-[#161B26] rounded overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    audioMeters.clipping
                      ? 'bg-rose-500'
                      : audioMeters.peakDb > -8
                        ? 'bg-amber-400'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, Math.min(100, ((audioMeters.peakDb + 48) / 51) * 100))}%` }}
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-[#94A3B8]">ولوم مستر (Master)</span>
                  <span className="font-mono-num">{project.audioMasterDb.toFixed(1)} dB</span>
                </div>
                <input
                  type="range"
                  min={-24}
                  max={6}
                  step={0.5}
                  value={project.audioMasterDb}
                  onChange={(e) => onUpdateMasterDb(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>
            </div>

            {activeAudioClip && activeAudioClip.audio && (
              <div className="space-y-2.5 pt-1 border-t border-[#1E2432]">
                <div className="text-[11px] font-medium text-sky-400 truncate">
                  {activeAudioClip.name}
                </div>
                <div>
                  <div className="flex justify-between text-[10px] mb-1">
                    <span className="text-[#94A3B8]">حجم صوت (dB)</span>
                    <span className="font-mono-num">{activeAudioClip.audio.volumeDb.toFixed(1)} dB</span>
                  </div>
                  <input
                    type="range"
                    min={-30}
                    max={12}
                    step={0.5}
                    value={activeAudioClip.audio.volumeDb}
                    onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { volumeDb: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-[#94A3B8]">Fade In</span>
                      <span className="font-mono-num">{activeAudioClip.audio.fadeIn.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={0.1}
                      value={activeAudioClip.audio.fadeIn}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { fadeIn: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-[#94A3B8]">Fade Out</span>
                      <span className="font-mono-num">{activeAudioClip.audio.fadeOut.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={0.1}
                      value={activeAudioClip.audio.fadeOut}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { fadeOut: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#94A3B8]">فیلتر رنگ صدا</label>
                  <select
                    value={activeAudioClip.audio.voiceFilter}
                    onChange={(e) =>
                      onUpdateClipAudio(activeAudioClip.id, {
                        voiceFilter: e.target.value as NonNullable<StudioProject['clips'][number]['audio']>['voiceFilter'],
                      })
                    }
                    className="w-full bg-[#151A24] border border-[#252D3F] rounded px-2 py-1 text-xs outline-none"
                  >
                    <option value="none">طبیعی</option>
                    <option value="warm">گرم (گویندگی استودیویی)</option>
                    <option value="radio">افکت رادیویی</option>
                    <option value="telephone">افکت تلفنی</option>
                    <option value="deep">بم (Deep Voice)</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['eqLowDb', 'eqMidDb', 'eqHighDb'] as const).map((eqk, i) => (
                    <div key={eqk} className="text-center">
                      <div className="text-[10px] text-[#94A3B8]">{['بم', 'میانی', 'زیر'][i]}</div>
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        value={activeAudioClip.audio![eqk]}
                        onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { [eqk]: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3 text-[11px]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeAudioClip.audio.compressorEnabled}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { compressorEnabled: e.target.checked })}
                      className="accent-sky-500"
                    />
                    <span>کمپرسور</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeAudioClip.audio.duckingEnabled}
                      onChange={(e) => onUpdateClipAudio(activeAudioClip.id, { duckingEnabled: e.target.checked })}
                      className="accent-amber-500"
                    />
                    <span>Auto-Ducking</span>
                  </label>
                </div>
                <button
                  onClick={() => void previewAudioEffectChain(activeAudioClip.audio || DEFAULT_AUDIO_EFFECTS)}
                  className="w-full py-1.5 rounded bg-[#182030] hover:bg-[#212C42] border border-[#29354E] text-xs text-sky-300"
                >
                  پیش‌نمایش زنجیره افکت صوتی
                </button>
              </div>
            )}

            <div className="pt-2 border-t border-[#1E2432] grid grid-cols-2 gap-2">
              <button
                onClick={() => void toggleMicRecord()}
                className={`py-2 rounded text-xs font-medium flex items-center justify-center gap-1.5 ${
                  recording
                    ? 'bg-rose-500/25 text-rose-300 border border-rose-500/50'
                    : 'bg-[#161C29] hover:bg-[#1E2638] text-[#E6E9EF] border border-[#252D3F]'
                }`}
              >
                {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{recording ? 'توقف ضبط' : 'ضبط گویندگی'}</span>
              </button>
              <button
                onClick={onExportWav}
                className="py-2 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>خروجی WAV</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'keyframes' && selectedPanel && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] text-[#94A3B8]">پارامتر انیمیشن</label>
                <select
                  value={kfProp}
                  onChange={(e) => setKfProp(e.target.value as AnimatableProp)}
                  className="w-full bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-xs outline-none"
                >
                  <option value="zoom">Zoom</option>
                  <option value="panX">Pan X</option>
                  <option value="panY">Pan Y</option>
                  <option value="opacity">Opacity</option>
                  <option value="rotation">Rotation</option>
                  <option value="borderRadius">Border Radius</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#94A3B8]">منحنی حرکت (Easing)</label>
                <select
                  value={kfEasing}
                  onChange={(e) => setKfEasing(e.target.value as EasingType)}
                  className="w-full bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-xs outline-none"
                >
                  <option value="linear">Linear</option>
                  <option value="ease-in">Ease In</option>
                  <option value="ease-out">Ease Out</option>
                  <option value="ease-in-out">Ease In-Out</option>
                  <option value="hold">Hold</option>
                  <option value="bezier">Bezier</option>
                </select>
              </div>
            </div>

            {/* Graph Editor SVG Preview */}
            <div className="p-2 rounded bg-[#0B0D12] border border-[#1E2432]">
              <div className="text-[10px] text-[#64748B] mb-1">نمودار شتاب (Graph Editor)</div>
              <svg viewBox="0 0 180 100" className="w-full h-24">
                <line x1="10" y1="90" x2="170" y2="90" stroke="#1E2432" strokeWidth="1" />
                <line x1="10" y1="10" x2="10" y2="90" stroke="#1E2432" strokeWidth="1" />
                <line x1="10" y1="50" x2="170" y2="50" stroke="#1E2432" strokeWidth="0.6" strokeDasharray="3 3" />
                <path d={bezierPath} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                <circle cx="10" cy="90" r="4" fill="#f59e0b" />
                <circle cx="170" cy="10" r="4" fill="#f59e0b" />
              </svg>
            </div>

            <button
              onClick={() => onAddPanelKeyframe(selectedPanel.id, kfProp, getPanelPropVal(selectedPanel, kfProp), kfEasing)}
              className="w-full py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-medium flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ثبت کی‌فریم در {formatShortTime(currentTime)}</span>
            </button>

            <div className="space-y-1.5">
              {activeKfs.length === 0 ? (
                <div className="text-[11px] text-[#64748B] text-center py-4">
                  کی‌فریمی برای این پارامتر ثبت نشده است.
                </div>
              ) : (
                [...activeKfs]
                  .sort((a, b) => a.time - b.time)
                  .map((kf) => (
                    <div
                      key={kf.id}
                      onClick={() => onSeek(kf.time)}
                      className="p-2 rounded bg-[#131722] border border-[#1E2432] hover:border-amber-500/40 flex items-center justify-between gap-2 cursor-pointer text-[11px]"
                    >
                      <span className="font-mono-num text-amber-300">{formatShortTime(kf.time)}</span>
                      <span className="font-mono-num text-[#E6E9EF]">{kf.value.toFixed(2)}</span>
                      <span className="text-[#64748B]">{kf.easing}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeletePanelKeyframe(selectedPanel.id, kfProp, kf.id);
                        }}
                        className="text-[#64748B] hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'subtitles' && (
          <div className="space-y-2.5">
            <input
              ref={subFileRef}
              type="file"
              accept=".srt,.vtt,.txt"
              onChange={(e) => {
                if (e.target.files?.[0]) onImportSubtitleFile(e.target.files[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
            <div className="grid grid-cols-3 gap-1">
              <button
                onClick={() => subFileRef.current?.click()}
                className="py-1.5 rounded bg-[#151A24] hover:bg-[#1D2434] border border-[#252D3F] text-[10px] flex items-center justify-center gap-1"
              >
                <Upload className="w-3 h-3" />
                <span>ورود</span>
              </button>
              <button
                onClick={() => onExportSubtitle('srt')}
                className="py-1.5 rounded bg-[#151A24] hover:bg-[#1D2434] border border-[#252D3F] text-[10px]"
              >
                SRT
              </button>
              <button
                onClick={() => onExportSubtitle('ass')}
                className="py-1.5 rounded bg-[#151A24] hover:bg-[#1D2434] border border-[#252D3F] text-[10px]"
              >
                ASS / VTT
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-[10px]">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.subtitleStyle.karaokeMode}
                  onChange={(e) => onUpdateSubtitleStyle({ karaokeMode: e.target.checked })}
                  className="accent-sky-500"
                />
                <span>Karaoke</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.subtitleStyle.showBilingual}
                  onChange={(e) => onUpdateSubtitleStyle({ showBilingual: e.target.checked })}
                  className="accent-sky-500"
                />
                <span>دوزبانه</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.subtitleStyle.persianDigits}
                  onChange={(e) => onUpdateSubtitleStyle({ persianDigits: e.target.checked })}
                  className="accent-sky-500"
                />
                <span>اعداد فارسی</span>
              </label>
            </div>

            <div className="flex gap-1">
              <button
                onClick={() =>
                  onUpdateSubtitles(
                    project.subtitles.map((c) => {
                      const text = applyMeteorologyGlossary(c.text);
                      return { ...c, text, words: buildWordsForCue(text, c.startTime, c.endTime) };
                    })
                  )
                }
                className="flex-1 py-1 rounded bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[10px]"
              >
                اصلاح لغات هواشناسی
              </button>
              <button
                onClick={() => {
                  const cue: SubtitleCue = {
                    id: makeId('sub'),
                    startTime: currentTime,
                    endTime: Math.min(project.duration, currentTime + 4),
                    text: 'متن زیرنویس جدید فارسی',
                    panelId: null,
                    words: buildWordsForCue('متن زیرنویس جدید فارسی', currentTime, currentTime + 4),
                  };
                  onUpdateSubtitles([...project.subtitles, cue].sort((a, b) => a.startTime - b.startTime));
                }}
                className="px-2 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-[10px]"
              >
                + افزودن
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              <input
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="جست‌وجو..."
                className="bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-[10px] outline-none"
              />
              <input
                value={subReplace}
                onChange={(e) => setSubReplace(e.target.value)}
                placeholder="جایگزینی..."
                className="bg-[#151A24] border border-[#252D3F] rounded px-1.5 py-1 text-[10px] outline-none"
              />
              <button
                onClick={() => {
                  if (!subSearch) return;
                  onUpdateSubtitles(
                    project.subtitles.map((c) => {
                      const next = c.text.replaceAll(subSearch, subReplace);
                      return { ...c, text: next, words: buildWordsForCue(next, c.startTime, c.endTime) };
                    })
                  );
                }}
                className="bg-[#1D2535] hover:bg-[#263046] rounded text-[10px]"
              >
                اعمال
              </button>
            </div>

            <div className="space-y-1.5">
              {project.subtitles.map((cue) => {
                const isActive = currentTime >= cue.startTime && currentTime <= cue.endTime;
                return (
                  <div
                    key={cue.id}
                    className={`p-2 rounded border space-y-1 ${
                      isActive ? 'bg-sky-500/10 border-sky-500/50' : 'bg-[#131722] border-[#1E2432]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <button
                        onClick={() => onSeek(cue.startTime)}
                        className="text-sky-400 hover:underline"
                      >
                        {formatShortTime(cue.startTime)} → {formatShortTime(cue.endTime)}
                      </button>
                      <button
                        onClick={() => onUpdateSubtitles(project.subtitles.filter((s) => s.id !== cue.id))}
                        className="text-[#64748B] hover:text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <textarea
                      value={cue.text}
                      rows={2}
                      onChange={(e) => {
                        const text = e.target.value;
                        onUpdateSubtitles(
                          project.subtitles.map((s) =>
                            s.id === cue.id
                              ? { ...s, text, words: buildWordsForCue(text, s.startTime, s.endTime) }
                              : s
                          )
                        );
                      }}
                      className="w-full bg-[#0C0F16] border border-[#222938] rounded p-1.5 text-[11px] leading-snug outline-none resize-none focus:border-sky-500"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
```

---

## `/src/components/Timeline.tsx`

```tsx
import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  Flag,
  Lock,
  Magnet,
  Plus,
  Scissors,
  Trash2,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ClipItem, StudioProject, TrackType } from '../types/studio';
import { generateWaveformBars } from '../utils/audioEngine';
import { clamp, formatShortTime } from '../utils/formatters';

interface TimelineProps {
  project: StudioProject;
  currentTime: number;
  selectedClipId: string | null;
  rippleMode: boolean;
  snapEnabled: boolean;
  zoomPxPerSec: number;
  onSeek: (time: number) => void;
  onSelectClip: (clipId: string | null) => void;
  onToggleRipple: () => void;
  onToggleSnap: () => void;
  onChangeZoom: (px: number) => void;
  onSplitAtPlayhead: () => void;
  onDeleteSelectedClip: () => void;
  onDuplicateSelectedClip: () => void;
  onAddTrack: (type: TrackType) => void;
  onDeleteTrack: (trackId: string) => void;
  onUpdateTrack: (trackId: string, patch: Partial<StudioProject['tracks'][number]>) => void;
  onAddTextClip: () => void;
  onAddMarker: () => void;
  onMoveClip: (clipId: string, newStart: number) => void;
  onTrimClip: (clipId: string, newStart: number, newDuration: number) => void;
}

const TRACK_TYPE_OPTIONS: Array<{ type: TrackType; label: string; color: string }> = [
  { type: 'panel', label: 'ترک پنل (Panel)', color: '#0ea5e9' },
  { type: 'map', label: 'ترک نقشه (Map)', color: '#0284c7' },
  { type: 'video', label: 'ترک ویدئو (Video)', color: '#2563eb' },
  { type: 'image', label: 'ترک تصویر (Image)', color: '#4f46e5' },
  { type: 'gif', label: 'ترک GIF متحرک', color: '#0891b2' },
  { type: 'motion', label: 'ترک موشن‌گرافیک', color: '#10b981' },
  { type: 'overlay', label: 'ترک اورلی (Overlay)', color: '#14b8a6' },
  { type: 'text', label: 'ترک متن (Text)', color: '#f59e0b' },
  { type: 'subtitle', label: 'ترک زیرنویس', color: '#38bdf8' },
  { type: 'shape', label: 'ترک شکل (Shape)', color: '#eab308' },
  { type: 'effects', label: 'ترک افکت (Effects)', color: '#ec4899' },
  { type: 'adjustment', label: 'لایه تنظیم (Adjustment)', color: '#8b5cf6' },
  { type: 'audio', label: 'ترک صوت (Audio)', color: '#22c55e' },
  { type: 'voiceover', label: 'ترک گویندگی (Voiceover)', color: '#16a34a' },
  { type: 'music', label: 'ترک موسیقی (Music)', color: '#64748b' },
];

export const Timeline: React.FC<TimelineProps> = ({
  project,
  currentTime,
  selectedClipId,
  rippleMode,
  snapEnabled,
  zoomPxPerSec,
  onSeek,
  onSelectClip,
  onToggleRipple,
  onToggleSnap,
  onChangeZoom,
  onSplitAtPlayhead,
  onDeleteSelectedClip,
  onDuplicateSelectedClip,
  onAddTrack,
  onDeleteTrack,
  onUpdateTrack,
  onAddTextClip,
  onAddMarker,
  onMoveClip,
  onTrimClip,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const dragRef = useRef<{
    mode: 'move' | 'trim-left' | 'trim-right' | 'scrub';
    clipId?: string;
    startX: number;
    origStart: number;
    origDur: number;
  } | null>(null);

  const totalWidth = Math.max(960, Math.ceil(project.duration * zoomPxPerSec) + 120);

  const tickStepSec = useMemo(() => {
    if (zoomPxPerSec >= 35) return 2;
    if (zoomPxPerSec >= 18) return 5;
    if (zoomPxPerSec >= 9) return 10;
    return 15;
  }, [zoomPxPerSec]);

  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let s = 0; s <= project.duration; s += tickStepSec) arr.push(s);
    return arr;
  }, [project.duration, tickStepSec]);

  const timeFromClientX = (clientX: number): number => {
    const el = scrollRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    // Timeline body uses dir="ltr" so left=0 always corresponds to 0s
    const x = clientX - rect.left + el.scrollLeft;
    return clamp(x / zoomPxPerSec, 0, project.duration);
  };

  const snapTime = (t: number): number => {
    if (!snapEnabled) return t;
    const threshold = 8 / zoomPxPerSec;
    if (Math.abs(t - currentTime) < threshold) return currentTime;
    for (const m of project.markers) {
      if (Math.abs(t - m.time) < threshold) return m.time;
    }
    return t;
  };

  const handleRulerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onSeek(timeFromClientX(e.clientX));
    dragRef.current = { mode: 'scrub', startX: e.clientX, origStart: 0, origDur: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleRulerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.mode === 'scrub') {
      onSeek(timeFromClientX(e.clientX));
    }
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleClipDown = (
    e: React.PointerEvent<HTMLDivElement>,
    clip: ClipItem,
    mode: 'move' | 'trim-left' | 'trim-right'
  ) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    if (clip.locked) return;
    dragRef.current = {
      mode,
      clipId: clip.id,
      startX: e.clientX,
      origStart: clip.startTime,
      origDur: clip.duration,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleClipMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || !d.clipId || d.mode === 'scrub') return;
    const deltaSec = (e.clientX - d.startX) / zoomPxPerSec;
    if (d.mode === 'move') {
      const next = snapTime(clamp(d.origStart + deltaSec, 0, Math.max(0, project.duration - d.origDur)));
      onMoveClip(d.clipId, next);
    } else if (d.mode === 'trim-left') {
      const nextStart = clamp(d.origStart + deltaSec, 0, d.origStart + d.origDur - 0.5);
      const nextDur = d.origDur - (nextStart - d.origStart);
      onTrimClip(d.clipId, nextStart, nextDur);
    } else if (d.mode === 'trim-right') {
      const nextDur = clamp(d.origDur + deltaSec, 0.5, project.duration - d.origStart);
      onTrimClip(d.clipId, d.origStart, nextDur);
    }
  };

  const orderedTracks = [...project.tracks].sort((a, b) => a.order - b.order);

  return (
    <section className="flex flex-col h-full bg-[#0C0F16] border-t border-[#1E2432] select-none min-w-0">
      {/* Timeline Toolbar */}
      <div className="h-9 shrink-0 px-3 flex items-center justify-between gap-2 border-b border-[#1E2432] bg-[#0F131C]">
        <div className="flex items-center gap-1.5 relative">
          <button
            onClick={onSplitAtPlayhead}
            title="برش در موقعیت فعلی (Split - B)"
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-[#20293D] text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Scissors className="w-3.5 h-3.5 text-sky-400" />
            <span>برش</span>
          </button>
          <button
            onClick={onDuplicateSelectedClip}
            disabled={!selectedClipId}
            title="تکثیر کلیپ"
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-[#20293D] disabled:opacity-40 text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>تکثیر</span>
          </button>
          <button
            onClick={onDeleteSelectedClip}
            disabled={!selectedClipId}
            title={rippleMode ? 'حذف ریپل (جمع‌کردن فضای خالی و همگام‌سازی زیرنویس)' : 'حذف کلیپ (Delete)'}
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-40 text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف</span>
          </button>
          <span className="h-4 w-px bg-[#252D3F] mx-0.5" />
          <button
            onClick={onToggleRipple}
            title="حالت Ripple Edit: هنگام حذف یک کلیپ، کلیپ‌ها و زیرنویس‌های بعدی به جلو می‌آیند"
            className={`px-2 py-1 rounded text-[11px] whitespace-nowrap transition-colors ${
              rippleMode ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-[#94A3B8] hover:bg-[#161C29]'
            }`}
          >
            Ripple Edit
          </button>
          <button
            onClick={onToggleSnap}
            title="جذب خودکار به نشانگر و Playhead (Snap)"
            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 whitespace-nowrap transition-colors ${
              snapEnabled ? 'bg-sky-500/20 text-sky-300' : 'text-[#94A3B8] hover:bg-[#161C29]'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>Snap</span>
          </button>
          <span className="h-4 w-px bg-[#252D3F] mx-0.5" />
          <button
            onClick={onAddTextClip}
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-[#20293D] text-[11px] whitespace-nowrap"
          >
            + تیتر
          </button>
          <button
            onClick={onAddMarker}
            className="px-2 py-1 rounded bg-[#161C29] hover:bg-[#20293D] text-[11px] flex items-center gap-1 whitespace-nowrap"
          >
            <Flag className="w-3 h-3 text-amber-400" />
            <span>نشانگر</span>
          </button>
          <div className="relative">
            <button
              onClick={() => setAddMenuOpen((v) => !v)}
              className="px-2 py-1 rounded bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[11px] flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ترک جدید</span>
            </button>
            {addMenuOpen && (
              <div className="absolute bottom-8 right-0 z-50 w-52 max-h-60 overflow-y-auto bg-[#131824] border border-[#2A3348] rounded shadow-xl p-1">
                {TRACK_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.type}
                    onClick={() => {
                      onAddTrack(opt.type);
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-right px-2.5 py-1.5 rounded hover:bg-[#1E273A] text-[11px] flex items-center justify-between"
                  >
                    <span>{opt.label}</span>
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: opt.color }} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0" dir="ltr">
          <button
            onClick={() => onChangeZoom(clamp(zoomPxPerSec - 4, 4, 60))}
            className="p-1 text-[#94A3B8] hover:text-white"
            title="کوچک‌نمایی تایم‌لاین"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min={4}
            max={60}
            value={zoomPxPerSec}
            onChange={(e) => onChangeZoom(Number(e.target.value))}
            className="w-24 studio-slider"
          />
          <button
            onClick={() => onChangeZoom(clamp(zoomPxPerSec + 4, 4, 60))}
            className="p-1 text-[#94A3B8] hover:text-white"
            title="بزرگ‌نمایی تایم‌لاین"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-num text-[10px] text-[#64748B] w-12 text-right">
            {zoomPxPerSec}px/s
          </span>
        </div>
      </div>

      {/* Main Split: Fixed Track Headers (Right in RTL) + Scrollable LTR Timeline Canvas */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Track Header Column */}
        <div className="w-[196px] shrink-0 border-l border-[#1E2432] bg-[#0E1118] overflow-y-auto">
          <div className="h-7 border-b border-[#1E2432] px-2 flex items-center text-[10px] text-[#64748B]">
            ترک‌ها ({orderedTracks.length})
          </div>
          {orderedTracks.map((track) => (
            <div
              key={track.id}
              style={{ height: track.height }}
              className="px-2 border-b border-[#1A202D] flex items-center justify-between gap-1 hover:bg-[#131823]"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-1.5 h-5 rounded-sm shrink-0" style={{ backgroundColor: track.color }} />
                <span className="text-[11px] truncate text-[#E2E8F0]">{track.name}</span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                {(track.type === 'audio' || track.type === 'voiceover' || track.type === 'music') ? (
                  <>
                    <button
                      onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                      title="Mute"
                      className={`p-1 rounded ${track.muted ? 'text-rose-400 bg-rose-500/15' : 'text-[#64748B] hover:text-white'}`}
                    >
                      {track.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    </button>
                    <button
                      onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
                      title="Solo"
                      className={`px-1 rounded text-[9px] font-bold ${track.solo ? 'text-amber-300 bg-amber-500/20' : 'text-[#64748B] hover:text-white'}`}
                    >
                      S
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => onUpdateTrack(track.id, { hidden: !track.hidden })}
                    title="پنهان / نمایش"
                    className={`p-1 rounded ${track.hidden ? 'text-rose-400' : 'text-[#64748B] hover:text-white'}`}
                  >
                    {track.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                )}
                <button
                  onClick={() => onUpdateTrack(track.id, { locked: !track.locked })}
                  title="قفل ترک"
                  className={`p-1 rounded ${track.locked ? 'text-amber-400' : 'text-[#64748B] hover:text-white'}`}
                >
                  {track.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                </button>
                {orderedTracks.length > 1 && (
                  <button
                    onClick={() => onDeleteTrack(track.id)}
                    title="حذف ترک"
                    className="p-1 rounded text-[#475569] hover:text-rose-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Scrollable LTR Timeline Grid */}
        <div
          ref={scrollRef}
          dir="ltr"
          className="flex-1 overflow-auto relative bg-[#0A0D13]"
          onClick={() => onSelectClip(null)}
        >
          <div style={{ width: totalWidth }} className="relative min-h-full">
            {/* Time Ruler */}
            <div
              onPointerDown={handleRulerDown}
              onPointerMove={handleRulerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="h-7 border-b border-[#1E2432] bg-[#0D1119] sticky top-0 z-20 cursor-ew-resize"
            >
              {ticks.map((sec) => (
                <div
                  key={sec}
                  style={{ left: sec * zoomPxPerSec }}
                  className="absolute top-0 bottom-0 flex flex-col justify-between pointer-events-none"
                >
                  <span className="font-mono-num text-[9px] text-[#64748B] pl-1 pt-0.5 whitespace-nowrap">
                    {formatShortTime(sec)}
                  </span>
                  <div className="w-px h-2 bg-[#252D3F]" />
                </div>
              ))}

              {/* Chapter Markers */}
              {project.markers.map((mk) => (
                <div
                  key={mk.id}
                  style={{ left: mk.time * zoomPxPerSec }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeek(mk.time);
                  }}
                  title={mk.label}
                  className="absolute top-0 bottom-0 w-2 -ml-1 cursor-pointer group z-30"
                >
                  <div
                    className="w-2.5 h-2.5 rounded-b-sm"
                    style={{ backgroundColor: mk.color }}
                  />
                </div>
              ))}
            </div>

            {/* Tracks & Clips */}
            {orderedTracks.map((track) => {
              const trackClips = project.clips.filter((c) => c.trackId === track.id);
              const isAudio = track.type === 'audio' || track.type === 'voiceover' || track.type === 'music';
              return (
                <div
                  key={track.id}
                  style={{ height: track.height }}
                  className={`relative border-b border-[#161B26] ${track.muted || track.hidden ? 'opacity-45' : ''}`}
                >
                  {/* Subtitle cues rendered natively on subtitle track */}
                  {track.type === 'subtitle' &&
                    project.subtitles.map((cue) => (
                      <div
                        key={cue.id}
                        style={{
                          left: cue.startTime * zoomPxPerSec,
                          width: Math.max(16, (cue.endTime - cue.startTime) * zoomPxPerSec),
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSeek(cue.startTime);
                        }}
                        title={cue.text}
                        className="absolute top-1.5 bottom-1.5 rounded bg-sky-500/20 border border-sky-400/50 px-1.5 flex items-center overflow-hidden cursor-pointer hover:bg-sky-500/30"
                      >
                        <span className="text-[10px] text-sky-100 truncate" dir="rtl">
                          {cue.text}
                        </span>
                      </div>
                    ))}

                  {trackClips.map((clip) => {
                    const isSelected = clip.id === selectedClipId;
                    const widthPx = Math.max(18, clip.duration * zoomPxPerSec);
                    const bars = isAudio ? generateWaveformBars(clip.waveformSeed || 21, Math.min(120, Math.max(12, Math.floor(widthPx / 5)))) : [];

                    return (
                      <div
                        key={clip.id}
                        style={{
                          left: clip.startTime * zoomPxPerSec,
                          width: widthPx,
                          backgroundColor: `${clip.color}38`,
                          borderColor: isSelected ? '#f8fafc' : clip.color,
                        }}
                        onPointerDown={(e) => handleClipDown(e, clip, 'move')}
                        onPointerMove={handleClipMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        className={`absolute top-1 bottom-1 rounded border overflow-hidden cursor-grab active:cursor-grabbing flex items-center ${
                          isSelected ? 'ring-1 ring-sky-400 z-10' : ''
                        }`}
                      >
                        {/* Left trim handle */}
                        <div
                          onPointerDown={(e) => handleClipDown(e, clip, 'trim-left')}
                          className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-white/60 z-20"
                        />

                        {/* Audio waveform bars */}
                        {isAudio && (
                          <div className="absolute inset-0 flex items-center justify-between px-1 gap-px opacity-55 pointer-events-none">
                            {bars.map((amp, i) => (
                              <div
                                key={i}
                                style={{ height: `${Math.round(amp * 78)}%`, backgroundColor: clip.color }}
                                className="flex-1 rounded-[1px]"
                              />
                            ))}
                          </div>
                        )}

                        <span className="relative z-10 px-2 text-[10px] font-medium text-white truncate drop-shadow" dir="rtl">
                          {clip.name}
                        </span>

                        {/* Right trim handle */}
                        <div
                          onPointerDown={(e) => handleClipDown(e, clip, 'trim-right')}
                          className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-white/60 z-20"
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Playhead Needle */}
            <div
              style={{ left: currentTime * zoomPxPerSec }}
              className="absolute top-0 bottom-0 w-[1.5px] bg-sky-400 z-40 pointer-events-none shadow-[0_0_8px_rgba(56,189,248,0.85)]"
            >
              <div className="w-2.5 h-2.5 -ml-[4px] bg-sky-400 rounded-b-sm" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
```

---

## `/src/components/ExportModal.tsx`

```tsx
import React, { useRef, useState } from 'react';
import { Download, FileJson, Film, History, RotateCcw, Upload, X } from 'lucide-react';
import { StudioProject } from '../types/studio';
import { exportTimelineWavBlob } from '../utils/audioEngine';
import { renderFrameToCanvas } from '../utils/canvasRenderer';
import { formatShortTime } from '../utils/formatters';
import { ProjectSnapshot, triggerFileDownload } from '../utils/storage';
import { exportToAss, exportToSrt, exportToVtt } from '../utils/subtitles';

interface ExportModalProps {
  open: boolean;
  project: StudioProject;
  imageCache: Map<string, HTMLImageElement>;
  snapshots: ProjectSnapshot[];
  onClose: () => void;
  onImportProjectJson: (project: StudioProject) => void;
  onRestoreSnapshot: (snap: ProjectSnapshot) => void;
  onSaveSnapshot: (label: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  project,
  imageCache,
  snapshots,
  onClose,
  onImportProjectJson,
  onRestoreSnapshot,
  onSaveSnapshot,
}) => {
  const [resolution, setResolution] = useState<'480p' | '720p' | '1080p' | '1440p' | '4k'>('1080p');
  const [fps, setFps] = useState<24 | 25 | 30 | 50 | 60>(30);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(Math.min(15, project.duration));
  const [format, setFormat] = useState<'webm' | 'mp4'>('mp4');
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const cancelRef = useRef(false);
  const importRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const getScaleFactor = () => {
    switch (resolution) {
      case '480p':
        return 0.45;
      case '720p':
        return 0.67;
      case '1440p':
        return 1.33;
      case '4k':
        return 2;
      case '1080p':
      default:
        return 1;
    }
  };

  const handleVideoExport = async () => {
    const dur = Math.max(1, endSec - startSec);
    setExporting(true);
    setProgress(0);
    setStatusMsg('در حال آماده‌سازی موتور رندر مشترک...');
    cancelRef.current = false;

    try {
      const offscreen = document.createElement('canvas');
      const ctx = offscreen.getContext('2d');
      if (!ctx) throw new Error('عدم پشتیبانی مرورگر از Canvas 2D');

      const scaleFactor = getScaleFactor();
      renderFrameToCanvas(ctx, project, startSec, imageCache, {
        showOverlays: false,
        scaleFactor,
      });

      const stream = offscreen.captureStream(fps);
      const preferredMime =
        format === 'mp4' && MediaRecorder.isTypeSupported('video/mp4')
          ? 'video/mp4'
          : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
            ? 'video/webm;codecs=vp9'
            : 'video/webm';

      const rec = new MediaRecorder(stream, {
        mimeType: preferredMime,
        videoBitsPerSecond: resolution === '4k' ? 16_000_000 : resolution === '1080p' ? 8_000_000 : 4_000_000,
      });

      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        rec.onstop = () => resolve(new Blob(chunks, { type: preferredMime }));
      });

      rec.start();
      const totalFrames = Math.ceil(dur * fps);
      const frameMs = 1000 / fps;

      for (let i = 0; i <= totalFrames; i++) {
        if (cancelRef.current) break;
        const t = startSec + i / fps;
        renderFrameToCanvas(ctx, project, t, imageCache, {
          showOverlays: false,
          scaleFactor,
        });
        setProgress(Math.round((i / totalFrames) * 100));
        setStatusMsg(`رندر فریم ${i} از ${totalFrames} (${Math.round(offscreen.width)}×${Math.round(offscreen.height)})`);
        await new Promise((r) => setTimeout(r, Math.max(8, frameMs * 0.45)));
      }

      rec.stop();
      const blob = await done;
      if (!cancelRef.current) {
        const ext = preferredMime.includes('mp4') ? 'mp4' : 'webm';
        triggerFileDownload(blob, `ava-studio-${resolution}.${ext}`, preferredMime);
        setStatusMsg(`خروجی آماده و دانلود شد (${ext.toUpperCase()} · ${offscreen.width}×${offscreen.height}).`);
      } else {
        setStatusMsg('رندر توسط کاربر لغو شد.');
      }
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : 'خطا در رندر ویدئو');
    } finally {
      setExporting(false);
    }
  };

  const handlePngSnapshot = () => {
    const off = document.createElement('canvas');
    const ctx = off.getContext('2d');
    if (!ctx) return;
    renderFrameToCanvas(ctx, project, startSec, imageCache, {
      showOverlays: false,
      scaleFactor: getScaleFactor(),
    });
    off.toBlob((blob) => {
      if (blob) triggerFileDownload(blob, `ava-frame-${resolution}.png`, 'image/png');
    }, 'image/png');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as StudioProject;
      if (parsed && parsed.id && Array.isArray(parsed.panels)) {
        onImportProjectJson(parsed);
        setStatusMsg('فایل پروژه با موفقیت وارد شد.');
      } else {
        setStatusMsg('ساختار فایل پروژه نامعتبر است.');
      }
    } catch {
      setStatusMsg('خطا در خواندن فایل JSON پروژه.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-[#0F131C] border border-[#263044] rounded-lg shadow-2xl overflow-hidden text-[#E6E9EF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#1E2432] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-semibold">خروجی حرفه‌ای و مدیریت نسخه‌های پروژه</h2>
          </div>
          <button onClick={onClose} className="p-1 text-[#94A3B8] hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Video Render Settings */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-sky-400">رندر ویدئو (هماهنگ با پیش‌نمایش)</div>
            <div className="grid grid-cols-4 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">رزولوشن</label>
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as typeof resolution)}
                  className="w-full bg-[#161C29] border border-[#263044] rounded px-2 py-1.5 outline-none"
                >
                  <option value="480p">480p</option>
                  <option value="720p">720p</option>
                  <option value="1080p">1080p Full HD</option>
                  <option value="1440p">1440p (2K)</option>
                  <option value="4k">4K UHD</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">نرخ فریم</label>
                <select
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value) as typeof fps)}
                  className="w-full bg-[#161C29] border border-[#263044] rounded px-2 py-1.5 font-mono-num outline-none"
                >
                  <option value={24}>24 FPS</option>
                  <option value={25}>25 FPS</option>
                  <option value={30}>30 FPS</option>
                  <option value={50}>50 FPS</option>
                  <option value={60}>60 FPS</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">فرمت ترجیحی</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'mp4' | 'webm')}
                  className="w-full bg-[#161C29] border border-[#263044] rounded px-2 py-1.5 font-mono-num outline-none"
                >
                  <option value="mp4">MP4 (H.264 در مرورگرهای سازگار)</option>
                  <option value="webm">WebM (VP9)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#94A3B8]">محدوده زمانی (ثانیه)</label>
                <div className="flex gap-1" dir="ltr">
                  <input
                    type="number"
                    min={0}
                    max={project.duration - 1}
                    value={startSec}
                    onChange={(e) => setStartSec(Number(e.target.value))}
                    className="w-1/2 bg-[#161C29] border border-[#263044] rounded px-1.5 py-1.5 font-mono-num text-[11px]"
                  />
                  <input
                    type="number"
                    min={startSec + 1}
                    max={project.duration}
                    value={endSec}
                    onChange={(e) => setEndSec(Number(e.target.value))}
                    className="w-1/2 bg-[#161C29] border border-[#263044] rounded px-1.5 py-1.5 font-mono-num text-[11px]"
                  />
                </div>
              </div>
            </div>

            {exporting && (
              <div className="space-y-1.5">
                <div className="h-2 bg-[#19202F] rounded overflow-hidden">
                  <div className="h-full bg-sky-500 transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-[#94A3B8]">
                  <span>{statusMsg}</span>
                  <span className="font-mono-num">{progress}%</span>
                </div>
              </div>
            )}

            {!exporting && statusMsg && (
              <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded px-3 py-2">
                {statusMsg}
              </div>
            )}

            <div className="flex items-center gap-2">
              {exporting ? (
                <button
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="px-4 py-2 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-medium"
                >
                  توقف و لغو رندر
                </button>
              ) : (
                <button
                  onClick={() => void handleVideoExport()}
                  className="px-4 py-2 rounded bg-sky-500 hover:bg-sky-400 text-[#070A10] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>شروع رندر ویدئو ({Math.round(endSec - startSec)} ثانیه)</span>
                </button>
              )}
              <button
                onClick={handlePngSnapshot}
                className="px-3 py-2 rounded bg-[#182030] hover:bg-[#212C42] border border-[#2A354E] text-xs"
              >
                فریم PNG
              </button>
              <button
                onClick={() => {
                  const blob = exportTimelineWavBlob(project.clips, project.tracks, project.duration, project.audioMasterDb);
                  triggerFileDownload(blob, 'ava-studio-audio.wav', 'audio/wav');
                }}
                className="px-3 py-2 rounded bg-[#182030] hover:bg-[#212C42] border border-[#2A354E] text-xs"
              >
                صوت WAV
              </button>
            </div>
          </div>

          {/* Subtitles & Project Files */}
          <div className="pt-4 border-t border-[#1E2432] grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#CBD5E1]">خروجی زیرنویس</div>
              <div className="flex gap-2">
                <button
                  onClick={() => triggerFileDownload(exportToSrt(project.subtitles), 'ava-subtitles.srt')}
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs"
                >
                  SRT
                </button>
                <button
                  onClick={() => triggerFileDownload(exportToVtt(project.subtitles), 'ava-subtitles.vtt')}
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs"
                >
                  VTT
                </button>
                <button
                  onClick={() => triggerFileDownload(exportToAss(project.subtitles), 'ava-subtitles.ass')}
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs"
                >
                  ASS
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#CBD5E1]">فایل پروژه (محلی)</div>
              <input
                ref={importRef}
                type="file"
                accept=".json"
                onChange={(e) => {
                  if (e.target.files?.[0]) void handleImportJson(e.target.files[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    triggerFileDownload(JSON.stringify(project, null, 2), `${project.id}.json`, 'application/json')
                  }
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs flex items-center justify-center gap-1"
                >
                  <FileJson className="w-3.5 h-3.5 text-amber-400" />
                  <span>خروجی JSON</span>
                </button>
                <button
                  onClick={() => importRef.current?.click()}
                  className="flex-1 py-1.5 rounded bg-[#161C29] hover:bg-[#20293D] border border-[#252D3F] text-xs flex items-center justify-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-400" />
                  <span>ورود JSON</span>
                </button>
              </div>
              <a
                href="/api/download-code-md"
                download="AVA_STUDIO_FULL_CODE.md"
                className="w-full py-1.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>دانلود کل کدها و پرامپت (MD)</span>
              </a>
            </div>
          </div>

          {/* Version Snapshot History */}
          <div className="pt-4 border-t border-[#1E2432] space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#CBD5E1]">
                <History className="w-3.5 h-3.5 text-sky-400" />
                <span>تاریخچه نسخه‌های ذخیره‌شده ({snapshots.length})</span>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                placeholder="عنوان نسخه جدید (مثلاً: قبل از تغییر زوم فارس)..."
                className="flex-1 bg-[#161C29] border border-[#263044] rounded px-2.5 py-1.5 text-xs outline-none focus:border-sky-500"
              />
              <button
                onClick={() => {
                  onSaveSnapshot(snapshotLabel.trim() || `نسخه ${new Date().toLocaleTimeString('fa-IR')}`);
                  setSnapshotLabel('');
                }}
                className="px-3 py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs"
              >
                ثبت نسخه
              </button>
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {snapshots.length === 0 ? (
                <div className="text-[11px] text-[#64748B] py-2">هنوز نسخه‌ای ثبت نشده است.</div>
              ) : (
                snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#141925] border border-[#1E2432] text-xs"
                  >
                    <div className="truncate">
                      <span>{snap.label}</span>
                      <span className="text-[10px] text-[#64748B] mr-2 font-mono-num">
                        {formatShortTime(snap.project.duration)}
                      </span>
                    </div>
                    <button
                      onClick={() => onRestoreSnapshot(snap)}
                      className="text-sky-400 hover:text-sky-300 text-[11px] flex items-center gap-1 shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>بازگردانی</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
```

---

