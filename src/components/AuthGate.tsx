import {
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  LogIn,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function AuthGate() {
  const { signInWithGoogle, signingIn, authError, enterDemoMode } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 zones */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-base font-bold tracking-tight whitespace-nowrap shrink-0">
            Akıllı Öğretmen Asistanı
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a href="#ozellikler" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
              Özellikler
            </a>
            <a href="#sinif-defteri" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
              Sınıf Defteri
            </a>
            <a href="#guvenlik" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0">
              Bulut Senkronizasyonu
            </a>
          </nav>

          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={signingIn}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Bağlanıyor...' : 'Giriş Yap'}
          </button>
        </div>
      </header>

      {/* Main Hero Split */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-6 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            {/* Left: Sign-in & Value Prop */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                  Öğretmen Çalışma Alanı · Bulut Kayıtlı
                </p>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight [text-wrap:balance]">
                  Günlük okul akışınızı tek yerden yönetin
                </h1>
                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  Ders programı, zil sayacı, sınıf defteri kazanımları, öğrenci artı/yıldız gözlemleri ve yapay zeka destekli veli mesajları hesabınızda güvenle saklanır.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-sm text-rose-700 dark:text-rose-300"
                >
                  {authError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  disabled={signingIn}
                  className="inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                  {signingIn ? 'Google ile Bağlanılıyor...' : 'Google Hesabı ile Giriş Yap'}
                </button>

                <button
                  type="button"
                  onClick={enterDemoMode}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Giriş Yapmadan Önizle
                </button>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Kişiye özel korumalı veri alanı
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Tüm cihazlardan anında erişim
                </span>
              </div>
            </div>

            {/* Right: Workspace Snapshot Card */}
            <div className="lg:col-span-6 flex">
              <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Örnek Günlük Görünüm</p>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      Bugünkü Ders ve Defter Akışı
                    </h2>
                  </div>
                  <span className="font-mono text-sm font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
                    09:20 · 2. Ders
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  <div className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">9-A · Matematik</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        9.2.2.1 Kümelerde İşlemler · D-104
                      </p>
                    </div>
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                      Müfredat Uyumlu
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">9-B · Matematik</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        9.1.1.3 Niceleyiciler · D-105
                      </p>
                    </div>
                    <span className="text-xs font-medium text-amber-700 dark:text-amber-400 shrink-0">
                      1 Ders Geride
                    </span>
                  </div>

                  <div className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">10-A · Matematik</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        10.1.2.1 Olasılık · D-202
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300 shrink-0">
                      Sıradaki Ders
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-4 text-left">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Haftalık Ders</p>
                    <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">22</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Kayıtlı Öğrenci</p>
                    <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">15</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Açık Görev</p>
                    <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">5</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Overview */}
        <section id="ozellikler" className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
          <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div id="sinif-defteri" className="space-y-2">
              <BookOpen className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Müfredat ve Sınıf Defteri
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Şubelerin ilerleme durumunu karşılaştırın, kazanımları tek tıkla resmi sınıf defteri metnine dönüştürün.
              </p>
            </div>

            <div className="space-y-2">
              <ClipboardList className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Öğrenci Gözlem ve Notları
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Artı, eksi ve yıldız puanlarını saniyeler içinde kaydedin, gözlemlerden veli bilgilendirme taslağı üretin.
              </p>
            </div>

            <div className="space-y-2">
              <CalendarClock className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Canlı Zil ve Nöbet Takibi
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Ders ve teneffüs bitimine kalan süreyi anlık takip edin, nöbet günü kontrol listenizi yönetin.
              </p>
            </div>

            <div id="guvenlik" className="space-y-2">
              <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400">
                <CheckSquare className="w-5 h-5" />
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Görevler ve Yapay Zeka
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Yazılı hazırlıkları, zümre teslimleri ve ders başı ısınma sorularını hesabınızla eşzamanlı tutun.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-5 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
        Akıllı Öğretmen Asistanı · Güvenli Öğretmen Hesabı ve Bulut Kayıt Altyapısı
      </footer>
    </div>
  );
}
