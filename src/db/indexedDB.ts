import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Siswa, Absensi, Konseling, JurnalHarian, PenilaianHarian, TataTertibDocument, KolaborasiGuru, AbsensiIbadah, AgendaBK, AppDatabase } from '../types';

interface BKSchema extends DBSchema {
  siswa: {
    key: string;
    value: Siswa;
    indexes: { 'by-kelas': string; 'by-nama': string };
  };
  absensi: {
    key: string;
    value: Absensi;
    indexes: { 'by-tanggal': string; 'by-kelas': string };
  };
  konseling: {
    key: string;
    value: Konseling;
    indexes: { 'by-tanggal': string; 'by-kelas': string; 'by-status': string };
  };
  jurnal: {
    key: string;
    value: JurnalHarian;
    indexes: { 'by-tanggal': string };
  };
  penilaian: {
    key: string;
    value: PenilaianHarian;
    indexes: { 'by-kelas': string; 'by-mapel': string };
  };
  tataTertib: {
    key: string;
    value: TataTertibDocument;
  };
  kolaborasi: {
    key: string;
    value: KolaborasiGuru;
    indexes: { 'by-tanggal': string; 'by-kelas': string; 'by-status': string };
  };
  absensiIbadah: {
    key: string;
    value: AbsensiIbadah;
    indexes: { 'by-tanggal': string; 'by-jenis': string };
  };
  agendaBK: {
    key: string;
    value: AgendaBK;
    indexes: { 'by-tanggal': string; 'by-kategori': string };
  };
}

const DB_NAME = 'bk_smkn1_bunyu_db';
const DB_VERSION = 5; // Incremented to 5 for reliable schema and data clean state

let dbPromise: Promise<IDBPDatabase<BKSchema>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<BKSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Siswa Store
        if (!db.objectStoreNames.contains('siswa')) {
          const siswaStore = db.createObjectStore('siswa', { keyPath: 'id' });
          siswaStore.createIndex('by-kelas', 'kelas');
          siswaStore.createIndex('by-nama', 'nama');
        }
        // Absensi Store
        if (!db.objectStoreNames.contains('absensi')) {
          const absensiStore = db.createObjectStore('absensi', { keyPath: 'id' });
          absensiStore.createIndex('by-tanggal', 'tanggal');
          absensiStore.createIndex('by-kelas', 'kelas');
        }
        // Konseling Store
        if (!db.objectStoreNames.contains('konseling')) {
          const konselingStore = db.createObjectStore('konseling', { keyPath: 'id' });
          konselingStore.createIndex('by-tanggal', 'tanggal');
          konselingStore.createIndex('by-kelas', 'kelas');
          konselingStore.createIndex('by-status', 'statusPenyelesaian');
        }
        // Jurnal Store
        if (!db.objectStoreNames.contains('jurnal')) {
          const jurnalStore = db.createObjectStore('jurnal', { keyPath: 'id' });
          jurnalStore.createIndex('by-tanggal', 'tanggal');
        }
        // Penilaian Store
        if (!db.objectStoreNames.contains('penilaian')) {
          const penilaianStore = db.createObjectStore('penilaian', { keyPath: 'id' });
          penilaianStore.createIndex('by-kelas', 'kelas');
          penilaianStore.createIndex('by-mapel', 'mataPelajaran');
        }
        // TataTertib Store
        if (!db.objectStoreNames.contains('tataTertib')) {
          db.createObjectStore('tataTertib', { keyPath: 'id' });
        }
        // Kolaborasi Store
        if (!db.objectStoreNames.contains('kolaborasi')) {
          const kolaborasiStore = db.createObjectStore('kolaborasi', { keyPath: 'id' });
          kolaborasiStore.createIndex('by-tanggal', 'tanggal');
          kolaborasiStore.createIndex('by-kelas', 'kelas');
          kolaborasiStore.createIndex('by-status', 'statusPenyelesaian');
        }
        // Absensi Ibadah Store
        if (!db.objectStoreNames.contains('absensiIbadah')) {
          const ibadahStore = db.createObjectStore('absensiIbadah', { keyPath: 'id' });
          ibadahStore.createIndex('by-tanggal', 'tanggal');
          ibadahStore.createIndex('by-jenis', 'jenisIbadah');
        }
        // Agenda BK Store
        if (!db.objectStoreNames.contains('agendaBK')) {
          const agendaStore = db.createObjectStore('agendaBK', { keyPath: 'id' });
          agendaStore.createIndex('by-tanggal', 'tanggal');
          agendaStore.createIndex('by-kategori', 'kategori');
        }
      },
    });
  }
  return dbPromise;
}

