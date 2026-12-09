import { useRef, useState } from 'react';
import {
  Download,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppData, AppSettings } from '../types';
import type { AccountInfo } from '../hooks/useAppData';
import { formatTimeAgo } from '../utils/schoolTime';

interface SettingsTabProps {
  data: AppData;
  isCloud: boolean;
  accountInfo: AccountInfo;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleTheme: () => void;
  onImportBackup: (raw: string) => { ok: boolean; error?: string };
  onClearData: () => void;
  onRestoreSample: () => void;
  onSignOut: () => Promise<void>;
  onSignIn: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function SettingsTab({
  data,
  isCloud,
  accountInfo,
  onUpdateSettings,
  onToggleTheme,
  onImportBackup,
  onClearData,
  onRestoreSample,
  onSignOut,
  onSignIn,
  onNotify,
}: SettingsTabProps) {
  const [teacherName, setTeacherName] = useState(data.settings.teacherName);
  const [branch, setBranch] = useState(data.settings.branch);
  const [schoolName, setSchoolName] = useState(data.settings.schoolName);
  const [totalPeriods, setTotalPeriods] = useState(data.settings.totalPeriods);
  const [expectedWeek, setExpectedWeek] = useState(data.settings.expectedWeek);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      teacherName: teacherName.trim() || 'Öğretmen',
      branch: branch.trim() || 'Branş',
      schoolName: schoolName.trim() || 'Okul',
      totalPeriods: Number(totalPeriods) || 8,
      expectedWeek: Number(expectedWeek) || 4,
    });
    onNotify('Profil ve çalışma alanı ayarları kaydedildi.');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ogretmen-asistani-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Yedek dosyası indirildi.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onImportBackup(text);
    onNotify(res.ok ? 'Yedek başarıyla içe aktarıldı.' : res.error || 'Yedek okunamadı.');
    e.target.value = '';
  };

  const initials = (data.settings.teacherName || 'Ö')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="space-y-6 max-w-4xl">
      {/* User Account Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {accountInfo.photoURL ? (
              <img
                src={accountInfo.photoURL}
                alt={data.settings.teacherName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-sky-600 text-white font-semibold flex items-center justify-center text-sm shrink-0">
                {initials}
              </div>
            )}
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {data.settings.teacherName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isCloud
                  ? `${accountInfo.email} · Bulut hesabı bağlı`
                  : 'Yerel Önizleme Modu (Veriler yalnızca bu tarayıcıda tutulur)'}
              </p>
              {isCloud && accountInfo.lastLoginAt && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                  Son giriş: {formatTimeAgo(accountInfo.lastLoginAt)}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isCloud ? (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                Çıkış Yap
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                Google ile Giriş Yap
              </button>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <span>
            {isCloud
              ? 'Sınıflarınız, müfredat kayıtlarınız, öğrenci gözlemleriniz ve görevleriniz yalnızca sizin hesabınızla erişilebilecek şekilde saklanır.'
              : 'Verilerinizi tüm cihazlarda saklamak için Google hesabınızla giriş yapabilirsiniz.'}
          </span>
        </div>
      </div>

      {/* Profile & Preferences */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Öğretmen Profili ve Tercihler
          </h2>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            {data.settings.theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                Açık Tema
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-600" />
                Koyu Tema
              </>
            )}
          </button>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Öğretmen Adı Soyadı
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Branş
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Okul Adı
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Günlük Toplam Ders Saati
              </label>
              <input
                type="number"
                min={1}
                max={16}
                value={totalPeriods}
                onChange={(e) => setTotalPeriods(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Müfredat Hedef Haftası
              </label>
              <input
                type="number"
                min={1}
                max={52}
                value={expectedWeek}
                onChange={(e) => setExpectedWeek(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer"
          >
            Ayarları Kaydet
          </button>
        </form>
      </div>

      {/* Data Backup & Reset */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Veri Yönetimi ve Yedekleme
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            JSON Yedek İndir
          </button>

          {!isCloud && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Yedek Yükle
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onRestoreSample}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Örnek Veri Yükle
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Tüm Verileri Temizle
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearData();
                  setConfirmClear(false);
                  onNotify('Tüm kayıtlar temizlendi.');
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white cursor-pointer"
              >
                Silmeyi Onayla
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-2 text-xs text-slate-500 cursor-pointer"
              >
                İptal
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
