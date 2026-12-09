import { useState } from 'react';
import {
  BookCheck,
  CheckCircle2,
  Circle,
  Copy,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AppData, ClassRoom, CurriculumTopic } from '../types';
import { formatOfficialClassbookEntry, getPacingStatus } from '../utils/schoolTime';

interface CurriculumTabProps {
  data: AppData;
  onAddClass: (cls: Omit<ClassRoom, 'id'>) => string;
  onDeleteClass: (classId: string) => void;
  onAddTopics: (topics: Array<Omit<CurriculumTopic, 'id'>>) => void;
  onToggleTopic: (topicId: string) => void;
  onMarkTopicWithEntry: (topicId: string, dateStr: string, entryText: string) => void;
  onDeleteTopic: (topicId: string) => void;
  onNotify: (msg: string) => void;
}

export function CurriculumTab({
  data,
  onAddClass,
  onDeleteClass,
  onAddTopics,
  onToggleTopic,
  onMarkTopicWithEntry,
  onDeleteTopic,
  onNotify,
}: CurriculumTabProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    () => data.classes[0]?.id ?? ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [showClassForm, setShowClassForm] = useState(false);
  const [className, setClassName] = useState('');
  const [classGrade, setClassGrade] = useState('9. Sınıf');
  const [classSubject, setClassSubject] = useState(data.settings.branch || 'Matematik');

  const [showTopicForm, setShowTopicForm] = useState(false);
  const [topicWeek, setTopicWeek] = useState(1);
  const [topicCode, setTopicCode] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [topicOutcome, setTopicOutcome] = useState('');
  const [topicMethod, setTopicMethod] = useState('Anlatım, Soru-Cevap, Örnek Çözümü');
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [confirmDeleteClass, setConfirmDeleteClass] = useState(false);

  const activeClass =
    data.classes.find((c) => c.id === selectedClassId) ?? data.classes[0] ?? null;

  const classTopics = activeClass
    ? data.curriculum
        .filter((t) => t.classId === activeClass.id)
        .sort((a, b) => a.week - b.week)
    : [];

  const filteredTopics = classTopics.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      t.outcome.toLowerCase().includes(q)
    );
  });

  const pacing = getPacingStatus(classTopics, data.settings.expectedWeek);

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    const newId = onAddClass({
      name: className.trim(),
      grade: classGrade.trim() || 'Genel',
      subject: classSubject.trim() || 'Ders',
      curriculumGroup: `${classGrade.trim()}-${classSubject.trim()}`,
    });
    setSelectedClassId(newId);
    setClassName('');
    setShowClassForm(false);
    setConfirmDeleteClass(false);
    onNotify('Yeni sınıf eklendi.');
  };

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !topicTitle.trim() || !topicOutcome.trim()) return;
    onAddTopics([
      {
        classId: activeClass.id,
        week: Number(topicWeek) || 1,
        code: topicCode.trim(),
        title: topicTitle.trim(),
        outcome: topicOutcome.trim(),
        method: topicMethod.trim(),
        completed: false,
      },
    ]);
    setTopicCode('');
    setTopicTitle('');
    setTopicOutcome('');
    setTopicWeek((w) => Math.min(w + 1, 52));
    setShowTopicForm(false);
    onNotify('Kazanım müfredata eklendi.');
  };

  const handleCopyEntry = async (topic: CurriculumTopic) => {
    const text = formatOfficialClassbookEntry(topic);
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Sınıf defteri metni panoya kopyalandı.');
    } catch {
      onNotify('Panoya kopyalama desteklenmiyor.');
    }
  };

  const handleGenerateAiClassbook = async (topic: CurriculumTopic) => {
    if (!activeClass) return;
    setAiLoadingId(topic.id);
    try {
      const res = await fetch('/api/ai/classbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outcome: `${topic.code ? `${topic.code} - ` : ''}${topic.title}: ${topic.outcome}`,
          className: activeClass.name,
          subject: activeClass.subject,
          method: topic.method,
        }),
      });
      const json = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !json.text) {
        onNotify(json.error || 'Sınıf defteri metni üretilemedi.');
        return;
      }
      const today = topic.completedDate || new Date().toISOString().slice(0, 10);
      onMarkTopicWithEntry(topic.id, today, json.text);
      onNotify('Resmi sınıf defteri metni yapay zeka ile oluşturuldu.');
    } catch {
      onNotify('Sunucuya bağlanırken bir hata oluştu.');
    } finally {
      setAiLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Class Selector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Müfredat ve Sınıf Defteri
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Şube seçerek kazanımları işaretleyin ve resmi sınıf defteri metni oluşturun.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowClassForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Yeni Sınıf Ekle
            </button>
          </div>
        </div>

        {showClassForm && (
          <form
            onSubmit={handleCreateClass}
            className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Şube Adı
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Örn. 11-A"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Sınıf Düzeyi
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={classGrade}
                onChange={(e) => setClassGrade(e.target.value)}
                placeholder="Örn. 11. Sınıf"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Ders
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={classSubject}
                onChange={(e) => setClassSubject(e.target.value)}
                placeholder="Örn. Matematik"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2 text-sm font-semibold rounded-lg bg-slate-900 text-white dark:bg-sky-600 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Kaydet
              </button>
              <button
                type="button"
                onClick={() => setShowClassForm(false)}
                className="px-3 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                İptal
              </button>
            </div>
          </form>
        )}

        {data.classes.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {data.classes.map((cls) => {
                const isActive = activeClass?.id === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => {
                      setSelectedClassId(cls.id);
                      setConfirmDeleteClass(false);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {cls.name} · {cls.subject}
                  </button>
                );
              })}
            </div>

            {activeClass && (
              <div className="flex items-center gap-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                  {pacing.status} · %{pacing.percent} ({pacing.completedCount}/{pacing.totalCount})
                </span>
                {!confirmDeleteClass ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteClass(true)}
                    className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    Şubeyi Sil
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteClass(activeClass.id);
                        setConfirmDeleteClass(false);
                        onNotify(`${activeClass.name} şubesi silindi.`);
                      }}
                      className="px-2.5 py-1 rounded bg-rose-600 text-white font-medium cursor-pointer"
                    >
                      Onayla
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteClass(false)}
                      className="text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Vazgeç
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Topic List */}
      {!activeClass ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <BookCheck className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Kazanım eklemek için yukarıdan bir şube oluşturun.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Kazanım kodu veya konu ara..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowTopicForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Kazanım Ekle
            </button>
          </div>

          {showTopicForm && (
            <form
              onSubmit={handleCreateTopic}
              className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Hafta
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={52}
                    required
                    value={topicWeek}
                    onChange={(e) => setTopicWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Kazanım Kodu
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={topicCode}
                    onChange={(e) => setTopicCode(e.target.value)}
                    placeholder="Örn. 9.2.2.1"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Konu Başlığı
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={topicTitle}
                    onChange={(e) => setTopicTitle(e.target.value)}
                    placeholder="Örn. Kümelerde Birleşim ve Kesişim"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Kazanım Açıklaması
                </label>
                <textarea
                  rows={2}
                  required
                  maxLength={600}
                  value={topicOutcome}
                  onChange={(e) => setTopicOutcome(e.target.value)}
                  placeholder="Öğrencinin ulaşması beklenen kazanım ifadesi..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Yöntem ve Teknik
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={topicMethod}
                    onChange={(e) => setTopicMethod(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
                  >
                    Ekle
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTopicForm(false)}
                    className="px-3 py-2 text-sm text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    İptal
                  </button>
                </div>
              </div>
            </form>
          )}

          {filteredTopics.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Bu şube için eşleşen kazanım kaydı bulunamadı.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTopics.map((topic) => (
                <div key={topic.id} className="py-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onToggleTopic(topic.id)}
                      className="flex items-start gap-3 text-left cursor-pointer group"
                    >
                      {topic.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-sky-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="tabular-nums font-medium">{topic.week}. Hafta</span>
                          {topic.code && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{topic.code}</span>
                            </>
                          )}
                          {topic.completedDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums text-emerald-700 dark:text-emerald-400">
                                İşlendi: {topic.completedDate}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {topic.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                          {topic.outcome}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleGenerateAiClassbook(topic)}
                        disabled={aiLoadingId === topic.id}
                        title="Yapay zeka ile sınıf defteri metni üret"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                        {aiLoadingId === topic.id ? 'Üretiliyor...' : 'Defter Üret'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyEntry(topic)}
                        title="Sınıf defteri metnini kopyala"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Kopyala
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteTopic(topic.id);
                          onNotify('Kazanım silindi.');
                        }}
                        aria-label="Kazanımı sil"
                        className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="pl-8 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Sınıf Defteri Metni:{' '}
                    </span>
                    {formatOfficialClassbookEntry(topic)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