// Initial Sample Data Generator - strictly empty for clean format
export const initialSiswaData: Siswa[] = [];
export const initialAbsensiData: Absensi[] = [];
export const initialKonselingData: Konseling[] = [];
export const initialJurnalData: JurnalHarian[] = [];
export const initialPenilaianData: PenilaianHarian[] = [];
export const initialKolaborasiData: KolaborasiGuru[] = [];
export const initialAbsensiIbadahData: AbsensiIbadah[] = [];
export const initialAgendaBKData: AgendaBK[] = [];

// Clean Reset: Wipe all tables in IndexedDB and LocalStorage safely
export async function clearAllDatabaseData(): Promise<void> {
  try {
    const db = await getDB();
    const storeNames: (
      | 'siswa'
      | 'absensi'
      | 'konseling'
      | 'jurnal'
      | 'penilaian'
      | 'tataTertib'
      | 'kolaborasi'
      | 'absensiIbadah'
      | 'agendaBK'
    )[] = ['siswa', 'absensi', 'konseling', 'jurnal', 'penilaian', 'tataTertib', 'kolaborasi', 'absensiIbadah', 'agendaBK'];
    
    for (const name of storeNames) {
      if (db.objectStoreNames.contains(name)) {
        try {
          const tx = db.transaction(name, 'readwrite');
          await tx.store.clear();
          await tx.done;
        } catch (storeErr) {
          console.warn(`IndexedDB clear store error [${name}]:`, storeErr);
        }
      }
    }
  } catch (err) {
    console.warn('IndexedDB clearAllDatabaseData error:', err);
  }

  // Explicitly clear all local storage caches to empty array
  localStorage.setItem('bk_siswa', '[]');
  localStorage.setItem('bk_absensi', '[]');
  localStorage.setItem('bk_konseling', '[]');
  localStorage.setItem('bk_jurnal', '[]');
  localStorage.setItem('bk_penilaian', '[]');
  localStorage.setItem('bk_tata_tertib', '[]');
  localStorage.setItem('bk_kolaborasi', '[]');
  localStorage.setItem('bk_absensi_ibadah', '[]');
  localStorage.setItem('bk_agenda_bk', '[]');

  localStorage.setItem('bk_db_cleaned_pristine_v3', 'true');
  localStorage.setItem('bk_db_initialized', 'true');
  localStorage.setItem('bk_tt_initialized', 'true');
}

// Seed DB if empty (runs on app launch)
export async function initDatabase() {
  // If not yet wiped to clean state v3, wipe any existing sample data
  if (localStorage.getItem('bk_db_cleaned_pristine_v3') !== 'true') {
    await clearAllDatabaseData();
    return;
  }

  // Purge any residual demo/sample records that might linger from previous versions
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('kolaborasi')) {
      const allKlb = await db.getAll('kolaborasi');
      for (const k of allKlb) {
        if (k.id?.includes('demo') || (k.namaRekanGuru && k.namaRekanGuru.includes('Ruslan'))) {
          await db.delete('kolaborasi', k.id);
        }
      }
    }
    const localKlb = JSON.parse(localStorage.getItem('bk_kolaborasi') || '[]');
    if (Array.isArray(localKlb) && localKlb.some((k: any) => k.id?.includes('demo') || k.namaRekanGuru?.includes('Ruslan'))) {
      const cleanedKlb = localKlb.filter((k: any) => !k.id?.includes('demo') && !k.namaRekanGuru?.includes('Ruslan'));
      localStorage.setItem('bk_kolaborasi', JSON.stringify(cleanedKlb));
    }
  } catch (err) {
    console.warn('Residual demo cleanup notice:', err);
  }

  const isInitialized = localStorage.getItem('bk_db_initialized');
  if (isInitialized) return;

  localStorage.setItem('bk_tt_initialized', 'true');
  localStorage.setItem('bk_db_initialized', 'true');
}

// Data Access Functions
export async function getAllSiswa(): Promise<Siswa[]> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('siswa')) {
      const res = await db.getAll('siswa');
      if (res) return res;
    }
  } catch {
    // fallback
  }
  return JSON.parse(localStorage.getItem('bk_siswa') || '[]');
}

