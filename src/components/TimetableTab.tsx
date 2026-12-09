import { useState } from 'react';
import { CheckCircle2, Clock, Plus, Trash2 } from 'lucide-react';
import type { AppData, BellPeriod, DutyConfig, TimetableSlot } from '../types';
import { WEEKDAY_NAMES } from '../utils/schoolTime';

interface TimetableTabProps {
  data: AppData;
  onUpsertSlot: (slot: Omit<TimetableSlot, 'id'>) => void;
  onDeleteSlot: (day: number, period: number) => void;
  onUpdateBells: (bells: BellPeriod[]) => void;
  onUpdateDuty: (patch: Partial<DutyConfig>) => void;
  onToggleDutyItem: (itemId: string) => void;
  onAddDutyItem: (text: string) => void;
  onRemoveDutyItem: (itemId: string) => void;
  onNotify: (msg: string) => void;
}

export function TimetableTab({
  data,
  onUpsertSlot,
  onDeleteSlot,
  onUpdateBells,
  onUpdateDuty,
  onToggleDutyItem,
  onAddDutyItem,
  onRemoveDutyItem,
  onNotify,
}: TimetableTabProps) {
  const [editingCell, setEditingCell] = useState<{ day: number; period: number } | null>(null);
  const [slotClassId, setSlotClassId] = useState<string>(data.classes[0]?.id ?? '');
  const [slotSubject, setSlotSubject] = useState<string>(data.settings.branch || 'Matematik');
  const [slotRoom, setSlotRoom] = useState<string>('');
  const [newDutyItem, setNewDutyItem] = useState('');
  const [showBellEditor, setShowBellEditor] = useState(false);

  const periods = Array.from({ length: data.settings.totalPeriods }, (_, i) => i + 1);
  const days = [1, 2, 3, 4, 5];

  const openEditor = (day: number, period: number) => {
    const existing = data.timetable.find((t) => t.day === day && t.period === period);
    setEditingCell({ day, period });
    setSlotClassId(existing?.classId ?? data.classes[0]?.id ?? '');
    setSlotSubject(existing?.subject ?? data.classes[0]?.subject ?? data.settings.branch);
    setSlotRoom(existing?.room ?? '');
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCell) return;
    const cls = data.classes.find((c) => c.id === slotClassId);
    if (!cls) {
      onNotify('Önce bir sınıf oluşturmalısınız.');
      return;
    }
    onUpsertSlot({
      day: editingCell.day,
      period: editingCell.period,
      classId: cls.id,
      className: cls.name,
      subject: slotSubject.trim() || cls.subject,
      room: slotRoom.trim(),
    });
    setEditingCell(null);
    onNotify('Ders programı güncellendi.');
  };

  const handleBellChange = (period: number, field: 'start' | 'end', value: string) => {
    const existing = data.bellSchedule.find((b) => b.period === period);
    const updated = existing
      ? data.bellSchedule.map((b) => (b.period === period ? { ...b, [field]: value } : b))
      : [...data.bellSchedule, { period, start: '08:30', end: '09:10', [field]: value }];
    onUpdateBells(updated);
  };

  const toggleDutyDay = (day: number) => {
    const exists = data.duty.days.includes(day);
    const nextDays = exists
      ? data.duty.days.filter((d) => d !== day)
      : [...data.duty.days, day].sort((a, b) => a - b);
    onUpdateDuty({ days: nextDays });
  };

  return (
    <div className="space-y-6">
      {/* Weekly Timetable Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Haftalık Ders Programı
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ders eklemek veya düzenlemek için ilgili saat hücresine tıklayın.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBellEditor((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" />
            {showBellEditor ? 'Zil Saatlerini Gizle' : 'Zil Saatlerini Düzenle'}
          </button>
        </div>

        {showBellEditor && (
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {periods.map((p) => {
              const bell = data.bellSchedule.find((b) => b.period === p) ?? {
                period: p,
                start: '08:30',
                end: '09:10',
              };
              return (
                <div key={p} className="flex items-center gap-2 text-xs">
                  <span className="font-mono w-14 text-slate-500 tabular-nums">{p}. Ders</span>
                  <input
                    type="time"
                    value={bell.start}
                    onChange={(e) => handleBellChange(p, 'start', e.target.value)}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                  <span>-</span>
                  <input
                    type="time"
                    value={bell.end}
                    onChange={(e) => handleBellChange(p, 'end', e.target.value)}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              );
            })}
          </div>
        )}

        {editingCell && (
          <form
            onSubmit={handleSaveSlot}
            className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-sky-300 dark:border-sky-800 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {WEEKDAY_NAMES[editingCell.day]} · {editingCell.period}. Ders (Sınıf)
              </label>
              <select
                value={slotClassId}
                onChange={(e) => setSlotClassId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {data.classes.length === 0 && <option value="">Önce sınıf ekleyin</option>}
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.subject})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Ders Adı
              </label>
              <input
                type="text"
                maxLength={80}
                value={slotSubject}
                onChange={(e) => setSlotSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Derslik / Oda
              </label>
              <input
                type="text"
                maxLength={40}
                value={slotRoom}
                onChange={(e) => setSlotRoom(e.target.value)}
                placeholder="Örn. D-104"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
              >
                Kaydet
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteSlot(editingCell.day, editingCell.period);
                  setEditingCell(null);
                  onNotify('Ders hücresi temizlendi.');
                }}
                className="px-2.5 py-2 text-xs text-rose-600 hover:underline cursor-pointer"
              >
                Boşalt
              </button>
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                className="px-2 py-2 text-xs text-slate-500 cursor-pointer"
              >
                İptal
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3 font-medium w-28">Saat</th>
                {days.map((d) => (
                  <th key={d} className="py-2.5 px-3 font-medium">
                    {WEEKDAY_NAMES[d]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {periods.map((period) => {
                const bell = data.bellSchedule.find((b) => b.period === period);
                return (
                  <tr key={period}>
                    <td className="py-2.5 px-3 align-top">
                      <p className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                        {period}. Ders
                      </p>
                      {bell && (
                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {bell.start}–{bell.end}
                        </p>
                      )}
                    </td>
                    {days.map((day) => {
                      const slot = data.timetable.find(
                        (t) => t.day === day && t.period === period
                      );
                      return (
                        <td key={day} className="p-1.5 align-top">
                          <button
                            type="button"
                            onClick={() => openEditor(day, period)}
                            className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer min-h-[54px] ${
                              slot
                                ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-sky-400'
                                : 'border-dashed border-slate-200 dark:border-slate-800 hover:border-slate-400 text-slate-400'
                            }`}
                          >
                            {slot ? (
                              <>
                                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                  {slot.className} · {slot.subject}
                                </p>
                                {slot.room && (
                                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {slot.room}
                                  </p>
                                )}
                              </>
                            ) : (
                              <span className="text-xs">Boş</span>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Duty Schedule & Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Nöbet Bilgileri
          </h2>
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Nöbet Günleri
            </p>
            <div className="flex flex-wrap gap-2">
              {days.map((d) => {
                const active = data.duty.days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDutyDay(d)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {WEEKDAY_NAMES[d]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Nöbet Yeri
              </label>
              <input
                type="text"
                maxLength={120}
                value={data.duty.location}
                onChange={(e) => onUpdateDuty({ location: e.target.value })}
                placeholder="Örn. 2. Kat Koridor"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Nöbet Saatleri
              </label>
              <input
                type="text"
                maxLength={40}
                value={data.duty.hours}
                onChange={(e) => onUpdateDuty({ hours: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Nöbet Notları
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={data.duty.notes}
              onChange={(e) => onUpdateDuty({ notes: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Nöbet Kontrol Listesi
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newDutyItem.trim()) return;
              onAddDutyItem(newDutyItem.trim());
              setNewDutyItem('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              maxLength={200}
              value={newDutyItem}
              onChange={(e) => setNewDutyItem(e.target.value)}
              placeholder="Yeni nöbet maddesi ekle..."
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ekle
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.duty.checklist.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onToggleDutyItem(item.id)}
                  className="flex items-center gap-3 text-left cursor-pointer"
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      item.done ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                  <span
                    className={`text-sm ${
                      item.done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {item.text}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveDutyItem(item.id)}
                  aria-label="Maddeyi sil"
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
