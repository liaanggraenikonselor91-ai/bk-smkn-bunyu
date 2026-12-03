import React from 'react';
import { Download, ArrowRight, Wifi, WifiOff, CheckCircle2, RefreshCw, BellRing } from 'lucide-react';

interface LandingPageProps {
  onEnterApp: () => void;
  onInstallClick: () => void;
  canInstallPWA: boolean;
  isOnline: boolean;
  hasUpdate: boolean;
  isCheckingUpdate: boolean;
  isUpdatingApp: boolean;
  updateMessage: string | null;
  onCheckOrApplyUpdate: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onEnterApp,
  onInstallClick,
  canInstallPWA,
  isOnline,
  hasUpdate,
  isCheckingUpdate,
  isUpdatingApp,
  updateMessage,
  onCheckOrApplyUpdate
}) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#071533] via-[#0B1B47] to-[#102A6B] text-slate-100 flex flex-col justify-between selection:bg-amber-400 selection:text-slate-900 relative overflow-hidden">
      {/* Background ambient lighting effects */}
      <div className="absolute -top-40 -left-40 w-[30rem] h-[30rem] bg-blue-600/20 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute top-1/2 -right-40 w-[35rem] h-[35rem] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute -bottom-40 left-1/3 w-[30rem] h-[30rem] bg-indigo-600/20 rounded-full blur-[100px] pointer-events-none"></div>

      {/* HEADER */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 border-b border-slate-700/50 backdrop-blur-md bg-[#071533]/40">
        <div className="flex items-center justify-between">
          {/* Kiri Atas: Logo, Nama, Sub Judul */}
          <div className="flex items-center gap-3.5">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white/10 p-1.5 border border-amber-400/40 shadow-lg backdrop-blur-md flex items-center justify-center">
              <img
                src="/logo-konselor.svg"
                alt="Logo Konselor BK"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight leading-tight">
                BK SMK NEGERI 1 BUNYU
              </h1>
              <p className="text-xs text-amber-300/90 font-medium hidden sm:block">
                Bimbingan Konseling SMK Negeri 1 Bunyu
              </p>
            </div>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            <div className={`hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border backdrop-blur-md ${
              isOnline
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
            }`}>
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {isOnline ? 'Online Sync Active' : 'Offline Local Mode'}
            </div>

            <button
              onClick={onInstallClick}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-md transition-all active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install App</span>
            </button>
          </div>
        </div>
      </header>

      {/* TENGAH HALAMAN (HERO) */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-8 py-12 max-w-4xl mx-auto">
        {/* Badge status */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-white/10 border border-amber-400/40 text-amber-300 backdrop-blur-md shadow-lg mb-8 animate-bounce-slow">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
          BK SMKN 1 Bunyu • Offline Ready
        </div>

        {/* Logo Sekolah & Logo Konselor Berdampingan dengan Efek 3D */}
        <div className="relative mb-8 flex items-center justify-center gap-3.5 sm:gap-6 [perspective:1000px]">
          <div className="absolute -inset-6 rounded-3xl bg-gradient-to-r from-amber-400/25 via-sky-400/25 to-amber-300/25 blur-2xl opacity-75 pointer-events-none"></div>

          {/* Logo Konselor BK */}
          <div className="relative group hero-logo-3d-left">
            <div className="relative w-32 h-32 sm:w-44 sm:h-44 md:w-52 md:h-52 rounded-3xl bg-gradient-to-b from-white/20 via-white/10 to-white/5 backdrop-blur-xl p-3 sm:p-4 border border-amber-400/50 flex items-center justify-center transition-transform duration-300 group-hover:scale-105 hero-logo-card-3d">
              <img
                src="/logo-konselor.svg"
                alt="Logo Konselor BK SMKN 1 Bunyu"
                className="w-full h-full object-contain hero-logo-img-3d"
              />
            </div>
          </div>

          {/* Logo SMK Negeri 1 Bunyu (berdampingan, ukuran disesuaikan mengacu logo konselor) */}
          <div className="relative group hero-logo-3d-right">
            <div className="relative w-32 h-32 sm:w-44 sm:h-44 md:w-52 md:h-52 rounded-3xl bg-gradient-to-b from-white/20 via-white/10 to-white/5 backdrop-blur-xl p-3 sm:p-4 border border-amber-400/50 flex items-center justify-center transition-transform duration-300 group-hover:scale-105 hero-logo-card-3d">
              <img
                src="/assets/aistudio/14_9e516d2a.png"
                alt="Logo SMK Negeri 1 Bunyu"
                className="w-full h-full object-contain hero-logo-img-3d"
              />
            </div>
          </div>
        </div>

        {/* Judul Putih Salju dengan Animasi 3D */}
        <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight mb-4 leading-tight hero-title-snow-3d">
          BK SMK NEGERI 1 BUNYU
        </h1>

        <style>{`
          .hero-title-snow-3d {
            color: #FFFAFA !important;
            text-shadow:
              0 1px 0 #e2e8f0,
              0 2px 0 #cbd5e1,
              0 3px 0 #94a3b8,
              0 4px 0 #475569,
              0 5px 0 #1e293b,
              0 10px 18px rgba(2, 6, 23, 0.78),
              0 0 24px rgba(255, 250, 250, 0.38);
            transform-style: preserve-3d;
            animation: heroSnowTitle3D 5.5s ease-in-out infinite;
            will-change: transform;
          }
          .hero-logo-card-3d {
            transform-style: preserve-3d;
            box-shadow:
              0 20px 38px -10px rgba(2, 6, 23, 0.8),
              0 6px 0 rgba(251, 191, 36, 0.22),
              inset 0 1px 1px rgba(255, 255, 255, 0.35);
          }
          .hero-logo-img-3d {
            transform: translateZ(18px);
            filter: drop-shadow(0 10px 14px rgba(2, 6, 23, 0.55));
          }
          .hero-logo-3d-left {
            transform-style: preserve-3d;
            animation: heroLogoLeft3D 6s ease-in-out infinite;
            will-change: transform;
          }
          .hero-logo-3d-right {
            transform-style: preserve-3d;
            animation: heroLogoRight3D 6s ease-in-out infinite;
            will-change: transform;
          }
          @keyframes heroSnowTitle3D {
            0%, 100% {
              transform: perspective(800px) rotateX(6deg) rotateY(-3deg) translateY(0px);
            }
            50% {
              transform: perspective(800px) rotateX(-4deg) rotateY(3deg) translateY(-5px);
            }
          }
          @keyframes heroLogoLeft3D {
            0%, 100% {
              transform: perspective(900px) rotateY(8deg) rotateX(4deg) translateY(0px);
            }
            50% {
              transform: perspective(900px) rotateY(-6deg) rotateX(-3deg) translateY(-7px);
            }
          }
          @keyframes heroLogoRight3D {
            0%, 100% {
              transform: perspective(900px) rotateY(-8deg) rotateX(4deg) translateY(-4px);
            }
            50% {
              transform: perspective(900px) rotateY(6deg) rotateX(-3deg) translateY(3px);
            }
          }
        `}</style>

        {/* Notifikasi Update Persisten di atas tombol MASUK APLIKASI (tidak hilang sebelum pengguna menekan tombol Cek Update) */}
        {hasUpdate ? (
          <div
            role="alert"
            aria-live="assertive"
            className="w-full max-w-md mb-5 p-3.5 rounded-xl bg-slate-900/90 border-2 border-amber-400/80 shadow-xl backdrop-blur-md flex items-start gap-3 text-left"
          >
            <div className="relative shrink-0 mt-0.5 w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300">
              <BellRing className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400"></span>
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-amber-300 tracking-tight">
                Pemberitahuan Update Aplikasi
              </p>
              <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5 leading-relaxed">
                Ada perubahan/pembaruan terbaru pada aplikasi. Tekan tombol <strong className="text-amber-300">Cek Update</strong> di bawah untuk memperbarui.
              </p>
            </div>
          </div>
        ) : (
          <p className="mb-8"></p>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col items-center justify-center gap-3 w-full max-w-md">
          {/* Tombol Utama */}
          <button
            onClick={onEnterApp}
            className="w-full sm:w-auto min-w-[240px] px-8 py-4 rounded-xl text-base font-extrabold bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-xl shadow-amber-500/20 hover:shadow-amber-500/40 transition-all flex items-center justify-center gap-2 group active:scale-95"
          >
            <span>MASUK APLIKASI</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Tombol Cek Update tepat di bawah tulisan MASUK APLIKASI */}
          <button
            type="button"
            onClick={onCheckOrApplyUpdate}
            disabled={isCheckingUpdate || isUpdatingApp}
            className={`w-full sm:w-auto min-w-[240px] px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-75 ${
              hasUpdate
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-500/30 border-2 border-amber-300'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 backdrop-blur-md'
            }`}
          >
            {hasUpdate && !isUpdatingApp && (
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-85"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
              </span>
            )}
            <RefreshCw className={`w-4 h-4 ${(isCheckingUpdate || isUpdatingApp) ? 'animate-spin' : ''}`} />
            <span>
              {isUpdatingApp
                ? 'Memperbarui Aplikasi...'
                : isCheckingUpdate
                ? 'Memeriksa Update...'
                : 'Cek Update'}
            </span>
            {hasUpdate && !isUpdatingApp && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-slate-950/15">
                Update Baru
              </span>
            )}
          </button>

          {updateMessage && !hasUpdate && (
            <p className="text-xs font-medium text-emerald-300 mt-1">
              {updateMessage}
            </p>
          )}
        </div>
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-800 text-center text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
        <p>© {new Date().getFullYear()} BK SMK Negeri 1 Bunyu. Hak Cipta Dilindungi.</p>
        <p className="flex items-center gap-1.5 text-amber-300/80">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          Sistem Resmi Bimbingan & Konseling SMKN 1 Bunyu
        </p>
      </footer>
    </div>
  );
};
