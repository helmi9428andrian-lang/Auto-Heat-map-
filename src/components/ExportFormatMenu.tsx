import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ClipboardCopy,
  FileDown,
  FileSpreadsheet,
  Table2,
} from 'lucide-react';
import { ExportFormat } from '../utils/excelExport';

interface ExportFormatMenuProps {
  mode: 'export' | 'template';
  variant?: 'primary' | 'secondary' | 'compact';
  label?: string;
  onSelectFormat: (format: ExportFormat) => void;
  onCopyClipboard?: () => void;
  onOpenLooker?: () => void;
  align?: 'left' | 'right';
}

export const ExportFormatMenu: React.FC<ExportFormatMenuProps> = ({
  mode,
  variant = 'primary',
  label,
  onSelectFormat,
  onCopyClipboard,
  onOpenLooker,
  align = 'right',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const buttonLabel =
    label ??
    (mode === 'export' ? 'Ekspor Excel / Spreadsheet' : 'Unduh Template');

  const buttonClassName =
    variant === 'primary'
      ? 'inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'compact'
        ? 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        : 'inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  const triggerSelection = (fmt: ExportFormat) => {
    setOpen(false);
    onSelectFormat(fmt);
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={buttonClassName}
      >
        {mode === 'export' ? (
          <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <FileDown
            className={`w-3.5 h-3.5 shrink-0 ${
              variant === 'compact'
                ? 'text-slate-500 dark:text-slate-400'
                : 'text-blue-700 dark:text-blue-400'
            }`}
          />
        )}
        <span>{buttonLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-40 mt-1.5 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {mode === 'export' ? 'Pilih Format Ekspor' : 'Pilih Format Template'}
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => triggerSelection('xlsx')}
            className="w-full px-3 py-2.5 text-left flex items-start gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Microsoft Excel (.xlsx)
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {mode === 'export'
                  ? 'Workbook 3 sheet lengkap dengan format kolom'
                  : 'Template 4 sheet (Input, Panduan, Wilayah, Katalog)'}
              </div>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => triggerSelection('ods')}
            className="w-full px-3 py-2.5 text-left flex items-start gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
          >
            <Table2 className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Spreadsheet OpenDocument (.ods)
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {mode === 'export'
                  ? 'Multi-sheet untuk Google Sheets, LibreOffice & Calc'
                  : 'Template 4 sheet siap buka di Google Sheets / Calc'}
              </div>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => triggerSelection('csv')}
            className="w-full px-3 py-2.5 text-left flex items-start gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Spreadsheet CSV (.csv UTF-8)
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {mode === 'export'
                  ? 'Tabel ringan universal untuk Spreadsheet & BI'
                  : 'Template tabel ringkas siap impor ulang'}
              </div>
            </div>
          </button>

          {mode === 'export' && onCopyClipboard && (
            <>
              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onCopyClipboard();
                }}
                className="w-full px-3 py-2.5 text-left flex items-start gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
              >
                <ClipboardCopy className="w-4 h-4 text-violet-600 dark:text-violet-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Salin ke Spreadsheet (Paste)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Salin baris tabel untuk langsung ditempel (Ctrl+V)
                  </div>
                </div>
              </button>
            </>
          )}
          {mode === 'export' && onOpenLooker && (
            <>
              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onOpenLooker();
                }}
                className="w-full px-3 py-2.5 text-left flex items-start gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-sky-600 dark:text-sky-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Integrasi Looker / Looker Studio
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    URL Embed bersih, CSV Geo/IDR &amp; LookML
                  </div>
                </div>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
