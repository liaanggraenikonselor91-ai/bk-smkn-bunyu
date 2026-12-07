import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  deleteDoc,
  Timestamp,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  Absensi,
  AbsensiIbadah,
  AgendaBK,
  AppDatabase,
  JurnalHarian,
  KolaborasiGuru,
  Konseling,
  PenilaianHarian,
  Siswa,
  TataTertibDocument,
} from '../types';
import { BKStoreName, getAllTataTertib, replaceStoreCache } from '../db/indexedDB';

export const CLOUD_COLLECTIONS: BKStoreName[] = [
  'siswa',
  'absensi',
  'konseling',
  'jurnal',
  'penilaian',
  'tataTertib',
  'kolaborasi',
  'absensiIbadah',
  'agendaBK',
];

const cloudMetaCache = new Map<string, { ownerId: string; createdAt: Timestamp }>();

export function clearCloudMetaCache(): void {
  cloudMetaCache.clear();
}

export function toSafeDocId(rawId: string): string {
  const cleaned = String(rawId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 200);
  return cleaned || `doc_${Date.now()}`;
}

function clamp(val: unknown, fallback: string, maxLen: number): string {
  const s = typeof val === 'string' ? val : val == null ? fallback : String(val);
  return s.slice(0, maxLen);
}

function clampNonEmpty(val: unknown, fallback: string, maxLen: number): string {
  const s = clamp(val, fallback, maxLen).trim();
  return s.length > 0 ? s.slice(0, maxLen) : fallback.slice(0, maxLen);
}

async function compressImageDataUrl(dataUrl: string, maxLen = 780000): Promise<string> {
  if (!dataUrl || dataUrl.length <= maxLen || !dataUrl.startsWith('data:image/')) {
    return dataUrl.length <= maxLen ? dataUrl : '';
  }
  if (typeof document === 'undefined') {
    return '';
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxWidth = 1024;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('');
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let compressed = canvas.toDataURL('image/jpeg', 0.72);
        if (compressed.length > maxLen) {
          compressed = canvas.toDataURL('image/jpeg', 0.5);
        }
        resolve(compressed.length <= maxLen ? compressed : '');
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = dataUrl;
  });
}

