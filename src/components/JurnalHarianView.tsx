import React, { useState, useRef, useEffect, useMemo } from 'react';
import { BookOpen, Plus, Edit2, Trash2, Printer, Search, X, Download, FileText, Calendar as CalendarIcon, ChevronDown } from 'lucide-react';
import { JurnalHarian } from '../types';
import { printJurnalPDF } from '../utils/pdfUtils';
import { exportJurnalExcel } from '../utils/excelUtils';
import { exportJurnalWord } from '../utils/wordUtils';
import { useConfirm } from '../context/ConfirmContext';
import { MultiSelectDropdown } from './MultiSelectDropdown';
import { MiniCalendar, CalendarEventMarker } from './MiniCalendar';

interface JurnalHarianViewProps {
  jurnalList: JurnalHarian[];
  onAddJurnal: (item: JurnalHarian) => void;
  onUpdateJurnal: (item: JurnalHarian) => void;
  onDeleteJurnal: (id: string) => void;
}

export const JurnalHarianView: React.FC<JurnalHarianViewProps> = ({
  jurnalList,
  onAddJurnal,
  onUpdateJurnal,
  onDeleteJurnal
}) => {
  const { confirmAction } = useConfirm();
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const calendarDropdownRef = useRef<HTMLDivElement>(null);
  const [selectedAktivitasList, setSelectedAktivitasList] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<JurnalHarian | null>(null);

  // Close calendar popover on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (calendarDropdownRef.current && !calendarDropdownRef.current.contains(e.target as Node)) {
        setIsCalendarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Event Markers for Calendar
  const calendarEventMarkers: CalendarEventMarker[] = useMemo(() => {
    const map: Record<string, number> = {};
    jurnalList.forEach(j => {
      if (j.tanggal) {
        map[j.tanggal] = (map[j.tanggal] || 0) + 1;
      }
    });
    return Object.entries(map).map(([date, count]) => ({
      date,
      count,
      type: 'general' as const,
      label: `${count} Jurnal Kegiatan`
    }));
  }, [jurnalList]);

  const [formTanggal, setFormTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [formAktivitas, setFormAktivitas] = useState('');
  const [formCatatan, setFormCatatan] = useState('');
  const [formGuruBK, setFormGuruBK] = useState('Drs. H. M. Syarif, M.Pd');

  const filteredList = useMemo(() => {
    return jurnalList.filter(j => {
      const search = (searchTerm || '').toLowerCase();
      const matchSearch = (j.aktivitas || '').toLowerCase().includes(search) ||
        (j.catatan || '').toLowerCase().includes(search) ||
        (j.guruBK || '').toLowerCase().includes(search);
      const matchDate = !dateFilter || (j.tanggal || '').startsWith(dateFilter);
      const matchAktivitas = selectedAktivitasList.length === 0 ||
        selectedAktivitasList.some(act => (j.aktivitas || '').toLowerCase().includes(act.toLowerCase()));
      return matchSearch && matchDate && matchAktivitas;
    });
  }, [jurnalList, searchTerm, dateFilter, selectedAktivitasList]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormTanggal(new Date().toISOString().split('T')[0]);
    setFormAktivitas('');
    setFormCatatan('');
    setFormGuruBK('Drs. H. M. Syarif, M.Pd');
    setIsModalOpen(true);
  };

  const handleOpenEdit = async (item: JurnalHarian) => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Edit Jurnal',
      message: `Apakah Anda yakin ingin mengedit catatan jurnal harian "${item.aktivitas}" (${item.tanggal})?`,
      type: 'edit',
      confirmText: 'Ya, Edit'
    });
    if (!confirmed) return;

    setEditingItem(item);
    setFormTanggal(item.tanggal);
    setFormAktivitas(item.aktivitas);
    setFormCatatan(item.catatan);
    setFormGuruBK(item.guruBK);
    setIsModalOpen(true);
  };

  const handleDeleteItem = async (item: JurnalHarian) => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Hapus Jurnal',
      message: `Apakah Anda yakin ingin menghapus data jurnal harian "${item.aktivitas}" (${item.tanggal})?`,
      type: 'delete',
      confirmText: 'Ya, Hapus'
    });
    if (confirmed) {
      onDeleteJurnal(item.id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAktivitas.trim()) return;

    const isEditing = !!editingItem;
    const confirmed = await confirmAction({
      title: isEditing ? 'Konfirmasi Simpan Edit Jurnal' : 'Konfirmasi Simpan Jurnal Baru',
      message: isEditing
        ? `Apakah Anda yakin ingin menyimpan perubahan jurnal harian "${formAktivitas}"?`
        : `Apakah Anda yakin ingin menyimpan jurnal harian baru "${formAktivitas}"?`,
      type: isEditing ? 'edit' : 'save',
      confirmText: isEditing ? 'Ya, Simpan Edit' : 'Ya, Simpan'
    });
    if (!confirmed) return;

    if (editingItem) {
      onUpdateJurnal({
        ...editingItem,
        tanggal: formTanggal,
        aktivitas: formAktivitas,
        catatan: formCatatan,
        guruBK: formGuruBK
      });
    } else {
      onAddJurnal({
        id: `jr-${Date.now()}`,
        tanggal: formTanggal,
        aktivitas: formAktivitas,
        catatan: formCatatan,
        guruBK: formGuruBK
      });
    }

    setIsModalOpen(false);
  };

  const handleExportExcelClick = async () => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Unduh Excel',
      message: 'Apakah Anda yakin ingin mengunduh jurnal harian BK (Format Excel)?',
      type: 'download',
      confirmText: 'Ya, Unduh Excel'
    });
    if (!confirmed) return;

    const activeFilterDesc = [
      dateFilter ? `Tanggal ${dateFilter}` : '',
      searchTerm ? `Cari "${searchTerm}"` : ''
    ].filter(Boolean).join(' | ');
    exportJurnalExcel(filteredList, activeFilterDesc || 'Semua');
  };

  const handleExportWordClick = async () => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Unduh Word',
      message: 'Apakah Anda yakin ingin mengunduh jurnal harian BK (Format Word)?',
      type: 'download',
      confirmText: 'Ya, Unduh Word'
    });
    if (!confirmed) return;

    const activeFilterDesc = [
      dateFilter ? `Tanggal ${dateFilter}` : '',
      searchTerm ? `Cari "${searchTerm}"` : ''
    ].filter(Boolean).join(' | ');
    exportJurnalWord(filteredList, activeFilterDesc || 'Semua');
  };

  const handleExportPDFClick = async () => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Unduh PDF',
      message: 'Apakah Anda yakin ingin mengunduh jurnal harian BK (Format PDF)?',
      type: 'download',
      confirmText: 'Ya, Unduh PDF'
    });
    if (!confirmed) return;

    const activeFilterDesc = [
      dateFilter ? `Tanggal ${dateFilter}` : '',
      searchTerm ? `Cari "${searchTerm}"` : ''
    ].filter(Boolean).join(' | ');
    printJurnalPDF(filteredList, activeFilterDesc || 'Semua');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-indigo-400" />
            Jurnal Harian Guru BK
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Pencatatan kegiatan harian layanan bimbingan & konseling sekolah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportExcelClick}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Unduh Jurnal Harian Terpilih (Excel)"
          >
            <Download className="w-4 h-4" /> Unduh Excel
          </button>
          
          <button
            onClick={handleExportWordClick}
            className="px-3.5 py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Unduh Jurnal Harian Terpilih (Word)"
          >
            <FileText className="w-4 h-4 text-blue-400" /> Unduh Word
          </button>

          <button
            onClick={handleExportPDFClick}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30 text-xs font-bold transition-all flex items-center gap-2 shadow"
            title="Unduh Jurnal Harian Terpilih (PDF)"
          >
            <Printer className="w-4 h-4" /> Cetak PDF
          </button>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition-all flex items-center gap-2 shadow-lg shadow-amber-500/10"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Jurnal</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari aktivitas atau catatan jurnal..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400/60"
          />
        </div>

        <div>
          <MultiSelectDropdown
            options={[
              'Bimbingan Klasikal Layanan Kelas',
              'Konseling Individu Ruang BK',
              'Konseling Kelompok',
              'Kunjungan Rumah (Home Visit)',
              'Konferensi Kasus Bersama Wali Kelas',
              'Koordinasi & Kolaborasi Orang Tua'
            ]}
            selectedValues={selectedAktivitasList}
            onChange={setSelectedAktivitasList}
            placeholder="PILIH AKTIVITAS (Multi-Select)..."
          />
        </div>

        {/* Filter Tanggal (Mini Kalender Popover) */}
        <div className="relative" ref={calendarDropdownRef}>
          <button
            type="button"
            onClick={() => setIsCalendarOpen(!isCalendarOpen)}
            className="w-full py-2.5 px-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-left text-white flex items-center justify-between hover:border-amber-400/60 focus:outline-none transition-colors"
          >
            <div className="flex items-center gap-2 truncate">
              <CalendarIcon className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">
                {dateFilter
                  ? new Date(dateFilter).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                  : 'Pilih Tanggal (Kalender)...'}
              </span>
            </div>
            {dateFilter ? (
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  setDateFilter('');
                }}
                className="p-0.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
                title="Hapus filter tanggal"
              >
                <X className="w-3.5 h-3.5" />
              </span>
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
          </button>

          {isCalendarOpen && (
            <div className="absolute right-0 top-full mt-2 z-50 shadow-2xl animate-fade-in">
              <MiniCalendar
                title="Filter Tanggal Jurnal"
                selectedDate={dateFilter || new Date().toISOString().split('T')[0]}
                onSelectDate={(d) => {
                  setDateFilter(d);
                  setIsCalendarOpen(false);
                }}
                events={calendarEventMarkers}
              />
            </div>
          )}
        </div>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 w-10 text-center">NO</th>
                <th className="py-3.5 px-4">TANGGAL</th>
                <th className="py-3.5 px-4">AKTIVITAS LAYANAN</th>
                <th className="py-3.5 px-4">CATATAN & EVALUASI</th>
                <th className="py-3.5 px-4">GURU BK</th>
                <th className="py-3.5 px-4 text-center w-24">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredList.length > 0 ? (
                filteredList.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 text-center font-mono text-slate-500">{index + 1}</td>
                    <td className="py-3 px-4 font-mono text-amber-300">{item.tanggal}</td>
                    <td className="py-3 px-4 font-bold text-white max-w-xs">{item.aktivitas}</td>
                    <td className="py-3 px-4 text-slate-300 max-w-sm">{item.catatan}</td>
                    <td className="py-3 px-4 text-slate-400 font-medium">{item.guruBK}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-500">
                    Belum ada jurnal harian recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0B1B47] border border-slate-700 text-slate-100 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-700 mb-4">
              <h3 className="text-sm font-bold text-white">
                {editingItem ? 'Edit Jurnal Harian' : 'Tambah Jurnal Harian'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={formTanggal}
                  onChange={(e) => setFormTanggal(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-400/60"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Aktivitas / Kegiatan Layanan</label>
                <select
                  onChange={(e) => {
                    if (e.target.value) setFormAktivitas(e.target.value);
                  }}
                  className="w-full p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 text-xs focus:outline-none focus:border-amber-400/60 mb-1.5 cursor-pointer"
                >
                  <option value="">-- Pilih Jenis Layanan Umum (Opsional) --</option>
                  <option value="Bimbingan Klasikal Layanan Kelas">Bimbingan Klasikal Layanan Kelas</option>
                  <option value="Konseling Individu Ruang BK">Konseling Individu Ruang BK</option>
                  <option value="Konseling Kelompok">Konseling Kelompok</option>
                  <option value="Kunjungan Rumah (Home Visit)">Kunjungan Rumah (Home Visit)</option>
                  <option value="Konferensi Kasus Bersama Wali Kelas">Konferensi Kasus Bersama Wali Kelas</option>
                  <option value="Koordinasi & Kolaborasi Orang Tua">Koordinasi & Kolaborasi Orang Tua</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Atau ketik uraian aktivitas kegiatan secara manual..."
                  value={formAktivitas}
                  onChange={(e) => setFormAktivitas(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-400/60"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Catatan & Hasil Evaluasi</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Uraian kegiatan..."
                  value={formCatatan}
                  onChange={(e) => setFormCatatan(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-400/60"
                ></textarea>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Guru Konselor BK</label>
                <input
                  type="text"
                  required
                  value={formGuruBK}
                  onChange={(e) => setFormGuruBK(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold hover:bg-amber-300"
                >
                  Simpan Jurnal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
