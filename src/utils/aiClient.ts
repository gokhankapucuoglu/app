export interface AiTextResult {
  text: string;
  usedFallback: boolean;
}

export interface AiQuestionsResult {
  title: string;
  items: Array<{ question: string; answer: string }>;
  usedFallback: boolean;
}

async function postJsonSafe<T>(url: string, body: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }
    const data = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Sunucu yanıt vermedi.');
    }
    return data;
  } catch (err) {
    if (err instanceof TypeError) {
      return null;
    }
    throw err;
  }
}

export async function generateClassbookEntry(params: {
  outcome: string;
  className: string;
  subject: string;
  method: string;
}): Promise<AiTextResult> {
  try {
    const remote = await postJsonSafe<{ text?: string }>('/api/ai/classbook', params);
    if (remote?.text) {
      return { text: remote.text, usedFallback: false };
    }
  } catch {
    // Fall back to deterministic template if backend is unreachable
  }

  const methodText = params.method.trim() || 'Anlatım, Soru-Cevap, Örnek Çözümü';
  const text = `${params.className || 'Sınıf'} ${params.subject || 'Ders'} dersi kapsamında "${params.outcome.trim()}" kazanımı; ${methodText} yöntem ve teknikleri kullanılarak işlendi.`;
  return { text, usedFallback: true };
}

export async function generateParentMessage(params: {
  studentName: string;
  className: string;
  subject: string;
  notesSummary: string;
  tone: 'informative' | 'praise' | 'attention';
}): Promise<AiTextResult> {
  try {
    const remote = await postJsonSafe<{ text?: string }>('/api/ai/parent-message', params);
    if (remote?.text) {
      return { text: remote.text, usedFallback: false };
    }
  } catch {
    // Fall back to structured Turkish draft
  }

  const student = params.studentName.trim() || 'öğrencimiz';
  const cls = params.className ? `${params.className} sınıfı ` : '';
  const subj = params.subject ? `${params.subject} dersindeki ` : '';
  const intro =
    params.tone === 'praise'
      ? `Sayın Veli,\n\n${cls}${subj}sürecinde ${student} gösterdiği olumlu katılım ve gayretiyle bizleri memnun etmektedir.`
      : params.tone === 'attention'
        ? `Sayın Veli,\n\n${cls}${subj}sürecinde ${student} hakkında düzenli takip ve iş birliğimizi güçlendirmek amacıyla sizinle kısa bir değerlendirme paylaşmak isterim.`
        : `Sayın Veli,\n\n${cls}${subj}sürecinde ${student} ile ilgili güncel gözlemlerimi bilginize sunarım.`;

  const text = `${intro}\n\nGözlem Özeti:\n${params.notesSummary.trim()}\n\nKonuyla ilgili görüşmek isterseniz okul saatleri içinde iletişime geçebilirsiniz.\nSaygılarımla,\n[Öğretmen Adı]`;
  return { text, usedFallback: true };
}

export async function generateLessonQuestions(params: {
  topic: string;
  grade: string;
  subject: string;
  mode: 'warmup' | 'exit-ticket';
  count: number;
}): Promise<AiQuestionsResult> {
  try {
    const remote = await postJsonSafe<{
      title?: string;
      items?: Array<{ question: string; answer: string }>;
    }>('/api/ai/questions', params);
    if (remote && Array.isArray(remote.items) && remote.items.length > 0) {
      return {
        title: remote.title || 'Etkinlik Soruları',
        items: remote.items,
        usedFallback: false,
      };
    }
  } catch {
    // Fall back to structured question prompts
  }

  const topic = params.topic.trim();
  const isExit = params.mode === 'exit-ticket';
  const baseItems = isExit
    ? [
        {
          question: `"${topic}" konusunda bugün öğrendiğiniz en önemli kavramı bir cümleyle açıklayın.`,
          answer: 'Öğrencinin temel kavramı kendi cümleleriyle özetlemesi beklenir.',
        },
        {
          question: `"${topic}" ile ilgili günlük yaşamdan veya önceki konulardan bir örnek verin.`,
          answer: 'Kavramın günlük hayat veya önceki üniteyle doğru ilişkilendirilmesi beklenir.',
        },
        {
          question: `Bu konuda hala tam netleşmeyen veya tekrar etmek istediğiniz bir nokta var mı?`,
          answer: 'Sonraki dersin başında pekiştirme yapılacak noktaları belirlemek için kullanılır.',
        },
        {
          question: `"${topic}" konusunda kendi oluşturacağınız kısa bir soru yazıp çözünüz.`,
          answer: 'Kazanımı uygulama düzeyinde pekiştiren özgün bir örnek beklenir.',
        },
      ]
    : [
        {
          question: `"${topic}" kavramını daha önce nerede duydunuz veya gördünüz?`,
          answer: 'Öğrencilerin ön bilgilerini ve hazırbulunuşluğunu yoklamak için kullanılır.',
        },
        {
          question: `Bugünkü "${topic}" konusu sizce neden önemli olabilir?`,
          answer: 'Derse karşı merak ve ilgi uyandırmayı hedefler.',
        },
        {
          question: `Önceki derste işlediğimiz konularla "${topic}" arasında nasıl bir bağ olabilir?`,
          answer: 'Önceki kazanımlarla bağlantı kurmayı sağlar.',
        },
        {
          question: `Bu konuyla ilgili bir tahminde bulunun: Sizce temel kural ne olabilir?`,
          answer: 'Keşfedici öğrenme başlangıcı için kısa beyin fırtınası.',
        },
      ];

  return {
    title: isExit ? `${topic} — Çıkış Bileti` : `${topic} — Derse Isınma`,
    items: baseItems.slice(0, Math.min(Math.max(params.count, 2), 4)),
    usedFallback: true,
  };
}

export async function askTeacherAssistant(params: {
  prompt: string;
  context: string;
}): Promise<AiTextResult> {
  try {
    const remote = await postJsonSafe<{ text?: string }>('/api/ai/ask', params);
    if (remote?.text) {
      return { text: remote.text, usedFallback: false };
    }
  } catch {
    // Fall back gracefully
  }

  return {
    text: `Bu özellik statik HTML (GitHub Pages) ortamında sunucu bağlantısı olmadan çalışmaktadır. İsteğiniz için hızlı öneri taslağı:\n\n1. Hedef ve Kazanım: "${params.prompt.trim()}"\n2. Giriş (5 dk): Önceki dersle bağlantı ve kısa ısınma sorusu.\n3. Geliştirme (25 dk): Örnek çözüm, tahta uygulaması ve sınıf içi kısa geri bildirim.\n4. Kapanış (10 dk): Özet ve 2 soruluk çıkış bileti değerlendirmesi.`,
    usedFallback: true,
  };
}