async function buildPayload(
  colName: BKStoreName,
  rawItem: any,
  userId: string
): Promise<{ docId: string; data: Record<string, any> }> {
  const docId = toSafeDocId(rawItem?.id || `item_${Date.now()}`);
  const id = clampNonEmpty(rawItem?.id, docId, 200);

  switch (colName) {
    case 'siswa': {
      const item = rawItem as Siswa;
      const data: Record<string, any> = {
        id,
        nomor: clampNonEmpty(item.nomor, '-', 50),
        nama: clampNonEmpty(item.nama, 'Tanpa Nama', 200),
        kelas: clampNonEmpty(item.kelas, '-', 60),
        jurusan: clampNonEmpty(item.jurusan, '-', 60),
        ownerId: userId,
      };
      if (item.jenisKelamin === 'L' || item.jenisKelamin === 'P') {
        data.jenisKelamin = item.jenisKelamin;
      }
      if (item.noHp) data.noHp = clamp(item.noHp, '', 40);
      if (item.namaWali) data.namaWali = clamp(item.namaWali, '', 200);
      return { docId, data };
    }

    case 'absensi': {
      const item = rawItem as Absensi;
      const validStatus = ['Hadir', 'Sakit', 'Izin', 'Alpha', 'Terlambat'].includes(item.status)
        ? item.status
        : 'Hadir';
      const data: Record<string, any> = {
        id,
        tanggal: clampNonEmpty(item.tanggal, new Date().toISOString().split('T')[0], 20),
        siswaId: clampNonEmpty(item.siswaId, id, 200),
        namaSiswa: clampNonEmpty(item.namaSiswa, 'Siswa', 200),
        kelas: clampNonEmpty(item.kelas, '-', 60),
        status: validStatus,
        ownerId: userId,
      };
      if (item.catatan !== undefined && item.catatan !== null) {
        data.catatan = clamp(item.catatan, '', 1000);
      }
      return { docId, data };
    }

    case 'konseling': {
      const item = rawItem as Konseling;
      const data: Record<string, any> = {
        id,
        tanggal: clampNonEmpty(item.tanggal, new Date().toISOString().split('T')[0], 20),
        siswaId: clampNonEmpty(item.siswaId, id, 200),
        namaSiswa: clampNonEmpty(item.namaSiswa, 'Siswa', 200),
        kelas: clampNonEmpty(item.kelas, '-', 60),
        permasalahan: clampNonEmpty(item.permasalahan, '-', 5000),
        tindakLanjut: clamp(item.tindakLanjut, '', 5000),
        statusPenyelesaian: clampNonEmpty(item.statusPenyelesaian, 'Dalam Proses', 100),
        guruBK: clampNonEmpty(item.guruBK, 'Tim BK SMKN 1 Bunyu', 200),
        ownerId: userId,
      };
      if (item.fotoDokumentasi) {
        const safeFoto = await compressImageDataUrl(item.fotoDokumentasi, 800000);
        if (safeFoto) {
          data.fotoDokumentasi = safeFoto;
        }
      }
      return { docId, data };
    }

    case 'jurnal': {
      const item = rawItem as JurnalHarian;
      return {
        docId,
        data: {
          id,
          tanggal: clampNonEmpty(item.tanggal, new Date().toISOString().split('T')[0], 20),
          aktivitas: clampNonEmpty(item.aktivitas, '-', 1000),
          catatan: clamp(item.catatan, '', 5000),
          guruBK: clampNonEmpty(item.guruBK, 'Tim BK SMKN 1 Bunyu', 200),
          ownerId: userId,
        },
      };
    }

    case 'penilaian': {
      const item = rawItem as PenilaianHarian;
      const numVal = Number(item.nilai);
      const safeNilai = Number.isFinite(numVal) ? Math.min(100, Math.max(0, numVal)) : 0;
      return {
        docId,
        data: {
          id,
          tanggal: clampNonEmpty(item.tanggal, new Date().toISOString().split('T')[0], 20),
          siswaId: clampNonEmpty(item.siswaId, id, 200),
          namaSiswa: clampNonEmpty(item.namaSiswa, 'Siswa', 200),
          kelas: clampNonEmpty(item.kelas, '-', 60),
          mataPelajaran: clampNonEmpty(item.mataPelajaran, 'Bimbingan Konseling', 200),
          nilai: safeNilai,
          keterangan: clamp(item.keterangan, '', 2000),
          ownerId: userId,
        },
      };
    }

    case 'tataTertib': {
      const item = rawItem as TataTertibDocument;
      const rawFileData = typeof item.fileData === 'string' ? item.fileData : '';
      const safeFileData = rawFileData.length <= 820000 ? rawFileData : '';
      const data: Record<string, any> = {
        id,
        fileName: clampNonEmpty(item.fileName, 'Dokumen Tata Tertib', 300),
        fileData: safeFileData,
        uploadedAt: clampNonEmpty(item.uploadedAt, new Date().toISOString(), 64),
        ownerId: userId,
      };
      if (item.fileSizeFormatted) {
        data.fileSizeFormatted = clamp(item.fileSizeFormatted, '', 64);
      }
      if (item.extractedText) {
        data.extractedText = clamp(item.extractedText, '', 280000);
      }
      return { docId, data };
    }

    case 'kolaborasi': {
      const item = rawItem as KolaborasiGuru;
      const validStatus = ['Dalam Proses', 'Solusi Disepakati', 'Selesai', 'Tindak Lanjut'].includes(
        item.statusPenyelesaian
      )
        ? item.statusPenyelesaian
        : 'Dalam Proses';
      const data: Record<string, any> = {
        id,
        tanggal: clampNonEmpty(item.tanggal, new Date().toISOString().split('T')[0], 20),
        siswaId: clampNonEmpty(item.siswaId, id, 200),
        namaSiswa: clampNonEmpty(item.namaSiswa, 'Siswa', 200),
        kelas: clampNonEmpty(item.kelas, '-', 60),
        mitraKolaborasi: clampNonEmpty(item.mitraKolaborasi, 'Wali Kelas', 200),
        namaRekanGuru: clampNonEmpty(item.namaRekanGuru, '-', 200),
        bentukKolaborasi: clampNonEmpty(item.bentukKolaborasi, '-', 300),
        permasalahan: clampNonEmpty(item.permasalahan, '-', 5000),
        rencanaSolusi: clamp(item.rencanaSolusi, '', 5000),
        statusPenyelesaian: validStatus,
        guruBK: clampNonEmpty(item.guruBK, 'Tim BK SMKN 1 Bunyu', 200),
        ownerId: userId,
      };
      if (item.fotoDokumentasi) {
        const safeFoto = await compressImageDataUrl(item.fotoDokumentasi, 800000);
        if (safeFoto) {
          data.fotoDokumentasi = safeFoto;
        }
      }
      return { docId, data };
    }

    case 'absensiIbadah': {
      const item = rawItem as AbsensiIbadah;
      const validStatus = ['Hadir', 'Sakit', 'Izin', 'Alpha', 'Terlambat'].includes(item.status)
        ? item.status
        : 'Hadir';
      const data: Record<string, any> = {
        id,
        tanggal: clampNonEmpty(item.tanggal, new Date().toISOString().split('T')[0], 20),
        jenisIbadah: clampNonEmpty(item.jenisIbadah, 'Kegiatan Keagamaan', 100),
        siswaId: clampNonEmpty(item.siswaId, id, 200),
        namaSiswa: clampNonEmpty(item.namaSiswa, 'Siswa', 200),
        kelas: clampNonEmpty(item.kelas, '-', 60),
        status: validStatus,
        ownerId: userId,
      };
      if (item.catatan !== undefined && item.catatan !== null) {
        data.catatan = clamp(item.catatan, '', 1000);
      }
      return { docId, data };
    }

    case 'agendaBK': {
      const item = rawItem as AgendaBK;
      const validStatus = ['Rencana', 'Terlaksana', 'Dibatalkan', 'Dijadwalkan Ulang'].includes(
        item.status
      )
        ? item.status
        : 'Rencana';
      const data: Record<string, any> = {
        id,
        tanggal: clampNonEmpty(item.tanggal, new Date().toISOString().split('T')[0], 20),
        kategori: clampNonEmpty(item.kategori, 'Sesi Konseling Individu', 120),
        keterangan: clampNonEmpty(item.keterangan, '-', 5000),
        status: validStatus,
        guruBK: clampNonEmpty(item.guruBK, 'Tim BK SMKN 1 Bunyu', 200),
        ownerId: userId,
      };
      if (item.jam) data.jam = clamp(item.jam, '', 20);
      if (item.siswaId) data.siswaId = clamp(item.siswaId, '', 200);
      if (item.namaSiswa) data.namaSiswa = clamp(item.namaSiswa, '', 200);
      if (item.kelas) data.kelas = clamp(item.kelas, '', 60);
      if (item.lokasi) data.lokasi = clamp(item.lokasi, '', 200);
      return { docId, data };
    }
  }
}

