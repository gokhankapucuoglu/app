import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { createEmptyAppData, createSampleAppData, DEFAULT_BELL_SCHEDULE } from '../data/sampleData';
import type {
  AppData,
  AppSettings,
  BellPeriod,
  ClassRoom,
  CurriculumTopic,
  DutyConfig,
  ObservationNote,
  ObservationType,
  Student,
  TaskItem,
  TimetableSlot,
} from '../types';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';

const STORAGE_KEY = 'akilli_ogretmen_asistani_v1';

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val) {
    return val;
  }
  return new Date().toISOString();
}

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const trimmed = (val ?? fallback).trim();
  return trimmed.slice(0, max);
}

function loadDemoData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSampleAppData('light');
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const fallback = createEmptyAppData(parsed.settings?.theme === 'dark' ? 'dark' : 'light');
    return {
      settings: { ...fallback.settings, ...(parsed.settings || {}) },
      classes: Array.isArray(parsed.classes) ? parsed.classes : [],
      curriculum: Array.isArray(parsed.curriculum) ? parsed.curriculum : [],
      students: Array.isArray(parsed.students) ? parsed.students : [],
      observations: Array.isArray(parsed.observations) ? parsed.observations : [],
      bellSchedule:
        Array.isArray(parsed.bellSchedule) && parsed.bellSchedule.length > 0
          ? parsed.bellSchedule
          : fallback.bellSchedule,
      timetable: Array.isArray(parsed.timetable) ? parsed.timetable : [],
      duty: parsed.duty ? { ...fallback.duty, ...parsed.duty } : fallback.duty,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    };
  } catch {
    return createSampleAppData('light');
  }
}

export interface AccountInfo {
  email: string;
  photoURL: string;
  lastLoginAt: string;
  sampleSeeded: boolean;
}

