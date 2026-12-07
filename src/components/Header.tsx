import React from 'react';
import { Download, Database, Moon, Sun, Wifi, WifiOff, Menu, Home, RefreshCw, Cloud, LogIn, LogOut } from 'lucide-react';
import { User } from 'firebase/auth';
import { ActiveTab } from '../types';
import type { CloudSyncStatus } from '../App';

interface HeaderProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  onOpenInstall: () => void;
  onOpenBackupModal: () => void;
  onGoHome: () => void;
  isOnline: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onToggleMobileMenu: () => void;
  hasUpdate?: boolean;
  isUpdatingApp?: boolean;
  onCheckOrApplyUpdate?: () => void;
  cloudUser?: User | null;
  syncStatus?: CloudSyncStatus;
  isSigningIn?: boolean;
  onCloudSignIn?: () => void;
  onCloudSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onNavigate,
  onOpenInstall,
  onOpenBackupModal,
  onGoHome,
  isOnline,
  darkMode,
  onToggleDarkMode,
  onToggleMobileMenu,
  hasUpdate = false,
  isUpdatingApp = false,
  onCheckOrApplyUpdate,
  cloudUser = null,
  syncStatus = 'local',
  isSigningIn = false,
  onCloudSignIn,
  onCloudSignOut
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#071533]/90 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-3.5 transition-colors">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Left branding */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileMenu}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 md:hidden"
            title="Menu Navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div
            onClick={onGoHome}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-white/10 p-1 border border-amber-400/40 shadow-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <img src="/logo-konselor.svg" alt="Logo Konselor BK" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-sm font-black text-white tracking-tight leading-none group-hover:text-amber-300 transition-colors">
                BK SMKN 1 BUNYU
              </h1>
              <span className="text-[10px] text-amber-300/80 font-medium hidden sm:block">
                Bimbingan Konseling SMK Negeri 1 Bunyu
              </span>
            </div>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Status Badge */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300">
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-400">Offline Mode</span>
              </>
            )}
          </div>

          {/* Persistent Update Notification Button */}
          {hasUpdate && onCheckOrApplyUpdate && (
            <button
              onClick={onCheckOrApplyUpdate}
              disabled={isUpdatingApp}
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-md shadow-amber-500/30 transition-all flex items-center gap-1.5 active:scale-95 disabled:opacity-75"
              title="Ada pembaruan aplikasi — klik Cek Update untuk memperbarui"
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-600 opacity-85"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-700"></span>
              </span>
              <RefreshCw className={`w-3.5 h-3.5 ${isUpdatingApp ? 'animate-spin' : ''}`} />
              <span>{isUpdatingApp ? 'Memperbarui...' : 'Cek Update'}</span>
            </button>
          )}

          {/* Cloud Sync / Google Account Button */}
          {onCloudSignIn && (
            cloudUser ? (
              <button
                type="button"
                onClick={onCloudSignOut}
                className="header-action-btn header-sync-btn px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 text-xs font-bold transition-all flex items-center gap-1.5"
                title={`Tersinkron ke ${cloudUser.email} — Klik untuk keluar`}
              >
                {cloudUser.photoURL ? (
                  <img
                    src={cloudUser.photoURL}
                    alt={cloudUser.displayName || 'Akun'}
                    className="w-4 h-4 rounded-full shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Cloud className="w-4 h-4 text-emerald-300" />
                )}
                <span className="hidden lg:inline">
                  {syncStatus === 'syncing' ? 'Sync...' : syncStatus === 'error' ? 'Sync Error' : 'Sinkron Aktif'}
                </span>
                <LogOut className="w-3.5 h-3.5 hidden sm:inline opacity-80" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onCloudSignIn}
                disabled={isSigningIn}
                className="header-action-btn header-sync-btn px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-70"
                title="Login Google untuk sinkronisasi otomatis HP & Laptop"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden md:inline">{isSigningIn ? 'Menghubungkan...' : 'Sinkron HP/Laptop'}</span>
              </button>
            )
          )}

          {/* Backup Restore Button */}
          <button
            onClick={onOpenBackupModal}
            className="header-action-btn header-backup-btn p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-amber-300 border border-slate-700/60 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Backup & Restore Database JSON"
          >
            <Database className="w-4 h-4" />
            <span className="hidden md:inline">Backup DB</span>
          </button>

          {/* Theme Mode Toggle (Navy Gelap / Hijau Putih Gradien) */}
          <button
            onClick={onToggleDarkMode}
            className="header-action-btn header-theme-btn px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700/60 transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
            title="Ganti Mode Tema Tampilan (Navy Gelap / Smooth Hijau Putih)"
          >
            {darkMode ? (
              <>
                <Sun className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-emerald-300 hidden xl:inline">Mode Hijau Putih</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-amber-300" />
                <span className="text-xs font-bold text-amber-200 hidden xl:inline">Mode Navy Gelap</span>
              </>
            )}
          </button>

          {/* Install App Button */}
          <button
            onClick={onOpenInstall}
            className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-md shadow-amber-500/20 transition-all flex items-center gap-1.5 active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Install App</span>
          </button>

          {/* Landing Page Home Link */}
          <button
            onClick={onGoHome}
            className="header-action-btn header-home-btn p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-all hidden sm:flex items-center gap-1"
            title="Halaman Depan (Landing)"
          >
            <Home className="w-4 h-4 text-amber-300" />
          </button>
        </div>
      </div>
    </header>
  );
};
