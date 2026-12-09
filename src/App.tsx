import { useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  CheckSquare,
  LayoutDashboard,
  LogIn,
  LogOut,
  Moon,
  NotebookPen,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { AiAssistantTab } from './components/AiAssistantTab';
import { CurriculumTab } from './components/CurriculumTab';
import { DashboardTab } from './components/DashboardTab';
import { NotesTab } from './components/NotesTab';
import { SettingsTab } from './components/SettingsTab';
import { TasksTab } from './components/TasksTab';
import { TimetableTab } from './components/TimetableTab';
import { Toast } from './components/Toast';
import { useAuth } from './contexts/AuthContext';
import { useAppData } from './hooks/useAppData';
import type { TabId } from './types';

const NAV_ITEMS: Array<{ id: TabId; label: string; shortLabel: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Genel Bakış', shortLabel: 'Özet', icon: LayoutDashboard },
  { id: 'curriculum', label: 'Müfredat & Defter', shortLabel: 'Müfredat', icon: BookOpen },
  { id: 'notes', label: 'Öğrenci & Notlar', shortLabel: 'Notlar', icon: NotebookPen },
  { id: 'timetable', label: 'Program & Nöbet', shortLabel: 'Program', icon: CalendarClock },
  { id: 'tasks', label: 'Görevler', shortLabel: 'Görevler', icon: CheckSquare },
  { id: 'ai', label: 'Asistan', shortLabel: 'Asistan', icon: Sparkles },
  { id: 'settings', label: 'Hesap & Ayarlar', shortLabel: 'Hesap', icon: Settings },
];

export default function App() {
  const { user, authReady, demoMode, signInWithGoogle, signOutUser } = useAuth();
  const app = useAppData(user, authReady, demoMode);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div className="h-4 w-40 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-3 w-56 bg-slate-100 dark:bg-slate-800/60 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user && !demoMode) {
    return <AuthGate />;
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];
  const initials = (app.data.settings.teacherName || 'Ö')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <span className="text-base font-bold tracking-tight whitespace-nowrap truncate">
            Akıllı Öğretmen
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Ana menü">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Account Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="w-full flex items-center gap-3 text-left cursor-pointer group"
          >
            {app.accountInfo.photoURL ? (
              <img
                src={app.accountInfo.photoURL}
                alt={app.data.settings.teacherName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-sky-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate group-hover:text-sky-600">
                {app.data.settings.teacherName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {app.isCloud ? app.accountInfo.email : 'Yerel Demo Modu'}
              </p>
            </div>
          </button>

          {app.isCloud ? (
            <button
              type="button"
              onClick={signOutUser}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Oturumu Kapat
            </button>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Google ile Giriş Yap
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0 pb-16 md:pb-0">
        {/* Top Bar Contract: Breadcrumb left, 1-2 compact controls right */}
        <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
              {app.data.settings.schoolName}
            </span>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
            <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={app.toggleTheme}
              aria-label="Temayı değiştir"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {app.data.settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {app.isCloud ? (
              <button
                type="button"
                onClick={signOutUser}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Çıkış Yap
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                Giriş Yap
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          {demoMode && !user && (
            <div className="bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                Şu anda yerel demo modundasınız. Verilerinizi hesabınıza kaydetmek için Google ile giriş yapın.
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer whitespace-nowrap"
              >
                Google ile Giriş Yap
              </button>
            </div>
          )}

          {app.loadingData ? (
            <div className="space-y-4">
              <div className="h-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardTab
                  data={app.data}
                  isCloud={app.isCloud}
                  sampleSeeded={app.accountInfo.sampleSeeded}
                  onNavigate={setActiveTab}
                  onToggleTask={app.toggleTaskCompleted}
                  onToggleDutyItem={app.toggleDutyChecklist}
                  onSeedStarter={app.seedStarterPackToCloud}
                  onNotify={notify}
                />
              )}

              {activeTab === 'curriculum' && (
                <CurriculumTab
                  data={app.data}
                  onAddClass={app.addClass}
                  onDeleteClass={app.deleteClass}
                  onAddTopics={app.addCurriculumTopics}
                  onToggleTopic={app.toggleTopicCompleted}
                  onMarkTopicWithEntry={app.markTopicCompletedWithEntry}
                  onDeleteTopic={app.deleteCurriculumTopic}
                  onNotify={notify}
                />
              )}

              {activeTab === 'notes' && (
                <NotesTab
                  data={app.data}
                  onAddStudents={app.addStudents}
                  onDeleteStudent={app.deleteStudent}
                  onRecordObservation={app.recordStudentObservation}
                  onAddClassNote={app.addClassNote}
                  onTogglePinned={app.toggleObservationPinned}
                  onToggleResolved={app.toggleObservationResolved}
                  onDeleteObservation={app.deleteObservation}
                  onNotify={notify}
                />
              )}

              {activeTab === 'timetable' && (
                <TimetableTab
                  data={app.data}
                  onUpsertSlot={app.upsertTimetableSlot}
                  onDeleteSlot={app.deleteTimetableSlot}
                  onUpdateBells={app.updateBellSchedule}
                  onUpdateDuty={app.updateDuty}
                  onToggleDutyItem={app.toggleDutyChecklist}
                  onAddDutyItem={app.addDutyChecklistItem}
                  onRemoveDutyItem={app.removeDutyChecklistItem}
                  onNotify={notify}
                />
              )}

              {activeTab === 'tasks' && (
                <TasksTab
                  data={app.data}
                  onAddTask={app.addTask}
                  onToggleTask={app.toggleTaskCompleted}
                  onTogglePinned={app.toggleTaskPinned}
                  onDeleteTask={app.deleteTask}
                  onNotify={notify}
                />
              )}

              {activeTab === 'ai' && (
                <AiAssistantTab data={app.data} onNotify={notify} />
              )}

              {activeTab === 'settings' && (
                <SettingsTab
                  data={app.data}
                  isCloud={app.isCloud}
                  accountInfo={app.accountInfo}
                  onUpdateSettings={app.updateSettings}
                  onToggleTheme={app.toggleTheme}
                  onImportBackup={app.importBackupData}
                  onClearData={app.clearSampleData}
                  onRestoreSample={app.restoreSampleData}
                  onSignOut={signOutUser}
                  onSignIn={signInWithGoogle}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (Compact, <= 15% viewport cap) */}
      <nav
        aria-label="Mobil menü"
        className="md:hidden fixed bottom-0 inset-x-0 h-14 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-1 z-30"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-1.5 py-1 text-[10px] font-medium cursor-pointer ${
                active
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[52px]">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <Toast message={toastMsg} onClose={() => setToastMsg(null)} />
    </div>
  );
}