export function useAppData(user: User | null, authReady: boolean, demoMode: boolean) {
  const [data, setData] = useState<AppData>(() =>
    demoMode ? loadDemoData() : createEmptyAppData('light')
  );
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [accountInfo, setAccountInfo] = useState<AccountInfo>({
    email: '',
    photoURL: '',
    lastLoginAt: '',
    sampleSeeded: false,
  });

  const isCloud = Boolean(user && !demoMode);
  const userId = user?.uid ?? '';

  // Load cloud data once when authenticated
  const fetchCloudData = useCallback(async (uidValue: string, authUser: User) => {
    setLoadingData(true);
    try {
      const userRef = doc(db, 'users', uidValue);
      const privRef = doc(db, 'users', uidValue, 'private', 'account');
      const configRef = doc(db, 'users', uidValue, 'workspaceConfig', 'default');

      const [
        userSnap,
        privSnap,
        configSnap,
        classesSnap,
        curriculumSnap,
        studentsSnap,
        observationsSnap,
        timetableSnap,
        tasksSnap,
      ] = await Promise.all([
        getDoc(userRef).catch((e) => handleFirestoreError(e, OperationType.GET, `users/${uidValue}`)),
        getDoc(privRef).catch((e) =>
          handleFirestoreError(e, OperationType.GET, `users/${uidValue}/private/account`)
        ),
        getDoc(configRef).catch((e) =>
          handleFirestoreError(e, OperationType.GET, `users/${uidValue}/workspaceConfig/default`)
        ),
        getDocs(
          query(
            collection(db, 'users', uidValue, 'classes'),
            where('ownerId', '==', uidValue),
            limit(50)
          )
        ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uidValue}/classes`)),
        getDocs(
          query(
            collection(db, 'users', uidValue, 'curriculum'),
            where('ownerId', '==', uidValue),
            limit(200)
          )
        ).catch((e) =>
          handleFirestoreError(e, OperationType.LIST, `users/${uidValue}/curriculum`)
        ),
        getDocs(
          query(
            collection(db, 'users', uidValue, 'students'),
            where('ownerId', '==', uidValue),
            limit(200)
          )
        ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uidValue}/students`)),
        getDocs(
          query(
            collection(db, 'users', uidValue, 'observations'),
            where('ownerId', '==', uidValue),
            limit(200)
          )
        ).catch((e) =>
          handleFirestoreError(e, OperationType.LIST, `users/${uidValue}/observations`)
        ),
        getDocs(
          query(
            collection(db, 'users', uidValue, 'timetable'),
            where('ownerId', '==', uidValue),
            limit(100)
          )
        ).catch((e) =>
          handleFirestoreError(e, OperationType.LIST, `users/${uidValue}/timetable`)
        ),
        getDocs(
          query(
            collection(db, 'users', uidValue, 'tasks'),
            where('ownerId', '==', uidValue),
            limit(150)
          )
        ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uidValue}/tasks`)),
      ]);

      const uData = userSnap.data() as Record<string, unknown> | undefined;
      const pData = privSnap.data() as Record<string, unknown> | undefined;
      const cData = configSnap.data() as Record<string, unknown> | undefined;
      const fallback = createEmptyAppData(uData?.theme === 'dark' ? 'dark' : 'light');

      const settings: AppSettings = {
        teacherName:
          typeof uData?.teacherName === 'string'
            ? uData.teacherName
            : authUser.displayName || fallback.settings.teacherName,
        branch: typeof uData?.branch === 'string' ? uData.branch : fallback.settings.branch,
        schoolName:
          typeof uData?.schoolName === 'string' ? uData.schoolName : fallback.settings.schoolName,
        theme: uData?.theme === 'dark' ? 'dark' : 'light',
        totalPeriods:
          typeof uData?.totalPeriods === 'number' ? uData.totalPeriods : fallback.settings.totalPeriods,
        expectedWeek:
          typeof uData?.expectedWeek === 'number' ? uData.expectedWeek : fallback.settings.expectedWeek,
      };

      setAccountInfo({
        email: typeof pData?.email === 'string' ? pData.email : authUser.email || '',
        photoURL: typeof pData?.photoURL === 'string' ? pData.photoURL : authUser.photoURL || '',
        lastLoginAt: pData?.lastLoginAt ? toIsoString(pData.lastLoginAt) : '',
        sampleSeeded: Boolean(uData?.sampleSeeded),
      });

      const classes: ClassRoom[] = classesSnap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          name: String(v.name ?? ''),
          grade: String(v.grade ?? ''),
          subject: String(v.subject ?? ''),
          curriculumGroup: String(v.curriculumGroup ?? ''),
        };
      });

      const curriculum: CurriculumTopic[] = curriculumSnap.docs
        .map((d) => {
          const v = d.data();
          return {
            id: d.id,
            classId: String(v.classId ?? ''),
            week: Number(v.week ?? 1),
            code: String(v.code ?? ''),
            title: String(v.title ?? ''),
            outcome: String(v.outcome ?? ''),
            method: String(v.method ?? ''),
            completed: Boolean(v.completed),
            completedDate: typeof v.completedDate === 'string' ? v.completedDate : undefined,
            classbookEntry: typeof v.classbookEntry === 'string' ? v.classbookEntry : undefined,
          };
        })
        .sort((a, b) => a.week - b.week);

      const students: Student[] = studentsSnap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          classId: String(v.classId ?? ''),
          number: String(v.number ?? ''),
          name: String(v.name ?? ''),
          plusCount: Number(v.plusCount ?? 0),
          minusCount: Number(v.minusCount ?? 0),
          starCount: Number(v.starCount ?? 0),
        };
      });

      const observations: ObservationNote[] = observationsSnap.docs
        .map((d) => {
          const v = d.data();
          return {
            id: d.id,
            classId: String(v.classId ?? ''),
            studentId: typeof v.studentId === 'string' ? v.studentId : undefined,
            type: v.type as ObservationType,
            text: String(v.text ?? ''),
            createdAt: toIsoString(v.createdAt),
            pinned: Boolean(v.pinned),
            resolved: Boolean(v.resolved),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const timetable: TimetableSlot[] = timetableSnap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          day: Number(v.day ?? 1),
          period: Number(v.period ?? 1),
          classId: String(v.classId ?? ''),
          className: String(v.className ?? ''),
          subject: String(v.subject ?? ''),
          room: String(v.room ?? ''),
        };
      });

      const tasks: TaskItem[] = tasksSnap.docs
        .map((d) => {
          const v = d.data();
          return {
            id: d.id,
            title: String(v.title ?? ''),
            description: typeof v.description === 'string' ? v.description : undefined,
            category: v.category as TaskItem['category'],
            priority: v.priority as TaskItem['priority'],
            dueDate: String(v.dueDate ?? ''),
            completed: Boolean(v.completed),
            pinned: Boolean(v.pinned),
            createdAt: toIsoString(v.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const bellSchedule: BellPeriod[] =
        Array.isArray(cData?.bellSchedule) && cData.bellSchedule.length > 0
          ? (cData.bellSchedule as BellPeriod[])
          : DEFAULT_BELL_SCHEDULE;

      const duty: DutyConfig =
        cData?.duty && typeof cData.duty === 'object'
          ? { ...fallback.duty, ...(cData.duty as DutyConfig) }
          : fallback.duty;

      setData({
        settings,
        classes,
        curriculum,
        students,
        observations,
        bellSchedule,
        timetable,
        duty,
        tasks,
      });
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (isCloud && user) {
      void fetchCloudData(user.uid, user);
    } else if (demoMode) {
      setData(loadDemoData());
      setAccountInfo({
        email: 'demo@ogretmenasistani.local',
        photoURL: '',
        lastLoginAt: new Date().toISOString(),
        sampleSeeded: true,
      });
    }
  }, [authReady, isCloud, user, demoMode, fetchCloudData]);

  // Persist demo mode locally
  useEffect(() => {
    if (!demoMode) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [data, demoMode]);

  // Apply theme
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data.settings.theme]);

  const persistWorkspaceConfig = async (bellSchedule: BellPeriod[], duty: DutyConfig) => {
    if (!isCloud) return;
    const path = `users/${userId}/workspaceConfig/default`;
    const sanitizedBells = bellSchedule.slice(0, 16).map((b) => ({
      period: Number(b.period),
      start: clampStr(b.start, 10, '08:30'),
      end: clampStr(b.end, 10, '09:10'),
    }));
    const sanitizedDuty = {
      days: (duty.days || []).slice(0, 7).map(Number),
      location: clampStr(duty.location, 120),
      hours: clampStr(duty.hours, 40, '08:15 - 15:40'),
      notes: clampStr(duty.notes, 500),
      checklist: (duty.checklist || []).slice(0, 30).map((item) => ({
        id: clampStr(item.id, 128, uid('dc')),
        text: clampStr(item.text, 200),
        done: Boolean(item.done),
      })),
    };
    try {
      await updateDoc(doc(db, 'users', userId, 'workspaceConfig', 'default'), {
        bellSchedule: sanitizedBells,
        duty: sanitizedDuty,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => {
      const nextSettings: AppSettings = {
        ...prev.settings,
        ...patch,
        teacherName: clampStr(patch.teacherName ?? prev.settings.teacherName, 100, 'Öğretmen'),
        branch: clampStr(patch.branch ?? prev.settings.branch, 80, 'Branş'),
        schoolName: clampStr(patch.schoolName ?? prev.settings.schoolName, 120, 'Okul'),
        totalPeriods: Math.min(Math.max(Number(patch.totalPeriods ?? prev.settings.totalPeriods), 1), 16),
        expectedWeek: Math.min(Math.max(Number(patch.expectedWeek ?? prev.settings.expectedWeek), 1), 52),
      };
      if (isCloud) {
        void updateDoc(doc(db, 'users', userId), {
          teacherName: nextSettings.teacherName,
          branch: nextSettings.branch,
          schoolName: nextSettings.schoolName,
          theme: nextSettings.theme,
          totalPeriods: nextSettings.totalPeriods,
          expectedWeek: nextSettings.expectedWeek,
          updatedAt: serverTimestamp(),
        }).catch((e) => handleFirestoreError(e, OperationType.UPDATE, `users/${userId}`));
      }
      return { ...prev, settings: nextSettings };
    });
  };

  const toggleTheme = () => {
    const nextTheme = data.settings.theme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: nextTheme });
  };

  // Classes
  const addClass = (cls: Omit<ClassRoom, 'id'>) => {
    const id = uid('cls');
    const clean: ClassRoom = {
      id,
      name: clampStr(cls.name, 40, 'Sınıf'),
      grade: clampStr(cls.grade, 40, 'Genel'),
      subject: clampStr(cls.subject, 80, 'Ders'),
      curriculumGroup: clampStr(cls.curriculumGroup || cls.subject, 80, 'Genel'),
    };
    setData((prev) => ({
      ...prev,
      classes: [...prev.classes, clean],
    }));
    if (isCloud) {
      void setDoc(doc(db, 'users', userId, 'classes', id), {
        ownerId: userId,
        name: clean.name,
        grade: clean.grade,
        subject: clean.subject,
        curriculumGroup: clean.curriculumGroup,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((e) =>
        handleFirestoreError(e, OperationType.CREATE, `users/${userId}/classes/${id}`)
      );
    }
    return id;
  };

  const deleteClass = (classId: string) => {
    const relatedCurriculum = data.curriculum.filter((t) => t.classId === classId);
    const relatedStudents = data.students.filter((s) => s.classId === classId);
    const relatedObs = data.observations.filter((o) => o.classId === classId);
    const relatedSlots = data.timetable.filter((tt) => tt.classId === classId);

    setData((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== classId),
      curriculum: prev.curriculum.filter((t) => t.classId !== classId),
      students: prev.students.filter((s) => s.classId !== classId),
      observations: prev.observations.filter((o) => o.classId !== classId),
      timetable: prev.timetable.filter((tt) => tt.classId !== classId),
    }));

    if (isCloud) {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', userId, 'classes', classId));
      relatedCurriculum.forEach((t) =>
        batch.delete(doc(db, 'users', userId, 'curriculum', t.id))
      );
      relatedStudents.forEach((s) =>
        batch.delete(doc(db, 'users', userId, 'students', s.id))
      );
      relatedObs.forEach((o) =>
        batch.delete(doc(db, 'users', userId, 'observations', o.id))
      );
      relatedSlots.forEach((tt) =>
        batch.delete(doc(db, 'users', userId, 'timetable', tt.id))
      );
      void batch
        .commit()
        .catch((e) =>
          handleFirestoreError(e, OperationType.DELETE, `users/${userId}/classes/${classId}`)
        );
    }
  };

  // Curriculum
  const toggleTopicCompleted = (topicId: string, customDate?: string, customEntry?: string) => {
    const dateStr = clampStr(customDate || new Date().toISOString().slice(0, 10), 20);
    const target = data.curriculum.find((t) => t.id === topicId);
    if (!target) return;
    const nextCompleted = !target.completed;
    const nextEntry = customEntry !== undefined ? clampStr(customEntry, 1000) : target.classbookEntry;

    setData((prev) => ({
      ...prev,
      curriculum: prev.curriculum.map((t) =>
        t.id === topicId
          ? {
              ...t,
              completed: nextCompleted,
              completedDate: nextCompleted ? dateStr : undefined,
              classbookEntry: nextEntry,
            }
          : t
      ),
    }));

    if (isCloud) {
      const patch: Record<string, unknown> = {
        completed: nextCompleted,
        completedDate: nextCompleted ? dateStr : deleteField(),
        updatedAt: serverTimestamp(),
      };
      if (nextEntry !== undefined) {
        patch.classbookEntry = nextEntry;
      }
      void updateDoc(doc(db, 'users', userId, 'curriculum', topicId), patch).catch((e) =>
        handleFirestoreError(e, OperationType.UPDATE, `users/${userId}/curriculum/${topicId}`)
      );
    }
  };

  const markTopicCompletedWithEntry = (topicId: string, dateStr: string, entryText: string) => {
    const cleanDate = clampStr(dateStr, 20);
    const cleanEntry = clampStr(entryText, 1000);
    setData((prev) => ({
      ...prev,
      curriculum: prev.curriculum.map((t) =>
        t.id === topicId
          ? { ...t, completed: true, completedDate: cleanDate, classbookEntry: cleanEntry }
          : t
      ),
    }));
    if (isCloud) {
      void updateDoc(doc(db, 'users', userId, 'curriculum', topicId), {
        completed: true,
        completedDate: cleanDate,
        classbookEntry: cleanEntry,
        updatedAt: serverTimestamp(),
      }).catch((e) =>
        handleFirestoreError(e, OperationType.UPDATE, `users/${userId}/curriculum/${topicId}`)
      );
    }
  };

  const addCurriculumTopics = (topics: Array<Omit<CurriculumTopic, 'id'>>) => {
    const newItems: CurriculumTopic[] = topics.map((t) => ({
      ...t,
      id: uid('cur'),
      code: clampStr(t.code, 32),
      title: clampStr(t.title, 160, 'Konu'),
      outcome: clampStr(t.outcome, 600, 'Kazanım'),
      method: clampStr(t.method, 160),
      week: Math.min(Math.max(Number(t.week || 1), 1), 52),
    }));
    setData((prev) => ({
      ...prev,
      curriculum: [...prev.curriculum, ...newItems],
    }));
    if (isCloud && newItems.length > 0) {
      const batch = writeBatch(db);
      newItems.forEach((item) => {
        const ref = doc(db, 'users', userId, 'curriculum', item.id);
        batch.set(ref, {
          ownerId: userId,
          classId: item.classId,
          week: item.week,
          code: item.code,
          title: item.title,
          outcome: item.outcome,
          method: item.method,
          completed: item.completed,
          ...(item.completedDate ? { completedDate: clampStr(item.completedDate, 20) } : {}),
          ...(item.classbookEntry ? { classbookEntry: clampStr(item.classbookEntry, 1000) } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      void batch
        .commit()
        .catch((e) =>
          handleFirestoreError(e, OperationType.CREATE, `users/${userId}/curriculum`)
        );
    }
  };

  const updateCurriculumTopic = (topicId: string, patch: Partial<CurriculumTopic>) => {
    setData((prev) => ({
      ...prev,
      curriculum: prev.curriculum.map((t) => (t.id === topicId ? { ...t, ...patch } : t)),
    }));
    if (isCloud) {
      const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.week !== undefined) cleanPatch.week = Math.min(Math.max(Number(patch.week), 1), 52);
      if (patch.code !== undefined) cleanPatch.code = clampStr(patch.code, 32);
      if (patch.title !== undefined) cleanPatch.title = clampStr(patch.title, 160, 'Konu');
      if (patch.outcome !== undefined) cleanPatch.outcome = clampStr(patch.outcome, 600, 'Kazanım');
      if (patch.method !== undefined) cleanPatch.method = clampStr(patch.method, 160);
      if (patch.completed !== undefined) cleanPatch.completed = Boolean(patch.completed);
      if (patch.completedDate !== undefined) cleanPatch.completedDate = clampStr(patch.completedDate, 20);
      if (patch.classbookEntry !== undefined) cleanPatch.classbookEntry = clampStr(patch.classbookEntry, 1000);
      void updateDoc(doc(db, 'users', userId, 'curriculum', topicId), cleanPatch).catch((e) =>
        handleFirestoreError(e, OperationType.UPDATE, `users/${userId}/curriculum/${topicId}`)
      );
    }
  };

  const deleteCurriculumTopic = (topicId: string) => {
    setData((prev) => ({
      ...prev,
      curriculum: prev.curriculum.filter((t) => t.id !== topicId),
    }));
    if (isCloud) {
      void deleteDoc(doc(db, 'users', userId, 'curriculum', topicId)).catch((e) =>
        handleFirestoreError(e, OperationType.DELETE, `users/${userId}/curriculum/${topicId}`)
      );
    }
  };

  // Students & Observations
  const addStudents = (
    items: Array<Omit<Student, 'id' | 'plusCount' | 'minusCount' | 'starCount'>>
  ) => {
    const created: Student[] = items.map((s) => ({
      id: uid('stu'),
      classId: s.classId,
      number: clampStr(s.number, 20, '0'),
      name: clampStr(s.name, 100, 'Öğrenci'),
      plusCount: 0,
      minusCount: 0,
      starCount: 0,
    }));
    setData((prev) => ({
      ...prev,
      students: [...prev.students, ...created],
    }));
    if (isCloud && created.length > 0) {
      const batch = writeBatch(db);
      created.forEach((s) => {
        batch.set(doc(db, 'users', userId, 'students', s.id), {
          ownerId: userId,
          classId: s.classId,
          number: s.number,
          name: s.name,
          plusCount: 0,
          minusCount: 0,
          starCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      void batch
        .commit()
        .catch((e) => handleFirestoreError(e, OperationType.CREATE, `users/${userId}/students`));
    }
  };

  const deleteStudent = (studentId: string) => {
    const relatedObs = data.observations.filter((o) => o.studentId === studentId);
    setData((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
      observations: prev.observations.filter((o) => o.studentId !== studentId),
    }));
    if (isCloud) {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', userId, 'students', studentId));
      relatedObs.forEach((o) =>
        batch.delete(doc(db, 'users', userId, 'observations', o.id))
      );
      void batch
        .commit()
        .catch((e) =>
          handleFirestoreError(e, OperationType.DELETE, `users/${userId}/students/${studentId}`)
        );
    }
  };

  const recordStudentObservation = (
    studentId: string,
    type: Exclude<ObservationType, 'class_note'>,
    text?: string
  ) => {
    const defaultTexts: Record<Exclude<ObservationType, 'class_note'>, string> = {
      plus: 'Ders içi aktif katılım (+ Artı)',
      minus: 'Ödev / hazırlık eksiği (- Eksi)',
      star: 'Üstün başarı / örnek performans (★ Yıldız)',
      note: 'Öğrenci gözlem notu',
    };

    const student = data.students.find((s) => s.id === studentId);
    if (!student) return;

    const nextPlus = type === 'plus' ? student.plusCount + 1 : student.plusCount;
    const nextMinus = type === 'minus' ? student.minusCount + 1 : student.minusCount;
    const nextStar = type === 'star' ? student.starCount + 1 : student.starCount;
    const obsId = uid('obs');
    const cleanText = clampStr(text || defaultTexts[type], 1000, defaultTexts[type]);

    const obs: ObservationNote = {
      id: obsId,
      classId: student.classId,
      studentId,
      type,
      text: cleanText,
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? { ...s, plusCount: nextPlus, minusCount: nextMinus, starCount: nextStar }
          : s
      ),
      observations: [obs, ...prev.observations],
    }));

    if (isCloud) {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', userId, 'students', studentId), {
        plusCount: nextPlus,
        minusCount: nextMinus,
        starCount: nextStar,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', userId, 'observations', obsId), {
        ownerId: userId,
        classId: student.classId,
        studentId,
        type,
        text: cleanText,
        pinned: false,
        resolved: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void batch
        .commit()
        .catch((e) =>
          handleFirestoreError(e, OperationType.WRITE, `users/${userId}/observations/${obsId}`)
        );
    }
  };

  const addClassNote = (classId: string, text: string, pinned = false) => {
    const cleanText = clampStr(text, 1000);
    if (!cleanText) return;
    const obsId = uid('obs');
    const obs: ObservationNote = {
      id: obsId,
      classId,
      type: 'class_note',
      text: cleanText,
      createdAt: new Date().toISOString(),
      pinned,
      resolved: false,
    };
    setData((prev) => ({
      ...prev,
      observations: [obs, ...prev.observations],
    }));
    if (isCloud) {
      void setDoc(doc(db, 'users', userId, 'observations', obsId), {
        ownerId: userId,
        classId,
        type: 'class_note',
        text: cleanText,
        pinned: Boolean(pinned),
        resolved: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((e) =>
        handleFirestoreError(e, OperationType.CREATE, `users/${userId}/observations/${obsId}`)
      );
    }
  };

  const toggleObservationPinned = (obsId: string) => {
    const target = data.observations.find((o) => o.id === obsId);
    if (!target) return;
    const nextPinned = !target.pinned;
    setData((prev) => ({
      ...prev,
      observations: prev.observations.map((o) =>
        o.id === obsId ? { ...o, pinned: nextPinned } : o
      ),
    }));
    if (isCloud) {
      void updateDoc(doc(db, 'users', userId, 'observations', obsId), {
        pinned: nextPinned,
        updatedAt: serverTimestamp(),
      }).catch((e) =>
        handleFirestoreError(e, OperationType.UPDATE, `users/${userId}/observations/${obsId}`)
      );
    }
  };

  const toggleObservationResolved = (obsId: string) => {
    const target = data.observations.find((o) => o.id === obsId);
    if (!target) return;
    const nextResolved = !target.resolved;
    setData((prev) => ({
      ...prev,
      observations: prev.observations.map((o) =>
        o.id === obsId ? { ...o, resolved: nextResolved } : o
      ),
    }));
    if (isCloud) {
      void updateDoc(doc(db, 'users', userId, 'observations', obsId), {
        resolved: nextResolved,
        updatedAt: serverTimestamp(),
      }).catch((e) =>
        handleFirestoreError(e, OperationType.UPDATE, `users/${userId}/observations/${obsId}`)
      );
    }
  };

  const deleteObservation = (obsId: string) => {
    setData((prev) => ({
      ...prev,
      observations: prev.observations.filter((o) => o.id !== obsId),
    }));
    if (isCloud) {
      void deleteDoc(doc(db, 'users', userId, 'observations', obsId)).catch((e) =>
        handleFirestoreError(e, OperationType.DELETE, `users/${userId}/observations/${obsId}`)
      );
    }
  };

  // Timetable & Bell Schedule
  const upsertTimetableSlot = (slot: Omit<TimetableSlot, 'id'>) => {
    const existingSlot = data.timetable.find(
      (t) => t.day === slot.day && t.period === slot.period
    );
    const cleanSlot = {
      day: Math.min(Math.max(Number(slot.day), 1), 5),
      period: Math.min(Math.max(Number(slot.period), 1), 16),
      classId: slot.classId,
      className: clampStr(slot.className, 40, 'Sınıf'),
      subject: clampStr(slot.subject, 80, 'Ders'),
      room: clampStr(slot.room, 40),
    };

    if (existingSlot) {
      setData((prev) => ({
        ...prev,
        timetable: prev.timetable.map((t) =>
          t.id === existingSlot.id ? { ...cleanSlot, id: existingSlot.id } : t
        ),
      }));
      if (isCloud) {
        void updateDoc(doc(db, 'users', userId, 'timetable', existingSlot.id), {
          ...cleanSlot,
          updatedAt: serverTimestamp(),
        }).catch((e) =>
          handleFirestoreError(
            e,
            OperationType.UPDATE,
            `users/${userId}/timetable/${existingSlot.id}`
          )
        );
      }
    } else {
      const id = uid('tt');
      setData((prev) => ({
        ...prev,
        timetable: [...prev.timetable, { ...cleanSlot, id }],
      }));
      if (isCloud) {
        void setDoc(doc(db, 'users', userId, 'timetable', id), {
          ownerId: userId,
          ...cleanSlot,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((e) =>
          handleFirestoreError(e, OperationType.CREATE, `users/${userId}/timetable/${id}`)
        );
      }
    }
  };

  const deleteTimetableSlot = (day: number, period: number) => {
    const target = data.timetable.find((t) => t.day === day && t.period === period);
    setData((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((t) => !(t.day === day && t.period === period)),
    }));
    if (isCloud && target) {
      void deleteDoc(doc(db, 'users', userId, 'timetable', target.id)).catch((e) =>
        handleFirestoreError(e, OperationType.DELETE, `users/${userId}/timetable/${target.id}`)
      );
    }
  };

  const updateBellSchedule = (bells: BellPeriod[]) => {
    const sorted = [...bells].sort((a, b) => a.period - b.period).slice(0, 16);
    setData((prev) => ({
      ...prev,
      bellSchedule: sorted,
    }));
    void persistWorkspaceConfig(sorted, data.duty);
  };

  // Duty
  const updateDuty = (patch: Partial<DutyConfig>) => {
    const nextDuty = { ...data.duty, ...patch };
    setData((prev) => ({
      ...prev,
      duty: nextDuty,
    }));
    void persistWorkspaceConfig(data.bellSchedule, nextDuty);
  };

  const toggleDutyChecklist = (itemId: string) => {
    const nextDuty: DutyConfig = {
      ...data.duty,
      checklist: data.duty.checklist.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      ),
    };
    setData((prev) => ({ ...prev, duty: nextDuty }));
    void persistWorkspaceConfig(data.bellSchedule, nextDuty);
  };

  const addDutyChecklistItem = (text: string) => {
    const clean = clampStr(text, 200);
    if (!clean) return;
    const nextDuty: DutyConfig = {
      ...data.duty,
      checklist: [...data.duty.checklist.slice(0, 29), { id: uid('dc'), text: clean, done: false }],
    };
    setData((prev) => ({ ...prev, duty: nextDuty }));
    void persistWorkspaceConfig(data.bellSchedule, nextDuty);
  };

  const removeDutyChecklistItem = (itemId: string) => {
    const nextDuty: DutyConfig = {
      ...data.duty,
      checklist: data.duty.checklist.filter((i) => i.id !== itemId),
    };
    setData((prev) => ({ ...prev, duty: nextDuty }));
    void persistWorkspaceConfig(data.bellSchedule, nextDuty);
  };

  // Tasks
  const addTask = (task: Omit<TaskItem, 'id' | 'createdAt' | 'completed'>) => {
    const id = uid('tsk');
    const cleanDesc = clampStr(task.description, 600);
    const newTask: TaskItem = {
      id,
      title: clampStr(task.title, 160, 'Görev'),
      ...(cleanDesc ? { description: cleanDesc } : {}),
      category: task.category,
      priority: task.priority,
      dueDate: clampStr(task.dueDate, 20),
      completed: false,
      pinned: Boolean(task.pinned),
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));
    if (isCloud) {
      void setDoc(doc(db, 'users', userId, 'tasks', id), {
        ownerId: userId,
        title: newTask.title,
        ...(cleanDesc ? { description: cleanDesc } : {}),
        category: newTask.category,
        priority: newTask.priority,
        dueDate: newTask.dueDate,
        completed: false,
        pinned: newTask.pinned,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((e) =>
        handleFirestoreError(e, OperationType.CREATE, `users/${userId}/tasks/${id}`)
      );
    }
  };

  const toggleTaskCompleted = (taskId: string) => {
    const target = data.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextCompleted = !target.completed;
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, completed: nextCompleted } : t
      ),
    }));
    if (isCloud) {
      void updateDoc(doc(db, 'users', userId, 'tasks', taskId), {
        completed: nextCompleted,
        updatedAt: serverTimestamp(),
      }).catch((e) =>
        handleFirestoreError(e, OperationType.UPDATE, `users/${userId}/tasks/${taskId}`)
      );
    }
  };

  const toggleTaskPinned = (taskId: string) => {
    const target = data.tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextPinned = !target.pinned;
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, pinned: nextPinned } : t)),
    }));
    if (isCloud) {
      void updateDoc(doc(db, 'users', userId, 'tasks', taskId), {
        pinned: nextPinned,
        updatedAt: serverTimestamp(),
      }).catch((e) =>
        handleFirestoreError(e, OperationType.UPDATE, `users/${userId}/tasks/${taskId}`)
      );
    }
  };

  const deleteTask = (taskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    if (isCloud) {
      void deleteDoc(doc(db, 'users', userId, 'tasks', taskId)).catch((e) =>
        handleFirestoreError(e, OperationType.DELETE, `users/${userId}/tasks/${taskId}`)
      );
    }
  };

  // Explicit bounded sample seeding for signed-in accounts (<= 10 docs, guarded by sampleSeeded)
  const seedStarterPackToCloud = async (): Promise<{ ok: boolean; message: string }> => {
    if (!isCloud) {
      setData((prev) => createSampleAppData(prev.settings.theme));
      return { ok: true, message: 'Örnek veriler yüklendi.' };
    }
    if (accountInfo.sampleSeeded || data.classes.length > 0) {
      return { ok: false, message: 'Çalışma alanınızda zaten kayıtlı veriler bulunuyor.' };
    }

    const today = new Date().toISOString().slice(0, 10);
    const cls1Id = uid('cls');
    const cls2Id = uid('cls');
    const cur1Id = uid('cur');
    const cur2Id = uid('cur');
    const cur3Id = uid('cur');
    const stu1Id = uid('stu');
    const stu2Id = uid('stu');
    const tsk1Id = uid('tsk');
    const tsk2Id = uid('tsk');

    const batch = writeBatch(db);
    // 2 classes + 3 topics + 2 students + 2 tasks + 1 user update = 10 ops
    batch.set(doc(db, 'users', userId, 'classes', cls1Id), {
      ownerId: userId,
      name: '9-A',
      grade: '9. Sınıf',
      subject: data.settings.branch || 'Matematik',
      curriculumGroup: '9-Temel',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', userId, 'classes', cls2Id), {
      ownerId: userId,
      name: '10-A',
      grade: '10. Sınıf',
      subject: data.settings.branch || 'Matematik',
      curriculumGroup: '10-Temel',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', userId, 'curriculum', cur1Id), {
      ownerId: userId,
      classId: cls1Id,
      week: 1,
      code: '9.1.1.1',
      title: 'Temel Kavramlar ve Giriş',
      outcome: 'Dersin temel kavramlarını örneklerle açıklar ve sınıflandırır.',
      method: 'Anlatım, Soru-Cevap',
      completed: true,
      completedDate: today,
      classbookEntry: '9.1.1.1 - Temel kavramlar anlatım ve soru-cevap yöntemiyle işlendi.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', userId, 'curriculum', cur2Id), {
      ownerId: userId,
      classId: cls1Id,
      week: 2,
      code: '9.1.1.2',
      title: 'Uygulama ve Problem Çözümü',
      outcome: 'Konuya ilişkin temel problem durumlarını çözer.',
      method: 'Problem Çözme, Örnek Uygulama',
      completed: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', userId, 'curriculum', cur3Id), {
      ownerId: userId,
      classId: cls2Id,
      week: 1,
      code: '10.1.1.1',
      title: 'Dönem Başlangıcı ve Kazanım Tekrarı',
      outcome: 'Önceki sınıf kazanımlarını yeni ünite ile ilişkilendirir.',
      method: 'Tartışma, Alıştırma',
      completed: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', userId, 'students', stu1Id), {
      ownerId: userId,
      classId: cls1Id,
      number: '104',
      name: 'Zeynep Kaya',
      plusCount: 2,
      minusCount: 0,
      starCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', userId, 'students', stu2Id), {
      ownerId: userId,
      classId: cls1Id,
      number: '112',
      name: 'Mert Demir',
      plusCount: 1,
      minusCount: 0,
      starCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', userId, 'tasks', tsk1Id), {
      ownerId: userId,
      title: 'Haftalık Ders Hazırlığı ve Çalışma Kağıdı',
      description: '9-A ve 10-A için haftalık alıştırma dokümanını hazırla.',
      category: 'Ders Hazırlığı',
      priority: 'Yüksek',
      dueDate: today,
      completed: false,
      pinned: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', userId, 'tasks', tsk2Id), {
      ownerId: userId,
      title: 'Zümre Toplantısı Gündem Kontrolü',
      category: 'İdari İşler',
      priority: 'Orta',
      dueDate: today,
      completed: false,
      pinned: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', userId), {
      sampleSeeded: true,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      if (user) {
        await fetchCloudData(userId, user);
      }
      return { ok: true, message: 'Başlangıç sınıfları ve örnek içerikler oluşturuldu.' };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
    }
  };

  // Backup / Reset
  const importBackupData = (rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<AppData>;
      if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
        return { ok: false, error: 'Geçersiz yedek dosyası formatı.' };
      }
      const fallback = createEmptyAppData(data.settings.theme);
      setData({
        settings: { ...fallback.settings, ...parsed.settings },
        classes: Array.isArray(parsed.classes) ? parsed.classes : [],
        curriculum: Array.isArray(parsed.curriculum) ? parsed.curriculum : [],
        students: Array.isArray(parsed.students) ? parsed.students : [],
        observations: Array.isArray(parsed.observations) ? parsed.observations : [],
        bellSchedule:
          Array.isArray(parsed.bellSchedule) && parsed.bellSchedule.length > 0
            ? parsed.bellSchedule
            : fallback.bellSchedule,
        timetable: Array.isArray(parsed.timetable) ? parsed.timetable : [],
        duty: parsed.duty ? { ...fallback.duty, ...parsed.duty } : fallback.duty,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'JSON dosyası okunamadı. Lütfen geçerli bir yedek seçin.' };
    }
  };

  const clearSampleData = () => {
    if (isCloud) {
      // Delete existing cloud collections safely in batches
      const refs = [
        ...data.classes.map((c) => doc(db, 'users', userId, 'classes', c.id)),
        ...data.curriculum.map((t) => doc(db, 'users', userId, 'curriculum', t.id)),
        ...data.students.map((s) => doc(db, 'users', userId, 'students', s.id)),
        ...data.observations.map((o) => doc(db, 'users', userId, 'observations', o.id)),
        ...data.timetable.map((tt) => doc(db, 'users', userId, 'timetable', tt.id)),
        ...data.tasks.map((tsk) => doc(db, 'users', userId, 'tasks', tsk.id)),
      ];
      const empty = createEmptyAppData(data.settings.theme);
      empty.settings = data.settings;
      setData(empty);

      void (async () => {
        for (let i = 0; i < refs.length; i += 400) {
          const batch = writeBatch(db);
          refs.slice(i, i + 400).forEach((r) => batch.delete(r));
          await batch.commit();
        }
      })().catch((e) =>
        handleFirestoreError(e, OperationType.DELETE, `users/${userId}`)
      );
      return;
    }
    setData((prev) => createEmptyAppData(prev.settings.theme));
  };

  const restoreSampleData = () => {
    if (isCloud) {
      void seedStarterPackToCloud();
      return;
    }
    setData((prev) => createSampleAppData(prev.settings.theme));
  };

  return {
    data,
    loadingData,
    accountInfo,
    isCloud,
    updateSettings,
    toggleTheme,
    addClass,
    deleteClass,
    toggleTopicCompleted,
    markTopicCompletedWithEntry,
    addCurriculumTopics,
    updateCurriculumTopic,
    deleteCurriculumTopic,
    addStudents,
    deleteStudent,
    recordStudentObservation,
    addClassNote,
    toggleObservationPinned,
    toggleObservationResolved,
    deleteObservation,
    upsertTimetableSlot,
    deleteTimetableSlot,
    updateBellSchedule,
    updateDuty,
    toggleDutyChecklist,
    addDutyChecklistItem,
    removeDutyChecklistItem,
    addTask,
    toggleTaskCompleted,
    toggleTaskPinned,
    deleteTask,
    seedStarterPackToCloud,
    importBackupData,
    clearSampleData,
    restoreSampleData,
  };
}