function stripCloudMetadata(colName: BKStoreName, docData: Record<string, any>): any {
  const { ownerId: _ownerId, updatedAt: _updatedAt, createdAt, ...rest } = docData;
  if ((colName === 'siswa' || colName === 'kolaborasi') && createdAt instanceof Timestamp) {
    return {
      ...rest,
      createdAt: createdAt.toDate().toISOString(),
    };
  }
  return rest;
}

export interface SavedUserProfile {
  uid: string;
  username: string;
  nama: string;
  loginEmail: string;
  photoURL?: string;
  lastUsedAt: string;
}

const SAVED_PROFILES_KEY = 'bk_saved_profiles_v1';

/**
 * Converts any user-chosen username (including spaces or '@', e.g. "Lia Anggraeni@91")
 * deterministically into a valid RFC-5322 email identifier for Firebase Auth,
 * so both HP and Laptop map the exact same username to the same Firebase account.
 */
export function usernameToInternalEmail(username: string): string {
  const normalized = username.trim().toLowerCase().replace(/\s+/g, ' ');
  const slug = normalized.replace(/[^a-z0-9]/g, '').slice(0, 24) || 'user';

  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x01000193);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');

  return `u_${slug}_${hex1}${hex2}@bk-smkn1bunyu.app`;
}

