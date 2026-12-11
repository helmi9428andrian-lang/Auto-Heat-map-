import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Code2,
  Copy,
  Database,
  ExternalLink,
  FileSpreadsheet,
  LayoutPanelTop,
  X,
} from 'lucide-react';
import { CarCategory, PriceTierFilter, QuarterFilter } from '../types/sales';
import { formatUnits } from '../data/salesDataGenerator';

interface LookerIntegrationModalProps {
  open: boolean;
  onClose: () => void;
  recordCount: number;
  regionTitle: string;
  isDark: boolean;
  selectedCategory: CarCategory | 'ALL';
  selectedQuarter: QuarterFilter;
  selectedBrand: string | 'ALL';
  selectedPriceTier: PriceTierFilter;
  selectedProvinceId: string | null;
  onDownloadLookerCsv: () => void;
  onDownloadLookML: () => void;
}

export const LookerIntegrationModal: React.FC<LookerIntegrationModalProps> = ({
  open,
  onClose,
  recordCount,
  regionTitle,
  isDark,
  selectedCategory,
  selectedQuarter,
  selectedBrand,
  selectedPriceTier,
  selectedProvinceId,
  onDownloadLookerCsv,
  onDownloadLookML,
}) => {
  const [activeTab, setActiveTab] = useState<'embed' | 'dataset'>('embed');
  const [includeActiveFilters, setIncludeActiveFilters] = useState(true);
  const [embedTheme, setEmbedTheme] = useState<'light' | 'dark'>(isDark ? 'dark' : 'light');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const embedUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://your-app.vercel.app/';

    const params = new URLSearchParams();
    params.set('embed', 'true');
    params.set('theme', embedTheme);

    if (includeActiveFilters) {
      if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
      if (selectedQuarter !== 'ALL') params.set('quarter', selectedQuarter);
      if (selectedBrand !== 'ALL') params.set('brand', selectedBrand);
      if (selectedPriceTier !== 'ALL') params.set('price', selectedPriceTier);
      if (selectedProvinceId) params.set('province', selectedProvinceId);
    }

    return `${base}?${params.toString()}`;
  }, [
    embedTheme,
    includeActiveFilters,
    selectedCategory,
    selectedQuarter,
    selectedBrand,
    selectedPriceTier,
    selectedProvinceId,
  ]);

  const handleCopyEmbedUrl = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(embedUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = embedUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="looker-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
          />

          {/* Dialog Surface */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2
                  id="looker-modal-title"
                  className="text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  Integrasi Looker &amp; Looker Studio
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pilih metode embed langsung atau ekspor dataset terstruktur untuk laporan Looker Anda
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup dialog"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Method Switcher */}
            <div className="px-6 pt-4">
              <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setActiveTab('embed')}
                  className={`relative flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    activeTab === 'embed'
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {activeTab === 'embed' && (
                    <motion.span
                      layoutId="looker-tab-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
                    />
                  )}
                  <LayoutPanelTop className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">URL Embed Langsung</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('dataset')}
                  className={`relative flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    activeTab === 'dataset'
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {activeTab === 'dataset' && (
                    <motion.span
                      layoutId="looker-tab-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
                    />
                  )}
                  <Database className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">Dataset CSV &amp; LookML</span>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-4">
              {activeTab === 'embed' ? (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Gunakan tautan mode bersih (<code className="font-mono text-[11px] text-blue-700 dark:text-blue-400">?embed=true</code>) ini agar seluruh peta interaktif dan grafik Auto HeatMap tampil langsung di dalam kanvas Looker Studio tanpa header/footer tambahan.
                  </p>

                  {/* Embed Options */}
                  <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-y border-slate-100 dark:border-slate-800 text-xs">
                    <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeActiveFilters}
                        onChange={(e) => setIncludeActiveFilters(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-600"
                      />
                      <span>Sertakan filter aktif ({regionTitle})</span>
                    </label>

                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 dark:text-slate-400">Tema:</span>
                      <button
                        type="button"
                        onClick={() => setEmbedTheme('light')}
                        className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                          embedTheme === 'light'
                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        Terang
                      </button>
                      <button
                        type="button"
                        onClick={() => setEmbedTheme('dark')}
                        className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                          embedTheme === 'dark'
                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        Gelap
                      </button>
                    </div>
                  </div>

                  {/* URL Box */}
                  <div className="space-y-2">
                    <label htmlFor="looker-embed-url" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      URL Embed Looker Studio (ganti domain dengan URL Vercel Anda setelah deploy)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="looker-embed-url"
                        type="text"
                        readOnly
                        value={embedUrl}
                        onFocus={(e) => e.target.select()}
                        className="flex-1 h-9 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopyEmbedUrl}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedUrl ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin URL</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Step-by-step instructions */}
                  <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside pt-1">
                    <li>Deploy proyek ini ke Vercel terlebih dahulu agar memiliki URL publik.</li>
                    <li>
                      Di <strong>Looker Studio</strong>, buka laporan Anda lalu pilih menu{' '}
                      <strong>Sisipkan (Insert) → Sematkan URL (URL Embed)</strong>.
                    </li>
                    <li>
                      Tempel URL di atas (pastikan akhiran <code className="font-mono text-[11px]">?embed=true</code>) dan atur ukuran bingkai sesuai kanvas laporan.
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Unduh dataset datar yang sudah dinormalisasi khusus untuk Looker Studio &amp; BigQuery ({formatUnits(recordCount)} baris aktif pada cakupan <strong>{regionTitle}</strong>).
                  </p>

                  {/* Schema summary */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      Kolom otomatis dikenali Looker Studio:
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-mono">
                      Date · Quarter · Country · Island_Group · Province_ISO · Province · City · Lat_Lng · Category · Brand · Model · Price_Tier · Units_Sold · OTR_Price_IDR · Total_Revenue_IDR · YoY_Growth_Rate
                    </div>
                  </div>

                  {/* Download actions */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={onDownloadLookerCsv}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>Unduh CSV Looker Studio</span>
                    </button>

                    <button
                      type="button"
                      onClick={onDownloadLookML}
                      className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                    >
                      <Code2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>Unduh View LookML (.lkml)</span>
                    </button>
                  </div>

                  {/* Guide */}
                  <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside pt-1">
                    <li>
                      Buka <strong>Looker Studio</strong> → klik <strong>Buat → Sumber Data → Upload File</strong> (atau unggah ke Google Sheets / BigQuery).
                    </li>
                    <li>
                      Untuk <strong>Peta Geo / Google Maps</strong>, pilih dimensi <code className="font-mono text-[11px]">Province_ISO</code> (Wilayah) atau <code className="font-mono text-[11px]">Lat_Lng</code> (Koordinat Kota).
                    </li>
                    <li>
                      Untuk <strong>Grafik Tren &amp; Mata Uang</strong>, gunakan <code className="font-mono text-[11px]">Date</code>, <code className="font-mono text-[11px]">OTR_Price_IDR</code>, dan <code className="font-mono text-[11px]">Total_Revenue_IDR</code>.
                    </li>
                  </ol>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-3">
              <a
                href={embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Pratinjau Mode Embed</span>
              </a>

              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
