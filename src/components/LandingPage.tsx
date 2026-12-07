import React, { useEffect, useState } from 'react';
import {
  Download,
  ArrowRight,
  Wifi,
  WifiOff,
  CheckCircle2,
  RefreshCw,
  BellRing,
  Cloud,
  LogIn,
  LogOut,
  UserPlus,
  Lock,
  User as UserIcon,
  BadgeCheck,
  Save,
  Eye,
  EyeOff,
  Trash2,
  KeyRound,
} from 'lucide-react';
import { User } from 'firebase/auth';
import type { CloudSyncStatus } from '../App';
import type { SavedUserProfile } from '../services/firestoreSync';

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
  cloudUser?: User | null;
  authReady?: boolean;
  syncStatus?: CloudSyncStatus;
  isSigningIn?: boolean;
  syncErrorMsg?: string | null;
  authSuccessMsg?: string | null;
  savedProfiles?: SavedUserProfile[];
  onRegisterUser?: (username: string, email: string, password: string) => Promise<boolean>;
  onUnlockProfile?: (profile: SavedUserProfile, password: string) => Promise<boolean>;
  onEmailLogin?: (email: string, password: string) => Promise<boolean>;
  onResetPassword?: (email: string, usernameHint?: string) => Promise<boolean>;
  onRemoveSavedProfile?: (uid: string) => void;
  onCloudSignIn?: () => void;
  onCloudSignOut?: () => void;
  onClearAuthFeedback?: () => void;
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
  onCheckOrApplyUpdate,
  cloudUser = null,
  authReady = false,
  syncStatus = 'local',
  isSigningIn = false,
  syncErrorMsg = null,
  authSuccessMsg = null,
  savedProfiles = [],
  onRegisterUser,
  onUnlockProfile,
  onEmailLogin,
  onResetPassword,
  onRemoveSavedProfile,
  onCloudSignIn,
  onCloudSignOut,
  onClearAuthFeedback,
}) => {
  const [authView, setAuthView] = useState<'profiles' | 'register' | 'login'>(() =>
    savedProfiles.length > 0 ? 'profiles' : 'register'
  );
  const [selectedProfileUid, setSelectedProfileUid] = useState<string | null>(
    savedProfiles[0]?.uid || null
  );

  // Form states
  const [regUsername, setRegUsername] = useState('');
  const [regNama, setRegNama] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [unlockPassword, setUnlockPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showUnlockPassword, setShowUnlockPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (savedProfiles.length === 0 && authView === 'profiles') {
      setAuthView('register');
    } else if (savedProfiles.length > 0 && !savedProfiles.some((p) => p.uid === selectedProfileUid)) {
      setSelectedProfileUid(savedProfiles[0].uid);
    }
  }, [savedProfiles, authView, selectedProfileUid]);

  const switchAuthView = (nextView: 'profiles' | 'register' | 'login') => {
    setAuthView(nextView);
    setLocalError(null);
    onClearAuthFeedback?.();
  };

  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (regUsername.trim().length < 3) {
      setLocalError('Username minimal 3 karakter.');
      return;
    }
    if (regNama.trim().length < 2) {
      setLocalError('Nama minimal 2 karakter.');
      return;
    }
    if (regPassword.length < 6) {
      setLocalError('Password minimal 6 karakter.');
      return;
    }
    if (!onRegisterUser) return;
    const ok = await onRegisterUser(regUsername, regNama, regPassword);
    if (ok) {
      setRegUsername('');
      setRegNama('');
      setRegPassword('');
      setUnlockPassword('');
      setAuthView('profiles');
    }
  };

  const handleSubmitUnlock = async (e: React.FormEvent, profile: SavedUserProfile) => {
    e.preventDefault();
    setLocalError(null);
    if (!unlockPassword) {
      setLocalError('Masukkan password Anda terlebih dahulu.');
      return;
    }
    if (!onUnlockProfile) return;
    const ok = await onUnlockProfile(profile, unlockPassword);
    if (ok) {
      setUnlockPassword('');
    }
  };

  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!loginIdentifier.trim() || !loginPassword) {
      setLocalError('Masukkan username dan password dengan benar.');
      return;
    }
    if (!onEmailLogin) return;
    const ok = await onEmailLogin(loginIdentifier, loginPassword);
    if (ok) {
      setLoginPassword('');
    }
  };

  const handleForgotPasswordProfile = async (profile: SavedUserProfile) => {
    setLocalError(null);
    onClearAuthFeedback?.();
    if (!onResetPassword) return;
    await onResetPassword(profile.loginEmail, profile.nama);
  };

  const activeUsername =
    cloudUser?.displayName ||
    savedProfiles.find((p) => p.uid === cloudUser?.uid)?.nama ||
    'Pengguna BK';
  const displayedError = localError || syncErrorMsg;
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-800/75 via-emerald-600/65 to-teal-700/70 backdrop-blur-xl text-slate-100 flex flex-col justify-between selection:bg-amber-400 selection:text-slate-900 relative overflow-hidden">
      {/* Background ambient lighting effects */}
      <div className="absolute -top-40 -left-40 w-[30rem] h-[30rem] bg-emerald-400/25 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute top-1/2 -right-40 w-[35rem] h-[35rem] bg-teal-300/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute -bottom-40 left-1/3 w-[30rem] h-[30rem] bg-emerald-500/20 rounded-full blur-[100px] pointer-events-none"></div>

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
                ? 'landing-badge-online bg-emerald-950/40 border-emerald-300/40'
                : 'landing-badge-offline bg-amber-950/45 border-amber-300/45'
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
        <div className="landing-hero-status-badge inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-emerald-950/35 border border-emerald-200/40 backdrop-blur-md shadow-lg mb-8 animate-bounce-slow">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-300 animate-ping"></span>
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
          .landing-badge-online {
            color: #ecfdf5 !important;
            text-shadow: 0 1px 2px rgba(2, 6, 23, 0.35);
          }
          .landing-badge-online svg {
            color: #6ee7b7 !important;
          }
          .landing-badge-offline {
            color: #fef3c7 !important;
            text-shadow: 0 1px 2px rgba(2, 6, 23, 0.35);
          }
          .landing-badge-offline svg {
            color: #fcd34d !important;
          }
          .landing-hero-status-badge {
            color: #f0fdf4 !important;
            text-shadow: 0 1px 2px rgba(2, 6, 23, 0.45);
          }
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

        {/* Action & Auth Gate Section */}
        <div className="flex flex-col items-center justify-center gap-3 w-full max-w-md">
          {!authReady ? (
            <div className="w-full p-4 rounded-2xl bg-slate-950/60 border border-emerald-200/30 backdrop-blur-md text-xs text-emerald-100 font-semibold">
              Memeriksa sesi pengguna...
            </div>
          ) : cloudUser ? (
            <>
              {/* Signed-in User Card (Username only, no email displayed) */}
              <div className="w-full p-3.5 rounded-2xl bg-slate-950/65 border border-emerald-200/35 backdrop-blur-md shadow-xl text-left">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {cloudUser.photoURL ? (
                      <img
                        src={cloudUser.photoURL}
                        alt={activeUsername}
                        className="w-10 h-10 rounded-full border-2 border-emerald-300/70 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 font-black text-sm flex items-center justify-center shrink-0 shadow">
                        {activeUsername.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider font-bold text-emerald-200/80">
                        Pengguna Aktif
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-white truncate">
                          {activeUsername}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          syncStatus === 'synced'
                            ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/40'
                            : syncStatus === 'syncing'
                            ? 'bg-amber-500/30 text-amber-200 border border-amber-400/40'
                            : 'bg-rose-500/30 text-rose-200 border border-rose-400/40'
                        }`}>
                          {syncStatus === 'synced'
                            ? 'Sinkron Aktif'
                            : syncStatus === 'syncing'
                            ? 'Menyinkronkan...'
                            : 'Mode Lokal'}
                        </span>
                      </div>
                    </div>
                  </div>
                  {onCloudSignOut && (
                    <button
                      type="button"
                      onClick={onCloudSignOut}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800/85 hover:bg-slate-700 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 border border-slate-600/60"
                      title="Kunci akun / ganti pengguna"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Kunci</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Tombol Utama */}
              <button
                onClick={onEnterApp}
                className="w-full px-8 py-4 rounded-xl text-base font-extrabold bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-xl shadow-amber-500/20 hover:shadow-amber-500/40 transition-all flex items-center justify-center gap-2 group active:scale-95"
              >
                <span>MASUK APLIKASI</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </>
          ) : (
            /* Registration / Saved Username Profile Selector / Password Login */
            <div className="w-full p-4 sm:p-5 rounded-2xl bg-slate-950/75 border border-emerald-200/35 backdrop-blur-xl shadow-2xl text-left">
              {authSuccessMsg && (
                <div className="mb-3 p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-100 text-xs font-semibold flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>{authSuccessMsg}</span>
                </div>
              )}

              {displayedError && (
                <div className="mb-3 p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-100 text-xs font-semibold">
                  {displayedError}
                </div>
              )}

              {/* VIEW 1: SAVED PROFILE CARDS (SHOWS ONLY NAMA PENGGUNA, NO EMAIL) */}
              {authView === 'profiles' && savedProfiles.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                        <UserIcon className="w-4 h-4 text-amber-300" />
                        <span>Pilih Pengguna</span>
                      </h2>
                      <p className="text-[11px] text-emerald-100/80 mt-0.5">
                        Klik nama Anda lalu masukkan password untuk masuk ke aplikasi.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {savedProfiles.map((profile) => {
                      const isSelected = selectedProfileUid === profile.uid;
                      const isLegacyEmailAccount = !profile.loginEmail.endsWith('@bk-smkn1bunyu.app');
                      return (
                        <div
                          key={profile.uid}
                          className={`rounded-xl border transition-all ${
                            isSelected
                              ? 'bg-slate-900/95 border-amber-400/70 shadow-lg'
                              : 'bg-slate-900/60 border-slate-700/70 hover:border-emerald-300/50'
                          }`}
                        >
                          <div className="flex items-center justify-between p-3 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedProfileUid(isSelected ? null : profile.uid);
                                setUnlockPassword('');
                                setLocalError(null);
                                onClearAuthFeedback?.();
                              }}
                              className="flex-1 flex items-center gap-3 text-left min-w-0"
                            >
                              {profile.photoURL ? (
                                <img
                                  src={profile.photoURL}
                                  alt={profile.nama}
                                  className="w-10 h-10 rounded-full border border-amber-300/60 shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 font-black text-sm flex items-center justify-center shrink-0 shadow">
                                  {profile.nama.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="text-sm font-extrabold text-white truncate">
                                  {profile.nama}
                                </div>
                                <div className="text-[11px] text-emerald-200/80 flex items-center gap-1">
                                  <Lock className="w-3 h-3 text-amber-300" />
                                  <span>{isSelected ? 'Masukkan password di bawah' : 'Ketuk untuk masuk'}</span>
                                </div>
                              </div>
                            </button>

                            {onRemoveSavedProfile && (
                              <button
                                type="button"
                                onClick={() => onRemoveSavedProfile(profile.uid)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors shrink-0"
                                title="Hapus nama pengguna dari perangkat ini"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {isSelected && (
                            <form
                              onSubmit={(e) => handleSubmitUnlock(e, profile)}
                              className="px-3 pb-3 pt-1 border-t border-slate-800 space-y-2.5"
                            >
                              <div className="relative">
                                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                  type={showUnlockPassword ? 'text' : 'password'}
                                  value={unlockPassword}
                                  onChange={(e) => setUnlockPassword(e.target.value)}
                                  placeholder={`Masukkan password ${profile.nama}`}
                                  autoFocus
                                  className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder-slate-400 outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowUnlockPassword((prev) => !prev)}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                                >
                                  {showUnlockPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                              </div>
                              <button
                                type="submit"
                                disabled={isSigningIn}
                                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-xs shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-70"
                              >
                                <KeyRound className="w-4 h-4" />
                                <span>{isSigningIn ? 'Memverifikasi...' : 'MASUK APLIKASI'}</span>
                              </button>
                              {isLegacyEmailAccount && onResetPassword && (
                                <div className="text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleForgotPasswordProfile(profile)}
                                    disabled={isSigningIn}
                                    className="text-[11px] font-semibold text-emerald-200 hover:text-amber-300 transition-colors disabled:opacity-60"
                                  >
                                    Lupa Password?
                                  </button>
                                </div>
                              )}
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => switchAuthView('register')}
                      className="text-amber-300 hover:text-amber-200 font-bold inline-flex items-center gap-1"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Registrasi Akun Baru</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchAuthView('login')}
                      className="text-emerald-200 hover:text-white font-semibold"
                    >
                      Masuk Akun Lain (Perangkat Baru)
                    </button>
                  </div>
                </div>
              )}

              {/* VIEW 2: REGISTRATION FORM (USERNAME, NAMA, PASSWORD — NO EMAIL REQUIRED) */}
              {authView === 'register' && (
                <form onSubmit={handleSubmitRegister} className="space-y-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-amber-300" />
                      <span>Registrasi Pengguna</span>
                    </h2>
                    <p className="text-[11px] text-emerald-100/80 mt-0.5">
                      Isi username, nama, dan password tanpa perlu memasukkan alamat email.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-emerald-100 mb-1">
                      Username
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        placeholder="Contoh: Lia Anggraeni@91"
                        required
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder-slate-400 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-emerald-100 mb-1">
                      Nama
                    </label>
                    <div className="relative">
                      <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={regNama}
                        onChange={(e) => setRegNama(e.target.value)}
                        placeholder="Contoh: Lia Anggraeni"
                        required
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder-slate-400 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-emerald-100 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        required
                        minLength={6}
                        className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder-slate-400 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                      >
                        {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSigningIn}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-xs shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-70"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSigningIn ? 'Menyimpan Data...' : 'SIMPAN DATA'}</span>
                  </button>

                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    {savedProfiles.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => switchAuthView('profiles')}
                        className="text-amber-300 hover:text-amber-200 font-bold"
                      >
                        ← Pilih Pengguna Tersimpan
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => switchAuthView('login')}
                        className="text-emerald-200 hover:text-white font-semibold"
                      >
                        Sudah punya akun? Masuk
                      </button>
                    )}

                    {onCloudSignIn && (
                      <button
                        type="button"
                        onClick={onCloudSignIn}
                        disabled={isSigningIn}
                        className="text-white hover:text-amber-200 font-bold inline-flex items-center gap-1"
                      >
                        <Cloud className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Login Google</span>
                      </button>
                    )}
                  </div>
                </form>
              )}

              {/* VIEW 3: LOGIN WITH USERNAME & PASSWORD (FOR SECOND DEVICE) */}
              {authView === 'login' && (
                <form onSubmit={handleSubmitLogin} className="space-y-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <LogIn className="w-4 h-4 text-emerald-300" />
                      <span>Masuk Akun Terdaftar</span>
                    </h2>
                    <p className="text-[11px] text-emerald-100/80 mt-0.5">
                      Masukkan username dan password yang telah disimpan untuk menyinkronkan perangkat ini.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-emerald-100 mb-1">
                      Username
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        placeholder="Contoh: Lia Anggraeni@91"
                        required
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder-slate-400 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-emerald-100 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Masukkan password Anda"
                        required
                        className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 focus:border-amber-400 text-xs text-white placeholder-slate-400 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                      >
                        {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSigningIn}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-xs shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-70"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{isSigningIn ? 'Memeriksa...' : 'MASUK APLIKASI'}</span>
                  </button>

                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    {savedProfiles.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => switchAuthView('profiles')}
                        className="text-amber-300 hover:text-amber-200 font-bold"
                      >
                        ← Pilih Pengguna Tersimpan
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => switchAuthView('register')}
                        className="text-amber-300 hover:text-amber-200 font-bold"
                      >
                        ← Daftar Akun Baru
                      </button>
                    )}

                    {onCloudSignIn && (
                      <button
                        type="button"
                        onClick={onCloudSignIn}
                        disabled={isSigningIn}
                        className="text-white hover:text-amber-200 font-bold inline-flex items-center gap-1"
                      >
                        <Cloud className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Login Google</span>
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Tombol Cek Update tepat di bawah area masuk */}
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
