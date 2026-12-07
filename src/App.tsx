import React, { useState, useEffect, useCallback } from 'react';
import { usePWAUpdate } from './hooks/usePWAUpdate';
import { SplashScreen } from './components/SplashScreen';
import { LandingPage } from './components/LandingPage';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { DataSiswaView } from './components/DataSiswaView';
import { AbsenSiswaView } from './components/AbsenSiswaView';
import { KonselingView } from './components/KonselingView';
import { JurnalHarianView } from './components/JurnalHarianView';
import { PenilaianHarianView } from './components/PenilaianHarianView';
import { KolaborasiView } from './components/KolaborasiView';
import { AbsensiIbadahView } from './components/AbsensiIbadahView';
import { AgendaBKView } from './components/AgendaBKView';
import { InstallModal } from './components/InstallModal';
import { BackupRestoreModal } from './components/BackupRestoreModal';

import { TataTertibView } from './components/TataTertibView';

import {
  Siswa,
  Absensi,
  Konseling,
  JurnalHarian,
  PenilaianHarian,
  TataTertibDocument,
  KolaborasiGuru,
  AbsensiIbadah,
  AgendaBK,
  ActiveTab
} from './types';

import {
  initDatabase,
  getAllSiswa,
  saveSiswa,
  deleteSiswa,
  saveSiswaBatch,
  getAllAbsensi,
  saveAbsensiBatch,
  deleteAbsensi,
  getAllKonseling,
  saveKonseling,
  deleteKonseling,
  getAllJurnal,
  saveJurnal,
  deleteJurnal,
  getAllPenilaian,
  savePenilaian,
  deletePenilaian,
  getAllTataTertib,
  saveTataTertib,
  deleteTataTertib,
  getAllKolaborasi,
  saveKolaborasi,
  deleteKolaborasi,
  getAllAbsensiIbadah,
  saveAbsensiIbadahBatch,
  deleteAbsensiIbadah,
  getAllAgendaBK,
  saveAgendaBK,
  deleteAgendaBK,
  exportDatabaseJSON
} from './db/indexedDB';

import { useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Unsubscribe } from 'firebase/firestore';
import { auth } from './firebase';
import {
  ensureUserProfile,
  getSavedProfiles,
  pushLocalDatabaseToCloud,
  registerWithUsernamePassword,
  removeSavedProfile,
  resetUserPassword,
  saveCloudBatch,
  saveCloudDoc,
  deleteCloudDoc,
  SavedUserProfile,
  signInWithIdentifierPassword,
  signInWithGooglePopup,
  signOutCloud,
  subscribeUserDatabase,
  clearCloudMetaCache,
} from './services/firestoreSync';
import { exportMultiSheetDatabaseExcel, parseExcelFile } from './utils/excelUtils';

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [inMainApp, setInMainApp] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  // Network Online/Offline
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Dark Mode
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('bk_dark_mode') === 'true';
  });

  // PWA Install Prompt
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [canInstallPWA, setCanInstallPWA] = useState(false);

  // Modals
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Database State
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  const [absensiList, setAbsensiList] = useState<Absensi[]>([]);
  const [konselingList, setKonselingList] = useState<Konseling[]>([]);
  const [jurnalList, setJurnalList] = useState<JurnalHarian[]>([]);
  const [penilaianList, setPenilaianList] = useState<PenilaianHarian[]>([]);
  const [tataTertibList, setTataTertibList] = useState<TataTertibDocument[]>([]);
  const [kolaborasiList, setKolaborasiList] = useState<KolaborasiGuru[]>([]);
  const [ibadahList, setIbadahList] = useState<AbsensiIbadah[]>([]);
  const [agendaBKList, setAgendaBKList] = useState<AgendaBK[]>([]);

  // Firebase Auth & Real-time Cloud Sync State
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [syncErrorMsg, setSyncErrorMsg] = useState<string | null>(null);
  const [authSuccessMsg, setAuthSuccessMsg] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [savedProfiles, setSavedProfiles] = useState<SavedUserProfile[]>(() => getSavedProfiles());
  const syncUnsubRef = useRef<Unsubscribe | null>(null);
  const isRegisteringRef = useRef(false);

  // PWA Update Notification Hook
  const {
    hasUpdate,
    isChecking: isCheckingUpdate,
    isUpdating: isUpdatingApp,
    checkMessage: updateMessage,
    handleCheckOrApplyUpdate,
  } = usePWAUpdate();

  // PWA Install Prompt & Online/Offline Handler
  useEffect(() => {
    // Capture beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstallPWA(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Online/Offline Listeners
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Fetch Database Data
  const loadAllData = useCallback(async () => {
    const [sw, ab, ks, jr, pn, tt, kl, ib, ag] = await Promise.all([
      getAllSiswa(),
      getAllAbsensi(),
      getAllKonseling(),
      getAllJurnal(),
      getAllPenilaian(),
      getAllTataTertib(),
      getAllKolaborasi(),
      getAllAbsensiIbadah(),
      getAllAgendaBK()
    ]);
    setSiswaList(sw);
    setAbsensiList(ab);
    setKonselingList(ks);
    setJurnalList(jr);
    setPenilaianList(pn);
    setTataTertibList(tt);
    setKolaborasiList(kl);
    setIbadahList(ib);
    setAgendaBKList(ag);
  }, []);

  useEffect(() => {
    async function init() {
      await initDatabase();
      await loadAllData();
    }
    init();
  }, [loadAllData]);

  // Firebase Auth listener & Cross-Device Real-Time Sync
  useEffect(() => {
    let cancelled = false;
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (isRegisteringRef.current) {
        return;
      }

      if (syncUnsubRef.current) {
        syncUnsubRef.current();
        syncUnsubRef.current = null;
      }

      setCloudUser(user);
      setAuthReady(true);

      if (!user) {
        clearCloudMetaCache();
        setSyncStatus('local');
        setSyncErrorMsg(null);
        return;
      }

      setSyncStatus('syncing');
      setSyncErrorMsg(null);

      try {
        await ensureUserProfile(user);
        setSavedProfiles(getSavedProfiles());
        const localSnapshot = await exportDatabaseJSON();
        await pushLocalDatabaseToCloud(user.uid, localSnapshot, false);

        if (cancelled || auth.currentUser?.uid !== user.uid) return;

        syncUnsubRef.current = subscribeUserDatabase(
          user.uid,
          {
            onSiswa: setSiswaList,
            onAbsensi: setAbsensiList,
            onKonseling: setKonselingList,
            onJurnal: setJurnalList,
            onPenilaian: setPenilaianList,
            onTataTertib: setTataTertibList,
            onKolaborasi: setKolaborasiList,
            onAbsensiIbadah: setIbadahList,
            onAgendaBK: setAgendaBKList,
            onSyncActivity: () => {
              setSyncStatus('synced');
              setSyncErrorMsg(null);
            },
          },
          () => {
            setSyncStatus('error');
            setSyncErrorMsg('Gangguan sinkronisasi sementara. Data tetap tersimpan lokal.');
          }
        );
      } catch (err) {
        if (!cancelled) {
          setSyncStatus('error');
          setSyncErrorMsg(
            err instanceof Error ? 'Sinkronisasi cloud gagal sementara.' : 'Sinkronisasi tertunda.'
          );
        }
      }
    });

    return () => {
      cancelled = true;
      unsubAuth();
      if (syncUnsubRef.current) {
        syncUnsubRef.current();
        syncUnsubRef.current = null;
      }
    };
  }, []);

  const mapAuthErrorMessage = (err: any, fallback: string): string => {
    const code = err?.code || '';
    switch (code) {
      case 'auth/email-already-in-use':
        return 'Username ini sudah terdaftar. Gunakan username lain atau masuk menggunakan akun yang sudah ada.';
      case 'auth/invalid-email':
        return 'Format username tidak valid.';
      case 'auth/weak-password':
        return 'Password terlalu lemah. Gunakan minimal 6 karakter.';
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Username atau password salah. Silakan periksa kembali.';
      case 'auth/user-not-found':
        return 'Akun belum terdaftar. Silakan simpan registrasi terlebih dahulu.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan login. Tunggu sebentar lalu coba lagi.';
      case 'auth/network-request-failed':
        return 'Koneksi internet diperlukan untuk menyimpan akun baru atau verifikasi password.';
      case 'auth/popup-blocked':
        return 'Popup login diblokir browser. Izinkan popup untuk login Google.';
      default:
        return fallback;
    }
  };

  const handleRegisterUser = async (username: string, nama: string, password: string): Promise<boolean> => {
    if (isSigningIn) return false;
    setIsSigningIn(true);
    setSyncErrorMsg(null);
    setAuthSuccessMsg(null);
    isRegisteringRef.current = true;
    try {
      await registerWithUsernamePassword(username, nama, password);
      setSavedProfiles(getSavedProfiles());
      setCloudUser(null);
      setSyncStatus('local');
      setAuthSuccessMsg('Data pengguna berhasil disimpan! Klik nama Anda di bawah lalu masukkan password untuk masuk.');
      return true;
    } catch (err: any) {
      setSyncErrorMsg(mapAuthErrorMessage(err, 'Gagal menyimpan registrasi. Periksa kembali data yang dimasukkan.'));
      return false;
    } finally {
      isRegisteringRef.current = false;
      setIsSigningIn(false);
    }
  };

  const handleUnlockProfile = async (profile: SavedUserProfile, password: string): Promise<boolean> => {
    if (isSigningIn) return false;
    setIsSigningIn(true);
    setSyncErrorMsg(null);
    setAuthSuccessMsg(null);
    try {
      await signInWithIdentifierPassword(profile.loginEmail, password, profile.nama, profile.username);
      setSavedProfiles(getSavedProfiles());
      setInMainApp(true);
      return true;
    } catch (err: any) {
      setSyncErrorMsg(mapAuthErrorMessage(err, 'Gagal masuk. Periksa kembali password Anda.'));
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleEmailLogin = async (usernameOrEmail: string, password: string): Promise<boolean> => {
    if (isSigningIn) return false;
    setIsSigningIn(true);
    setSyncErrorMsg(null);
    setAuthSuccessMsg(null);
    try {
      await signInWithIdentifierPassword(usernameOrEmail, password);
      setSavedProfiles(getSavedProfiles());
      setInMainApp(true);
      return true;
    } catch (err: any) {
      setSyncErrorMsg(mapAuthErrorMessage(err, 'Gagal masuk. Periksa kembali username dan password Anda.'));
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRemoveSavedProfile = (uid: string) => {
    setSavedProfiles(removeSavedProfile(uid));
  };

  const handleResetPassword = async (email: string, usernameHint?: string): Promise<boolean> => {
    if (isSigningIn) return false;
    setIsSigningIn(true);
    setSyncErrorMsg(null);
    setAuthSuccessMsg(null);
    try {
      await resetUserPassword(email);
      const label = usernameHint ? ` untuk akun ${usernameHint}` : '';
      setAuthSuccessMsg(
        `Link atur ulang password${label} telah dikirim ke email terdaftar. Silakan periksa Kotak Masuk atau folder Spam.`
      );
      return true;
    } catch (err: any) {
      setSyncErrorMsg(
        mapAuthErrorMessage(err, 'Gagal mengirim link reset password. Pastikan koneksi internet aktif.')
      );
      return false;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleCloudSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setSyncErrorMsg(null);
    setAuthSuccessMsg(null);
    try {
      await signInWithGooglePopup();
      setSavedProfiles(getSavedProfiles());
      setInMainApp(true);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setSyncErrorMsg(null);
      } else {
        setSyncErrorMsg(mapAuthErrorMessage(err, 'Gagal login dengan Google. Pastikan internet aktif.'));
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleCloudSignOut = async () => {
    if (syncUnsubRef.current) {
      syncUnsubRef.current();
      syncUnsubRef.current = null;
    }
    await signOutCloud();
    setSyncStatus('local');
    setSyncErrorMsg(null);
    setAuthSuccessMsg(null);
    setInMainApp(false);
  };

  // Dark / Emerald-White Theme Class Handler
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('theme-emerald-white');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('theme-emerald-white');
    }
    localStorage.setItem('bk_dark_mode', String(darkMode));
  }, [darkMode]);

  // Trigger PWA Installation
  const handleTriggerPWAInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log('User response to install prompt:', outcome);
      setDeferredPrompt(null);
      setCanInstallPWA(false);
    } else {
      setIsInstallModalOpen(true);
    }
  };

  // Excel Handlers
  const handleImportExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const parsed = await parseExcelFile(file);
      if (parsed.siswa.length > 0) {
        await saveSiswaBatch(parsed.siswa);
        if (cloudUser) void saveCloudBatch(cloudUser.uid, 'siswa', parsed.siswa);
      }
      if (parsed.absensi.length > 0) {
        await saveAbsensiBatch(parsed.absensi);
        if (cloudUser) void saveCloudBatch(cloudUser.uid, 'absensi', parsed.absensi);
      }
      if (parsed.konseling.length > 0) {
        for (const k of parsed.konseling) await saveKonseling(k);
        if (cloudUser) void saveCloudBatch(cloudUser.uid, 'konseling', parsed.konseling);
      }
      await loadAllData();
      alert(`Import berhasil! Diimpor ${parsed.siswa.length} data siswa dari file Excel.`);
    } catch (err) {
      alert('Gagal mengimpor file Excel. Pastikan format tabel sesuai.');
    }
  };

  const handleExportFullExcel = () => {
    exportMultiSheetDatabaseExcel({
      siswa: siswaList,
      absensi: absensiList,
      konseling: konselingList,
      jurnal: jurnalList,
      penilaian: penilaianList
    });
  };

  // Tata Tertib Handlers
  const handleAddTataTertib = async (item: TataTertibDocument) => {
    setTataTertibList(prev => {
      const idx = prev.findIndex(x => x.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = item;
        return copy;
      }
      return [item, ...prev];
    });
    await saveTataTertib(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'tataTertib', item);
    await loadAllData();
  };

  const handleDeleteTataTertib = async (id: string) => {
    setTataTertibList(prev => prev.filter(x => x.id !== id));
    await deleteTataTertib(id);
    if (cloudUser) void deleteCloudDoc(cloudUser.uid, 'tataTertib', id);
    await loadAllData();
  };

  // Siswa Handlers
  const handleAddSiswa = async (item: Siswa) => {
    setSiswaList(prev => [...prev, item]);
    await saveSiswa(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'siswa', item);
    await loadAllData();
  };

  const handleSaveSiswaBatch = async (items: Siswa[]) => {
    await saveSiswaBatch(items);
    if (cloudUser) void saveCloudBatch(cloudUser.uid, 'siswa', items);
    await loadAllData();
  };

  const handleUpdateSiswa = async (item: Siswa) => {
    setSiswaList(prev => prev.map(x => x.id === item.id ? item : x));
    await saveSiswa(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'siswa', item);
    await loadAllData();
  };

  const handleDeleteSiswa = async (id: string) => {
    setSiswaList(prev => prev.filter(x => x.id !== id));
    await deleteSiswa(id);
    if (cloudUser) void deleteCloudDoc(cloudUser.uid, 'siswa', id);
    await loadAllData();
  };

  // Absensi Handlers
  const handleSaveAbsensiBatch = async (items: Absensi[]) => {
    await saveAbsensiBatch(items);
    if (cloudUser) void saveCloudBatch(cloudUser.uid, 'absensi', items);
    await loadAllData();
  };

  const handleDeleteAbsensi = async (id: string) => {
    setAbsensiList(prev => prev.filter(x => x.id !== id));
    await deleteAbsensi(id);
    if (cloudUser) void deleteCloudDoc(cloudUser.uid, 'absensi', id);
    await loadAllData();
  };

  // Konseling Handlers
  const handleAddKonseling = async (item: Konseling) => {
    setKonselingList(prev => [item, ...prev]);
    await saveKonseling(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'konseling', item);
    await loadAllData();
  };

  const handleUpdateKonseling = async (item: Konseling) => {
    setKonselingList(prev => prev.map(x => x.id === item.id ? item : x));
    await saveKonseling(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'konseling', item);
    await loadAllData();
  };

  const handleDeleteKonseling = async (id: string) => {
    setKonselingList(prev => prev.filter(x => x.id !== id));
    await deleteKonseling(id);
    if (cloudUser) void deleteCloudDoc(cloudUser.uid, 'konseling', id);
    await loadAllData();
  };

  // Jurnal Handlers
  const handleAddJurnal = async (item: JurnalHarian) => {
    setJurnalList(prev => [item, ...prev]);
    await saveJurnal(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'jurnal', item);
    await loadAllData();
  };

  const handleUpdateJurnal = async (item: JurnalHarian) => {
    setJurnalList(prev => prev.map(x => x.id === item.id ? item : x));
    await saveJurnal(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'jurnal', item);
    await loadAllData();
  };

  const handleDeleteJurnal = async (id: string) => {
    setJurnalList(prev => prev.filter(x => x.id !== id));
    await deleteJurnal(id);
    if (cloudUser) void deleteCloudDoc(cloudUser.uid, 'jurnal', id);
    await loadAllData();
  };

  // Penilaian Handlers
  const handleAddPenilaian = async (item: PenilaianHarian) => {
    setPenilaianList(prev => [item, ...prev]);
    await savePenilaian(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'penilaian', item);
    await loadAllData();
  };

  const handleUpdatePenilaian = async (item: PenilaianHarian) => {
    setPenilaianList(prev => prev.map(x => x.id === item.id ? item : x));
    await savePenilaian(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'penilaian', item);
    await loadAllData();
  };

  const handleDeletePenilaian = async (id: string) => {
    setPenilaianList(prev => prev.filter(x => x.id !== id));
    await deletePenilaian(id);
    if (cloudUser) void deleteCloudDoc(cloudUser.uid, 'penilaian', id);
    await loadAllData();
  };

  // Kolaborasi Handlers
  const handleSaveKolaborasi = async (item: KolaborasiGuru) => {
    setKolaborasiList(prev => {
      const idx = prev.findIndex(x => x.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = item;
        return copy;
      }
      return [item, ...prev];
    });
    await saveKolaborasi(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'kolaborasi', item);
    await loadAllData();
  };

  const handleDeleteKolaborasi = async (id: string) => {
    setKolaborasiList(prev => prev.filter(x => x.id !== id));
    await deleteKolaborasi(id);
    if (cloudUser) void deleteCloudDoc(cloudUser.uid, 'kolaborasi', id);
    await loadAllData();
  };

  // Absensi Ibadah Handlers
  const handleSaveIbadahBatch = async (items: AbsensiIbadah[]) => {
    await saveAbsensiIbadahBatch(items);
    if (cloudUser) void saveCloudBatch(cloudUser.uid, 'absensiIbadah', items);
    await loadAllData();
  };

  const handleDeleteIbadah = async (id: string) => {
    setIbadahList(prev => prev.filter(x => x.id !== id));
    await deleteAbsensiIbadah(id);
    if (cloudUser) void deleteCloudDoc(cloudUser.uid, 'absensiIbadah', id);
    await loadAllData();
  };

  // Agenda BK Handlers
  const handleSaveAgendaBK = async (item: AgendaBK) => {
    setAgendaBKList(prev => {
      const idx = prev.findIndex(x => x.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = item;
        return copy;
      }
      return [item, ...prev];
    });
    await saveAgendaBK(item);
    if (cloudUser) void saveCloudDoc(cloudUser.uid, 'agendaBK', item);
    await loadAllData();
  };

  const handleDeleteAgendaBK = async (id: string) => {
    setAgendaBKList(prev => prev.filter(x => x.id !== id));
    await deleteAgendaBK(id);
    if (cloudUser) void deleteCloudDoc(cloudUser.uid, 'agendaBK', id);
    await loadAllData();
  };

  return (
    <div className="min-h-screen bg-[#071533] text-slate-100 flex flex-col font-sans selection:bg-amber-400 selection:text-slate-900">
      {/* 1. Splash Screen (Initial 2 seconds) */}
      {showSplash && (
        <SplashScreen onFinish={() => setShowSplash(false)} />
      )}

      {/* 2. Landing Page or Main Application View */}
      {!inMainApp || !cloudUser ? (
        <LandingPage
          onEnterApp={() => setInMainApp(true)}
          onInstallClick={() => setIsInstallModalOpen(true)}
          canInstallPWA={canInstallPWA}
          isOnline={isOnline}
          hasUpdate={hasUpdate}
          isCheckingUpdate={isCheckingUpdate}
          isUpdatingApp={isUpdatingApp}
          updateMessage={updateMessage}
          onCheckOrApplyUpdate={handleCheckOrApplyUpdate}
          cloudUser={cloudUser}
          authReady={authReady}
          syncStatus={syncStatus}
          isSigningIn={isSigningIn}
          syncErrorMsg={syncErrorMsg}
          authSuccessMsg={authSuccessMsg}
          savedProfiles={savedProfiles}
          onRegisterUser={handleRegisterUser}
          onUnlockProfile={handleUnlockProfile}
          onEmailLogin={handleEmailLogin}
          onResetPassword={handleResetPassword}
          onRemoveSavedProfile={handleRemoveSavedProfile}
          onCloudSignIn={handleCloudSignIn}
          onCloudSignOut={handleCloudSignOut}
          onClearAuthFeedback={() => {
            setSyncErrorMsg(null);
            setAuthSuccessMsg(null);
          }}
        />
      ) : (
        <div className="flex flex-col min-h-screen">
          {/* Header */}
          <Header
            activeTab={activeTab}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenInstall={() => setIsInstallModalOpen(true)}
            onOpenBackupModal={() => setIsBackupModalOpen(true)}
            onGoHome={() => setInMainApp(false)}
            isOnline={isOnline}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode(!darkMode)}
            onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            hasUpdate={hasUpdate}
            isUpdatingApp={isUpdatingApp}
            onCheckOrApplyUpdate={handleCheckOrApplyUpdate}
            cloudUser={cloudUser}
            syncStatus={syncStatus}
            isSigningIn={isSigningIn}
            onCloudSignIn={handleCloudSignIn}
            onCloudSignOut={handleCloudSignOut}
          />

          {/* Main Body */}
          <div className="flex-1 flex flex-col max-w-7xl w-full mx-auto p-2.5 sm:p-6 pb-16 md:pb-6">
            {/* Horizontal Navigation & Panel */}
            <Sidebar
              activeTab={activeTab}
              onNavigate={(tab) => setActiveTab(tab)}
              isMobileOpen={isMobileMenuOpen}
              onCloseMobile={() => setIsMobileMenuOpen(false)}
              onOpenInstall={() => setIsInstallModalOpen(true)}
              onOpenBackupModal={() => setIsBackupModalOpen(true)}
              onGoHome={() => setInMainApp(false)}
              isOnline={isOnline}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode(!darkMode)}
              cloudUser={cloudUser}
              syncStatus={syncStatus}
              isSigningIn={isSigningIn}
              onCloudSignIn={handleCloudSignIn}
              onCloudSignOut={handleCloudSignOut}
            />

            {/* Active Content View */}
            <main className="flex-1 w-full min-w-0 overflow-x-hidden">
              {activeTab === 'dashboard' && (
                <DashboardView
                  siswa={siswaList}
                  absensi={absensiList}
                  konseling={konselingList}
                  jurnal={jurnalList}
                  penilaian={penilaianList}
                  onNavigate={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'tatatertib' && (
                <TataTertibView
                  tataTertibList={tataTertibList}
                  onAddTataTertib={handleAddTataTertib}
                  onDeleteTataTertib={handleDeleteTataTertib}
                />
              )}

              {activeTab === 'siswa' && (
                <DataSiswaView
                  siswaList={siswaList}
                  onAddSiswa={handleAddSiswa}
                  onAddSiswaBatch={handleSaveSiswaBatch}
                  onUpdateSiswa={handleUpdateSiswa}
                  onDeleteSiswa={handleDeleteSiswa}
                  onImportExcel={handleImportExcelFile}
                  onExportExcel={handleExportFullExcel}
                />
              )}

              {activeTab === 'absensi' && (
                <AbsenSiswaView
                  siswaList={siswaList}
                  absensiList={absensiList}
                  onSaveAbsensiBatch={handleSaveAbsensiBatch}
                  onDeleteAbsensi={handleDeleteAbsensi}
                  onExportExcel={handleExportFullExcel}
                />
              )}

              {activeTab === 'absensi_ibadah' && (
                <AbsensiIbadahView
                  siswaList={siswaList}
                  ibadahList={ibadahList}
                  onSaveIbadahBatch={handleSaveIbadahBatch}
                  onDeleteIbadah={handleDeleteIbadah}
                />
              )}

              {activeTab === 'agenda_bk' && (
                <AgendaBKView
                  siswaList={siswaList}
                  agendaList={agendaBKList}
                  onSaveAgenda={handleSaveAgendaBK}
                  onDeleteAgenda={handleDeleteAgendaBK}
                />
              )}

              {activeTab === 'konseling' && (
                <KonselingView
                  siswaList={siswaList}
                  konselingList={konselingList}
                  onAddKonseling={handleAddKonseling}
                  onUpdateKonseling={handleUpdateKonseling}
                  onDeleteKonseling={handleDeleteKonseling}
                  onAddSiswaBatch={handleSaveSiswaBatch}
                />
              )}

              {activeTab === 'jurnal' && (
                <JurnalHarianView
                  jurnalList={jurnalList}
                  onAddJurnal={handleAddJurnal}
                  onUpdateJurnal={handleUpdateJurnal}
                  onDeleteJurnal={handleDeleteJurnal}
                />
              )}

              {activeTab === 'konseling_xi_tpmg' && (
                <KonselingView
                  siswaList={siswaList}
                  konselingList={konselingList}
                  onAddKonseling={handleAddKonseling}
                  onUpdateKonseling={handleUpdateKonseling}
                  onDeleteKonseling={handleDeleteKonseling}
                  onAddSiswaBatch={handleSaveSiswaBatch}
                  filterKelas="XI TPMG"
                  allowClasses={['XI TPMG']}
                  viewTitle="Bimbingan Konseling XI TPMG"
                />
              )}

              {activeTab === 'kolaborasi' && (
                <KolaborasiView
                  siswaList={siswaList}
                  kolaborasiList={kolaborasiList}
                  onSaveKolaborasi={handleSaveKolaborasi}
                  onDeleteKolaborasi={handleDeleteKolaborasi}
                />
              )}

              {activeTab === 'penilaian' && (
                <PenilaianHarianView
                  siswaList={siswaList}
                  penilaianList={penilaianList}
                  onAddPenilaian={handleAddPenilaian}
                  onUpdatePenilaian={handleUpdatePenilaian}
                  onDeletePenilaian={handleDeletePenilaian}
                  onExportExcel={handleExportFullExcel}
                />
              )}
            </main>
          </div>
        </div>
      )}

      {/* Global Modals */}
      <InstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        deferredPrompt={deferredPrompt}
        onTriggerInstall={handleTriggerPWAInstall}
      />

      <BackupRestoreModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
        onRefreshData={loadAllData}
        cloudUserUid={cloudUser?.uid || null}
      />

      {/* Offline Status Floating Toast Indicator */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 sm:left-auto sm:right-4 z-50 flex items-center gap-3 rounded-2xl bg-amber-500/95 backdrop-blur-md px-4 py-2.5 text-xs font-bold text-slate-950 shadow-2xl border border-amber-300">
          <span className="relative flex h-3 w-3 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-950 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-slate-900"></span>
          </span>
          <div>
            <div className="font-black tracking-tight">Mode Offline Aktif</div>
            <div className="text-[10px] text-slate-900/90 font-medium">Aplikasi & database lokal tetap bekerja penuh tanpa kuota/internet</div>
          </div>
        </div>
      )}
    </div>
  );
}
