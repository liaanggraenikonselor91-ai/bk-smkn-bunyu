import { useState, useEffect, useCallback, useRef } from 'react';
import { registerSW } from 'virtual:pwa-register';

const UPDATE_AVAILABLE_KEY = 'bk_pwa_update_available';
const UPDATE_INFO_KEY = 'bk_pwa_update_info';
const CURRENT_BUILD_ID = import.meta.env.VITE_APP_BUILD_ID || 'dev';

export interface PWAUpdateInfo {
  detectedAt: string;
  remoteBuildId?: string;
  remoteBuildTime?: string;
}

interface VersionPayload {
  buildId?: string;
  buildTime?: string;
}

function readStoredUpdateState(): { hasUpdate: boolean; info: PWAUpdateInfo | null } {
  try {
    const pending = localStorage.getItem(UPDATE_AVAILABLE_KEY) === 'true';
    if (!pending) {
      return { hasUpdate: false, info: null };
    }
    const rawInfo = localStorage.getItem(UPDATE_INFO_KEY);
    if (rawInfo) {
      const parsed: PWAUpdateInfo = JSON.parse(rawInfo);
      // Only auto-clear if the currently running bundle already matches the remote build ID
      if (parsed.remoteBuildId && parsed.remoteBuildId === CURRENT_BUILD_ID) {
        localStorage.removeItem(UPDATE_AVAILABLE_KEY);
        localStorage.removeItem(UPDATE_INFO_KEY);
        return { hasUpdate: false, info: null };
      }
      return { hasUpdate: true, info: parsed };
    }
    return { hasUpdate: true, info: { detectedAt: new Date().toISOString() } };
  } catch {
    return { hasUpdate: false, info: null };
  }
}

