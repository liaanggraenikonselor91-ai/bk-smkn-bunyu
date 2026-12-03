import React, { useState, useMemo } from 'react';
import { Calendar, CheckCircle2, AlertCircle, Clock, XCircle, Download, Save, Filter, Trash2, Edit2, FileText, Search, X, Printer, Check, RotateCcw } from 'lucide-react';
import { Siswa, Absensi, StatusAbsensi } from '../types';
import { exportAbsensiWord } from '../utils/wordUtils';
import { exportAbsensiExcel } from '../utils/excelUtils';
import { exportAbsensiPDF } from '../utils/pdfUtils';
import { useConfirm } from '../context/ConfirmContext';
import { MultiSelectDropdown } from './MultiSelectDropdown';

interface AbsenSiswaViewProps {
  siswaList: Siswa[];
  absensiList: Absensi[];
  onSaveAbsensiBatch: (items: Absensi[]) => void;
  onDeleteAbsensi?: (id: string) => void;
  onExportExcel: () => void;
}

export const AbsenSiswaView: React.FC<AbsenSiswaViewProps> = ({
  siswaList,
  absensiList,
  onSaveAbsensiBatch,
  onDeleteAbsensi,
  onExportExcel
}) => {
  const { confirmAction } = useConfirm();
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [selectedKelas, setSelectedKelas] = useState<string>('XI TPMG');
  const [activeViewMode, setActiveViewMode] = useState<'input' | 'rekap-harian' | 'rekap-bulanan'>('input');

  // Filter & Search states for Rekap Harian
  const [rekapSearchTerm, setRekapSearchTerm] = useState('');
  const [rekapStatusList, setRekapStatusList] = useState<string[]>([]);
  const [showAllDates, setShowAllDates] = useState(false);

  // Edit Modal State for Absensi
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Absensi | null>(null);
  const [editTanggal, setEditTanggal] = useState('');
  const [editNamaSiswa, setEditNamaSiswa] = useState('');
  const [editKelas, setEditKelas] = useState('');
  const [editStatus, setEditStatus] = useState<StatusAbsensi>('Hadir');
  const [editCatatan, setEditCatatan] = useState('');

  // Available classes
  const availableClasses = useMemo(() => Array.from(new Set(siswaList.map(s => (s.kelas || '').trim()).filter(Boolean))).sort(), [siswaList]);

  React.useEffect(() => {
    if (availableClasses.length > 0 && (!selectedKelas || !availableClasses.includes(selectedKelas))) {
      setSelectedKelas(availableClasses[0]);
    }
  }, [availableClasses, selectedKelas]);

  // Students in selected class (strictly filtered)
  const classStudents = useMemo(() => {
    if (!selectedKelas) return [];
    return siswaList.filter(s => (s.kelas || '').trim().toLowerCase() === (selectedKelas || '').trim().toLowerCase());
  }, [siswaList, selectedKelas]);

  // Local Attendance State for Batch Input
  const [currentAttendance, setCurrentAttendance] = useState<Record<string, { status: StatusAbsensi; catatan: string }>>({});

  // Sync attendance state when date or class changes
  React.useEffect(() => {
    const existingMap: Record<string, { status: StatusAbsensi; catatan: string }> = {};
    classStudents.forEach(s => {
      const match = absensiList.find(a => a.siswaId === s.id && a.tanggal === selectedDate);
      existingMap[s.id] = {
        status: match ? match.status : 'Hadir',
        catatan: match?.catatan || ''
      };
    });
    setCurrentAttendance(existingMap);
  }, [selectedDate, selectedKelas, classStudents, absensiList]);

  const handleStatusChange = (siswaId: string, status: StatusAbsensi) => {
    setCurrentAttendance(prev => ({
      ...prev,
      [siswaId]: { ...prev[siswaId], status }
    }));
  };

  const handleCatatanChange = (siswaId: string, catatan: string) => {
    setCurrentAttendance(prev => ({
      ...prev,
      [siswaId]: { ...prev[siswaId], catatan }
    }));
  };

  const handleMarkAllHadir = () => {
    const updated: Record<string, { status: StatusAbsensi; catatan: string }> = {};
    classStudents.forEach(s => {
      updated[s.id] = {
        status: 'Hadir',
        catatan: currentAttendance[s.id]?.catatan || ''
      };
    });
    setCurrentAttendance(updated);
  };

  const handleResetAttendance = () => {
    const updated: Record<string, { status: StatusAbsensi; catatan: string }> = {};
    classStudents.forEach(s => {
      updated[s.id] = {
        status: 'Hadir',
        catatan: ''
      };
    });
    setCurrentAttendance(updated);
  };

  const handleSaveBatch = async () => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Simpan Absensi',
      message: `Apakah Anda yakin ingin menyimpan rekam absensi kelas ${selectedKelas} tanggal ${selectedDate}?`,
      type: 'save',
      confirmText: 'Ya, Simpan'
    });
    if (!confirmed) return;

    const itemsToSave: Absensi[] = classStudents.map(s => {
      const state = currentAttendance[s.id] || { status: 'Hadir', catatan: '' };
      return {
        id: `ab-${selectedDate}-${s.id}`,
        tanggal: selectedDate,
        siswaId: s.id,
        namaSiswa: s.nama,
        kelas: s.kelas,
        status: state.status,
        catatan: state.catatan
      };
    });

    onSaveAbsensiBatch(itemsToSave);
  };

  // Open Edit Modal for Single Absensi Entry
  const handleOpenEdit = async (item: Absensi) => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Edit Absensi',
      message: `Apakah Anda yakin ingin mengedit data absensi ${item.namaSiswa}?`,
      type: 'edit',
      confirmText: 'Ya, Edit'
    });
    if (!confirmed) return;

    setEditingItem(item);
    setEditTanggal(item.tanggal);
    setEditNamaSiswa(item.namaSiswa);
    setEditKelas(item.kelas);
    setEditStatus(item.status);
    setEditCatatan(item.catatan || '');
    setIsEditModalOpen(true);
  };

  const handleDeleteAbsensiItem = async (item: Absensi) => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Hapus Absensi',
      message: `Apakah Anda yakin ingin menghapus data absensi ${item.namaSiswa} (${item.tanggal})?`,
      type: 'delete',
      confirmText: 'Ya, Hapus'
    });
    if (confirmed && onDeleteAbsensi) {
      onDeleteAbsensi(item.id);
    }
  };

  // Submit Edit Absensi
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const confirmed = await confirmAction({
      title: 'Konfirmasi Simpan Edit Absensi',
      message: `Apakah Anda yakin ingin menyimpan perubahan data absensi ${editNamaSiswa}?`,
      type: 'edit',
      confirmText: 'Ya, Simpan Edit'
    });
    if (!confirmed) return;

    const updatedItem: Absensi = {
      ...editingItem,
      tanggal: editTanggal,
      namaSiswa: editNamaSiswa,
      kelas: editKelas,
      status: editStatus,
      catatan: editCatatan
    };

    onSaveAbsensiBatch([updatedItem]);
    setIsEditModalOpen(false);
  };

  const handleExportExcelClick = async () => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Unduh Excel',
      message: 'Apakah Anda yakin ingin mengunduh rekap absensi siswa (Format Excel)?',
      type: 'download',
      confirmText: 'Ya, Unduh Excel'
    });
    if (confirmed) {
      exportAbsensiExcel(exportTargetAbsensi, exportTargetStudents, selectedKelas, activePeriodeDescription);
    }
  };

  const handleExportWordClick = async () => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Unduh Word',
      message: 'Apakah Anda yakin ingin mengunduh rekap absensi siswa (Format Word)?',
      type: 'download',
      confirmText: 'Ya, Unduh Word'
    });
    if (confirmed) {
      exportAbsensiWord(exportTargetAbsensi, selectedKelas, activePeriodeDescription, exportTargetStudents);
    }
  };

  const handleExportPDFClick = async () => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Unduh PDF',
      message: 'Apakah Anda yakin ingin mengunduh rekap absensi siswa (Format PDF)?',
      type: 'download',
      confirmText: 'Ya, Unduh PDF'
    });
    if (confirmed) {
      exportAbsensiPDF(exportTargetAbsensi, exportTargetStudents, selectedKelas, activePeriodeDescription);
    }
  };

  // Stats for current class & date
  const stats = useMemo(() => {
    const vals = Object.values(currentAttendance) as { status: StatusAbsensi; catatan: string }[];
    return {
      hadir: vals.filter(v => v?.status === 'Hadir').length,
      sakit: vals.filter(v => v?.status === 'Sakit').length,
      izin: vals.filter(v => v?.status === 'Izin').length,
      terlambat: vals.filter(v => v?.status === 'Terlambat').length,
      alpha: vals.filter(v => v?.status === 'Alpha').length,
    };
  }, [currentAttendance]);

  // Filtered Rekap Absensi List
  const filteredRekapList = useMemo(() => {
    return absensiList.filter(a => {
      const matchDate = showAllDates || a.tanggal === selectedDate;
      const matchSearch = a.namaSiswa.toLowerCase().includes(rekapSearchTerm.toLowerCase()) ||
        a.kelas.toLowerCase().includes(rekapSearchTerm.toLowerCase()) ||
        a.status.toLowerCase().includes(rekapSearchTerm.toLowerCase()) ||
        (a.catatan || '').toLowerCase().includes(rekapSearchTerm.toLowerCase());
      const matchStatus = rekapStatusList.length === 0 ||
        rekapStatusList.some(s => a.status.toLowerCase().includes(s.toLowerCase()));
      return matchDate && matchSearch && matchStatus;
    });
  }, [absensiList, selectedDate, showAllDates, rekapSearchTerm, rekapStatusList]);

  // Monthly Rekap Summary Calculation
  const monthlyRekapData = useMemo(() => {
    const targetStudents = classStudents.length > 0 ? classStudents : siswaList;
    const monthAbsensi = absensiList.filter(a => (a.tanggal || '').startsWith(selectedMonth));

    return targetStudents.map(s => {
      const records = monthAbsensi.filter(a => a.siswaId === s.id);
      const hadir = records.filter(a => a.status === 'Hadir').length;
      const sakit = records.filter(a => a.status === 'Sakit').length;
      const izin = records.filter(a => a.status === 'Izin').length;
      const terlambat = records.filter(a => a.status === 'Terlambat').length;
      const alpha = records.filter(a => a.status === 'Alpha').length;
      const totalRecorded = records.length;
      const persenHadir = totalRecorded > 0 ? Math.round(((hadir + terlambat) / totalRecorded) * 100) : 100;

      return {
        siswa: s,
        hadir,
        sakit,
        izin,
        terlambat,
        alpha,
        totalRecorded,
        persenHadir
      };
    });
  }, [classStudents, siswaList, absensiList, selectedMonth]);

  // Filtered Students strictly based on selectedKelas (if selected)
  const exportTargetStudents = useMemo(() => {
    if (selectedKelas) {
      return siswaList.filter(s => (s.kelas || '').trim().toLowerCase() === selectedKelas.trim().toLowerCase());
    }
    return siswaList;
  }, [siswaList, selectedKelas]);

  // Filtered Attendance records strictly matching active filter criteria
  const exportTargetAbsensi = useMemo(() => {
    let list = absensiList;
    if (selectedKelas) {
      list = list.filter(a => (a.kelas || '').trim().toLowerCase() === selectedKelas.trim().toLowerCase());
    }
    if (activeViewMode === 'rekap-bulanan') {
      list = list.filter(a => (a.tanggal || '').startsWith(selectedMonth));
    } else if (activeViewMode === 'rekap-harian' && !showAllDates) {
      list = list.filter(a => a.tanggal === selectedDate);
    }
    if (rekapSearchTerm) {
      const term = rekapSearchTerm.toLowerCase();
      list = list.filter(a =>
        a.namaSiswa.toLowerCase().includes(term) ||
        a.kelas.toLowerCase().includes(term) ||
        a.status.toLowerCase().includes(term) ||
        (a.catatan || '').toLowerCase().includes(term)
      );
    }
    return list;
  }, [absensiList, selectedKelas, activeViewMode, selectedMonth, selectedDate, showAllDates, rekapSearchTerm]);

  const activePeriodeDescription = activeViewMode === 'rekap-bulanan'
    ? `Bulan ${selectedMonth}`
    : (showAllDates ? 'Semua Tanggal' : `Tanggal ${selectedDate}`);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2.5">
            <Calendar className="w-6 h-6 text-emerald-400" />
            Absensi Siswa SMKN 1 Bunyu
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Sistem rekapitulasi harian & bulanan tingkat kehadiran siswa.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <button
            onClick={() => setActiveViewMode('input')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeViewMode === 'input' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Input Absensi
          </button>
          <button
            onClick={() => setActiveViewMode('rekap-harian')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeViewMode === 'rekap-harian' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Rekap Harian
          </button>
          <button
            onClick={() => setActiveViewMode('rekap-bulanan')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeViewMode === 'rekap-bulanan' ? 'bg-amber-400 text-slate-950 shadow-md font-extrabold' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Rekap Bulanan
          </button>

          {/* Export Excel (Strictly Filtered) */}
          <button
            onClick={handleExportExcelClick}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Unduh Rekap Absensi Terpilih (Excel)"
          >
            <Download className="w-4 h-4" /> Unduh Excel
          </button>

          {/* Export Word (Strictly Filtered) */}
          <button
            onClick={handleExportWordClick}
            className="px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Unduh Rekap Absensi Terpilih (Word)"
          >
            <FileText className="w-4 h-4 text-blue-400" /> Unduh Word
          </button>

          {/* Export PDF (Strictly Filtered) */}
          <button
            onClick={handleExportPDFClick}
            className="px-3.5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Unduh Rekap Absensi Terpilih (PDF)"
          >
            <Printer className="w-4 h-4 text-purple-400" /> Unduh PDF
          </button>
        </div>
      </div>

      {/* Selectors Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">
            {activeViewMode === 'rekap-bulanan' ? 'Pilih Bulan Rekap' : 'Pilih Tanggal'}
          </label>
          {activeViewMode === 'rekap-bulanan' ? (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-amber-300 font-bold focus:outline-none focus:border-amber-400/60"
            />
          ) : (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400/60"
            />
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1">Filter Kelas</label>
          <select
            value={selectedKelas}
            onChange={(e) => setSelectedKelas(e.target.value)}
            className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400/60 mb-1.5"
          >
            <option value="">PILIH SALAH SATU</option>
            {availableClasses.map(k => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Atau ketik kelas secara manual..."
            value={selectedKelas}
            onChange={(e) => setSelectedKelas(e.target.value)}
            className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-300 text-xs focus:outline-none focus:border-amber-400/60"
          />
        </div>

        {/* Status Counts */}
        <div className="flex items-center justify-around bg-slate-950 p-2 rounded-xl border border-slate-800 text-center">
          <div>
            <span className="text-[10px] text-emerald-400 font-bold block">HADIR</span>
            <span className="text-base font-extrabold text-white">{stats.hadir}</span>
          </div>
          <div>
            <span className="text-[10px] text-blue-400 font-bold block">SAKIT</span>
            <span className="text-base font-extrabold text-white">{stats.sakit}</span>
          </div>
          <div>
            <span className="text-[10px] text-amber-400 font-bold block">IZIN</span>
            <span className="text-base font-extrabold text-white">{stats.izin}</span>
          </div>
          <div>
            <span className="text-[10px] text-orange-400 font-bold block">TERLAMBAT</span>
            <span className="text-base font-extrabold text-white">{stats.terlambat}</span>
          </div>
          <div>
            <span className="text-[10px] text-rose-400 font-bold block">ALPHA</span>
            <span className="text-base font-extrabold text-white">{stats.alpha}</span>
          </div>
        </div>
      </div>

      {/* Mode Input Absensi */}
      {activeViewMode === 'input' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
          <div className="p-4 bg-slate-950 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <span className="text-xs font-bold text-white">
              Daftar Siswa Kelas <span className="text-amber-300">{selectedKelas}</span> ({classStudents.length} Siswa)
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleMarkAllHadir}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95"
                title="Tandai semua siswa dalam daftar ini berstatus Hadir"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Hadir Semua</span>
              </button>
              <button
                type="button"
                onClick={handleResetAttendance}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95"
                title="Kosongkan catatan kehadiran"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                onClick={handleSaveBatch}
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Absensi</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">NO</th>
                  <th className="py-3 px-4">NAMA SISWA</th>
                  <th className="py-3 px-4 text-center">STATUS KEHADIRAN</th>
                  <th className="py-3 px-4">CATATAN KHUSUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {classStudents.length > 0 ? (
                  classStudents.map((siswa, idx) => {
                    const st = currentAttendance[siswa.id] || { status: 'Hadir', catatan: '' };
                    return (
                      <tr key={siswa.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 text-center font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-white">
                          {siswa.nama}
                          <span className="block text-[10px] text-slate-500 font-mono">NIS: {siswa.nomor}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800 gap-1 flex-wrap justify-center">
                            {(['Hadir', 'Sakit', 'Izin', 'Terlambat', 'Alpha'] as StatusAbsensi[]).map((status) => {
                              const isActive = st.status === status;
                              let activeClass = 'bg-slate-800 text-slate-400';
                              if (isActive) {
                                if (status === 'Hadir') activeClass = 'bg-emerald-500 text-slate-950 font-extrabold';
                                if (status === 'Sakit') activeClass = 'bg-blue-500 text-white font-extrabold';
                                if (status === 'Izin') activeClass = 'bg-amber-400 text-slate-950 font-extrabold';
                                if (status === 'Terlambat') activeClass = 'bg-orange-500 text-slate-950 font-extrabold';
                                if (status === 'Alpha') activeClass = 'bg-rose-500 text-white font-extrabold';
                              }

                              return (
                                <button
                                  key={status}
                                  type="button"
                                  onClick={() => handleStatusChange(siswa.id, status)}
                                  className={`px-3 py-1.5 rounded-lg text-xs transition-all ${activeClass}`}
                                >
                                  {status}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="text"
                            placeholder="Keterangan / Catatan..."
                            value={st.catatan}
                            onChange={(e) => handleCatatanChange(siswa.id, e.target.value)}
                            className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-400/60"
                          />
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="text-center py-8 text-slate-500">
                      Tidak ada siswa terdaftar pada kelas {selectedKelas}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Rekap Harian / Semua Rekap Data */}
      {activeViewMode === 'rekap-harian' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">
                Rekap Data Absensi {showAllDates ? 'Semua Tanggal' : `Tanggal ${selectedDate}`}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Jumlah data ditemukan: {filteredRekapList.length} entri.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Toggle Show All Dates */}
              <button
                onClick={() => setShowAllDates(!showAllDates)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                  showAllDates
                    ? 'bg-amber-400 text-slate-950 border-amber-400'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {showAllDates ? 'Filter Tanggal Ini Only' : 'Tampilkan Semua Tanggal'}
              </button>

              {/* Status Multi-Select Filter */}
              <div className="w-56">
                <MultiSelectDropdown
                  options={['Hadir', 'Sakit', 'Izin', 'Terlambat', 'Alpha']}
                  selectedValues={rekapStatusList}
                  onChange={setRekapStatusList}
                  placeholder="FILTER STATUS (Multi-Select)..."
                />
              </div>

              {/* Search Box */}
              <div className="relative flex-1 md:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama, kelas, status..."
                  value={rekapSearchTerm}
                  onChange={(e) => setRekapSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400/60"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 text-center w-10">NO</th>
                  {showAllDates && <th className="py-3 px-4">TANGGAL</th>}
                  <th className="py-3 px-4">NAMA SISWA</th>
                  <th className="py-3 px-4">KELAS</th>
                  <th className="py-3 px-4">STATUS</th>
                  <th className="py-3 px-4">CATATAN</th>
                  <th className="py-3 px-4 text-center w-28">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredRekapList.length > 0 ? (
                  filteredRekapList.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 text-center font-mono text-slate-500">{idx + 1}</td>
                      {showAllDates && (
                        <td className="py-3 px-4 font-mono text-amber-300 whitespace-nowrap">{item.tanggal}</td>
                      )}
                      <td className="py-3 px-4 font-bold text-white">{item.namaSiswa}</td>
                      <td className="py-3 px-4 text-amber-300 font-semibold">{item.kelas}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                          item.status === 'Hadir' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          item.status === 'Sakit' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                          item.status === 'Izin' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          item.status === 'Terlambat' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30' :
                          'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400">{item.catatan || '-'}</td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 transition-colors"
                            title="Edit Absensi"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAbsensiItem(item)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400 transition-colors"
                            title="Hapus Absensi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={showAllDates ? 7 : 6} className="text-center py-8 text-slate-500">
                      {rekapSearchTerm
                        ? 'Tidak ada data absensi yang sesuai dengan kata kunci pencarian.'
                        : `Belum ada data absensi tercatat ${showAllDates ? '' : `pada tanggal ${selectedDate}`}.`}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mode Rekap Bulanan */}
      {activeViewMode === 'rekap-bulanan' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-lg space-y-4 p-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>Rekapitulasi Absensi Bulanan — Periode <span className="text-amber-300 font-mono">{selectedMonth}</span></span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Rincian total kehadiran, sakit, izin, dan alpa siswa untuk kelas <span className="text-white font-bold">{selectedKelas || 'Semua Kelas'}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                onClick={() => exportAbsensiExcel(absensiList, siswaList)}
                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-black shadow flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Cetak Rekap Bulanan</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 text-center w-10">NO</th>
                  <th className="py-3 px-4">NAMA SISWA</th>
                  <th className="py-3 px-4">KELAS</th>
                  <th className="py-3 px-4 text-center text-emerald-400">HADIR (H)</th>
                  <th className="py-3 px-4 text-center text-blue-400">SAKIT (S)</th>
                  <th className="py-3 px-4 text-center text-amber-400">IZIN (I)</th>
                  <th className="py-3 px-4 text-center text-orange-400">TERLAMBAT</th>
                  <th className="py-3 px-4 text-center text-rose-400">ALPHA (A)</th>
                  <th className="py-3 px-4 text-center text-amber-300">PERSIAPAN/KEHADIRAN (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-medium">
                {monthlyRekapData.length > 0 ? (
                  monthlyRekapData.map((item, idx) => (
                    <tr key={item.siswa.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 text-center font-mono text-slate-500">{idx + 1}</td>
                      <td className="py-3 px-4 font-bold text-white">
                        {item.siswa.nama}
                        <span className="block text-[10px] text-slate-500 font-mono">NIS: {item.siswa.nomor}</span>
                      </td>
                      <td className="py-3 px-4 text-amber-300 font-semibold">{item.siswa.kelas}</td>
                      <td className="py-3 px-4 text-center font-bold text-emerald-400">{item.hadir}</td>
                      <td className="py-3 px-4 text-center font-bold text-blue-400">{item.sakit}</td>
                      <td className="py-3 px-4 text-center font-bold text-amber-400">{item.izin}</td>
                      <td className="py-3 px-4 text-center font-bold text-orange-400">{item.terlambat}</td>
                      <td className="py-3 px-4 text-center font-bold text-rose-400">{item.alpha}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black ${
                          item.persenHadir >= 90 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          item.persenHadir >= 75 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}>
                          {item.persenHadir}%
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-slate-500">
                      Belum ada data absensi tercatat pada bulan {selectedMonth}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0B1B47] border border-slate-700 text-slate-100 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-700 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-400" />
                <span>Edit Data Absensi Siswa</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={editTanggal}
                  onChange={(e) => setEditTanggal(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-400/60"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nama Siswa</label>
                <input
                  type="text"
                  required
                  value={editNamaSiswa}
                  onChange={(e) => setEditNamaSiswa(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-400/60"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Kelas</label>
                <input
                  type="text"
                  required
                  value={editKelas}
                  onChange={(e) => setEditKelas(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-400/60"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Status Kehadiran</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as StatusAbsensi)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-400/60 font-bold"
                >
                  <option value="Hadir">Hadir</option>
                  <option value="Sakit">Sakit</option>
                  <option value="Izin">Izin</option>
                  <option value="Terlambat">Terlambat</option>
                  <option value="Alpha">Alpha</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Catatan / Keterangan</label>
                <input
                  type="text"
                  placeholder="Catatan khusus (opsional)..."
                  value={editCatatan}
                  onChange={(e) => setEditCatatan(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-400/60"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-lg"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