export function getSavedProfiles(): SavedUserProfile[] {
  try {
    const raw = localStorage.getItem(SAVED_PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p: any) => p && typeof p.uid === 'string' && typeof (p.nama || p.username) === 'string')
      .map((p: any) => ({
        uid: p.uid,
        username: p.username || p.nama || '',
        nama: p.nama || p.username || 'Pengguna BK',
        loginEmail: p.loginEmail || p.email || '',
        photoURL: p.photoURL || '',
        lastUsedAt: p.lastUsedAt || new Date().toISOString(),
      }))
      .filter((p) => Boolean(p.loginEmail));
  } catch {
    return [];
  }
}

export function upsertSavedProfile(
  profile: Omit<SavedUserProfile, 'lastUsedAt'>
): SavedUserProfile[] {
  const list = getSavedProfiles();
  const nextItem: SavedUserProfile = {
    uid: profile.uid,
    username: profile.username.trim() || profile.nama.trim() || 'Pengguna BK',
    nama: profile.nama.trim() || profile.username.trim() || 'Pengguna BK',
    loginEmail: profile.loginEmail.trim(),
    photoURL: profile.photoURL || '',
    lastUsedAt: new Date().toISOString(),
  };
  const filtered = list.filter(
    (p) => p.uid !== nextItem.uid && p.loginEmail.toLowerCase() !== nextItem.loginEmail.toLowerCase()
  );
  const updated = [nextItem, ...filtered];
  try {
    localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return updated;
}

export function removeSavedProfile(uid: string): SavedUserProfile[] {
  const updated = getSavedProfiles().filter((p) => p.uid !== uid);
  try {
    localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  if (result.user.email) {
    const nama = result.user.displayName || 'Pengguna BK';
    upsertSavedProfile({
      uid: result.user.uid,
      username: nama,
      nama,
      loginEmail: result.user.email,
      photoURL: result.user.photoURL || '',
    });
  }
  return result.user;
}

export async function registerWithUsernamePassword(
  username: string,
  nama: string,
  password: string
): Promise<SavedUserProfile> {
  const cleanUsername = username.trim();
  const cleanNama = nama.trim();
  const internalEmail = usernameToInternalEmail(cleanUsername);

  const cred = await createUserWithEmailAndPassword(auth, internalEmail, password);
  await updateProfile(cred.user, { displayName: cleanNama });
  await ensureUserProfile(cred.user, cleanNama, cleanUsername);

  const savedProfile: SavedUserProfile = {
    uid: cred.user.uid,
    username: cleanUsername,
    nama: cleanNama,
    loginEmail: internalEmail,
    photoURL: cred.user.photoURL || '',
    lastUsedAt: new Date().toISOString(),
  };
  upsertSavedProfile(savedProfile);

  // Sign out immediately after registration so initial dashboard displays only Nama Pengguna and asks for password on click
  clearCloudMetaCache();
  await signOut(auth);

  return savedProfile;
}

export async function signInWithIdentifierPassword(
  identifierOrEmail: string,
  password: string,
  fallbackNama?: string,
  fallbackUsername?: string
): Promise<User> {
  const trimmed = identifierOrEmail.trim();
  const isInternalEmail = trimmed.endsWith('@bk-smkn1bunyu.app');
  const primaryEmail = isInternalEmail ? trimmed : usernameToInternalEmail(trimmed);

  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, primaryEmail, password);
  } catch (err: any) {
    // Fallback if user entered an actual legacy email address instead of a username
    if (!isInternalEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      cred = await signInWithEmailAndPassword(auth, trimmed, password);
    } else {
      throw err;
    }
  }

  let resolvedNama = cred.user.displayName || fallbackNama || '';
  if (!resolvedNama) {
    try {
      const snap = await getDoc(doc(db, 'users', cred.user.uid));
      if (snap.exists() && typeof snap.data().displayName === 'string') {
        resolvedNama = snap.data().displayName;
      }
    } catch {
      // ignore fallback lookup error
    }
  }
  if (!resolvedNama) {
    resolvedNama = fallbackUsername || 'Pengguna BK';
  }
  if (!cred.user.displayName && resolvedNama) {
    try {
      await updateProfile(cred.user, { displayName: resolvedNama });
    } catch {
      // ignore
    }
  }

  upsertSavedProfile({
    uid: cred.user.uid,
    username: fallbackUsername || (!isInternalEmail ? trimmed : resolvedNama),
    nama: resolvedNama,
    loginEmail: cred.user.email || primaryEmail,
    photoURL: cred.user.photoURL || '',
  });

  return cred.user;
}