export function usePWAUpdate() {
  const initialState = readStoredUpdateState();
  const [hasUpdate, setHasUpdate] = useState<boolean>(initialState.hasUpdate);
  const [updateInfo, setUpdateInfo] = useState<PWAUpdateInfo | null>(initialState.info);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [checkMessage, setCheckMessage] = useState<string | null>(null);

  const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | undefined>(undefined);
  const registrationRef = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const messageTimerRef = useRef<number | null>(null);

  const markUpdateAvailable = useCallback((remote?: VersionPayload) => {
    setHasUpdate(true);
    setCheckMessage(null);
    setUpdateInfo((prev) => {
      const next: PWAUpdateInfo = {
        detectedAt: prev?.detectedAt || new Date().toISOString(),
        remoteBuildId: remote?.buildId ?? prev?.remoteBuildId,
        remoteBuildTime: remote?.buildTime ?? prev?.remoteBuildTime,
      };
      try {
        localStorage.setItem(UPDATE_AVAILABLE_KEY, 'true');
        localStorage.setItem(UPDATE_INFO_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const clearTemporaryMessageLater = useCallback(() => {
    if (messageTimerRef.current) {
      window.clearTimeout(messageTimerRef.current);
    }
    messageTimerRef.current = window.setTimeout(() => {
      setCheckMessage(null);
    }, 5000);
  }, []);

  const fetchRemoteVersion = useCallback(async (): Promise<VersionPayload | null> => {
    if (!navigator.onLine) return null;
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
        },
      });
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) return null;
      const data: VersionPayload = await res.json();
      return data;
    } catch {
      return null;
    }
  }, []);

  const runBackgroundCheck = useCallback(async (): Promise<boolean> => {
    if (!navigator.onLine) return false;
    let found = false;

    try {
      if (registrationRef.current) {
        await registrationRef.current.update();
        if (registrationRef.current.waiting) {
          markUpdateAvailable();
          found = true;
        }
      } else if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          registrationRef.current = reg;
          await reg.update();
          if (reg.waiting) {
            markUpdateAvailable();
            found = true;
          }
        }
      }
    } catch {
      // Ignore transient SW update check errors
    }

    const remote = await fetchRemoteVersion();
    if (remote?.buildId && remote.buildId !== CURRENT_BUILD_ID) {
      markUpdateAvailable(remote);
      found = true;
    }

    return found;
  }, [fetchRemoteVersion, markUpdateAvailable]);

  // Register Service Worker in prompt mode and watch for updates
  useEffect(() => {
    let intervalId: number | undefined;

    if (import.meta.env.DEV && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const reg of registrations) {
          const scriptUrl =
            reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || '';
          if (scriptUrl.includes('dev-sw.js')) {
            void reg.unregister();
          }
        }
      }).catch(() => {});
    }

    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          markUpdateAvailable();
        },
        onRegisteredSW(_swUrl, registration) {
          if (!registration) return;
          registrationRef.current = registration;

          if (registration.waiting) {
            markUpdateAvailable();
          }

          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                markUpdateAvailable();
              }
            });
          });

          // Initial check & periodic background check every 3 minutes
          void runBackgroundCheck();
          intervalId = window.setInterval(() => {
            void runBackgroundCheck();
          }, 3 * 60 * 1000);
        },
        onRegisterError(error) {
          console.warn('[PWA] SW registration failed:', error);
        },
      });
      updateSWRef.current = updateSW;
    } catch (err) {
      console.warn('[PWA] registerSW error:', err);
    }

    // Check when installed PWA returns to foreground or reconnects
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void runBackgroundCheck();
      }
    };
    const handleFocus = () => {
      void runBackgroundCheck();
    };
    const handleOnline = () => {
      void runBackgroundCheck();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      if (intervalId) window.clearInterval(intervalId);
      if (messageTimerRef.current) window.clearTimeout(messageTimerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, [markUpdateAvailable, runBackgroundCheck]);

  const applyPendingUpdate = useCallback(async () => {
    setIsUpdating(true);
    setCheckMessage(null);

    try {
      localStorage.removeItem(UPDATE_AVAILABLE_KEY);
      localStorage.removeItem(UPDATE_INFO_KEY);
    } catch {
      // Ignore storage errors
    }
    setHasUpdate(false);
    setUpdateInfo(null);

    try {
      let reg = registrationRef.current;
      if (!reg && 'serviceWorker' in navigator) {
        reg = await navigator.serviceWorker.getRegistration();
        registrationRef.current = reg;
      }

      if (reg) {
        await reg.update().catch(() => {});

        // Wait briefly if a new SW is still installing
        if (!reg.waiting && reg.installing) {
          await new Promise<void>((resolve) => {
            const installing = reg!.installing;
            if (!installing) {
              resolve();
              return;
            }
            const timer = window.setTimeout(resolve, 3500);
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' || installing.state === 'redundant') {
                window.clearTimeout(timer);
                resolve();
              }
            });
          });
        }

        if (reg.waiting) {
          if (updateSWRef.current) {
            // Fallback reload if controllerchange doesn't reload promptly
            const fallbackTimer = window.setTimeout(() => {
              window.location.reload();
            }, 2000);
            try {
              await updateSWRef.current(true);
            } finally {
              window.clearTimeout(fallbackTimer);
            }
            return;
          }

          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          await new Promise<void>((resolve) => {
            const onControllerChange = () => {
              navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
              resolve();
            };
            navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
            window.setTimeout(resolve, 1500);
          });
        }
      } else if (updateSWRef.current) {
        await updateSWRef.current(true);
        return;
      }
    } catch (err) {
      console.warn('[PWA] Failed while applying update:', err);
    }

    window.location.reload();
  }, []);

  const handleCheckOrApplyUpdate = useCallback(async () => {
    if (isUpdating || isChecking) return;

    // If a persistent update notification is active, clicking "Cek Update" applies it & clears the notification
    if (hasUpdate) {
      await applyPendingUpdate();
      return;
    }

    // Manual check when no notification is currently shown
    if (!navigator.onLine) {
      setCheckMessage('Sedang offline. Hubungkan ke internet untuk cek update.');
      clearTemporaryMessageLater();
      return;
    }

    setIsChecking(true);
    setCheckMessage(null);
    try {
      const found = await runBackgroundCheck();
      if (found) {
        await applyPendingUpdate();
      } else {
        setCheckMessage('Aplikasi sudah menggunakan versi terbaru.');
        clearTemporaryMessageLater();
      }
    } finally {
      setIsChecking(false);
    }
  }, [applyPendingUpdate, clearTemporaryMessageLater, hasUpdate, isChecking, isUpdating, runBackgroundCheck]);

  return {
    hasUpdate,
    updateInfo,
    isChecking,
    isUpdating,
    checkMessage,
    handleCheckOrApplyUpdate,
  };
}
