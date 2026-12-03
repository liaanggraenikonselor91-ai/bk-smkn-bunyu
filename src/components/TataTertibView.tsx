import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  Edit2,
  Download,
  X,
  Image as ImageIcon,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Eye,
  Layers,
  Sparkles,
  BookOpen,
  Maximize2,
  Minimize2
} from 'lucide-react';
import * as docx from 'docx-preview';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import { TataTertibDocument } from '../types';
import { useConfirm } from '../context/ConfirmContext';

// Set worker URL for pdfjs-dist locally
try {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
} catch (e) {
  console.warn('PDF.js worker URL setup fallback:', e);
}

interface TataTertibViewProps {
  tataTertibList: TataTertibDocument[];
  onAddTataTertib: (doc: TataTertibDocument) => void;
  onDeleteTataTertib: (id: string) => void;
}

function getBlobUrlFromDataUrl(dataUrl: string): string | null {
  try {
    if (!dataUrl) return null;
    if (dataUrl.startsWith('blob:')) return dataUrl;

    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/pdf';

    const binaryStr = atob(parts[1]);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    return URL.createObjectURL(blob);
  } catch (err) {
    console.warn('Gagal mengonversi dataURL ke blob:', err);
    return null;
  }
}

function getFileType(fileName: string, fileData: string = ''): 'pdf' | 'word' | 'image' | 'text' {
  const nameLower = (fileName || '').toLowerCase();
  const dataLower = (fileData || '').toLowerCase();

  if (
    nameLower.endsWith('.png') ||
    nameLower.endsWith('.jpg') ||
    nameLower.endsWith('.jpeg') ||
    nameLower.endsWith('.webp') ||
    nameLower.endsWith('.gif') ||
    dataLower.startsWith('data:image/')
  ) {
    return 'image';
  }

  if (
    nameLower.endsWith('.pdf') ||
    dataLower.includes('pdf') ||
    dataLower.startsWith('data:application/pdf') ||
    dataLower.startsWith('data:application/x-pdf')
  ) {
    return 'pdf';
  }

  if (
    nameLower.endsWith('.docx') ||
    nameLower.endsWith('.doc') ||
    dataLower.includes('wordprocessingml') ||
    dataLower.includes('msword') ||
    dataLower.includes('officedocument')
  ) {
    return 'word';
  }

  return 'text';
}