export async function saveSiswa(item: Siswa): Promise<void> {
  try {
    const db = await getDB();
    await db.put('siswa', item);
  } catch (err) {
    console.warn('IndexedDB saveSiswa error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_siswa') || '[]');
    const idx = list.findIndex((x: Siswa) => x.id === item.id);
    if (idx >= 0) list[idx] = item; else list.push(item);
    localStorage.setItem('bk_siswa', JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function deleteSiswa(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete('siswa', id);
  } catch (err) {
    console.warn('IndexedDB deleteSiswa error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_siswa') || '[]');
    const filtered = list.filter((x: Siswa) => x.id !== id);
    localStorage.setItem('bk_siswa', JSON.stringify(filtered));
  } catch {
    // ignore
  }
}

export async function saveSiswaBatch(items: Siswa[]): Promise<void> {
  try {
    const db = await getDB();
    const tx = db.transaction('siswa', 'readwrite');
    for (const item of items) await tx.store.put(item);
    await tx.done;
  } catch (err) {
    console.warn('IndexedDB saveSiswaBatch error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_siswa') || '[]');
    for (const item of items) {
      const idx = list.findIndex((x: Siswa) => x.id === item.id);
      if (idx >= 0) list[idx] = item; else list.push(item);
    }
    localStorage.setItem('bk_siswa', JSON.stringify(list));
  } catch {
    // ignore
  }
}

// Absensi
export async function getAllAbsensi(): Promise<Absensi[]> {
  try {
    const db = await getDB();
    const res = await db.getAll('absensi');
    if (res) return res;
  } catch {
    // fallback
  }
  return JSON.parse(localStorage.getItem('bk_absensi') || '[]');
}

export async function saveAbsensiBatch(items: Absensi[]): Promise<void> {
  try {
    const db = await getDB();
    const tx = db.transaction('absensi', 'readwrite');
    for (const item of items) await tx.store.put(item);
    await tx.done;
  } catch (err) {
    console.warn('IndexedDB saveAbsensiBatch error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_absensi') || '[]');
    for (const item of items) {
      const idx = list.findIndex((x: Absensi) => x.id === item.id);
      if (idx >= 0) list[idx] = item; else list.push(item);
    }
    localStorage.setItem('bk_absensi', JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function deleteAbsensi(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete('absensi', id);
  } catch (err) {
    console.warn('IndexedDB deleteAbsensi error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_absensi') || '[]');
    localStorage.setItem('bk_absensi', JSON.stringify(list.filter((x: Absensi) => x.id !== id)));
  } catch {
    // ignore
  }
}

// Konseling
export async function getAllKonseling(): Promise<Konseling[]> {
  try {
    const db = await getDB();
    const res = await db.getAll('konseling');
    if (res) return res;
  } catch {
    // fallback
  }
  return JSON.parse(localStorage.getItem('bk_konseling') || '[]');
}

export async function saveKonseling(item: Konseling): Promise<void> {
  try {
    const db = await getDB();
    await db.put('konseling', item);
  } catch (err) {
    console.warn('IndexedDB saveKonseling error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_konseling') || '[]');
    const idx = list.findIndex((x: Konseling) => x.id === item.id);
    if (idx >= 0) list[idx] = item; else list.push(item);
    localStorage.setItem('bk_konseling', JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function deleteKonseling(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete('konseling', id);
  } catch (err) {
    console.warn('IndexedDB deleteKonseling error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_konseling') || '[]');
    localStorage.setItem('bk_konseling', JSON.stringify(list.filter((x: Konseling) => x.id !== id)));
  } catch {
    // ignore
  }
}

// Jurnal Harian
export async function getAllJurnal(): Promise<JurnalHarian[]> {
  try {
    const db = await getDB();
    const res = await db.getAll('jurnal');
    if (res) return res;
  } catch {
    // fallback
  }
  return JSON.parse(localStorage.getItem('bk_jurnal') || '[]');
}