export async function resetUserPassword(email: string): Promise<void> {
  const cleanEmail = email.trim();
  await sendPasswordResetEmail(auth, cleanEmail);
}

export async function signOutCloud(): Promise<void> {
  clearCloudMetaCache();
  await signOut(auth);
}

export async function ensureUserProfile(
  user: User,
  preferredNama?: string,
  preferredUsername?: string
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const existingSaved = getSavedProfiles().find((p) => p.uid === user.uid);
  const resolvedNama = clamp(
    preferredNama || user.displayName || existingSaved?.nama || 'Pengguna BK',
    'Pengguna BK',
    150
  );
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existingData = snap.data();
      const finalNama = clamp(
        preferredNama || user.displayName || existingData.displayName || existingSaved?.nama || 'Pengguna BK',
        'Pengguna BK',
        150
      );
      if (user.email) {
        upsertSavedProfile({
          uid: user.uid,
          username: preferredUsername || existingSaved?.username || finalNama,
          nama: finalNama,
          loginEmail: user.email,
          photoURL: user.photoURL || '',
        });
      }
      await setDoc(ref, {
        uid: user.uid,
        email: clampNonEmpty(user.email, 'user@bk-smkn1bunyu.app', 254),
        displayName: finalNama,
        photoURL: clamp(user.photoURL, '', 1000),
        createdAt: existingData.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      if (user.email) {
        upsertSavedProfile({
          uid: user.uid,
          username: preferredUsername || existingSaved?.username || resolvedNama,
          nama: resolvedNama,
          loginEmail: user.email,
          photoURL: user.photoURL || '',
        });
      }
      await setDoc(ref, {
        uid: user.uid,
        email: clampNonEmpty(user.email, 'user@bk-smkn1bunyu.app', 254),
        displayName: resolvedNama,
        photoURL: clamp(user.photoURL, '', 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCloudDoc(
  userId: string,
  colName: BKStoreName,
  rawItem: any
): Promise<void> {
  const { docId, data } = await buildPayload(colName, rawItem, userId);
  const cacheKey = `${userId}/${colName}/${docId}`;
  const path = `users/${userId}/${colName}/${docId}`;
  const ref = doc(db, 'users', userId, colName, docId);

  try {
    let existingMeta = cloudMetaCache.get(cacheKey);
    if (!existingMeta) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const snapData = snap.data();
        if (snapData.createdAt instanceof Timestamp) {
          existingMeta = { ownerId: snapData.ownerId || userId, createdAt: snapData.createdAt };
          cloudMetaCache.set(cacheKey, existingMeta);
        }
      }
    }

    await setDoc(ref, {
      ...data,
      ownerId: existingMeta ? existingMeta.ownerId : userId,
      createdAt: existingMeta ? existingMeta.createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCloudBatch(
  userId: string,
  colName: BKStoreName,
  items: any[]
): Promise<void> {
  if (!items || items.length === 0) return;
  const colPath = `users/${userId}/${colName}`;

  try {
    // Ensure we have existing timestamps cached if any doc isn't in cloudMetaCache
    const uncachedIds = items
      .map((item) => toSafeDocId(item?.id || ''))
      .filter((docId) => !cloudMetaCache.has(`${userId}/${colName}/${docId}`));

    if (uncachedIds.length > 0) {
      const existingSnap = await getDocs(query(collection(db, 'users', userId, colName), limit(500)));
      existingSnap.forEach((d) => {
        const dData = d.data();
        if (dData.createdAt instanceof Timestamp) {
          cloudMetaCache.set(`${userId}/${colName}/${d.id}`, {
            ownerId: dData.ownerId || userId,
            createdAt: dData.createdAt,
          });
        }
      });
    }

    for (let i = 0; i < items.length; i += 350) {
      const chunk = items.slice(i, i + 350);
      const batch = writeBatch(db);
      for (const rawItem of chunk) {
        const { docId, data } = await buildPayload(colName, rawItem, userId);
        const cacheKey = `${userId}/${colName}/${docId}`;
        const existingMeta = cloudMetaCache.get(cacheKey);
        const ref = doc(db, 'users', userId, colName, docId);
        batch.set(ref, {
          ...data,
          ownerId: existingMeta ? existingMeta.ownerId : userId,
          createdAt: existingMeta ? existingMeta.createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, colPath);
  }
}

export async function deleteCloudDoc(
  userId: string,
  colName: BKStoreName,
  rawId: string
): Promise<void> {
  const docId = toSafeDocId(rawId);
  const path = `users/${userId}/${colName}/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, colName, docId));
    cloudMetaCache.delete(`${userId}/${colName}/${docId}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearCloudAllData(userId: string): Promise<void> {
  for (const colName of CLOUD_COLLECTIONS) {
    const colPath = `users/${userId}/${colName}`;
    try {
      const snap = await getDocs(query(collection(db, 'users', userId, colName), limit(500)));
      if (snap.empty) continue;
      const docs = snap.docs;
      for (let i = 0; i < docs.length; i += 350) {
        const batch = writeBatch(db);
        docs.slice(i, i + 350).forEach((d) => {
          batch.delete(d.ref);
          cloudMetaCache.delete(`${userId}/${colName}/${d.id}`);
        });
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, colPath);
    }
  }
}

export async function pushLocalDatabaseToCloud(
  userId: string,
  localData: Partial<AppDatabase>,
  overwriteExisting = false
): Promise<void> {
  const entries: { col: BKStoreName; list: any[] | undefined }[] = [
    { col: 'siswa', list: localData.siswa },
    { col: 'absensi', list: localData.absensi },
    { col: 'konseling', list: localData.konseling },
    { col: 'jurnal', list: localData.jurnal },
    { col: 'penilaian', list: localData.penilaian },
    { col: 'tataTertib', list: localData.tataTertib },
    { col: 'kolaborasi', list: localData.kolaborasi },
    { col: 'absensiIbadah', list: localData.absensiIbadah },
    { col: 'agendaBK', list: localData.agendaBK },
  ];

  for (const { col, list } of entries) {
    if (!list || list.length === 0) continue;

    if (overwriteExisting) {
      await saveCloudBatch(userId, col, list);
      continue;
    }

    // Merge mode on sign-in: push local items that don't yet exist in Firestore
    const colPath = `users/${userId}/${col}`;
    try {
      const existingSnap = await getDocs(query(collection(db, 'users', userId, col), limit(500)));
      const existingIds = new Set<string>();
      existingSnap.forEach((d) => {
        existingIds.add(d.id);
        const dData = d.data();
        if (dData.createdAt instanceof Timestamp) {
          cloudMetaCache.set(`${userId}/${col}/${d.id}`, {
            ownerId: dData.ownerId || userId,
            createdAt: dData.createdAt,
          });
        }
      });

      const missingInCloud = list.filter((item) => !existingIds.has(toSafeDocId(item?.id || '')));
      if (missingInCloud.length > 0) {
        await saveCloudBatch(userId, col, missingInCloud);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colPath);
    }
  }
}

export interface CloudSyncCallbacks {
  onSiswa: (items: Siswa[]) => void;
  onAbsensi: (items: Absensi[]) => void;
  onKonseling: (items: Konseling[]) => void;
  onJurnal: (items: JurnalHarian[]) => void;
  onPenilaian: (items: PenilaianHarian[]) => void;
  onTataTertib: (items: TataTertibDocument[]) => void;
  onKolaborasi: (items: KolaborasiGuru[]) => void;
  onAbsensiIbadah: (items: AbsensiIbadah[]) => void;
  onAgendaBK: (items: AgendaBK[]) => void;
  onSyncActivity?: () => void;
}

export function subscribeUserDatabase(
  userId: string,
  callbacks: CloudSyncCallbacks,
  onError?: (err: unknown) => void
): Unsubscribe {
  const unsubscribes: Unsubscribe[] = [];

  const setterMap: Record<BKStoreName, (items: any[]) => void> = {
    siswa: callbacks.onSiswa,
    absensi: callbacks.onAbsensi,
    konseling: callbacks.onKonseling,
    jurnal: callbacks.onJurnal,
    penilaian: callbacks.onPenilaian,
    tataTertib: callbacks.onTataTertib,
    kolaborasi: callbacks.onKolaborasi,
    absensiIbadah: callbacks.onAbsensiIbadah,
    agendaBK: callbacks.onAgendaBK,
  };

  for (const colName of CLOUD_COLLECTIONS) {
    const colPath = `users/${userId}/${colName}`;
    const q = query(collection(db, 'users', userId, colName), limit(500));

    const unsub = onSnapshot(
      q,
      async (snapshot) => {
        let items: any[] = [];
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.createdAt instanceof Timestamp) {
            cloudMetaCache.set(`${userId}/${colName}/${docSnap.id}`, {
              ownerId: data.ownerId || userId,
              createdAt: data.createdAt,
            });
          }
          items.push(stripCloudMetadata(colName, data));
        });

        // Preserve local oversized fileData for TataTertib documents if cloud only stored text/metadata
        if (colName === 'tataTertib' && items.length > 0) {
          try {
            const localTT = await getAllTataTertib();
            const localMap = new Map(localTT.map((t) => [t.id, t]));
            items = items.map((docItem: TataTertibDocument) => {
              if (!docItem.fileData && localMap.get(docItem.id)?.fileData) {
                return { ...docItem, fileData: localMap.get(docItem.id)!.fileData };
              }
              return docItem;
            });
          } catch {
            // ignore local cache lookup error
          }
        }

        await replaceStoreCache(colName, items);
        setterMap[colName](items);
        callbacks.onSyncActivity?.();
      },
      (err) => {
        if (onError) onError(err);
        handleFirestoreError(err, OperationType.LIST, colPath);
      }
    );

    unsubscribes.push(unsub);
  }

  return () => {
    unsubscribes.forEach((u) => u());
  };
}
