import { useState } from 'react';
import { Copy, Send, Sparkles } from 'lucide-react';
import type { AppData } from '../types';

interface AiAssistantTabProps {
  data: AppData;
  onNotify: (msg: string) => void;
}

type ToolMode = 'ask' | 'classbook' | 'questions' | 'parent';

export function AiAssistantTab({ data, onNotify }: AiAssistantTabProps) {
  const [mode, setMode] = useState<ToolMode>('ask');
  const [loading, setLoading] = useState(false);
  const [resultText, setResultText] = useState('');
  const [questionResult, setQuestionResult] = useState<{
    title: string;
    items: Array<{ question: string; answer: string }>;
  } | null>(null);

  // Free ask state
  const [askPrompt, setAskPrompt] = useState('');

  // Classbook state
  const [cbClass, setCbClass] = useState(data.classes[0]?.name || '9-A');
  const [cbSubject, setCbSubject] = useState(data.settings.branch || 'Matematik');
  const [cbOutcome, setCbOutcome] = useState('');
  const [cbMethod, setCbMethod] = useState('Anlatım, Soru-Cevap, Örnek Çözümü');

  // Questions state
  const [qTopic, setQTopic] = useState('');
  const [qGrade, setQGrade] = useState('9. Sınıf');
  const [qType, setQType] = useState<'warmup' | 'exit-ticket'>('warmup');
  const [qCount, setQCount] = useState(4);

  // Parent message state
  const [pStudent, setPStudent] = useState('');
  const [pClass, setPClass] = useState(data.classes[0]?.name || '9-A');
  const [pTone, setPTone] = useState<'informative' | 'praise' | 'attention'>('informative');
  const [pNotes, setPNotes] = useState('');

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResultText('');
    setQuestionResult(null);

    try {
      if (mode === 'ask') {
        const context = `Öğretmen: ${data.settings.teacherName}, Branş: ${data.settings.branch}, Okul: ${data.settings.schoolName}`;
        const res = await fetch('/api/ai/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: askPrompt, context }),
        });
        const json = (await res.json()) as { text?: string; error?: string };
        if (!res.ok) throw new Error(json.error || 'Yanıt alınamadı.');
        setResultText(json.text || '');
      } else if (mode === 'classbook') {
        const res = await fetch('/api/ai/classbook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            outcome: cbOutcome,
            className: cbClass,
            subject: cbSubject,
            method: cbMethod,
          }),
        });
        const json = (await res.json()) as { text?: string; error?: string };
        if (!res.ok) throw new Error(json.error || 'Defter metni üretilemedi.');
        setResultText(json.text || '');
      } else if (mode === 'questions') {
        const res = await fetch('/api/ai/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: qTopic,
            grade: qGrade,
            subject: data.settings.branch,
            mode: qType,
            count: qCount,
          }),
        });
        const json = (await res.json()) as {
          title?: string;
          items?: Array<{ question: string; answer: string }>;
          error?: string;
        };
        if (!res.ok) throw new Error(json.error || 'Sorular üretilemedi.');
        setQuestionResult({
          title: json.title || 'Etkinlik Soruları',
          items: Array.isArray(json.items) ? json.items : [],
        });
      } else if (mode === 'parent') {
        const res = await fetch('/api/ai/parent-message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentName: pStudent,
            className: pClass,
            subject: data.settings.branch,
            notesSummary: pNotes,
            tone: pTone,
          }),
        });
        const json = (await res.json()) as { text?: string; error?: string };
        if (!res.ok) throw new Error(json.error || 'Veli mesajı üretilemedi.');
        setResultText(json.text || '');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'İşlem başarısız oldu.');
    } finally {
      setLoading(false);
    }
  };

  const copyResult = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('İçerik panoya kopyalandı.');
    } catch {
      onNotify('Kopyalama desteklenmiyor.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Öğretmen Asistanı Araçları
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ders planı, resmi sınıf defteri metni, ısınma soruları ve veli bilgilendirme taslağı hazırlayın.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                ['ask', 'Serbest Soru'],
                ['classbook', 'Sınıf Defteri'],
                ['questions', 'Isınma / Çıkış Sorusu'],
                ['parent', 'Veli Mesajı'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMode(id);
                  setResultText('');
                  setQuestionResult(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  mode === id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleRun} className="space-y-4">
          {mode === 'ask' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Asistana Sorunuz veya İsteğiniz
              </label>
              <textarea
                rows={4}
                required
                value={askPrompt}
                onChange={(e) => setAskPrompt(e.target.value)}
                placeholder="Örn. 9. sınıflar için 40 dakikalık Kümeler dersi etkinlik akışı öner..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          )}

          {mode === 'classbook' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Sınıf
                  </label>
                  <input
                    type="text"
                    value={cbClass}
                    onChange={(e) => setCbClass(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Ders
                  </label>
                  <input
                    type="text"
                    value={cbSubject}
                    onChange={(e) => setCbSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Yöntem ve Teknik
                  </label>
                  <input
                    type="text"
                    value={cbMethod}
                    onChange={(e) => setCbMethod(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Ham Kazanım / İşlenen Konu
                </label>
                <textarea
                  rows={3}
                  required
                  value={cbOutcome}
                  onChange={(e) => setCbOutcome(e.target.value)}
                  placeholder="Örn. 9.2.2.1 Kümelerde birleşim ve kesişim işlemleri işlendi, problem çözüldü."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {mode === 'questions' && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Konu
                </label>
                <input
                  type="text"
                  required
                  value={qTopic}
                  onChange={(e) => setQTopic(e.target.value)}
                  placeholder="Örn. Basit Olayların Olasılığı"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Düzey
                </label>
                <input
                  type="text"
                  value={qGrade}
                  onChange={(e) => setQGrade(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Tür & Adet
                </label>
                <div className="flex gap-2">
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as 'warmup' | 'exit-ticket')}
                    className="flex-1 px-2 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="warmup">Isınma</option>
                    <option value="exit-ticket">Çıkış</option>
                  </select>
                  <input
                    type="number"
                    min={2}
                    max={6}
                    value={qCount}
                    onChange={(e) => setQCount(Number(e.target.value))}
                    className="w-16 px-2 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {mode === 'parent' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Öğrenci Adı
                  </label>
                  <input
                    type="text"
                    value={pStudent}
                    onChange={(e) => setPStudent(e.target.value)}
                    placeholder="Örn. Mert Demir"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Sınıf
                  </label>
                  <input
                    type="text"
                    value={pClass}
                    onChange={(e) => setPClass(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Üslup
                  </label>
                  <select
                    value={pTone}
                    onChange={(e) =>
                      setPTone(e.target.value as 'informative' | 'praise' | 'attention')
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="informative">Bilgilendirici</option>
                    <option value="praise">Tebrik & Motivasyon</option>
                    <option value="attention">Yapıcı Dikkat / İş Birliği</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Öğretmen Gözlem Notları
                </label>
                <textarea
                  rows={3}
                  required
                  value={pNotes}
                  onChange={(e) => setPNotes(e.target.value)}
                  placeholder="Örn. Son iki derstir ödev föyünü getirmiyor, ancak tahta sorularında gayretli..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {mode === 'ask' ? <Send className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Hazırlanıyor...' : 'Oluştur'}
          </button>
        </form>
      </div>

      {resultText && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Oluşturulan İçerik
            </h3>
            <button
              type="button"
              onClick={() => copyResult(resultText)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Kopyala
            </button>
          </div>
          <div className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
            {resultText}
          </div>
        </div>
      )}

      {questionResult && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {questionResult.title}
            </h3>
            <button
              type="button"
              onClick={() =>
                copyResult(
                  questionResult.items
                    .map((it, idx) => `${idx + 1}. ${it.question}\nYanıt: ${it.answer}`)
                    .join('\n\n')
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Tümünü Kopyala
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {questionResult.items.map((item, i) => (
              <div key={i} className="py-3 space-y-1">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  <span className="tabular-nums">{i + 1}.</span> {item.question}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Cevap / Not: {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