export async function saveJurnal(item: JurnalHarian): Promise<void> {
  try {
    const db = await getDB();
    await db.put('jurnal', item);
  } catch (err) {
    console.warn('IndexedDB saveJurnal error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_jurnal') || '[]');
    const idx = list.findIndex((x: JurnalHarian) => x.id === item.id);
    if (idx >= 0) list[idx] = item; else list.push(item);
    localStorage.setItem('bk_jurnal', JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function deleteJurnal(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete('jurnal', id);
  } catch (err) {
    console.warn('IndexedDB deleteJurnal error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_jurnal') || '[]');
    localStorage.setItem('bk_jurnal', JSON.stringify(list.filter((x: JurnalHarian) => x.id !== id)));
  } catch {
    // ignore
  }
}

// Penilaian Harian
export async function getAllPenilaian(): Promise<PenilaianHarian[]> {
  try {
    const db = await getDB();
    const res = await db.getAll('penilaian');
    if (res) return res;
  } catch {
    // fallback
  }
  return JSON.parse(localStorage.getItem('bk_penilaian') || '[]');
}

export async function savePenilaian(item: PenilaianHarian): Promise<void> {
  try {
    const db = await getDB();
    await db.put('penilaian', item);
  } catch (err) {
    console.warn('IndexedDB savePenilaian error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_penilaian') || '[]');
    const idx = list.findIndex((x: PenilaianHarian) => x.id === item.id);
    if (idx >= 0) list[idx] = item; else list.push(item);
    localStorage.setItem('bk_penilaian', JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function deletePenilaian(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete('penilaian', id);
  } catch (err) {
    console.warn('IndexedDB deletePenilaian error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_penilaian') || '[]');
    localStorage.setItem('bk_penilaian', JSON.stringify(list.filter((x: PenilaianHarian) => x.id !== id)));
  } catch {
    // ignore
  }
}

export const initialTataTertibData: TataTertibDocument[] = [];

// Tata Tertib Document
export async function getAllTataTertib(): Promise<TataTertibDocument[]> {
  try {
    const db = await getDB();
    const list = await db.getAll('tataTertib');
    if (list) return list;
  } catch {
    // fallback
  }
  return JSON.parse(localStorage.getItem('bk_tata_tertib') || '[]');
}

export async function saveTataTertib(item: TataTertibDocument): Promise<void> {
  localStorage.setItem('bk_tt_initialized', 'true');
  try {
    const db = await getDB();
    await db.put('tataTertib', item);
  } catch (err) {
    console.warn('IndexedDB saveTataTertib error:', err);
  }
  try {
    const raw = localStorage.getItem('bk_tata_tertib');
    const list = raw ? JSON.parse(raw) : [];
    const idx = list.findIndex((x: TataTertibDocument) => x.id === item.id);
    if (idx >= 0) list[idx] = item; else list.unshift(item);
    localStorage.setItem('bk_tata_tertib', JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function deleteTataTertib(id: string): Promise<void> {
  localStorage.setItem('bk_tt_initialized', 'true');
  try {
    const db = await getDB();
    await db.delete('tataTertib', id);
  } catch (err) {
    console.warn('IndexedDB delete error:', err);
  }
  try {
    const raw = localStorage.getItem('bk_tata_tertib');
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        const updated = list.filter((x: { id: string }) => x.id !== id);
        localStorage.setItem('bk_tata_tertib', JSON.stringify(updated));
      }
    } else {
      localStorage.setItem('bk_tata_tertib', JSON.stringify([]));
    }
  } catch {
    // ignore
  }
}

export async function getAllKolaborasi(): Promise<KolaborasiGuru[]> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('kolaborasi')) {
      const res = await db.getAll('kolaborasi');
      if (res) return res;
    }
  } catch (err) {
    console.warn('IndexedDB getAllKolaborasi error:', err);
  }
  try {
    return JSON.parse(localStorage.getItem('bk_kolaborasi') || '[]');
  } catch {
    return [];
  }
}

export async function saveKolaborasi(item: KolaborasiGuru): Promise<void> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('kolaborasi')) {
      await db.put('kolaborasi', item);
    }
  } catch (err) {
    console.warn('IndexedDB saveKolaborasi error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_kolaborasi') || '[]');
    const idx = list.findIndex((x: KolaborasiGuru) => x.id === item.id);
    if (idx >= 0) list[idx] = item; else list.unshift(item);
    localStorage.setItem('bk_kolaborasi', JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function deleteKolaborasi(id: string): Promise<void> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('kolaborasi')) {
      await db.delete('kolaborasi', id);
    }
  } catch (err) {
    console.warn('IndexedDB deleteKolaborasi error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_kolaborasi') || '[]');
    const filtered = list.filter((x: KolaborasiGuru) => x.id !== id);
    localStorage.setItem('bk_kolaborasi', JSON.stringify(filtered));
  } catch {
    // ignore
  }
}

