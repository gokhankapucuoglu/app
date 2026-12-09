export type TabId =
  | 'dashboard'
  | 'curriculum'
  | 'notes'
  | 'timetable'
  | 'tasks'
  | 'ai'
  | 'settings';

export type TaskCategory =
  | 'Ders Hazırlığı'
  | 'Sınav / Ölçme'
  | 'İdari İşler'
  | 'Veli / Rehberlik'
  | 'Kişisel';

export type TaskPriority = 'Yüksek' | 'Orta' | 'Düşük';

export type ObservationType = 'plus' | 'minus' | 'star' | 'note' | 'class_note';

export interface ClassRoom {
  id: string;
  name: string;
  grade: string;
  subject: string;
  curriculumGroup: string;
}

export interface CurriculumTopic {
  id: string;
  classId: string;
  week: number;
  code: string;
  title: string;
  outcome: string;
  method: string;
  completed: boolean;
  completedDate?: string;
  classbookEntry?: string;
}

export interface Student {
  id: string;
  classId: string;
  number: string;
  name: string;
  plusCount: number;
  minusCount: number;
  starCount: number;
}

export interface ObservationNote {
  id: string;
  classId: string;
  studentId?: string;
  type: ObservationType;
  text: string;
  createdAt: string;
  pinned?: boolean;
  resolved?: boolean;
}

export interface BellPeriod {
  period: number;
  start: string; // HH:MM
  end: string;   // HH:MM
}

export interface TimetableSlot {
  id: string;
  day: number; // 1 = Pazartesi ... 5 = Cuma
  period: number;
  classId: string;
  className: string;
  subject: string;
  room: string;
}

export interface DutyChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface DutyConfig {
  days: number[]; // 1..5
  location: string;
  hours: string;
  notes: string;
  checklist: DutyChecklistItem[];
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  category: TaskCategory;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  pinned: boolean;
  createdAt: string;
}

export interface AppSettings {
  teacherName: string;
  branch: string;
  schoolName: string;
  theme: 'light' | 'dark';
  totalPeriods: number;
  expectedWeek: number;
}

export interface AppData {
  settings: AppSettings;
  classes: ClassRoom[];
  curriculum: CurriculumTopic[];
  students: Student[];
  observations: ObservationNote[];
  bellSchedule: BellPeriod[];
  timetable: TimetableSlot[];
  duty: DutyConfig;
  tasks: TaskItem[];
}
