import React from 'react';
import {
  Users,
  Calendar,
  HeartHandshake,
  BookOpen,
  Award,
  ArrowRight,
  Activity,
  TrendingUp,
  CheckCircle,
  FileText,
  UserCheck,
  CalendarDays,
  Sparkles,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { Siswa, Absensi, Konseling, JurnalHarian, PenilaianHarian, ActiveTab } from '../types';

interface DashboardViewProps {
  siswa: Siswa[];
  absensi: Absensi[];
  konseling: Konseling[];
  jurnal: JurnalHarian[];
  penilaian: PenilaianHarian[];
  onNavigate: (tab: ActiveTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  siswa,
  absensi,
  konseling,
  jurnal,
  penilaian,
  onNavigate
}) => {
  // Stats Calculations
  const totalSiswa = siswa.length;
  const totalAbsensi = absensi.length;
  const totalKonseling = konseling.length;
  const totalJurnal = jurnal.length;
  const totalPenilaian = penilaian.length;

  const hadirCount = absensi.filter(a => a.status === 'Hadir').length;
  const attendanceRate = totalAbsensi > 0 ? Math.round((hadirCount / totalAbsensi) * 100) : 100;

  const konselingSelesai = konseling.filter(k => k.statusPenyelesaian === 'Selesai').length;
  const konselingProses = konseling.filter(k => k.statusPenyelesaian === 'Proses').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Banner Welcome */}
      <div className="dashboard-welcome-banner relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B1B47] via-[#102A6B] to-[#17388C] p-6 sm:p-8 text-white border border-amber-400/30 shadow-xl">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-amber-400/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/10 p-2.5 border border-amber-400/40 shadow-inner flex items-center justify-center shrink-0">
              <img src="/logo-konselor.svg" alt="Logo Konselor" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40 inline-block mb-1.5">
                SMK NEGERI 1 BUNYU
              </span>
              <h1 className="banner-welcome-title text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                Sistem Informasi BK Terpadu
              </h1>
              <p className="banner-welcome-desc text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
                Selamat datang di Dashboard Layanan Bimbingan & Konseling SMK Negeri 1 Bunyu. Pengelolaan data terintegrasi & offline-ready.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-stretch sm:self-auto shrink-0">
            <button
              onClick={() => onNavigate('agenda_bk')}
              className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl font-bold text-xs bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 active:scale-95"
            >
              <CalendarDays className="w-4 h-4" />
              <span>Agenda BK & Kalender</span>
            </button>
            <button
              onClick={() => onNavigate('absensi_ibadah')}
              className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl font-bold text-xs bg-emerald-500/90 hover:bg-emerald-500 text-white border border-emerald-400/40 transition-all flex items-center justify-center gap-2 active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-emerald-200" />
              <span>Absensi Ibadah</span>
            </button>
            <button
              onClick={() => onNavigate('kolaborasi')}
              className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl font-bold text-xs bg-indigo-500/90 hover:bg-indigo-500 text-white border border-indigo-400/40 transition-all flex items-center justify-center gap-2 active:scale-95"
            >
              <UserCheck className="w-4 h-4 text-indigo-200" />
              <span>Kolaborasi Guru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Siswa Card */}
        <div
          onClick={() => onNavigate('siswa')}
          className="group cursor-pointer p-5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-400/50 transition-all duration-200 shadow-lg flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Data Siswa</span>
            <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-white">{totalSiswa}</div>
            <div className="text-xs text-slate-400 mt-1 flex items-center justify-between">
              <span>Siswa terdaftar di database</span>
              <ChevronRight className="w-4 h-4 text-amber-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>

        {/* Kehadiran Card */}
        <div
          onClick={() => onNavigate('absensi')}
          className="group cursor-pointer p-5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-400/50 transition-all duration-200 shadow-lg flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tingkat Hadir</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-white">{attendanceRate}%</div>
            <div className="text-xs text-slate-400 mt-1 flex items-center justify-between">
              <span>{totalAbsensi} catatan absensi masuk</span>
              <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>

        {/* Konseling Card */}
        <div
          onClick={() => onNavigate('konseling')}
          className="group cursor-pointer p-5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-rose-400/50 transition-all duration-200 shadow-lg flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Layanan Konseling</span>
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 group-hover:scale-110 transition-transform">
              <HeartHandshake className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-white">{totalKonseling}</div>
            <div className="text-xs text-slate-400 mt-1 flex items-center justify-between">
              <span>{konselingSelesai} selesai, {konselingProses} proses</span>
              <ChevronRight className="w-4 h-4 text-rose-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>

        {/* Jurnal Harian Card */}
        <div
          onClick={() => onNavigate('jurnal')}
          className="group cursor-pointer p-5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-blue-400/50 transition-all duration-200 shadow-lg flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Jurnal Kegiatan</span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-white">{totalJurnal}</div>
            <div className="text-xs text-slate-400 mt-1 flex items-center justify-between">
              <span>Entri aktivitas layanan BK</span>
              <ChevronRight className="w-4 h-4 text-blue-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </div>

      {/* Shortcut Quick Navigation to All Primary Modules */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Akses Cepat Modul Layanan BK</h3>
          </div>
          <span className="text-xs text-slate-400">Pilih modul untuk mengelola data</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            onClick={() => onNavigate('siswa')}
            className="quick-module-btn flex items-center justify-between p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="quick-module-icon w-9 h-9 rounded-lg bg-amber-400/15 text-amber-400 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <span className="quick-module-title text-xs font-bold text-white block group-hover:text-amber-300 transition-colors">Data Siswa</span>
                <span className="quick-module-desc text-[11px] text-slate-300">Kelola NIS, Nama, Kelas, & Import Excel</span>
              </div>
            </div>
            <ArrowRight className="quick-module-arrow w-4 h-4 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('absensi')}
            className="quick-module-btn flex items-center justify-between p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="quick-module-icon w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <span className="quick-module-title text-xs font-bold text-white block group-hover:text-emerald-300 transition-colors">Absen Siswa</span>
                <span className="quick-module-desc text-[11px] text-slate-300">Rekap harian & bulanan kehadiran</span>
              </div>
            </div>
            <ArrowRight className="quick-module-arrow w-4 h-4 text-slate-400 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('absensi_ibadah')}
            className="quick-module-btn flex items-center justify-between p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="quick-module-icon w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="quick-module-title text-xs font-bold text-white block group-hover:text-emerald-300 transition-colors">Absensi Ibadah & IMTAQ</span>
                <span className="quick-module-desc text-[11px] text-slate-300">Tadarus, sholat dhuha, & doa bersama</span>
              </div>
            </div>
            <ArrowRight className="quick-module-arrow w-4 h-4 text-slate-400 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('agenda_bk')}
            className="quick-module-btn flex items-center justify-between p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="quick-module-icon w-9 h-9 rounded-lg bg-amber-400/15 text-amber-400 flex items-center justify-center shrink-0">
                <CalendarDays className="w-4 h-4" />
              </div>
              <div>
                <span className="quick-module-title text-xs font-bold text-white block group-hover:text-amber-300 transition-colors">Agenda & Kalender BK</span>
                <span className="quick-module-desc text-[11px] text-slate-300">Jadwal kegiatan & pemetaan kalender</span>
              </div>
            </div>
            <ArrowRight className="quick-module-arrow w-4 h-4 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('konseling')}
            className="quick-module-btn flex items-center justify-between p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="quick-module-icon w-9 h-9 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <div>
                <span className="quick-module-title text-xs font-bold text-white block group-hover:text-rose-300 transition-colors">Bimbingan Konseling</span>
                <span className="quick-module-desc text-[11px] text-slate-300">Layanan individu, kelompok, & cetak berita acara</span>
              </div>
            </div>
            <ArrowRight className="quick-module-arrow w-4 h-4 text-slate-400 group-hover:text-rose-400 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('kolaborasi')}
            className="quick-module-btn flex items-center justify-between p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="quick-module-icon w-9 h-9 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <span className="quick-module-title text-xs font-bold text-white block group-hover:text-indigo-300 transition-colors">Kolaborasi Guru</span>
                <span className="quick-module-desc text-[11px] text-slate-300">Kemitraan wali kelas, mapel, & orang tua</span>
              </div>
            </div>
            <ArrowRight className="quick-module-arrow w-4 h-4 text-slate-400 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('jurnal')}
            className="quick-module-btn flex items-center justify-between p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="quick-module-icon w-9 h-9 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <span className="quick-module-title text-xs font-bold text-white block group-hover:text-blue-300 transition-colors">Jurnal Harian</span>
                <span className="quick-module-desc text-[11px] text-slate-300">Log operasional harian guru konselor</span>
              </div>
            </div>
            <ArrowRight className="quick-module-arrow w-4 h-4 text-slate-400 group-hover:text-blue-400 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('penilaian')}
            className="quick-module-btn flex items-center justify-between p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="quick-module-icon w-9 h-9 rounded-lg bg-yellow-500/15 text-yellow-400 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <span className="quick-module-title text-xs font-bold text-white block group-hover:text-yellow-300 transition-colors">Penilaian Harian</span>
                <span className="quick-module-desc text-[11px] text-slate-300">Skor sikap, etika, & kedisiplinan</span>
              </div>
            </div>
            <ArrowRight className="quick-module-arrow w-4 h-4 text-slate-400 group-hover:text-yellow-400 group-hover:translate-x-1 transition-all shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('tatatertib')}
            className="quick-module-btn flex items-center justify-between p-3.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="quick-module-icon w-9 h-9 rounded-lg bg-teal-500/15 text-teal-400 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <span className="quick-module-title text-xs font-bold text-white block group-hover:text-teal-300 transition-colors">Tata Tertib Siswa</span>
                <span className="quick-module-desc text-[11px] text-slate-300">Aturan, pedoman poin pelanggaran & penghargaan</span>
              </div>
            </div>
            <ArrowRight className="quick-module-arrow w-4 h-4 text-slate-400 group-hover:text-teal-400 group-hover:translate-x-1 transition-all shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