// Absensi Ibadah Helpers
export async function getAllAbsensiIbadah(): Promise<AbsensiIbadah[]> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('absensiIbadah')) {
      const res = await db.getAll('absensiIbadah');
      if (res) return res;
    }
  } catch (err) {
    console.warn('IndexedDB getAllAbsensiIbadah error:', err);
  }
  try {
    return JSON.parse(localStorage.getItem('bk_absensi_ibadah') || '[]');
  } catch {
    return [];
  }
}

export async function saveAbsensiIbadahBatch(items: AbsensiIbadah[]): Promise<void> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('absensiIbadah')) {
      const tx = db.transaction('absensiIbadah', 'readwrite');
      for (const item of items) await tx.store.put(item);
      await tx.done;
    }
  } catch (err) {
    console.warn('IndexedDB saveAbsensiIbadahBatch error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_absensi_ibadah') || '[]');
    for (const item of items) {
      const idx = list.findIndex((x: AbsensiIbadah) => x.id === item.id);
      if (idx >= 0) list[idx] = item; else list.push(item);
    }
    localStorage.setItem('bk_absensi_ibadah', JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function deleteAbsensiIbadah(id: string): Promise<void> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('absensiIbadah')) {
      await db.delete('absensiIbadah', id);
    }
  } catch (err) {
    console.warn('IndexedDB deleteAbsensiIbadah error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_absensi_ibadah') || '[]');
    const filtered = list.filter((x: AbsensiIbadah) => x.id !== id);
    localStorage.setItem('bk_absensi_ibadah', JSON.stringify(filtered));
  } catch {
    // ignore
  }
}

// Agenda BK Helpers
export async function getAllAgendaBK(): Promise<AgendaBK[]> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('agendaBK')) {
      const res = await db.getAll('agendaBK');
      if (res) return res;
    }
  } catch (err) {
    console.warn('IndexedDB getAllAgendaBK error:', err);
  }
  try {
    return JSON.parse(localStorage.getItem('bk_agenda_bk') || '[]');
  } catch {
    return [];
  }
}

export async function saveAgendaBK(item: AgendaBK): Promise<void> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('agendaBK')) {
      await db.put('agendaBK', item);
    }
  } catch (err) {
    console.warn('IndexedDB saveAgendaBK error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_agenda_bk') || '[]');
    const idx = list.findIndex((x: AgendaBK) => x.id === item.id);
    if (idx >= 0) list[idx] = item; else list.unshift(item);
    localStorage.setItem('bk_agenda_bk', JSON.stringify(list));
  } catch {
    // ignore
  }
}

export async function deleteAgendaBK(id: string): Promise<void> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains('agendaBK')) {
      await db.delete('agendaBK', id);
    }
  } catch (err) {
    console.warn('IndexedDB deleteAgendaBK error:', err);
  }
  try {
    const list = JSON.parse(localStorage.getItem('bk_agenda_bk') || '[]');
    const filtered = list.filter((x: AgendaBK) => x.id !== id);
    localStorage.setItem('bk_agenda_bk', JSON.stringify(filtered));
  } catch {
    // ignore
  }
}

// Full Database Export & Import (JSON Backup)
export async function exportDatabaseJSON(): Promise<AppDatabase> {
  const siswa = await getAllSiswa();
  const absensi = await getAllAbsensi();
  const konseling = await getAllKonseling();
  const jurnal = await getAllJurnal();
  const penilaian = await getAllPenilaian();
  const tataTertib = await getAllTataTertib();
  const kolaborasi = await getAllKolaborasi();
  const absensiIbadah = await getAllAbsensiIbadah();
  const agendaBK = await getAllAgendaBK();

  return {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    siswa,
    absensi,
    konseling,
    jurnal,
    penilaian,
    tataTertib,
    kolaborasi,
    absensiIbadah,
    agendaBK
  };
}

