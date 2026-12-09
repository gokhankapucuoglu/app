import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY tanımlı değil. Lütfen Ayarlar > Gizli Anahtarlar (Secrets) panelinden API anahtarınızı kontrol edin.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleAiError(res: Response, error: unknown): void {
  const message = error instanceof Error ? error.message : 'Yapay zeka servisine bağlanırken beklenmeyen bir hata oluştu.';
  const lower = message.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('api key')) {
    res.status(403).json({
      error: 'API anahtarı geçersiz veya eksik. Lütfen Ayarlar > Gizli Anahtarlar panelinden GEMINI_API_KEY değerini kontrol edin.',
    });
    return;
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    res.status(429).json({
      error: 'Kullanım kotası aşıldı. Lütfen biraz bekleyin veya kota ayarlarınızı kontrol edin.',
    });
    return;
  }

  res.status(500).json({ error: message });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Kazanımdan Resmi Sınıf Defteri Metni Üret
  app.post('/api/ai/classbook', async (req: Request, res: Response) => {
    try {
      const { outcome, className, subject, method } = req.body as {
        outcome?: string;
        className?: string;
        subject?: string;
        method?: string;
      };

      if (!outcome || !outcome.trim()) {
        res.status(400).json({ error: 'Lütfen bir kazanım veya konu metni girin.' });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Sınıf: ${className || 'Belirtilmedi'}\nDers: ${subject || 'Belirtilmedi'}\nYöntem/Teknik: ${method || 'Anlatım, Soru-Cevap, Örnek Çözümü'}\nHam Kazanım/Konu: ${outcome.trim()}`,
        config: {
          systemInstruction:
            'Sen Türkiye MEB müfredatına hakim deneyimli bir öğretmensin. Verilen ham kazanım veya konu metnini resmi Türkçe "Sınıf Defteri" formatına dönüştür. Çıktı tek bir net, resmi ve öz paragraf ya da "Kazanım: ... | İşlenen Konu: ... | Yöntem ve Teknik: ..." yapısında olsun. Gereksiz giriş cümleleri yazma, doğrudan sınıf defterine kopyalanabilecek temiz metni üret. Maksimum 2-3 cümle olsun.',
        },
      });

      res.json({ text: (response.text ?? '').trim() });
    } catch (error) {
      handleAiError(res, error);
    }
  });

  // 2. Hızlı Etkinlik / Isınma / Çıkış Bileti Sorusu Üret
  app.post('/api/ai/questions', async (req: Request, res: Response) => {
    try {
      const { topic, grade, subject, mode, count } = req.body as {
        topic?: string;
        grade?: string;
        subject?: string;
        mode?: 'warmup' | 'exit-ticket';
        count?: number;
      };

      if (!topic || !topic.trim()) {
        res.status(400).json({ error: 'Lütfen soru üretilecek konuyu belirtin.' });
        return;
      }

      const questionCount = Math.min(Math.max(Number(count) || 4, 2), 6);
      const modeLabel =
        mode === 'exit-ticket'
          ? 'Ders Sonu Çıkış Bileti (Değerlendirme / Pekiştirme)'
          : 'Ders Başı Isınma (Hazırbulunuşluk / Merak Uyandırma)';

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Sınıf Düzeyi: ${grade || 'Lise'}\nDers: ${subject || 'Genel'}\nKonu: ${topic.trim()}\nEtkinlik Türü: ${modeLabel}\nSoru Sayısı: ${questionCount}`,
        config: {
          systemInstruction:
            'Sen Türkiye MEB müfredatına göre çalışan yaratıcı bir öğretmensin. Sınıfta tahtaya yansıtabilecek veya sözlü sorulabilecek kısa, net ve öğrenci seviyesine uygun sorular ile kısa cevap anahtarları oluştur. Her sorunun cevabı tek cümlede net olsun.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Etkinlik başlığı' },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING, description: 'Soru metni' },
                    answer: { type: Type.STRING, description: 'Kısa cevap / öğretmen notu' },
                  },
                },
              },
            },
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as { title?: string; items?: Array<{ question: string; answer: string }> };
      res.json({
        title: parsed.title || modeLabel,
        items: Array.isArray(parsed.items) ? parsed.items : [],
      });
    } catch (error) {
      handleAiError(res, error);
    }
  });

  // 3. Veli Mesajı Taslağı Oluştur
  app.post('/api/ai/parent-message', async (req: Request, res: Response) => {
    try {
      const { studentName, className, subject, notesSummary, tone } = req.body as {
        studentName?: string;
        className?: string;
        subject?: string;
        notesSummary?: string;
        tone?: 'informative' | 'praise' | 'attention';
      };

      if (!notesSummary || !notesSummary.trim()) {
        res.status(400).json({ error: 'Lütfen veli mesajı için öğrenci gözlemi veya not girin.' });
        return;
      }

      const toneDesc =
        tone === 'praise'
          ? 'Tebrik ve motivasyon odaklı, sıcak ama profesyonel'
          : tone === 'attention'
            ? 'Yapıcı, çözüm odaklı, suçlayıcı olmayan, iş birliğine davet eden'
            : 'Kibar, net ve bilgilendirici';

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Öğrenci: ${studentName || 'Öğrencimiz'}\nSınıf: ${className || ''}\nDers: ${subject || ''}\nÜslup: ${toneDesc}\nÖğretmen Gözlemleri:\n${notesSummary.trim()}`,
        config: {
          systemInstruction:
            'Sen deneyimli ve iletişimi güçlü bir öğretmensin. Verilen öğrenci gözlemlerine dayanarak veliye WhatsApp/SMS veya e-Okul üzerinden gönderilebilecek saygılı, yapıcı, anlaşılır ve doğal bir Türkçe veli bilgilendirme mesajı taslağı yaz. Yer tutucu olarak [Öğretmen Adı] kullanabilirsin. Sadece mesaj metnini döndür.',
        },
      });

      res.json({ text: (response.text ?? '').trim() });
    } catch (error) {
      handleAiError(res, error);
    }
  });

  // 4. Serbest Öğretmen Asistanı Sohbeti
  app.post('/api/ai/ask', async (req: Request, res: Response) => {
    try {
      const { prompt, context } = req.body as { prompt?: string; context?: string };
      if (!prompt || !prompt.trim()) {
        res.status(400).json({ error: 'Lütfen bir soru veya istek yazın.' });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: context ? `Bağlam:\n${context}\n\nİstek:\n${prompt.trim()}` : prompt.trim(),
        config: {
          systemInstruction:
            'Sen Türkiye’de görev yapan öğretmenlere günlük okul işlerinde, ders planlamasında, sınıf yönetiminde ve ölçme değerlendirmede yardımcı olan pratik bir yapay zeka öğretmen asistanısın. Yanıtların her zaman Türkçe, uygulanabilir, net ve kısa teneffüs aralarında hemen okunabilecek kadar düzenli olsun.',
        },
      });

      res.json({ text: (response.text ?? '').trim() });
    } catch (error) {
      handleAiError(res, error);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
