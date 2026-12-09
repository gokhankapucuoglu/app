import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Pin,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { AppData, TabId } from '../types';
import {
  formatCountdown,
  formatTurkishDate,
  getPacingStatus,
  getSchoolClockStatus,
  WEEKDAY_NAMES,
} from '../utils/schoolTime';

interface DashboardTabProps {
  data: AppData;
  isCloud: boolean;
  sampleSeeded: boolean;
  onNavigate: (tab: TabId) => void;
  onToggleTask: (taskId: string) => void;
  onToggleDutyItem: (itemId: string) => void;
  onSeedStarter: () => Promise<{ ok: boolean; message: string }>;
  onNotify: (msg: string) => void;
}

export function DashboardTab({
  data,
  isCloud,
  sampleSeeded,
  onNavigate,
  onToggleTask,
  onToggleDutyItem,
  onSeedStarter,
  onNotify,
}: DashboardTabProps) {
  const [now, setNow] = useState(() => new Date());
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const clock = getSchoolClockStatus(now, data.bellSchedule, data.timetable);
  const jsDay = now.getDay();
  const todayWeekday = jsDay >= 1 && jsDay <= 5 ? jsDay : null;
  const todaySlots = todayWeekday
    ? data.timetable
        .filter((s) => s.day === todayWeekday)
        .sort((a, b) => a.period - b.period)
    : [];

  const totalTopics = data.curriculum.length;
  const completedTopics = data.curriculum.filter((t) => t.completed).length;
  const openTasks = data.tasks.filter((t) => !t.completed);
  const pinnedTasks = openTasks.filter((t) => t.pinned).slice(0, 4);
  const pinnedNotes = data.observations.filter((o) => o.pinned && !o.resolved).slice(0, 4);
  const isDutyToday = todayWeekday !== null && data.duty.days.includes(todayWeekday);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await onSeedStarter();
      onNotify(res.message);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Empty Starter Banner for New Accounts */}
      {data.classes.length === 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Çalışma alanınız hazır, ilk sınıfınızı ekleyerek başlayın
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isCloud && !sampleSeeded
                ? 'Hızlı başlangıç için örnek sınıflar ve kazanımlar yükleyebilir veya kendi sınıflarınızı oluşturabilirsiniz.'
                : 'Müfredat & Sınıf Defteri sekmesinden ilk sınıfınızı ve haftalık kazanımlarınızı ekleyebilirsiniz.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isCloud && !sampleSeeded && (
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                {seeding ? 'Yükleniyor...' : 'Örnek Başlangıç Verisi Yükle'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('curriculum')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Sınıf Ekle
            </button>
          </div>
        </div>
      )}

      {/* Live School Clock + Today Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatTurkishDate(now)}
              </p>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {clock.label}
              </h2>
            </div>
            <Clock className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
          </div>

          <div className="py-2">
            <p className="font-mono text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {clock.remainingSeconds > 0
                ? formatCountdown(clock.remainingSeconds)
                : now.toLocaleTimeString('tr-TR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{clock.detail}</p>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {isDutyToday
                ? `Bugün nöbet gününüz · ${data.duty.location || 'Nöbet Yeri'}`
                : data.duty.days.length > 0
                  ? `Nöbet: ${data.duty.days.map((d) => WEEKDAY_NAMES[d]).join(', ')}`
                  : 'Nöbet günü tanımlanmadı'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="text-sky-600 dark:text-sky-400 hover:underline font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Program
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Today's Lessons Table */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Bugünkü Ders Akışı
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {todayWeekday ? `${WEEKDAY_NAMES[todayWeekday]} ders programı` : 'Hafta sonu'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              Tam Programı Gör
            </button>
          </div>

          {todaySlots.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CalendarClock className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {todayWeekday
                  ? 'Bugün için tanımlı ders saati bulunmuyor.'
                  : 'Hafta sonu ders programı bulunmuyor.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
              {todaySlots.map((slot) => {
                const bell = data.bellSchedule.find((b) => b.period === slot.period);
                const isCurrent = clock.currentPeriod?.period === slot.period;
                return (
                  <div
                    key={slot.id}
                    className={`py-2.5 flex items-center justify-between gap-4 text-sm ${
                      isCurrent ? 'text-sky-700 dark:text-sky-300 font-medium' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums w-24 shrink-0">
                        {slot.period}. Ders {bell ? `(${bell.start})` : ''}
                      </span>
                      <span className="truncate text-slate-900 dark:text-slate-100">
                        {slot.className} · {slot.subject}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                      {slot.room || 'Derslik'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Aktif Sınıf</p>
          <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {data.classes.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {data.students.length} kayıtlı öğrenci
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Müfredat İlerlemesi</p>
          <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {completedTopics}/{totalTopics}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {totalTopics > 0 ? `%${Math.round((completedTopics / totalTopics) * 100)} tamamlandı` : 'Kazanım eklenmedi'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Açık Görevler</p>
          <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {openTasks.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {openTasks.filter((t) => t.priority === 'Yüksek').length} yüksek öncelikli
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Gözlem & Sınıf Notu</p>
          <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {data.observations.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {pinnedNotes.length} sabitlenmiş not
          </p>
        </div>
      </div>

      {/* Curriculum Pacing + Pinned Tasks & Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Curriculum Pacing by Class */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Şube Bazlı Müfredat Durumu
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Hedef hafta: {data.settings.expectedWeek}. hafta
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('curriculum')}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Sınıf Defteri
            </button>
          </div>

          {data.classes.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Henüz sınıf oluşturulmadı.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.classes.map((cls) => {
                const topics = data.curriculum
                  .filter((t) => t.classId === cls.id)
                  .sort((a, b) => a.week - b.week);
                const pacing = getPacingStatus(topics, data.settings.expectedWeek);
                const statusColor =
                  pacing.status === 'İleride'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : pacing.status === 'Geride'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-sky-700 dark:text-sky-400';

                return (
                  <div key={cls.id} className="py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                        <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>
                          {cls.name} · {cls.subject}
                        </span>
                      </div>
                      <span className={`text-xs font-medium ${statusColor} whitespace-nowrap`}>
                        {pacing.status} ({pacing.completedCount}/{pacing.totalCount})
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {pacing.nextTopic
                        ? `Sıradaki (${pacing.nextTopic.week}. hafta): ${pacing.nextTopic.title}`
                        : 'Tüm kayıtlı kazanımlar tamamlandı.'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Pinned Tasks & Duty Checklist */}
        <div className="lg:col-span-6 space-y-6">
          {/* Pinned Tasks */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Öncelikli Görevler
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Tüm Görevler
              </button>
            </div>

            {pinnedTasks.length === 0 && openTasks.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                Açık göreviniz bulunmuyor.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(pinnedTasks.length > 0 ? pinnedTasks : openTasks.slice(0, 4)).map((task) => (
                  <div key={task.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex items-center gap-3 text-left min-w-0 cursor-pointer group"
                    >
                      <CheckCircle2 className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {task.category} · {task.priority} ·{' '}
                          <span className="tabular-nums">{task.dueDate}</span>
                        </p>
                      </div>
                    </button>
                    {task.pinned && <Pin className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Duty Checklist or Pinned Notes */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Nöbet Kontrol Listesi
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {data.duty.checklist.filter((i) => i.done).length}/{data.duty.checklist.length}
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.duty.checklist.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleDutyItem(item.id)}
                  className="w-full py-2.5 flex items-center gap-3 text-left cursor-pointer"
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      item.done
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {item.done && <CheckCircle2 className="w-3 h-3" />}
                  </span>
                  <span
                    className={`text-sm ${
                      item.done
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
