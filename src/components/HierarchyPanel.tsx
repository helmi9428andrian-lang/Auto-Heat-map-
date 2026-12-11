import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronRight, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { CarCategory, SalesRecord } from '../types/sales';
import { CATEGORY_COLORS, formatPriceJuta } from '../data/automotiveCatalog';
import { formatUnits } from '../data/salesDataGenerator';
import { InteractivePieChart, PieSliceItem } from './InteractivePieChart';

interface HierarchyPanelProps {
  regionTitle: string;
  regionSubtitle: string;
  scopedRecords: SalesRecord[];
  categoryBreakdownRecords: SalesRecord[];
  selectedCategory: CarCategory | 'ALL';
  selectedBrand: string | 'ALL';
  selectedModelId: string | 'ALL';
  selectedProvinceId: string | null;
  selectedCityId: string | null;
  onSelectCategory: (cat: CarCategory | 'ALL') => void;
  onSelectBrand: (brand: string | 'ALL') => void;
  onSelectModel: (modelId: string | 'ALL', brand?: string) => void;
  onSelectProvince: (provinceId: string) => void;
  onSelectCity: (cityId: string | null) => void;
}

type PanelTab = 'brands' | 'regions';

export const HierarchyPanel: React.FC<HierarchyPanelProps> = ({
  regionTitle,
  regionSubtitle,
  scopedRecords,
  categoryBreakdownRecords,
  selectedCategory,
  selectedBrand,
  selectedModelId,
  selectedProvinceId,
  selectedCityId,
  onSelectCategory,
  onSelectBrand,
  onSelectModel,
  onSelectProvince,
  onSelectCity,
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>('brands');
  const [expandedBrand, setExpandedBrand] = useState<string | null>('Toyota');

  // Category Breakdown (calculated from categoryBreakdownRecords so clicking a category still shows comparison across MPV/SUV/Sedan)
  const categoryPieItems: PieSliceItem[] = useMemo(() => {
    const totals: Record<CarCategory, { units: number; yoyWeighted: number }> = {
      MPV: { units: 0, yoyWeighted: 0 },
      SUV: { units: 0, yoyWeighted: 0 },
      Sedan: { units: 0, yoyWeighted: 0 },
    };
    for (const r of categoryBreakdownRecords) {
      totals[r.category].units += r.units;
      totals[r.category].yoyWeighted += r.yoyGrowth * r.units;
    }
    return (['MPV', 'SUV', 'Sedan'] as CarCategory[]).map((cat) => {
      const units = totals[cat].units;
      const yoy = units > 0 ? totals[cat].yoyWeighted / units : 0;
      return {
        id: cat,
        label: cat,
        value: units,
        color: CATEGORY_COLORS[cat],
        sublabel: `${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% YoY`,
      };
    });
  }, [categoryBreakdownRecords]);

  // Brand -> Model Hierarchy
  const brandHierarchy = useMemo(() => {
    const brandMap = new Map<
      string,
      {
        brand: string;
        units: number;
        revenueMiliar: number;
        weightedYoySum: number;
        models: Map<
          string,
          { modelId: string; modelName: string; category: CarCategory; units: number; revenueMiliar: number; weightedYoySum: number }
        >;
      }
    >();

    let grandTotal = 0;
    for (const r of scopedRecords) {
      grandTotal += r.units;
      let bEntry = brandMap.get(r.brand);
      if (!bEntry) {
        bEntry = { brand: r.brand, units: 0, revenueMiliar: 0, weightedYoySum: 0, models: new Map() };
        brandMap.set(r.brand, bEntry);
      }
      bEntry.units += r.units;
      bEntry.revenueMiliar += r.revenueMiliar;
      bEntry.weightedYoySum += r.yoyGrowth * r.units;

      let mEntry = bEntry.models.get(r.modelId);
      if (!mEntry) {
        mEntry = {
          modelId: r.modelId,
          modelName: r.modelName,
          category: r.category,
          units: 0,
          revenueMiliar: 0,
          weightedYoySum: 0,
        };
        bEntry.models.set(r.modelId, mEntry);
      }
      mEntry.units += r.units;
      mEntry.revenueMiliar += r.revenueMiliar;
      mEntry.weightedYoySum += r.yoyGrowth * r.units;
    }

    const totalDenom = grandTotal || 1;
    return Array.from(brandMap.values())
      .map((b) => ({
        brand: b.brand,
        units: b.units,
        share: (b.units / totalDenom) * 100,
        avgPriceJuta: b.units > 0 ? (b.revenueMiliar * 1000) / b.units : 0,
        yoy: b.units > 0 ? b.weightedYoySum / b.units : 0,
        models: Array.from(b.models.values())
          .map((m) => ({
            ...m,
            shareInBrand: b.units > 0 ? (m.units / b.units) * 100 : 0,
            avgPriceJuta: m.units > 0 ? (m.revenueMiliar * 1000) / m.units : 0,
            yoy: m.units > 0 ? m.weightedYoySum / m.units : 0,
          }))
          .sort((a, bModel) => bModel.units - a.units),
      }))
      .sort((a, b) => b.units - a.units);
  }, [scopedRecords]);

  // Regional Ranking (Cities if a Province is selected, otherwise Provinces)
  const regionRanking = useMemo(() => {
    const map = new Map<string, { id: string; name: string; units: number; weightedYoySum: number }>();
    let total = 0;

    for (const r of scopedRecords) {
      total += r.units;
      const key = selectedProvinceId ? r.cityId : r.provinceId;
      const name = selectedProvinceId ? r.cityName : r.provinceName;
      let entry = map.get(key);
      if (!entry) {
        entry = { id: key, name, units: 0, weightedYoySum: 0 };
        map.set(key, entry);
      }
      entry.units += r.units;
      entry.weightedYoySum += r.yoyGrowth * r.units;
    }

    const denom = total || 1;
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        share: (item.units / denom) * 100,
        yoy: item.units > 0 ? item.weightedYoySum / item.units : 0,
      }))
      .sort((a, b) => b.units - a.units);
  }, [scopedRecords, selectedProvinceId]);

  const maxBrandUnits = brandHierarchy[0]?.units || 1;
  const maxRegionUnits = regionRanking[0]?.units || 1;

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden transition-colors">
      {/* Header Context */}
      <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{regionSubtitle}</div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">{regionTitle}</h2>
      </div>

      {/* Section 1: Category Breakdown Pie/Donut Chart (MPV, SUV, Sedan) */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-tight">
              Komposisi Kategori Mobil
            </h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
              Klik irisan diagram untuk memfilter segmen
            </p>
          </div>
          {selectedCategory !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectCategory('ALL')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Semua kategori
            </button>
          )}
        </div>

        <InteractivePieChart
          items={categoryPieItems}
          selectedId={selectedCategory === 'ALL' ? null : selectedCategory}
          onSelect={(catId) => {
            const cat = catId as CarCategory;
            onSelectCategory(selectedCategory === cat ? 'ALL' : cat);
          }}
          variant="donut"
          size={140}
          centerLabel="Total Segmen"
          layout="side"
        />
      </div>

      {/* Section Switcher: Merek & Model vs Wilayah */}
      <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('brands')}
          className={`relative flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'brands'
              ? 'text-slate-900 dark:text-slate-100'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          {activeTab === 'brands' && (
            <motion.span
              layoutId="hierarchy-tab-bg"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 bg-white dark:bg-slate-800 rounded-md shadow-xs border border-slate-200 dark:border-slate-700"
            />
          )}
          <span className="relative z-10">Merek &amp; Model ({brandHierarchy.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('regions')}
          className={`relative flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'regions'
              ? 'text-slate-900 dark:text-slate-100'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          {activeTab === 'regions' && (
            <motion.span
              layoutId="hierarchy-tab-bg"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 bg-white dark:bg-slate-800 rounded-md shadow-xs border border-slate-200 dark:border-slate-700"
            />
          )}
          <span className="relative z-10">
            {selectedProvinceId ? `Daftar Kota (${regionRanking.length})` : `Top Provinsi (${regionRanking.length})`}
          </span>
        </button>
      </div>

      {/* Scrollable List Content */}
      <div className="flex-1 overflow-y-auto max-h-[340px] divide-y divide-slate-100 dark:divide-slate-800/80">
        {activeTab === 'brands' ? (
          brandHierarchy.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Tidak ada data merek untuk kombinasi filter saat ini.
            </div>
          ) : (
            brandHierarchy.map((brandItem) => {
              const isExpanded = expandedBrand === brandItem.brand || selectedBrand === brandItem.brand;
              const isBrandSelected = selectedBrand === brandItem.brand;
              const barPct = (brandItem.units / maxBrandUnits) * 100;

              return (
                <div key={brandItem.brand} className="bg-white dark:bg-slate-900">
                  <div className="px-5 py-2.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedBrand((prev) => (prev === brandItem.brand ? null : brandItem.brand))
                        }
                        className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer group"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        )}
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate">
                          {brandItem.brand}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0 font-mono tabular-nums">
                          · {brandItem.models.length} model · Ø {formatPriceJuta(brandItem.avgPriceJuta)}
                        </span>
                      </button>

                      <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                        <button
                          type="button"
                          onClick={() => onSelectBrand(isBrandSelected ? 'ALL' : brandItem.brand)}
                          className={`text-xs font-medium hover:underline cursor-pointer ${
                            isBrandSelected
                              ? 'text-blue-700 dark:text-blue-400 font-semibold'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          {isBrandSelected ? 'Aktif' : 'Filter'}
                        </button>
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 w-16 text-right">
                          {formatUnits(brandItem.units)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-1.5 flex items-center gap-3 pl-5">
                      <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(barPct, 2)}%` }}
                          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                          className={`h-full rounded-full ${
                            isBrandSelected ? 'bg-blue-700 dark:bg-blue-500' : 'bg-slate-800 dark:bg-slate-400'
                          }`}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums w-10 text-right">
                        {brandItem.share.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  {/* Nested Model Breakdown inside Brand */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden bg-slate-50/60 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800"
                      >
                        <div className="py-1.5 px-5 pl-9 space-y-1">
                          {brandItem.models.map((model) => {
                            const isModelSelected = selectedModelId === model.modelId;
                            return (
                              <button
                                key={model.modelId}
                                type="button"
                                onClick={() =>
                                  onSelectModel(isModelSelected ? 'ALL' : model.modelId, brandItem.brand)
                                }
                                className={`w-full flex items-center justify-between py-1.5 px-2.5 rounded-md text-xs transition-colors cursor-pointer ${
                                  isModelSelected
                                    ? 'bg-blue-50 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 font-semibold'
                                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: CATEGORY_COLORS[model.category] }}
                                  />
                                  <span className="truncate">{model.modelName}</span>
                                  <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0 font-mono tabular-nums">
                                    {model.category} · {formatPriceJuta(model.avgPriceJuta)}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2.5 shrink-0 tabular-nums font-mono">
                                  <span
                                    className={`inline-flex items-center text-[11px] ${
                                      model.yoy >= 0
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-red-600 dark:text-red-400'
                                    }`}
                                  >
                                    {model.yoy >= 0 ? (
                                      <ArrowUpRight className="w-3 h-3" />
                                    ) : (
                                      <ArrowDownRight className="w-3 h-3" />
                                    )}
                                    {Math.abs(model.yoy).toFixed(1)}%
                                  </span>
                                  <span className="font-semibold text-slate-900 dark:text-slate-100 w-14 text-right">
                                    {formatUnits(model.units)}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )
        ) : regionRanking.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            Tidak ada wilayah yang cocok dengan filter saat ini.
          </div>
        ) : (
          regionRanking.map((region, idx) => {
            const isSelected = selectedProvinceId
              ? selectedCityId === region.id
              : selectedProvinceId === region.id;
            const barPct = (region.units / maxRegionUnits) * 100;

            return (
              <button
                key={region.id}
                type="button"
                onClick={() => {
                  if (selectedProvinceId) {
                    onSelectCity(isSelected ? null : region.id);
                  } else {
                    onSelectProvince(region.id);
                  }
                }}
                className={`w-full text-left px-5 py-2.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/70 dark:bg-blue-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 w-5 tabular-nums">{idx + 1}.</span>
                    <span
                      className={`font-semibold truncate ${
                        isSelected ? 'text-blue-700 dark:text-blue-400' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {region.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 tabular-nums font-mono">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{formatUnits(region.units)}</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 w-10 text-right">{region.share.toFixed(1)}%</span>
                  </div>
                </div>
                <div className="mt-1.5 pl-7 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(barPct, 2)}%` }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className={`h-full rounded-full ${isSelected ? 'bg-amber-600' : 'bg-blue-600 dark:bg-blue-500'}`}
                  />
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