export async function importDatabaseJSON(data: Partial<AppDatabase>): Promise<boolean> {
  try {
    if (data.siswa && Array.isArray(data.siswa)) await saveSiswaBatch(data.siswa);
    if (data.absensi && Array.isArray(data.absensi)) await saveAbsensiBatch(data.absensi);
    if (data.konseling && Array.isArray(data.konseling)) {
      for (const k of data.konseling) await saveKonseling(k);
    }
    if (data.jurnal && Array.isArray(data.jurnal)) {
      for (const j of data.jurnal) await saveJurnal(j);
    }
    if (data.penilaian && Array.isArray(data.penilaian)) {
      for (const p of data.penilaian) await savePenilaian(p);
    }
    if (data.tataTertib && Array.isArray(data.tataTertib)) {
      for (const t of data.tataTertib) await saveTataTertib(t);
    }
    if (data.kolaborasi && Array.isArray(data.kolaborasi)) {
      for (const k of data.kolaborasi) await saveKolaborasi(k);
    }
    if (data.absensiIbadah && Array.isArray(data.absensiIbadah)) {
      await saveAbsensiIbadahBatch(data.absensiIbadah);
    }
    if (data.agendaBK && Array.isArray(data.agendaBK)) {
      for (const a of data.agendaBK) await saveAgendaBK(a);
    }
    return true;
  } catch (err) {
    console.error('Import database failed:', err);
    return false;
  }
}

// Seed clean demo data on demand for button testing
export async function seedDemoTestData(): Promise<void> {
  const today = new Date().toISOString().split('T')[0];

  const demoSiswa: Siswa[] = [
    { id: 'sw-demo-1', nomor: '101', nama: 'Ahmad Faiz Pratama', kelas: 'X TO 1', jurusan: 'TO', jenisKelamin: 'L', noHp: '081234567891', namaWali: 'H. Sudirman' },
    { id: 'sw-demo-2', nomor: '102', nama: 'Siti Rahmawati', kelas: 'X TO 1', jurusan: 'TO', jenisKelamin: 'P', noHp: '081234567892', namaWali: 'Rusli' },
    { id: 'sw-demo-3', nomor: '201', nama: 'Muhammad Fajar Alamsyah', kelas: 'XI TPMG', jurusan: 'TPMG', jenisKelamin: 'L', noHp: '081234567893', namaWali: 'Bambang Irawan' }
  ];

  const demoAbsensi: Absensi[] = [
    { id: `ab-${today}-sw-demo-1`, siswaId: 'sw-demo-1', namaSiswa: 'Ahmad Faiz Pratama', kelas: 'X TO 1', tanggal: today, status: 'Hadir', catatan: 'Tepat waktu' },
    { id: `ab-${today}-sw-demo-2`, siswaId: 'sw-demo-2', namaSiswa: 'Siti Rahmawati', kelas: 'X TO 1', tanggal: today, status: 'Izin', catatan: 'Urusan keluarga' },
    { id: `ab-${today}-sw-demo-3`, siswaId: 'sw-demo-3', namaSiswa: 'Muhammad Fajar Alamsyah', kelas: 'XI TPMG', tanggal: today, status: 'Hadir', catatan: 'Mengikuti KBM penuh' }
  ];

  const demoKonseling: Konseling[] = [
    {
      id: `ks-demo-1`,
      siswaId: 'sw-demo-1',
      namaSiswa: 'Ahmad Faiz Pratama',
      kelas: 'X TO 1',
      tanggal: today,
      permasalahan: 'Penyesuaian minat kejuruan Teknik Otomotif dan manajemen waktu belajar.',
      tindakLanjut: 'Memberikan bimbingan karir, pemetaan bakat teknis, serta motivasi belajar mandiri.',
      statusPenyelesaian: 'Selesai',
      guruBK: 'Tim Bimbingan Konseling SMKN 1 Bunyu'
    }
  ];

  const demoJurnal: JurnalHarian[] = [
    {
      id: `jr-demo-1`,
      tanggal: today,
      aktivitas: 'Bimbingan Klasikal - Membangun Karakter Disiplin dan Semangat Belajar Siswa SMK',
      catatan: 'Kegiatan berjalan tertib dan interaktif di Ruang Teori 1 SMKN 1 Bunyu. Siswa memahami budaya industri 5S dan tata tertib.',
      guruBK: 'Tim Bimbingan Konseling SMKN 1 Bunyu'
    }
  ];

  const demoPenilaian: PenilaianHarian[] = [
    {
      id: `pn-demo-1`,
      siswaId: 'sw-demo-1',
      namaSiswa: 'Ahmad Faiz Pratama',
      kelas: 'X TO 1',
      tanggal: today,
      mataPelajaran: 'Bimbingan Konseling (Sikap & Etika)',
      nilai: 88,
      keterangan: 'Baik - Disiplin dan santun dalam berkomunikasi dengan bapak/ibu guru.'
    }
  ];

  const demoKolaborasi: KolaborasiGuru[] = [
    {
      id: `klb-demo-1`,
      tanggal: today,
      siswaId: 'sw-demo-1',
      namaSiswa: 'Ahmad Faiz Pratama',
      kelas: 'X TO 1',
      mitraKolaborasi: 'Wali Kelas, Guru Mapel',
      namaRekanGuru: 'Bapak Ruslan, S.Pd. (Wali Kelas)',
      bentukKolaborasi: 'Konferensi Kasus (Case Conference)',
      permasalahan: 'Pembahasan perkembangan belajar dan kehadiran siswa.',
      rencanaSolusi: 'Pemantauan berkala bersama wali kelas dan guru bimbingan konseling.',
      statusPenyelesaian: 'Solusi Disepakati',
      guruBK: 'Tim Bimbingan Konseling SMKN 1 Bunyu'
    }
  ];

  const demoIbadah: AbsensiIbadah[] = [
    {
      id: `ibd-${today}-Jumat_IMTAQ-sw-demo-1`,
      tanggal: today,
      jenisIbadah: 'Jumat IMTAQ & Doa',
      siswaId: 'sw-demo-1',
      namaSiswa: 'Ahmad Faiz Pratama',
      kelas: 'X TO 1',
      status: 'Hadir',
      catatan: 'Mengikuti tadarus dan doa bersama di musholla sekolah'
    }
  ];

  const demoAgenda: AgendaBK[] = [
    {
      id: `ag-demo-1`,
      tanggal: today,
      jam: '10:00',
      kategori: 'Sesi Konseling Individu',
      siswaId: 'sw-demo-1',
      namaSiswa: 'Ahmad Faiz Pratama',
      kelas: 'X TO 1',
      keterangan: 'Sesi konseling tindak lanjut pengembangan potensi diri siswa.',
      lokasi: 'Ruang Bimbingan Konseling SMKN 1 Bunyu',
      status: 'Rencana',
      guruBK: 'Tim Bimbingan Konseling SMKN 1 Bunyu'
    }
  ];

  await saveSiswaBatch(demoSiswa);
  await saveAbsensiBatch(demoAbsensi);
  for (const k of demoKonseling) await saveKonseling(k);
  for (const j of demoJurnal) await saveJurnal(j);
  for (const p of demoPenilaian) await savePenilaian(p);
  for (const c of demoKolaborasi) await saveKolaborasi(c);
  await saveAbsensiIbadahBatch(demoIbadah);
  for (const a of demoAgenda) await saveAgendaBK(a);
}

