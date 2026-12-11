import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search, ArrowUpDown, ArrowUpRight, ArrowDownRight, MapPin } from 'lucide-react';
import { CATEGORY_COLORS, formatPriceJuta } from '../data/automotiveCatalog';
import { formatRevenueTriliun, formatUnits } from '../data/salesDataGenerator';
import { CarCategory, SalesRecord } from '../types/sales';
import { ExportFormat } from '../utils/excelExport';
import { ExportFormatMenu } from './ExportFormatMenu';

interface SalesDataTableProps {
  records: SalesRecord[];
  selectedProvinceId: string | null;
  selectedCityId: string | null;
  onSelectProvinceCity: (provinceId: string, cityId?: string) => void;
  onResetFilters: () => void;
  onExportData: (format: ExportFormat) => void;
  onCopySpreadsheet: () => void;
  onDownloadTemplate: (format: ExportFormat) => void;
  onOpenLooker?: () => void;
}

type SortField = 'units' | 'avgPriceJuta' | 'revenueMiliar' | 'yoyGrowth' | 'modelName' | 'cityName';

export const SalesDataTable: React.FC<SalesDataTableProps> = ({
  records,
  selectedProvinceId,
  selectedCityId,
  onSelectProvinceCity,
  onResetFilters,
  onExportData,
  onCopySpreadsheet,
  onDownloadTemplate,
  onOpenLooker,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('units');
  const [sortDesc, setSortDesc] = useState(true);
  const [viewMode, setViewMode] = useState<'city-model' | 'province-brand'>('city-model');
  const [pageSize, setPageSize] = useState(20);

  const aggregatedRows = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        provinceId: string;
        provinceName: string;
        cityId?: string;
        cityName?: string;
        category: CarCategory;
        brand: string;
        modelName: string;
        units: number;
        revenueMiliar: number;
        weightedYoySum: number;
      }
    >();

    for (const r of records) {
      const key =
        viewMode === 'city-model'
          ? `${r.cityId}-${r.modelId}`
          : `${r.provinceId}-${r.category}-${r.brand}`;
      let entry = map.get(key);
      if (!entry) {
        entry = {
          key,
          provinceId: r.provinceId,
          provinceName: r.provinceName,
          cityId: viewMode === 'city-model' ? r.cityId : undefined,
          cityName: viewMode === 'city-model' ? r.cityName : undefined,
          category: r.category,
          brand: r.brand,
          modelName: viewMode === 'city-model' ? r.modelName : `Semua Model ${r.brand}`,
          units: 0,
          revenueMiliar: 0,
          weightedYoySum: 0,
        };
        map.set(key, entry);
      }
      entry.units += r.units;
      entry.revenueMiliar += r.revenueMiliar;
      entry.weightedYoySum += r.yoyGrowth * r.units;
    }

    const totalUnitsAll = Array.from(map.values()).reduce((sum, x) => sum + x.units, 0) || 1;
    const q = searchQuery.trim().toLowerCase();

    return Array.from(map.values())
      .map((item) => ({
        ...item,
        share: (item.units / totalUnitsAll) * 100,
        avgPriceJuta: item.units > 0 ? (item.revenueMiliar * 1000) / item.units : 0,
        yoyGrowth: item.units > 0 ? item.weightedYoySum / item.units : 0,
      }))
      .filter((row) => {
        if (!q) return true;
        return (
          row.provinceName.toLowerCase().includes(q) ||
          (row.cityName && row.cityName.toLowerCase().includes(q)) ||
          row.brand.toLowerCase().includes(q) ||
          row.modelName.toLowerCase().includes(q) ||
          row.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'modelName') {
          cmp = a.modelName.localeCompare(b.modelName);
        } else if (sortField === 'cityName') {
          cmp = (a.cityName || a.provinceName).localeCompare(b.cityName || b.provinceName);
        } else {
          cmp = a[sortField] - b[sortField];
        }
        return sortDesc ? -cmp : cmp;
      });
  }, [records, viewMode, searchQuery, sortField, sortDesc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDesc((prev) => !prev);
    } else {
      setSortField(field);
      setSortDesc(field !== 'modelName' && field !== 'cityName');
    }
  };

  const visibleRows = aggregatedRows.slice(0, pageSize);

  return (
    <section id="tabel-penjualan" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden transition-colors">
      {/* Table Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Rincian Penjualan per Wilayah, Merek &amp; Model</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Menampilkan {visibleRows.length} dari {formatUnits(aggregatedRows.length)} baris agregasi
            {selectedProvinceId ? ' · Klik baris untuk fokus kota di peta' : ' · Klik baris untuk zoom ke provinsi & kota'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented View Switcher */}
          <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('city-model')}
              className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'city-model'
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {viewMode === 'city-model' && (
                <motion.span
                  layoutId="table-view-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
                />
              )}
              <span className="relative z-10">Kota &amp; Model</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('province-brand')}
              className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'province-brand'
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {viewMode === 'province-brand' && (
                <motion.span
                  layoutId="table-view-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
                />
              )}
              <span className="relative z-10">Provinsi &amp; Merek</span>
            </button>
          </div>

          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari provinsi, kota, merek, model..."
              aria-label="Cari data penjualan"
              className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md w-full sm:w-56 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <ExportFormatMenu
            mode="template"
            variant="compact"
            label="Template"
            onSelectFormat={onDownloadTemplate}
            align="right"
          />

          <ExportFormatMenu
            mode="export"
            variant="primary"
            label="Ekspor Excel / Spreadsheet"
            onSelectFormat={onExportData}
            onCopyClipboard={onCopySpreadsheet}
            onOpenLooker={onOpenLooker}
            align="right"
          />
        </div>
      </div>

      {/* Empty State vs Data Grid */}
      {visibleRows.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Tidak ada data penjualan yang cocok dengan pencarian Anda.</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Coba ubah kata kunci pencarian atau atur ulang filter kategori, merek, dan wilayah.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              onResetFilters();
            }}
            className="mt-4 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
          >
            Atur Ulang Filter
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  <th className="py-2.5 px-5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('cityName')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      <span>{viewMode === 'city-model' ? 'Kota / Provinsi' : 'Provinsi'}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Kategori</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Merek</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('modelName')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      <span>Model</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('units')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      <span>Unit Terjual</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Pangsa</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('avgPriceJuta')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      <span>Harga OTR / Unit</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('revenueMiliar')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      <span>Estimasi Nilai</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleSort('yoyGrowth')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      <span>YoY</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {visibleRows.map((row) => {
                  const isRowActive =
                    (row.cityId && selectedCityId === row.cityId) ||
                    (!row.cityId && selectedProvinceId === row.provinceId);

                  return (
                    <tr
                      key={row.key}
                      onClick={() => onSelectProvinceCity(row.provinceId, row.cityId)}
                      className={`h-10 transition-colors cursor-pointer ${
                        isRowActive
                          ? 'bg-blue-50/70 dark:bg-blue-950/40'
                          : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <td className="py-2 px-5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                          {row.cityName ? (
                            <span>
                              <span className="font-semibold text-slate-900 dark:text-slate-100">{row.cityName}</span>
                              <span className="text-slate-400 dark:text-slate-600 mx-1.5">·</span>
                              <span className="text-slate-500 dark:text-slate-400">{row.provinceName}</span>
                            </span>
                          ) : (
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{row.provinceName}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                          <span
                            className="w-2 h-2 rounded-xs shrink-0"
                            style={{ backgroundColor: CATEGORY_COLORS[row.category] }}
                          />
                          <span>{row.category}</span>
                        </span>
                      </td>
                      <td className="py-2 px-4 whitespace-nowrap font-medium text-slate-800 dark:text-slate-200">{row.brand}</td>
                      <td className="py-2 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">{row.modelName}</td>
                      <td className="py-2 px-4 text-right whitespace-nowrap font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatUnits(row.units)}
                      </td>
                      <td className="py-2 px-4 text-right whitespace-nowrap font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {row.share.toFixed(1)}%
                      </td>
                      <td className="py-2 px-4 text-right whitespace-nowrap font-mono font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {formatPriceJuta(row.avgPriceJuta)}
                      </td>
                      <td className="py-2 px-4 text-right whitespace-nowrap font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatRevenueTriliun(row.revenueMiliar)}
                      </td>
                      <td className="py-2 px-5 text-right whitespace-nowrap font-mono tabular-nums">
                        <span
                          className={`inline-flex items-center justify-end gap-0.5 font-medium ${
                            row.yoyGrowth >= 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {row.yoyGrowth >= 0 ? (
                            <ArrowUpRight className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3" />
                          )}
                          {row.yoyGrowth >= 0 ? '+' : ''}
                          {row.yoyGrowth.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {aggregatedRows.length > pageSize && (
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                Menampilkan {visibleRows.length} dari {formatUnits(aggregatedRows.length)} entri
              </span>
              <button
                type="button"
                onClick={() => setPageSize((s) => s + 25)}
                className="px-3.5 py-1.5 font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-md transition-colors cursor-pointer"
              >
                Muat 25 baris lagi
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
