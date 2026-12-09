import { useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Pin,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { AppData, ObservationType, Student } from '../types';
import { formatTimeAgo } from '../utils/schoolTime';

interface NotesTabProps {
  data: AppData;
  onAddStudents: (
    items: Array<Omit<Student, 'id' | 'plusCount' | 'minusCount' | 'starCount'>>
  ) => void;
  onDeleteStudent: (studentId: string) => void;
  onRecordObservation: (
    studentId: string,
    type: Exclude<ObservationType, 'class_note'>,
    text?: string
  ) => void;
  onAddClassNote: (classId: string, text: string, pinned?: boolean) => void;
  onTogglePinned: (obsId: string) => void;
  onToggleResolved: (obsId: string) => void;
  onDeleteObservation: (obsId: string) => void;
  onNotify: (msg: string) => void;
}

export function NotesTab({
  data,
  onAddStudents,
  onDeleteStudent,
  onRecordObservation,
  onAddClassNote,
  onTogglePinned,
  onToggleResolved,
  onDeleteObservation,
  onNotify,
}: NotesTabProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    () => data.classes[0]?.id ?? ''
  );
  const [searchText, setSearchText] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [studentName, setStudentName] = useState('');
  const [classNoteText, setClassNoteText] = useState('');
  const [classNotePinned, setClassNotePinned] = useState(false);

  const [noteStudentId, setNoteStudentId] = useState<string | null>(null);
  const [studentNoteInput, setStudentNoteInput] = useState('');
  const [parentDraft, setParentDraft] = useState<{ studentName: string; text: string } | null>(
    null
  );
  const [draftLoading, setDraftLoading] = useState(false);

  const activeClass =
    data.classes.find((c) => c.id === selectedClassId) ?? data.classes[0] ?? null;

  const classStudents = activeClass
    ? data.students
        .filter((s) => s.classId === activeClass.id)
        .filter((s) => {
          if (!searchText.trim()) return true;
          const q = searchText.toLowerCase();
          return s.name.toLowerCase().includes(q) || s.number.toLowerCase().includes(q);
        })
    : [];

  const classObservations = activeClass
    ? data.observations.filter((o) => o.classId === activeClass.id)
    : [];

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !studentNumber.trim() || !studentName.trim()) return;
    onAddStudents([
      {
        classId: activeClass.id,
        number: studentNumber.trim(),
        name: studentName.trim(),
      },
    ]);
    setStudentNumber('');
    setStudentName('');
    onNotify('Öğrenci listeye eklendi.');
  };

  const handleAddClassNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !classNoteText.trim()) return;
    onAddClassNote(activeClass.id, classNoteText.trim(), classNotePinned);
    setClassNoteText('');
    setClassNotePinned(false);
    onNotify('Sınıf notu kaydedildi.');
  };

  const handleSubmitStudentNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteStudentId || !studentNoteInput.trim()) return;
    onRecordObservation(noteStudentId, 'note', studentNoteInput.trim());
    setStudentNoteInput('');
    setNoteStudentId(null);
    onNotify('Öğrenci gözlem notu kaydedildi.');
  };

  const handleGenerateParentDraft = async (student: Student) => {
    if (!activeClass) return;
    setDraftLoading(true);
    try {
      const studentNotes = data.observations
        .filter((o) => o.studentId === student.id)
        .slice(0, 5)
        .map((o) => `- ${o.text}`)
        .join('\n');
      const summary = `Artı: ${student.plusCount}, Eksi: ${student.minusCount}, Yıldız: ${student.starCount}\n${studentNotes || 'Genel ders içi katılım gözlemi.'}`;

      const res = await fetch('/api/ai/parent-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: student.name,
          className: activeClass.name,
          subject: activeClass.subject,
          notesSummary: summary,
          tone: student.minusCount > student.plusCount ? 'attention' : 'informative',
        }),
      });
      const json = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !json.text) {
        onNotify(json.error || 'Veli mesajı taslağı oluşturulamadı.');
        return;
      }
      setParentDraft({ studentName: student.name, text: json.text });
    } catch {
      onNotify('Veli mesajı servisine erişilemedi.');
    } finally {
      setDraftLoading(false);
    }
  };

  if (!activeClass) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
        Öğrenci ve gözlem kaydı eklemek için önce Müfredat & Sınıf Defteri sekmesinden bir sınıf ekleyin.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Class Switcher */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {data.classes.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedClassId(cls.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                activeClass.id === cls.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {cls.name}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Öğrenci adı veya no ara..."
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
      </div>

      {parentDraft && (
        <div className="bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {parentDraft.studentName} · Veli Bilgilendirme Taslağı
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(parentDraft.text);
                  onNotify('Veli mesajı kopyalandı.');
                }}
                className="px-3 py-1 text-xs font-medium rounded-md bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
              >
                Kopyala
              </button>
              <button
                type="button"
                onClick={() => setParentDraft(null)}
                className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
            {parentDraft.text}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Student List & Quick Actions */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {activeClass.name} Öğrenci Listesi ({classStudents.length})
            </h2>
          </div>

          <form onSubmit={handleAddStudent} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              required
              maxLength={20}
              value={studentNumber}
              onChange={(e) => setStudentNumber(e.target.value)}
              placeholder="No"
              className="sm:col-span-3 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
            <input
              type="text"
              required
              maxLength={100}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Öğrenci Adı Soyadı"
              className="sm:col-span-6 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-sky-600 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Ekle
            </button>
          </form>

          {classStudents.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              Bu sınıfta henüz kayıtlı öğrenci yok.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {classStudents.map((stu) => (
                <div key={stu.id} className="py-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums w-10 shrink-0">
                        {stu.number}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {stu.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          +{stu.plusCount} Artı · -{stu.minusCount} Eksi · ★{stu.starCount} Yıldız
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onRecordObservation(stu.id, 'plus');
                          onNotify(`${stu.name} için + Artı kaydedildi.`);
                        }}
                        title="Artı ver"
                        className="px-2 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onRecordObservation(stu.id, 'minus');
                          onNotify(`${stu.name} için - Eksi kaydedildi.`);
                        }}
                        title="Eksi ver"
                        className="px-2 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-400 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onRecordObservation(stu.id, 'star');
                          onNotify(`${stu.name} için ★ Yıldız kaydedildi.`);
                        }}
                        title="Yıldız ver"
                        className="px-2 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-600 dark:text-amber-400 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setNoteStudentId(noteStudentId === stu.id ? null : stu.id)
                        }
                        className="px-2.5 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Not
                      </button>
                      <button
                        type="button"
                        disabled={draftLoading}
                        onClick={() => handleGenerateParentDraft(stu)}
                        title="Veli mesajı taslağı üret"
                        className="px-2 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sky-600 dark:text-sky-400 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteStudent(stu.id)}
                        aria-label="Öğrenciyi sil"
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {noteStudentId === stu.id && (
                    <form onSubmit={handleSubmitStudentNote} className="flex gap-2 pl-12">
                      <input
                        type="text"
                        required
                        maxLength={1000}
                        value={studentNoteInput}
                        onChange={(e) => setStudentNoteInput(e.target.value)}
                        placeholder={`${stu.name} hakkında gözlem notu...`}
                        className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 text-white cursor-pointer"
                      >
                        Kaydet
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Class Notes & Observation Feed */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Sınıf Notu ve Gözlem Akışı
          </h2>

          <form onSubmit={handleAddClassNote} className="space-y-2.5">
            <textarea
              rows={2}
              required
              maxLength={1000}
              value={classNoteText}
              onChange={(e) => setClassNoteText(e.target.value)}
              placeholder={`${activeClass.name} için hatırlatma veya sınıf notu...`}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={classNotePinned}
                  onChange={(e) => setClassNotePinned(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Ana ekrana sabitle
              </label>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
              >
                Not Ekle
              </button>
            </div>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[460px] overflow-y-auto">
            {classObservations.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                Henüz gözlem veya sınıf notu yok.
              </p>
            ) : (
              classObservations.map((obs) => {
                const stu = obs.studentId
                  ? data.students.find((s) => s.id === obs.studentId)
                  : undefined;
                return (
                  <div key={obs.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {stu ? `${stu.number} · ${stu.name}` : 'Sınıf Notu'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="tabular-nums">{formatTimeAgo(obs.createdAt)}</span>
                        <button
                          type="button"
                          onClick={() => onTogglePinned(obs.id)}
                          aria-label="Sabitle"
                          className={`p-1 cursor-pointer ${
                            obs.pinned ? 'text-sky-600' : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleResolved(obs.id)}
                          aria-label="Çözüldü işaretle"
                          className={`p-1 cursor-pointer ${
                            obs.resolved
                              ? 'text-emerald-600'
                              : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteObservation(obs.id)}
                          aria-label="Notu sil"
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p
                      className={`text-sm ${
                        obs.resolved
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {obs.text}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