export type BKStoreName =
  | 'siswa'
  | 'absensi'
  | 'konseling'
  | 'jurnal'
  | 'penilaian'
  | 'tataTertib'
  | 'kolaborasi'
  | 'absensiIbadah'
  | 'agendaBK';

const LOCAL_STORAGE_KEY_MAP: Record<BKStoreName, string> = {
  siswa: 'bk_siswa',
  absensi: 'bk_absensi',
  konseling: 'bk_konseling',
  jurnal: 'bk_jurnal',
  penilaian: 'bk_penilaian',
  tataTertib: 'bk_tata_tertib',
  kolaborasi: 'bk_kolaborasi',
  absensiIbadah: 'bk_absensi_ibadah',
  agendaBK: 'bk_agenda_bk',
};

export async function replaceStoreCache<K extends BKStoreName>(
  storeName: K,
  items: BKSchema[K]['value'][]
): Promise<void> {
  try {
    const db = await getDB();
    if (db.objectStoreNames.contains(storeName)) {
      const tx = db.transaction(storeName, 'readwrite');
      await tx.store.clear();
      for (const item of items) {
        await tx.store.put(item);
      }
      await tx.done;
    }
  } catch (err) {
    console.warn(`IndexedDB replaceStoreCache error [${storeName}]:`, err);
  }
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_MAP[storeName], JSON.stringify(items));
  } catch {
    // ignore quota errors in localStorage fallback
  }
}
