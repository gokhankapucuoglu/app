import type { BellPeriod, CurriculumTopic, TimetableSlot } from '../types';

export const TURKISH_DAYS = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

export const WEEKDAY_NAMES: Record<number, string> = {
  1: 'Pazartesi',
  2: 'Salı',
  3: 'Çarşamba',
  4: 'Perşembe',
  5: 'Cuma',
};

export function parseTimeToSeconds(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 3600 + m * 60;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatTurkishDate(date: Date): string {
  const months = [
    'Ocak',
    'Şubat',
    'Mart',
    'Nisan',
    'Mayıs',
    'Haziran',
    'Temmuz',
    'Ağustos',
    'Eylül',
    'Ekim',
    'Kasım',
    'Aralık',
  ];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const weekday = TURKISH_DAYS[date.getDay()];
  return `${day} ${month} ${year}, ${weekday}`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
}

export function formatTimeAgo(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export interface SchoolClockStatus {
  mode: 'in-lesson' | 'break' | 'before-school' | 'after-school' | 'weekend';
  currentPeriod?: BellPeriod;
  nextPeriod?: BellPeriod;
  currentSlot?: TimetableSlot;
  nextSlot?: TimetableSlot;
  remainingSeconds: number;
  label: string;
  detail: string;
}

export function getSchoolClockStatus(
  now: Date,
  bellSchedule: BellPeriod[],
  timetable: TimetableSlot[]
): SchoolClockStatus {
  const jsDay = now.getDay(); // 0=Sun, 1=Mon..5=Fri, 6=Sat
  const sortedBells = [...bellSchedule].sort((a, b) => a.period - b.period);

  if (jsDay === 0 || jsDay === 6) {
    return {
      mode: 'weekend',
      remainingSeconds: 0,
      label: 'Hafta Sonu',
      detail: 'Bugün ders programı bulunmuyor.',
    };
  }

  const todaySlots = timetable.filter((s) => s.day === jsDay);
  const nowSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  if (sortedBells.length === 0) {
    return {
      mode: 'after-school',
      remainingSeconds: 0,
      label: 'Zil Programı Tanımsız',
      detail: 'Ders Programı sekmesinden zil saatlerini ekleyebilirsiniz.',
    };
  }

  for (let i = 0; i < sortedBells.length; i++) {
    const bell = sortedBells[i];
    const startSec = parseTimeToSeconds(bell.start);
    const endSec = parseTimeToSeconds(bell.end);

    if (nowSeconds < startSec) {
      const nextSlot = todaySlots.find((s) => s.period === bell.period);
      if (i === 0) {
        return {
          mode: 'before-school',
          nextPeriod: bell,
          nextSlot,
          remainingSeconds: startSec - nowSeconds,
          label: 'İlk Derse Kalan Süre',
          detail: nextSlot
            ? `${bell.period}. Ders (${bell.start}) · ${nextSlot.className} ${nextSlot.subject}`
            : `${bell.period}. Ders (${bell.start})`,
        };
      }
      return {
        mode: 'break',
        nextPeriod: bell,
        nextSlot,
        remainingSeconds: startSec - nowSeconds,
        label: 'Teneffüs',
        detail: nextSlot
          ? `Sonraki: ${bell.period}. Ders · ${nextSlot.className} (${nextSlot.room || 'Sınıf'})`
          : `Sonraki: ${bell.period}. Ders (${bell.start})`,
      };
    }

    if (nowSeconds >= startSec && nowSeconds < endSec) {
      const currentSlot = todaySlots.find((s) => s.period === bell.period);
      const nextBell = sortedBells[i + 1];
      const nextSlot = nextBell ? todaySlots.find((s) => s.period === nextBell.period) : undefined;
      return {
        mode: 'in-lesson',
        currentPeriod: bell,
        nextPeriod: nextBell,
        currentSlot,
        nextSlot,
        remainingSeconds: endSec - nowSeconds,
        label: `${bell.period}. Ders Devam Ediyor`,
        detail: currentSlot
          ? `${currentSlot.className} · ${currentSlot.subject}${currentSlot.room ? ` (${currentSlot.room})` : ''}`
          : 'Bu saatte kayıtlı dersiniz yok (Boş Ders)',
      };
    }
  }

  return {
    mode: 'after-school',
    remainingSeconds: 0,
    label: 'Günlük Dersler Tamamlandı',
    detail: 'İyi dinlenmeler, yarının derslerini ve sınıf defterlerini kontrol edebilirsiniz.',
  };
}

export function formatOfficialClassbookEntry(topic: CurriculumTopic): string {
  if (topic.classbookEntry && topic.classbookEntry.trim()) {
    return topic.classbookEntry.trim();
  }
  const codePrefix = topic.code ? `${topic.code} — ` : '';
  const methodText = topic.method?.trim() || 'Anlatım, Soru-Cevap, Örnek Çözümü';
  return `Kazanım: ${codePrefix}${topic.outcome} | İşlenen Konu: ${topic.title} | Yöntem/Teknik: ${methodText}.`;
}

export function getPacingStatus(
  topics: CurriculumTopic[],
  expectedWeek: number
): {
  completedCount: number;
  totalCount: number;
  percent: number;
  status: 'İleride' | 'Tam Zamanında' | 'Geride';
  nextTopic?: CurriculumTopic;
} {
  const totalCount = topics.length;
  const completedCount = topics.filter((t) => t.completed).length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const nextTopic = topics.find((t) => !t.completed);

  let status: 'İleride' | 'Tam Zamanında' | 'Geride' = 'Tam Zamanında';
  if (totalCount > 0) {
    if (completedCount >= expectedWeek) {
      status = completedCount > expectedWeek ? 'İleride' : 'Tam Zamanında';
    } else if (completedCount === expectedWeek - 1) {
      status = 'Tam Zamanında';
    } else {
      status = 'Geride';
    }
  }

  return { completedCount, totalCount, percent, status, nextTopic };
}