const DocumentTextReader: React.FC<{ title?: string; text: string; isDraft?: boolean }> = ({ title, text, isDraft = false }) => {
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const currentZoomRef = useRef<number>(100);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    currentZoomRef.current = zoomLevel;
  }, [zoomLevel]);

  // Touch pinch to zoom without auto-reset and full 1-finger scrolling
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let touchStartDist = 0;
    let pinchStartZoom = 100;
    let lastTapTime = 0;
    let isPinchActive = false;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isPinchActive = true;
        touchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchStartZoom = currentZoomRef.current;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTapTime < 320) {
          const next = currentZoomRef.current > 120 ? 100 : 140;
          currentZoomRef.current = next;
          setZoomLevel(next);
          lastTapTime = 0;
        } else {
          lastTapTime = now;
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && isPinchActive && touchStartDist > 0) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const factor = dist / touchStartDist;
        const target = Math.min(Math.max(pinchStartZoom * factor, 80), 220);
        currentZoomRef.current = Math.round(target);
        setZoomLevel(Math.round(target));
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (isPinchActive && e.touches.length < 2) {
        isPinchActive = false;
        touchStartDist = 0;
        setZoomLevel(currentZoomRef.current);
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  const bodyFontRem = (0.85 * zoomLevel) / 100;

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100 p-2 sm:p-4'
          : 'w-full flex flex-col bg-slate-950 text-slate-100 rounded-xl border border-slate-800 shadow-2xl font-sans overflow-hidden'
      }
    >
      {/* Zoom Bar */}
      <div className="w-full bg-slate-900 border-b border-slate-800 p-2 sm:p-3 flex flex-wrap items-center justify-between gap-2 text-slate-200 shrink-0">
        <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span className="sm:hidden">Mode Baca Teks</span>
          <span className="hidden sm:inline">Teks Resmi • Cubit Layar (Pinch) untuk Zoom Teks</span>
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setZoomLevel(z => Math.max(z - 15, 80))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
            title="Perkecil Font"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-black text-amber-400 min-w-[42px] text-center">{zoomLevel}%</span>
          <button
            type="button"
            onClick={() => setZoomLevel(z => Math.min(z + 15, 220))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
            title="Perbesar Font"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          {zoomLevel !== 100 && (
            <button
              type="button"
              onClick={() => setZoomLevel(100)}
              className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
            >
              Reset
            </button>
          )}
          {!isDraft && (
            <button
              type="button"
              onClick={() => setIsFullscreen(f => !f)}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold flex items-center gap-1"
              title={isFullscreen ? 'Tutup Layar Penuh' : 'Buka Mode Baca Layar Penuh'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? 'Tutup' : 'Layar Penuh'}</span>
            </button>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        className={`w-full overflow-y-auto overflow-x-hidden p-2 sm:p-5 bg-slate-900/60 overscroll-contain ${
          isFullscreen ? 'flex-1' : isDraft ? 'max-h-[400px]' : 'max-h-[75vh] sm:max-h-[82vh]'
        }`}
        style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
      >
        <div
          className="w-full max-w-4xl mx-auto bg-white text-slate-950 rounded-xl p-3.5 sm:p-10 shadow-2xl border border-slate-300 transition-all duration-100 overflow-hidden"
          style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
        >
          {/* Kop Surat Header Resmi SMKN 1 Bunyu */}
          <div className="border-b-4 border-double border-slate-900 pb-3 sm:pb-4 mb-4 sm:mb-6 text-center">
            <h3 className="text-[10px] sm:text-sm font-extrabold uppercase tracking-wider sm:tracking-widest text-slate-800">
              Pemerintah Provinsi Kalimantan Utara
            </h3>
            <h3 className="text-[10px] sm:text-sm font-extrabold uppercase tracking-wider sm:tracking-widest text-slate-800">
              Dinas Pendidikan dan Kebudayaan
            </h3>
            <h2 className="text-sm sm:text-xl font-black uppercase text-slate-950 tracking-tight mt-1">
              SMK NEGERI 1 BUNYU
            </h2>
            <p className="text-[10px] sm:text-[11px] text-slate-600 font-medium mt-0.5 leading-snug">
              Jl. Dewa Ruci, Desa Bunyu Selatan, Kec. Bunyu, Kab. Bulungan, Kalimantan Utara | Email: smkn1bunyu@gmail.com
            </p>
          </div>

          {title && (
            <div className="pb-3 mb-4 sm:pb-4 sm:mb-6 text-center">
              <h2 className="text-sm sm:text-lg font-black text-slate-950 tracking-wide uppercase underline break-words">
                {title.replace(/\.[^/.]+$/, "")}
              </h2>
            </div>
          )}

          <div
            className="text-slate-950 whitespace-pre-wrap font-sans leading-relaxed space-y-3 font-medium break-words"
            style={{ fontSize: `${bodyFontRem}rem`, overflowWrap: 'anywhere' }}
          >
            {text}
          </div>
        </div>
      </div>
    </div>
  );
};

const WordViewer: React.FC<{ fileData: string; fileName: string; extractedText?: string; isDraft?: boolean }> = ({
  fileData,
  fileName,
  extractedText,
  isDraft = false
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const touchAreaRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [mammothHtml, setMammothHtml] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fitScale, setFitScale] = useState<number>(1);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const currentZoomRef = useRef<number>(100);

  useEffect(() => {
    currentZoomRef.current = zoomLevel;
  }, [zoomLevel]);

  const measureAndFitDocx = React.useCallback(() => {
    const viewport = touchAreaRef.current;
    const container = containerRef.current;
    if (!viewport || !container || viewport.clientWidth < 50) return;

    const pages = Array.from(container.querySelectorAll('section.docx, .docx-page')) as HTMLElement[];
    const wrapper = (container.querySelector('.docx-wrapper') as HTMLElement | null) || container;

    const measuredPageWidth = pages.length > 0
      ? Math.max(...pages.map(p => Math.max(p.offsetWidth, p.scrollWidth)))
      : wrapper.scrollWidth;
    const naturalWidth = measuredPageWidth > 0 ? measuredPageWidth : 794;
    const naturalHeight = Math.max(wrapper.offsetHeight, wrapper.scrollHeight, container.scrollHeight, 1000);

    if (naturalWidth > 0 && naturalHeight > 0) {
      const style = window.getComputedStyle(viewport);
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const availableWidth = Math.max(viewport.clientWidth - padX - 2, 160);
      const nextFit = Math.min(1, availableWidth / naturalWidth);

      setNaturalSize({ width: naturalWidth, height: naturalHeight });
      setFitScale(nextFit);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function renderDocx() {
      try {
        setLoading(true);
        setError(false);
        setMammothHtml(null);
        setNaturalSize(null);

        const base64 = fileData.split(',')[1] || fileData;
        const binaryStr = atob(base64);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }

        if (containerRef.current) {
          containerRef.current.innerHTML = '';
          try {
            await docx.renderAsync(bytes.buffer, containerRef.current, undefined, {
              className: 'docx',
              inWrapper: true,
              ignoreWidth: false,
              ignoreHeight: false,
              ignoreFonts: false,
              breakPages: true,
              ignoreLastRenderedPageBreak: false,
              experimental: true,
              useBase64URL: true,
              renderHeaders: true,
              renderFooters: true,
              renderFootnotes: true,
              renderEndnotes: true
            });

            if (isMounted) {
              const pages = containerRef.current.querySelectorAll('section.docx, .docx-page');
              if (pages.length > 0) {
                setPageCount(pages.length);
              }
              measureAndFitDocx();
              setLoading(false);
              requestAnimationFrame(() => {
                if (isMounted) measureAndFitDocx();
              });
              setTimeout(() => {
                if (isMounted) measureAndFitDocx();
              }, 150);
              return;
            }
          } catch (renderErr) {
            console.warn('docx.renderAsync dialihkan ke mammoth HTML fallback:', renderErr);
          }
        }

        // Mammoth HTML Fallback
        const result = await mammoth.convertToHtml({ arrayBuffer: bytes.buffer });
        if (isMounted) {
          if (result.value && result.value.trim().length > 0) {
            setMammothHtml(result.value);
          } else {
            setError(true);
          }
          setLoading(false);
        }
      } catch (err) {
        console.warn('Gagal membaca file Word:', err);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    }

    renderDocx();
    return () => {
      isMounted = false;
    };
  }, [fileData, measureAndFitDocx]);

  // Recalculate fitScale when viewport resizes (e.g. Android rotation or Fullscreen toggle)
  useEffect(() => {
    const viewport = touchAreaRef.current;
    if (!viewport || loading || mammothHtml) return;

    const handleResize = () => {
      measureAndFitDocx();
    };

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (observer) {
      observer.observe(viewport);
      if (containerRef.current) observer.observe(containerRef.current);
    }
    window.addEventListener('resize', handleResize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [loading, mammothHtml, isFullscreen, measureAndFitDocx]);

  // Touch pinch to zoom for Word documents that preserves zoom level and allows smooth 1-finger scrolling
  useEffect(() => {
    const el = touchAreaRef.current;
    if (!el) return;

    let touchStartDist = 0;
    let pinchStartZoom = 100;
    let lastTapTime = 0;
    let isPinchActive = false;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isPinchActive = true;
        touchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchStartZoom = currentZoomRef.current;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTapTime < 320) {
          const next = currentZoomRef.current > 120 ? 100 : 160;
          currentZoomRef.current = next;
          setZoomLevel(next);
          lastTapTime = 0;
        } else {
          lastTapTime = now;
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && isPinchActive && touchStartDist > 0) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const factor = dist / touchStartDist;
        const target = Math.min(Math.max(pinchStartZoom * factor, 70), 300);
        currentZoomRef.current = Math.round(target);
        setZoomLevel(Math.round(target));
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (isPinchActive && e.touches.length < 2) {
        isPinchActive = false;
        touchStartDist = 0;
        setZoomLevel(currentZoomRef.current);
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  if (error && extractedText) {
    return <DocumentTextReader title={fileName} text={extractedText} isDraft={isDraft} />;
  }

  const effectiveDocxScale = fitScale * (zoomLevel / 100);
  const scaledWidth = naturalSize ? Math.ceil(naturalSize.width * effectiveDocxScale) : undefined;
  const scaledHeight = naturalSize ? Math.ceil(naturalSize.height * effectiveDocxScale) : undefined;

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-slate-950 overflow-hidden'
          : `w-full flex flex-col items-center bg-slate-950 rounded-xl border border-slate-800 overflow-hidden shadow-2xl ${isDraft ? 'max-h-[480px]' : ''}`
      }
    >
      {/* Header Info Bar with Pinch & Zoom Controls */}
      <div className="w-full bg-slate-900 border-b border-slate-800 p-2 sm:p-3 flex flex-wrap items-center justify-between gap-2 text-slate-200 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <span className="text-[11px] sm:text-xs font-bold px-2.5 py-1 bg-blue-500/10 text-blue-300 border border-blue-500/20 rounded-lg flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Dokumen Word</span>
            <span className="hidden sm:inline">Format Microsoft Word (Fit Layar)</span>
          </span>
          {pageCount && (
            <span className="text-[11px] sm:text-xs font-black px-2 py-1 bg-amber-400 text-slate-950 rounded-lg">
              {pageCount} Hal
            </span>
          )}
          <span className="text-[11px] font-semibold text-slate-400 hidden lg:inline-flex items-center gap-1">
            <span>• Cubit layar (pinch) untuk perbesar • Usap 1 jari untuk scroll</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setZoomLevel(z => Math.max(z - 20, 70))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors"
            title="Perkecil Lembaran Word"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-black text-amber-400 min-w-[42px] text-center">{zoomLevel}%</span>
          <button
            type="button"
            onClick={() => setZoomLevel(z => Math.min(z + 20, 300))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors"
            title="Perbesar Lembaran Word"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {zoomLevel !== 100 && (
            <button
              type="button"
              onClick={() => setZoomLevel(100)}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition-colors"
            >
              Fit
            </button>
          )}
          {!isDraft && (
            <button
              type="button"
              onClick={() => setIsFullscreen(f => !f)}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 transition-colors"
              title={isFullscreen ? 'Tutup Layar Penuh' : 'Buka Mode Baca Layar Penuh'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? 'Tutup' : 'Layar Penuh'}</span>
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="py-12 flex flex-col items-center justify-center space-y-3 bg-slate-950 w-full">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-300 text-xs font-bold">Memuat & Menyesuaikan Lembaran Word...</p>
        </div>
      )}

      {/* Outer scroll container with native touch scrolling */}
      <div
        ref={touchAreaRef}
        className={`w-full overflow-y-auto p-1.5 sm:p-5 bg-slate-900/60 overscroll-contain ${
          zoomLevel > 100 ? 'overflow-x-auto' : 'overflow-x-hidden'
        } ${
          isFullscreen ? 'flex-1' : isDraft ? 'max-h-[400px]' : 'max-h-[75vh] sm:max-h-[82vh]'
        }`}
        style={{
          touchAction: zoomLevel > 100 ? 'pan-x pan-y' : 'pan-y',
          WebkitOverflowScrolling: 'touch'
        }}
      >
        {mammothHtml && !loading ? (
          <div
            className="mx-auto bg-white text-slate-950 rounded-xl p-3 sm:p-10 shadow-2xl border border-slate-300 prose max-w-none w-full mammoth-mobile-doc"
            style={{
              maxWidth: zoomLevel > 100 ? 'none' : '100%',
              width: zoomLevel > 100 ? `${zoomLevel}%` : '100%',
              overflowWrap: 'anywhere',
              wordBreak: 'break-word'
            }}
            dangerouslySetInnerHTML={{ __html: mammothHtml }}
          />
        ) : (
          <div
            className="mx-auto overflow-hidden"
            style={
              scaledWidth && scaledHeight
                ? {
                    width: `${scaledWidth}px`,
                    maxWidth: zoomLevel <= 100 ? '100%' : 'none',
                    height: `${scaledHeight}px`
                  }
                : { width: '100%', maxWidth: '100%' }
            }
          >
            <div
              ref={containerRef}
              className="origin-top-left transition-transform duration-100 ease-out"
              style={
                naturalSize
                  ? {
                      width: `${naturalSize.width}px`,
                      transform: `scale(${effectiveDocxScale})`,
                      transformOrigin: 'top left'
                    }
                  : { width: '100%', overflow: 'hidden' }
              }
            />
          </div>
        )}
      </div>

      <style>{`
        .docx-wrapper {
          background-color: transparent !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          gap: 16px !important;
          padding: 0 !important;
          margin: 0 !important;
          width: fit-content !important;
        }
        .docx-wrapper > section.docx {
          background-color: #ffffff !important;
          color: #020617 !important;
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45) !important;
          border-radius: 4px !important;
          margin: 0 !important;
          border: 1px solid #cbd5e1 !important;
          position: relative !important;
        }
        section.docx p,
        section.docx span,
        section.docx td,
        section.docx th {
          color: #0f172a !important;
        }
        section.docx table {
          border-collapse: collapse !important;
        }
        .mammoth-mobile-doc {
          box-sizing: border-box !important;
          max-width: 100% !important;
          overflow-x: hidden !important;
        }
        .mammoth-mobile-doc * {
          max-width: 100% !important;
          box-sizing: border-box !important;
        }
        .mammoth-mobile-doc table {
          display: block !important;
          width: 100% !important;
          overflow-x: auto !important;
          border-collapse: collapse;
        }
        .mammoth-mobile-doc img {
          max-width: 100% !important;
          height: auto !important;
        }
      `}</style>
    </div>
  );
};

const ImageViewer: React.FC<{ fileData: string; fileName: string; isDraft?: boolean }> = ({ fileData, fileName, isDraft = false }) => {
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [viewportWidth, setViewportWidth] = useState<number>(0);
  const currentZoomRef = useRef<number>(100);
  const touchAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    currentZoomRef.current = zoomLevel;
  }, [zoomLevel]);

  useEffect(() => {
    const el = touchAreaRef.current;
    if (!el) return;

    const updateWidth = () => {
      const style = window.getComputedStyle(el);
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      setViewportWidth(Math.max(el.clientWidth - padX - 4, 180));
    };

    updateWidth();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateWidth) : null;
    if (observer) observer.observe(el);
    window.addEventListener('resize', updateWidth);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [isFullscreen]);

  // Touch Pinch-to-Zoom without resetting and with smooth 1-finger vertical & horizontal scrolling
  useEffect(() => {
    const el = touchAreaRef.current;
    if (!el) return;

    let touchStartDist = 0;
    let pinchStartZoom = 100;
    let lastTapTime = 0;
    let isPinchActive = false;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isPinchActive = true;
        touchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchStartZoom = currentZoomRef.current;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTapTime < 320) {
          const nextZoom = currentZoomRef.current > 120 ? 100 : 200;
          currentZoomRef.current = nextZoom;
          setZoomLevel(nextZoom);
          lastTapTime = 0;
        } else {
          lastTapTime = now;
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && isPinchActive && touchStartDist > 0) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const factor = dist / touchStartDist;
        const target = Math.min(Math.max(pinchStartZoom * factor, 50), 400);
        currentZoomRef.current = Math.round(target);
        setZoomLevel(Math.round(target));
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (isPinchActive && e.touches.length < 2) {
        isPinchActive = false;
        touchStartDist = 0;
        setZoomLevel(currentZoomRef.current);
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  const handleReset = () => {
    currentZoomRef.current = 100;
    setZoomLevel(100);
    setRotation(0);
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-slate-950 overflow-hidden'
          : `w-full flex flex-col items-center bg-slate-950 rounded-xl border border-slate-800 overflow-hidden shadow-2xl ${isDraft ? 'max-h-[480px]' : ''}`
      }
    >
      <div className="w-full bg-slate-900 border-b border-slate-800 p-2 sm:p-3 flex flex-wrap items-center justify-between gap-2 text-slate-200 shrink-0">
        <span className="text-[11px] sm:text-xs font-bold px-2.5 py-1 bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-lg flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="sm:hidden">Scan Dokumen</span>
          <span className="hidden sm:inline">Scan Kop & Stempel (Cubit Layar untuk Zoom • Usap 1 Jari untuk Scroll)</span>
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setRotation(r => (r + 90) % 360)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors"
            title="Putar Gambar 90 Derajat"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoomLevel(z => Math.max(z - 25, 50));
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors"
            title="Perkecil Gambar"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-black text-amber-400 min-w-[42px] text-center">{zoomLevel}%</span>
          <button
            type="button"
            onClick={() => setZoomLevel(z => Math.min(z + 25, 400))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors"
            title="Perbesar Gambar"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {(zoomLevel !== 100 || rotation !== 0) && (
            <button
              type="button"
              onClick={handleReset}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition-colors"
            >
              Fit
            </button>
          )}
          {!isDraft && (
            <button
              type="button"
              onClick={() => setIsFullscreen(f => !f)}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 transition-colors"
              title={isFullscreen ? 'Tutup Layar Penuh' : 'Buka Mode Baca Layar Penuh'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? 'Tutup' : 'Layar Penuh'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable touch container without left-edge clipping when zoomed */}
      <div
        ref={touchAreaRef}
        className={`w-full overflow-y-auto p-1.5 sm:p-4 bg-slate-900/60 overscroll-contain ${
          zoomLevel > 100 ? 'overflow-x-auto' : 'overflow-x-hidden'
        } ${
          isFullscreen ? 'flex-1' : isDraft ? 'max-h-[400px]' : 'max-h-[75vh] sm:max-h-[82vh]'
        }`}
        style={{
          touchAction: zoomLevel > 100 ? 'pan-x pan-y' : 'pan-y',
          WebkitOverflowScrolling: 'touch'
        }}
      >
        <div className={zoomLevel > 100 ? 'min-w-full w-max flex justify-center' : 'w-full flex justify-center'}>
          <img
            src={fileData}
            alt={fileName}
            draggable={false}
            style={{
              width: zoomLevel > 100
                ? (viewportWidth > 0 ? `${Math.round(viewportWidth * (zoomLevel / 100))}px` : `${zoomLevel}%`)
                : `${zoomLevel}%`,
              maxWidth: zoomLevel <= 100 ? '100%' : 'none',
              height: 'auto',
              transform: rotation ? `rotate(${rotation}deg)` : 'none',
              imageRendering: '-webkit-optimize-contrast',
              transition: 'width 0.12s ease-out, transform 0.2s ease-out'
            }}
            className="rounded-lg shadow-2xl border border-slate-300 bg-white object-contain"
          />
        </div>
      </div>
    </div>
  );
};

const PdfPageCanvas: React.FC<{
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  fitWidthMode: boolean;
}> = ({ pdfDoc, pageNumber, scale, fitWidthMode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<any>(null);

  useEffect(() => {
    let isMounted = true;
    async function renderPage() {
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore cancellation
          }
        }

        const page = await pdfDoc.getPage(pageNumber);
        if (!isMounted) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d', { alpha: false });
        if (!context) return;

        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';

        // Keep backing resolution >= 2x DPR so fitted mobile text remains crisp and sharp
        const dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
        const viewport = page.getViewport({ scale });
        const hiResViewport = page.getViewport({ scale: scale * dpr });

        const widthPx = Math.floor(viewport.width);
        const heightPx = Math.floor(viewport.height);

        canvas.width = Math.floor(hiResViewport.width);
        canvas.height = Math.floor(hiResViewport.height);

        if (fitWidthMode) {
          canvas.style.width = '100%';
          canvas.style.maxWidth = `${widthPx}px`;
          canvas.style.height = 'auto';
        } else {
          canvas.style.width = `${widthPx}px`;
          canvas.style.height = `${heightPx}px`;
          canvas.style.maxWidth = 'none';
        }

        const renderContext = {
          canvasContext: context,
          viewport: hiResViewport,
        };

        const task = page.render(renderContext);
        renderTaskRef.current = task;
        await task.promise;
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.warn(`Gagal merender halaman PDF ${pageNumber}:`, err);
        }
      }
    }

    renderPage();
    return () => {
      isMounted = false;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNumber, scale, fitWidthMode]);

  return (
    <div className={`flex flex-col items-center my-2 sm:my-3 mx-auto ${fitWidthMode ? 'w-full max-w-full' : 'w-fit'}`}>
      <div className="text-[11px] sm:text-xs font-black text-amber-300 bg-slate-900 border border-amber-400/30 px-3 py-0.5 sm:py-1 rounded-full mb-1.5 sm:mb-2 shadow-md">
        Halaman {pageNumber}
      </div>
      <canvas
        ref={canvasRef}
        style={{
          imageRendering: '-webkit-optimize-contrast',
          transform: 'translateZ(0)',
          backfaceVisibility: 'hidden'
        }}
        className="shadow-2xl rounded-lg bg-white border border-slate-300"
      />
    </div>
  );
};

const PdfViewer: React.FC<{
  fileData: string;
  fileName: string;
  height?: string;
  extractedText?: string;
  isDraft?: boolean;
}> = ({ fileData, fileName, extractedText, isDraft = false }) => {
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showAllPages, setShowAllPages] = useState<boolean>(true);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [fitScale, setFitScale] = useState<number>(1);
  const [naturalPageWidth, setNaturalPageWidth] = useState<number>(595);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'canvas' | 'text'>('canvas');

  const currentZoomRef = useRef<number>(100);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    currentZoomRef.current = zoomPercent;
  }, [zoomPercent]);

  const recalculateFitScale = React.useCallback((pageBaseWidth: number) => {
    const viewport = viewportRef.current;
    if (!viewport || pageBaseWidth <= 0) return;

    const style = window.getComputedStyle(viewport);
    const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const availableWidth = Math.max(viewport.clientWidth - padX - 2, 160);
    const computedFit = availableWidth / pageBaseWidth;
    setFitScale(Math.max(0.1, Math.min(1.6, computedFit)));
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadPdf() {
      try {
        setLoading(true);
        setError(false);
        const base64 = fileData.split(',')[1] || fileData;
        if (!base64 || base64.trim().length === 0) {
          throw new Error('Data PDF kosong');
        }

        const binaryStr = atob(base64);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }

        const loadingTask = pdfjsLib.getDocument({
          data: bytes.buffer,
          disableFontFace: false
        });
        const pdf = await loadingTask.promise;
        if (!isMounted) return;

        const firstPage = await pdf.getPage(1);
        if (!isMounted) return;

        const baseViewport = firstPage.getViewport({ scale: 1 });
        pdfDocRef.current = pdf;
        setNaturalPageWidth(baseViewport.width || 595);
        setNumPages(pdf.numPages);
        setCurrentPage(1);
        setLoading(false);

        requestAnimationFrame(() => {
          if (isMounted) recalculateFitScale(baseViewport.width || 595);
        });
      } catch (err) {
        console.warn('PDF.js canvas renderer fallback to structured text reader:', err);
        if (isMounted) {
          setError(true);
          setViewMode('text');
          setLoading(false);
        }
      }
    }

    loadPdf();
    return () => {
      isMounted = false;
    };
  }, [fileData, recalculateFitScale]);

  // Keep fitScale synced with Android viewport resizes, orientation changes, and fullscreen transitions
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || loading) return;

    const handleResize = () => {
      recalculateFitScale(naturalPageWidth);
    };

    handleResize();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (observer) observer.observe(viewport);
    window.addEventListener('resize', handleResize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [loading, naturalPageWidth, isFullscreen, viewMode, recalculateFitScale]);

  // Touch Pinch-to-Zoom Gesture on 100% Fit baseline
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    let touchStartDist = 0;
    let pinchStartZoom = 100;
    let lastTapTime = 0;
    let isPinchActive = false;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        isPinchActive = true;
        touchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchStartZoom = currentZoomRef.current;
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTapTime < 320) {
          const next = currentZoomRef.current > 125 ? 100 : 175;
          currentZoomRef.current = next;
          setZoomPercent(next);
          lastTapTime = 0;
        } else {
          lastTapTime = now;
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && isPinchActive && touchStartDist > 0) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const factor = dist / touchStartDist;
        const newZoom = Math.round(Math.min(Math.max(pinchStartZoom * factor, 60), 300));
        currentZoomRef.current = newZoom;
        setZoomPercent(newZoom);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (isPinchActive && e.touches.length < 2) {
        isPinchActive = false;
        touchStartDist = 0;
        setZoomPercent(currentZoomRef.current);
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [loading, viewMode]);

  if (viewMode === 'text' || (error && extractedText)) {
    return (
      <div className="w-full space-y-3">
        {numPages > 0 && (
          <div className="flex justify-end p-1 sm:p-2">
            <button
              type="button"
              onClick={() => setViewMode('canvas')}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Beralih ke Tampilan Lembaran Canvas</span>
            </button>
          </div>
        )}
        <DocumentTextReader title={fileName} text={extractedText || 'Isi dokumen sedang diproses.'} isDraft={isDraft} />
      </div>
    );
  }

  const effectiveScale = fitScale * (zoomPercent / 100);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-slate-950 overflow-hidden'
          : `w-full flex flex-col items-center bg-slate-950 rounded-xl border border-slate-800 overflow-hidden shadow-2xl relative ${isDraft ? 'max-h-[480px]' : ''}`
      }
    >
      {/* Controls Header */}
      <div className="w-full bg-slate-900 border-b border-slate-800 p-2 sm:p-3 flex flex-wrap items-center justify-between gap-2 text-slate-200 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <span className="text-[11px] sm:text-xs font-bold px-2.5 py-1 bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-lg flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Lembaran PDF</span>
            <span className="hidden sm:inline">Mode Lembaran PDF 100% Offline</span>
          </span>

          {extractedText && (
            <button
              type="button"
              onClick={() => setViewMode('text')}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 shadow border border-slate-700"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Mode Teks</span>
            </button>
          )}

          <span className="text-[11px] font-semibold text-slate-400 hidden lg:inline-flex">
            • Cubit layar (pinch) untuk zoom • Usap 1 jari untuk scroll
          </span>
        </div>

        {/* Page & Zoom Controls for Canvas Mode */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {numPages > 1 && (
            <div className="flex items-center gap-1 bg-slate-950 px-1.5 py-1 rounded-lg border border-slate-800 text-[11px] sm:text-xs">
              <button
                type="button"
                disabled={currentPage <= 1 || showAllPages}
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                className="px-1.5 py-0.5 rounded bg-slate-800 disabled:opacity-40 text-amber-300 font-bold"
              >
                &lt;
              </button>
              <span className="text-slate-300 font-bold px-1">
                {showAllPages ? `Semua (${numPages})` : `${currentPage}/${numPages}`}
              </span>
              <button
                type="button"
                disabled={currentPage >= numPages || showAllPages}
                onClick={() => setCurrentPage(p => Math.min(p + 1, numPages))}
                className="px-1.5 py-0.5 rounded bg-slate-800 disabled:opacity-40 text-amber-300 font-bold"
              >
                &gt;
              </button>

              <button
                type="button"
                onClick={() => setShowAllPages(s => !s)}
                className="ml-0.5 px-2 py-0.5 rounded bg-slate-800 text-[10px] text-amber-400 font-bold hover:bg-slate-700"
              >
                {showAllPages ? '1 Hal' : 'Semua'}
              </button>
            </div>
          )}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const next = Math.max(zoomPercent - 20, 60);
                currentZoomRef.current = next;
                setZoomPercent(next);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors"
              title="Perkecil Tampilan"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-black text-amber-400 min-w-[40px] text-center">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={() => {
                const next = Math.min(zoomPercent + 20, 300);
                currentZoomRef.current = next;
                setZoomPercent(next);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors"
              title="Perbesar Tampilan"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            {zoomPercent !== 100 && (
              <button
                type="button"
                onClick={() => {
                  currentZoomRef.current = 100;
                  setZoomPercent(100);
                }}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition-colors"
              >
                Fit
              </button>
            )}
            {!isDraft && (
              <button
                type="button"
                onClick={() => setIsFullscreen(f => !f)}
                className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 transition-colors"
                title={isFullscreen ? 'Tutup Layar Penuh' : 'Buka Mode Baca Layar Penuh'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>{isFullscreen ? 'Tutup' : 'Layar Penuh'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {loading && (
        <div className="py-12 flex flex-col items-center justify-center space-y-3 bg-slate-950 w-full">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-300 text-xs font-bold">Menyiapkan Pratinjau Halaman PDF Real-Time...</p>
        </div>
      )}

      {/* Canvas Viewport with Fit-Width & Touch Scroll Support without left-edge clipping */}
      {!loading && pdfDocRef.current && (
        <div
          ref={viewportRef}
          className={`w-full overflow-y-auto p-1.5 sm:p-5 bg-slate-900/60 overscroll-contain ${
            zoomPercent > 100 ? 'overflow-x-auto' : 'overflow-x-hidden'
          } ${
            isFullscreen ? 'flex-1' : isDraft ? 'max-h-[400px]' : 'max-h-[75vh] sm:max-h-[82vh]'
          }`}
          style={{
            touchAction: zoomPercent > 100 ? 'pan-x pan-y' : 'pan-y',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          <div className={zoomPercent > 100 ? 'min-w-full w-max flex flex-col items-center space-y-4 sm:space-y-6 mx-auto' : 'w-full flex flex-col items-center space-y-4 sm:space-y-6 mx-auto'}>
            {showAllPages ? (
              Array.from({ length: numPages }, (_, index) => (
                <PdfPageCanvas
                  key={`pdf-page-${index + 1}`}
                  pdfDoc={pdfDocRef.current!}
                  pageNumber={index + 1}
                  scale={effectiveScale}
                  fitWidthMode={zoomPercent <= 100}
                />
              ))
            ) : (
              <PdfPageCanvas
                key={`pdf-page-${currentPage}`}
                pdfDoc={pdfDocRef.current!}
                pageNumber={currentPage}
                scale={effectiveScale}
                fitWidthMode={zoomPercent <= 100}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const LiveDocumentRenderer: React.FC<{
  fileData: string;
  fileName: string;
  extractedText?: string;
  isDraft?: boolean;
}> = ({ fileData, fileName, extractedText, isDraft = false }) => {
  const type = getFileType(fileName, fileData);

  if (type === 'image') {
    return <ImageViewer fileData={fileData} fileName={fileName} isDraft={isDraft} />;
  }

  if (type === 'pdf') {
    return (
      <PdfViewer
        fileData={fileData}
        fileName={fileName}
        extractedText={extractedText}
        isDraft={isDraft}
        height="750px"
      />
    );
  }

  if (type === 'word') {
    return (
      <WordViewer
        fileData={fileData}
        fileName={fileName}
        extractedText={extractedText}
        isDraft={isDraft}
      />
    );
  }

  if (extractedText) {
    return <DocumentTextReader title={fileName} text={extractedText} isDraft={isDraft} />;
  }

  return (
    <div className="w-full bg-white text-slate-950 rounded-xl p-4 sm:p-6 shadow-2xl border-2 border-slate-300 flex flex-col items-center">
      <h4 className="text-base font-extrabold text-slate-950 mb-3 w-full border-b pb-2">{fileName}</h4>
      <div className="text-sm font-semibold text-slate-700 py-10">
        Dokumen siap dilampirkan. Klik Simpan & Tampilkan Dokumen di bawah.
      </div>
    </div>
  );
};

export const TataTertibView: React.FC<TataTertibViewProps> = ({
  tataTertibList,
  onAddTataTertib,
  onDeleteTataTertib,
}) => {
  const { confirmAction } = useConfirm();
  const [isUploading, setIsUploading] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [uploadDraft, setUploadDraft] = useState<{
    fileName: string;
    fileData: string;
    fileSizeFormatted: string;
    extractedText?: string;
  } | null>(null);
  const [uploadFileNameInput, setUploadFileNameInput] = useState('');
  const [docToDelete, setDocToDelete] = useState<TataTertibDocument | null>(null);
  const [editingDoc, setEditingDoc] = useState<TataTertibDocument | null>(null);
  const [editFileName, setEditFileName] = useState('');
  const [editFileData, setEditFileData] = useState<string | null>(null);
  const [activeDocId, setActiveDocId] = useState<string>(() => {
    return tataTertibList.length > 0 ? tataTertibList[0].id : '';
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  // Sync activeDocId with available documents
  useEffect(() => {
    if (tataTertibList.length > 0) {
      if (!tataTertibList.some(d => d.id === activeDocId)) {
        setActiveDocId(tataTertibList[0].id);
      }
    } else {
      setActiveDocId('');
    }
  }, [tataTertibList, activeDocId]);

  const activeDoc = tataTertibList.find(d => d.id === activeDocId) || tataTertibList[0];

  const handleOpenEdit = async (doc: TataTertibDocument) => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Edit Dokumen',
      message: `Apakah Anda yakin ingin mengedit/mengubah dokumen "${doc.fileName}"?`,
      type: 'edit',
      confirmText: 'Ya, Edit'
    });
    if (!confirmed) return;

    setEditingDoc(doc);
    setEditFileName(doc.fileName);
    setEditFileData(doc.fileData);
  };

  const handleSaveEditDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc || !editFileName.trim()) return;

    const confirmed = await confirmAction({
      title: 'Konfirmasi Simpan Edit Dokumen',
      message: `Apakah Anda yakin ingin menyimpan perubahan dokumen "${editFileName}"?`,
      type: 'edit',
      confirmText: 'Ya, Simpan Edit'
    });
    if (!confirmed) return;

    const updatedDoc: TataTertibDocument = {
      ...editingDoc,
      fileName: editFileName,
      fileData: editFileData || editingDoc.fileData,
      uploadedAt: new Date().toISOString()
    };

    onAddTataTertib(updatedDoc);
    setActiveDocId(updatedDoc.id);
    setEditingDoc(null);
  };

  const handleReplaceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setEditFileData(event.target.result as string);
        if (!editFileName || editFileName === editingDoc?.fileName) {
          setEditFileName(file.name);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const processFile = async (file: File) => {
    const nameLower = file.name.toLowerCase();
    const isValidFormat =
      nameLower.endsWith('.doc') ||
      nameLower.endsWith('.docx') ||
      nameLower.endsWith('.pdf') ||
      nameLower.endsWith('.png') ||
      nameLower.endsWith('.jpg') ||
      nameLower.endsWith('.jpeg') ||
      nameLower.endsWith('.webp') ||
      file.type.includes('word') ||
      file.type.includes('pdf') ||
      file.type.startsWith('image/');

    if (!isValidFormat) {
      alert('Harap unggah file dalam format Word (.doc/.docx), PDF (.pdf), atau Gambar (.png/.jpg/.jpeg)');
      return;
    }

    setIsUploading(true);

    try {
      const arrayBuffer = await file.arrayBuffer();
      let extractedText: string | undefined = undefined;

      // 1. PDF Text Extraction
      if (nameLower.endsWith('.pdf') || file.type.includes('pdf')) {
        try {
          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer, disableFontFace: true }).promise;
          let fullText = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map((item: any) => item.str).join(' ');
            if (pageText.trim()) {
              fullText += `\n--- HALAMAN ${i} ---\n` + pageText + '\n';
            }
          }
          if (fullText.trim()) {
            extractedText = fullText.trim();
          }
        } catch (e) {
          console.warn('PDF text extraction fallback:', e);
        }
      }

      // 2. Word Text Extraction
      if (nameLower.endsWith('.docx') || nameLower.endsWith('.doc')) {
        try {
          const raw = await mammoth.extractRawText({ arrayBuffer });
          if (raw.value) {
            extractedText = raw.value;
          }
        } catch (e) {
          console.warn('Word text extraction skipped:', e);
        }
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const fileData = event.target?.result as string;
        const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2) + ' MB';

        setUploadDraft({
          fileName: file.name,
          fileData: fileData,
          fileSizeFormatted: fileSizeMB,
          extractedText
        });
        setUploadFileNameInput(file.name);
        setIsUploading(false);
      };

      reader.onerror = () => {
        alert('Gagal membaca file.');
        setIsUploading(false);
      };

      reader.readAsDataURL(file);
    } catch (err) {
      console.warn('Process file error:', err);
      setIsUploading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleConfirmSaveUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadDraft) return;

    let finalName = uploadFileNameInput.trim() || uploadDraft.fileName;
    const origExt = uploadDraft.fileName.includes('.')
      ? uploadDraft.fileName.slice(uploadDraft.fileName.lastIndexOf('.'))
      : '';
    if (origExt && !finalName.toLowerCase().endsWith(origExt.toLowerCase())) {
      finalName = `${finalName}${origExt}`;
    }

    const confirmed = await confirmAction({
      title: 'Konfirmasi Unggah Dokumen',
      message: `Apakah Anda yakin ingin mengunggah dan menyimpan dokumen "${finalName}"?`,
      type: 'upload',
      confirmText: 'Ya, Unggah & Simpan'
    });
    if (!confirmed) return;

    const newDoc: TataTertibDocument = {
      id: `tt-${Date.now()}`,
      fileName: finalName,
      fileData: uploadDraft.fileData,
      uploadedAt: new Date().toISOString(),
      fileSizeFormatted: uploadDraft.fileSizeFormatted,
      extractedText: uploadDraft.extractedText
    };

    onAddTataTertib(newDoc);
    setActiveDocId(newDoc.id);

    setUploadDraft(null);
    setUploadFileNameInput('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    setTimeout(() => {
      const el = document.getElementById(`doc-preview-single`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 150);
  };

  const handleDownload = async (doc: TataTertibDocument) => {
    const confirmed = await confirmAction({
      title: 'Konfirmasi Unduh Dokumen',
      message: `Apakah Anda yakin ingin mengunduh dokumen "${doc.fileName}"?`,
      type: 'download',
      confirmText: 'Ya, Unduh Dokumen'
    });
    if (!confirmed) return;

    const link = document.createElement('a');
    link.href = doc.fileData;
    link.download = doc.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getFileBadge = (fileName: string) => {
    const type = getFileType(fileName);
    if (type === 'pdf') {
      return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">PDF</span>;
    }
    if (type === 'image') {
      return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">GAMBAR</span>;
    }
    return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">WORD</span>;
  };

  return (
    <div className="w-full min-w-0 bg-[#071533]/80 border border-slate-800 rounded-2xl p-2 sm:p-6 shadow-xl animate-fade-in space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-5">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400 shrink-0" />
            <span>Tata Tertib & Peraturan Sekolah</span>
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Mendukung dokumen resmi ber-Kop Surat Sekolah & Stempel TTD Kepala Sekolah (Format Word, PDF, JPG, PNG)
          </p>
        </div>

        <div>
          <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs sm:text-sm transition-all cursor-pointer shadow-lg shadow-blue-600/20 active:scale-95">
            <Upload className="w-4 h-4" />
            <span>{isUploading ? 'Mengunggah...' : 'Unggah Dokumen'}</span>
            <input
              type="file"
              accept=".doc,.docx,.pdf,.png,.jpg,.jpeg,.webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf,image/*"
              className="hidden"
              onChange={handleFileUpload}
              disabled={isUploading}
              ref={fileInputRef}
            />
          </label>
        </div>
      </div>

      {/* Kotak Area Drag & Drop Dokumen dengan Real-Time Attachment Preview */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`w-full min-w-0 relative border-2 border-dashed rounded-2xl p-2 sm:p-6 transition-all duration-300 flex flex-col items-center justify-center text-center ${
          isDraggingOver
            ? 'border-amber-400 bg-amber-400/10 scale-[1.01] shadow-2xl shadow-amber-500/20'
            : uploadDraft
            ? 'border-emerald-500/60 bg-slate-900/95 shadow-xl'
            : 'border-slate-700 hover:border-blue-500/60 bg-slate-900/60 hover:bg-slate-900/90'
        }`}
      >
        {uploadDraft ? (
          /* File Langsung Terlampir & Ditampilkan Real-Time di Dalam Kotak Drag & Drop */
          <div className="w-full min-w-0 bg-slate-950/90 border border-emerald-500/40 rounded-2xl p-2 sm:p-5 shadow-2xl space-y-4 animate-fade-in text-left">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>Terlampir Real-Time</span>
                    </span>
                    {getFileBadge(uploadDraft.fileName)}
                  </div>
                  <h4 className="text-sm font-black text-white mt-1 truncate">
                    {uploadDraft.fileName}
                  </h4>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                  {uploadDraft.fileSizeFormatted}
                </span>
              </div>
            </div>

            {/* LIVE ATTACHMENT PREVIEWER WINDOW */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300 px-1">
                <span className="flex items-center gap-1.5 text-amber-300">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Pratinjau Langsung Lembaran Dokumen:</span>
                </span>
                <span className="text-[11px] text-slate-400">Dapat dicubit (pinch-to-zoom) untuk perbesar</span>
              </div>
              <div className="rounded-xl border border-slate-800 overflow-hidden shadow-inner bg-slate-950">
                <LiveDocumentRenderer
                  fileData={uploadDraft.fileData}
                  fileName={uploadDraft.fileName}
                  extractedText={uploadDraft.extractedText}
                  isDraft={true}
                />
              </div>
            </div>

            <form onSubmit={handleConfirmSaveUpload} className="space-y-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Judul Dokumen Tata Tertib:
                </label>
                <input
                  type="text"
                  required
                  value={uploadFileNameInput}
                  onChange={(e) => setUploadFileNameInput(e.target.value)}
                  placeholder="Masukkan judul dokumen tata tertib..."
                  className="w-full p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white font-semibold text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setUploadDraft(null);
                    setUploadFileNameInput('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors"
                >
                  Batal / Ganti File
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-lg flex items-center gap-1.5 transition-all active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan & Tampilkan Dokumen</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Tampilan Kotak Area Drag & Drop Saat Kosong */
          <div
            className="flex flex-col items-center justify-center space-y-2.5 cursor-pointer py-4"
            onClick={() => fileInputRef.current?.click()}
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
                isDraggingOver
                  ? 'bg-amber-400 text-slate-950 scale-110 shadow-lg'
                  : 'bg-blue-500/10 border border-blue-500/20 text-blue-400'
              }`}
            >
              <Upload className="w-6 h-6 animate-bounce" />
            </div>

            <div className="space-y-0.5">
              <p className="text-sm font-black text-white">
                {isDraggingOver ? 'Lepaskan File di Sini!' : 'Tarik & Lepas File ke Sini untuk Mengunggah'}
              </p>
              <p className="text-xs text-slate-400">
                Atau <span className="text-amber-400 font-bold underline">klik di sini</span> untuk memilih file (Word, PDF, JPG, PNG)
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Dokumen Tab Selector jika ada lebih dari 1 dokumen */}
      {tataTertibList.length > 1 && (
        <div className="w-full min-w-0 flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-800">
          <span className="text-xs font-bold text-slate-400 shrink-0 mr-1 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Pilih Dokumen:</span>
          </span>
          {tataTertibList.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setActiveDocId(doc.id)}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 shrink-0 transition-all ${
                doc.id === activeDoc?.id
                  ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="truncate max-w-[200px]">{doc.fileName}</span>
              {getFileBadge(doc.fileName)}
            </button>
          ))}
        </div>
      )}

      {/* SATU-SATUNYA TEMPAT PREVIEW UTAMA DOKUMEN TATIB (Langsung Ditampilkan di Halaman Aplikasi) */}
      <div id="doc-preview-single" className="w-full min-w-0 space-y-4">
        {!activeDoc ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 bg-slate-900/50 rounded-2xl border border-dashed border-slate-700">
            <div className="w-16 h-16 rounded-full bg-slate-800/80 flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-slate-500" />
            </div>
            <h3 className="text-slate-300 font-bold mb-1">Belum ada dokumen tata tertib</h3>
            <p className="text-slate-500 text-sm text-center max-w-md">
              Silakan unggah file Tata Tertib sekolah (Word, PDF, atau Gambar Scan Kop & TTD Stempel Kepsek). Dokumen akan langsung dilampirkan dan ditampilkan secara penuh di sini.
            </p>
          </div>
        ) : (
          <div id={`doc-card-${activeDoc.id}`} className="w-full min-w-0 bg-slate-900 border border-slate-800 rounded-2xl p-2 sm:p-6 space-y-3 sm:space-y-4 shadow-2xl">
            {/* Header Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-blue-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-extrabold text-white break-words">{activeDoc.fileName}</h3>
                    {getFileBadge(activeDoc.fileName)}
                  </div>
                  <p className="text-slate-400 text-[11px] sm:text-xs mt-0.5">
                    Diunggah: {new Date(activeDoc.uploadedAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap justify-end">
                <button
                  type="button"
                  onClick={() => handleDownload(activeDoc)}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition-all active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh File</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEdit(activeDoc)}
                  className="p-2 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-400 transition-colors border border-amber-400/20"
                  title="Edit Judul / Ganti File"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDocToDelete(activeDoc)}
                  className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors border border-rose-500/20"
                  title="Hapus Dokumen"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Direct Full Inline View Container */}
            <div className="w-full min-w-0 bg-slate-950 rounded-xl p-0 sm:p-4 border-0 sm:border border-slate-800 flex flex-col items-center justify-center min-h-[300px] overflow-hidden">
              <LiveDocumentRenderer
                fileData={activeDoc.fileData}
                fileName={activeDoc.fileName}
                extractedText={activeDoc.extractedText}
                isDraft={false}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modal Edit Dokumen Tata Tertib */}
      {editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0B1B47] border border-slate-700 text-slate-100 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-700 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-400" />
                <span>Edit Dokumen Tata Tertib</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditDoc} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Judul / Nama File Dokumen</label>
                <input
                  type="text"
                  required
                  value={editFileName}
                  onChange={(e) => setEditFileName(e.target.value)}
                  className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-400/60"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Ganti File Dokumen (Opsional)</label>
                <div className="flex items-center gap-2">
                  <label className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs cursor-pointer border border-slate-700 flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    <span>Pilih File Baru...</span>
                    <input
                      type="file"
                      ref={editFileInputRef}
                      onChange={handleReplaceFile}
                      accept=".doc,.docx,.pdf,.png,.jpg,.jpeg,.webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf,image/*"
                      className="hidden"
                    />
                  </label>
                  {editFileData !== editingDoc.fileData && (
                    <span className="text-[11px] text-emerald-400 font-semibold">File baru siap diunggah</span>
                  )}
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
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

      {/* Modal Confirmation for Deleting Document */}
      {docToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Konfirmasi Hapus Dokumen</h3>
                <p className="text-slate-400 text-xs mt-0.5">Tindakan ini tidak dapat dibatalkan.</p>
              </div>
            </div>

            <p className="text-sm text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800 leading-relaxed">
              Apakah Anda yakin ingin menghapus dokumen <span className="text-amber-300 font-bold">"{docToDelete.fileName}"</span>?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDocToDelete(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteTataTertib(docToDelete.id);
                  setDocToDelete(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-lg shadow-rose-600/20 flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Ya, Hapus Dokumen</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
