import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Upload,
  RotateCcw,
  ArrowUpRight,
  ArrowDownRight,
  Moon,
  Sun,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AUTOMOTIVE_MODELS, CAR_CATEGORIES, CATEGORY_COLORS, PRICE_TIERS, formatPriceJuta } from './data/automotiveCatalog';
import { INDONESIA_CITIES, INDONESIA_PROVINCES } from './data/indonesiaRegions';
import {
  SALES_DATASET,
  filterSalesRecords,
  formatRevenueTriliun,
  formatUnits,
} from './data/salesDataGenerator';
import {
  ExportFormat,
  copySalesForSpreadsheet,
  downloadLookMLView,
  downloadTemplateFile,
  exportForLookerStudio,
  exportSalesData,
  parseUploadedSpreadsheetFile,
} from './utils/excelExport';
import { CarCategory, PriceTierFilter, QuarterFilter, SalesRecord } from './types/sales';
import { CitySummary, IndonesiaMap, ProvinceSummary } from './components/IndonesiaMap';
import { HierarchyPanel } from './components/HierarchyPanel';
import { VisualInsightsSection } from './components/VisualInsightsSection';
import { SalesDataTable } from './components/SalesDataTable';
import { ExportFormatMenu } from './components/ExportFormatMenu';
import { AnimatedNumber } from './components/AnimatedNumber';
import { LookerIntegrationModal } from './components/LookerIntegrationModal';

export default function App() {
  const initialUrlParams = useMemo(() => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const isEmbedMode =
    initialUrlParams.get('embed') === 'true' || initialUrlParams.get('embed') === '1';

  const [selectedCategory, setSelectedCategory] = useState<CarCategory | 'ALL'>(() => {
    const param = initialUrlParams.get('category');
    return param === 'MPV' || param === 'SUV' || param === 'Sedan' ? param : 'ALL';
  });
  const [selectedBrand, setSelectedBrand] = useState<string | 'ALL'>(
    () => initialUrlParams.get('brand') || 'ALL'
  );
  const [selectedModelId, setSelectedModelId] = useState<string | 'ALL'>('ALL');
  const [selectedQuarter, setSelectedQuarter] = useState<QuarterFilter>(() => {
    const param = initialUrlParams.get('quarter');
    return param === 'Q1' || param === 'Q2' || param === 'Q3' || param === 'Q4' ? param : 'ALL';
  });
  const [selectedPriceTier, setSelectedPriceTier] = useState<PriceTierFilter>(() => {
    const param = initialUrlParams.get('price');
    return param === 'ENTRY' || param === 'MID' || param === 'UPPER_MID' || param === 'PREMIUM'
      ? param
      : 'ALL';
  });
  const [selectedProvinceId, setSelectedProvinceId] = useState<string | null>(() => {
    const param = initialUrlParams.get('province');
    return param && INDONESIA_PROVINCES.some((p) => p.id === param) ? param : null;
  });
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);

  const [customRecords, setCustomRecords] = useState<SalesRecord[] | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [lookerModalOpen, setLookerModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    const themeParam = initialUrlParams.get('theme');
    if (themeParam === 'dark') return true;
    if (themeParam === 'light') return false;
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('auto-heatmap-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const activeDataset = customRecords ?? SALES_DATASET;

  // Available brands based on selectedCategory and activeDataset
  const availableBrands = useMemo(() => {
    const brands = new Set<string>();
    for (const m of AUTOMOTIVE_MODELS) {
      if (selectedCategory === 'ALL' || m.category === selectedCategory) {
        brands.add(m.brand);
      }
    }
    if (customRecords) {
      for (const r of customRecords) {
        if (selectedCategory === 'ALL' || r.category === selectedCategory) {
          brands.add(r.brand);
        }
      }
    }
    return Array.from(brands).sort((a, b) => a.localeCompare(b));
  }, [selectedCategory, customRecords]);

  // Available models based on selectedCategory and selectedBrand
  const availableModels = useMemo(() => {
    const map = new Map<string, { id: string; name: string; brand: string; category: CarCategory }>();
    for (const m of AUTOMOTIVE_MODELS) {
      if (selectedCategory !== 'ALL' && m.category !== selectedCategory) continue;
      if (selectedBrand !== 'ALL' && m.brand !== selectedBrand) continue;
      map.set(m.id, m);
    }
    if (customRecords) {
      for (const r of customRecords) {
        if (selectedCategory !== 'ALL' && r.category !== selectedCategory) continue;
        if (selectedBrand !== 'ALL' && r.brand !== selectedBrand) continue;
        if (!map.has(r.modelId)) {
          map.set(r.modelId, {
            id: r.modelId,
            name: r.modelName,
            brand: r.brand,
            category: r.category,
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [selectedCategory, selectedBrand, customRecords]);

  // Cities inside selectedProvince
  const provinceCities = useMemo(() => {
    if (!selectedProvinceId) return [];
    return INDONESIA_CITIES.filter((c) => c.provinceId === selectedProvinceId);
  }, [selectedProvinceId]);

  // Records filtered by category/brand/model/quarter/priceTier (all regions)
  const mapScopedRecords = useMemo(() => {
    return filterSalesRecords(activeDataset, {
      category: selectedCategory,
      brand: selectedBrand,
      modelId: selectedModelId,
      quarter: selectedQuarter,
      priceTier: selectedPriceTier,
    });
  }, [activeDataset, selectedCategory, selectedBrand, selectedModelId, selectedQuarter, selectedPriceTier]);

  // Records filtered by ALL active criteria
  const fullyScopedRecords = useMemo(() => {
    return filterSalesRecords(activeDataset, {
      category: selectedCategory,
      brand: selectedBrand,
      modelId: selectedModelId,
      quarter: selectedQuarter,
      priceTier: selectedPriceTier,
      provinceId: selectedProvinceId,
      cityId: selectedCityId,
    });
  }, [
    activeDataset,
    selectedCategory,
    selectedBrand,
    selectedModelId,
    selectedQuarter,
    selectedPriceTier,
    selectedProvinceId,
    selectedCityId,
  ]);

  // Records for Category Breakdown
  const categoryBreakdownRecords = useMemo(() => {
    return filterSalesRecords(
      activeDataset,
      {
        brand: selectedBrand,
        modelId: selectedModelId,
        quarter: selectedQuarter,
        priceTier: selectedPriceTier,
        provinceId: selectedProvinceId,
        cityId: selectedCityId,
      },
      { ignoreCategory: true }
    );
  }, [activeDataset, selectedBrand, selectedModelId, selectedQuarter, selectedPriceTier, selectedProvinceId, selectedCityId]);

  // Records for Brand Share Pie Chart (ignores brand/model filter so all brands remain comparable)
  const brandBreakdownRecords = useMemo(() => {
    return filterSalesRecords(
      activeDataset,
      {
        category: selectedCategory,
        quarter: selectedQuarter,
        priceTier: selectedPriceTier,
        provinceId: selectedProvinceId,
        cityId: selectedCityId,
      },
      { ignoreBrand: true }
    );
  }, [activeDataset, selectedCategory, selectedQuarter, selectedPriceTier, selectedProvinceId, selectedCityId]);

  // Records for Price Tier Pie Chart (ignores priceTier filter so all price tiers stay comparable)
  const priceBreakdownRecords = useMemo(() => {
    return filterSalesRecords(
      activeDataset,
      {
        category: selectedCategory,
        brand: selectedBrand,
        modelId: selectedModelId,
        quarter: selectedQuarter,
        provinceId: selectedProvinceId,
        cityId: selectedCityId,
      },
      { ignorePriceTier: true }
    );
  }, [
    activeDataset,
    selectedCategory,
    selectedBrand,
    selectedModelId,
    selectedQuarter,
    selectedProvinceId,
    selectedCityId,
  ]);

  // Records for Quarterly Trend
  const quarterlyScopedRecords = useMemo(() => {
    return filterSalesRecords(activeDataset, {
      category: selectedCategory,
      brand: selectedBrand,
      modelId: selectedModelId,
      priceTier: selectedPriceTier,
      provinceId: selectedProvinceId,
      cityId: selectedCityId,
    });
  }, [activeDataset, selectedCategory, selectedBrand, selectedModelId, selectedPriceTier, selectedProvinceId, selectedCityId]);

  // Aggregate per-province summaries
  const provinceSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        provinceId: string;
        provinceName: string;
        units: number;
        revenueMiliar: number;
        weightedYoySum: number;
        categoryUnits: Record<CarCategory, number>;
        modelUnits: Map<string, { brand: string; modelName: string; units: number }>;
      }
    >();

    for (const r of mapScopedRecords) {
      let entry = map.get(r.provinceId);
      if (!entry) {
        entry = {
          provinceId: r.provinceId,
          provinceName: r.provinceName,
          units: 0,
          revenueMiliar: 0,
          weightedYoySum: 0,
          categoryUnits: { MPV: 0, SUV: 0, Sedan: 0 },
          modelUnits: new Map(),
        };
        map.set(r.provinceId, entry);
      }
      entry.units += r.units;
      entry.revenueMiliar += r.revenueMiliar;
      entry.weightedYoySum += r.yoyGrowth * r.units;
      entry.categoryUnits[r.category] += r.units;

      const mCurr = entry.modelUnits.get(r.modelId) ?? {
        brand: r.brand,
        modelName: r.modelName,
        units: 0,
      };
      mCurr.units += r.units;
      entry.modelUnits.set(r.modelId, mCurr);
    }

    const result = new Map<string, ProvinceSummary>();
    map.forEach((v, k) => {
      const topCat = (['MPV', 'SUV', 'Sedan'] as CarCategory[]).sort(
        (a, b) => v.categoryUnits[b] - v.categoryUnits[a]
      )[0];
      let topModel = { brand: '-', modelName: '-', units: 0 };
      v.modelUnits.forEach((m) => {
        if (m.units > topModel.units) topModel = m;
      });
      result.set(k, {
        provinceId: v.provinceId,
        provinceName: v.provinceName,
        units: v.units,
        revenueMiliar: v.revenueMiliar,
        avgPriceJuta: v.units > 0 ? (v.revenueMiliar * 1000) / v.units : 0,
        yoyGrowth: v.units > 0 ? v.weightedYoySum / v.units : 0,
        topCategory: topCat,
        topBrand: topModel.brand,
        topModel: topModel.modelName,
      });
    });

    return result;
  }, [mapScopedRecords]);

  // Aggregate per-city summaries
  const citySummaries = useMemo(() => {
    const cityMetaMap = new Map(INDONESIA_CITIES.map((c) => [c.id, c]));
    const map = new Map<
      string,
      {
        cityId: string;
        cityName: string;
        provinceId: string;
        units: number;
        revenueMiliar: number;
        weightedYoySum: number;
        modelUnits: Map<string, { brand: string; modelName: string; units: number }>;
      }
    >();

    for (const r of mapScopedRecords) {
      let entry = map.get(r.cityId);
      if (!entry) {
        entry = {
          cityId: r.cityId,
          cityName: r.cityName,
          provinceId: r.provinceId,
          units: 0,
          revenueMiliar: 0,
          weightedYoySum: 0,
          modelUnits: new Map(),
        };
        map.set(r.cityId, entry);
      }
      entry.units += r.units;
      entry.revenueMiliar += r.revenueMiliar;
      entry.weightedYoySum += r.yoyGrowth * r.units;

      const mCurr = entry.modelUnits.get(r.modelId) ?? {
        brand: r.brand,
        modelName: r.modelName,
        units: 0,
      };
      mCurr.units += r.units;
      entry.modelUnits.set(r.modelId, mCurr);
    }

    const result = new Map<string, CitySummary>();
    map.forEach((v, k) => {
      const meta = cityMetaMap.get(k);
      if (!meta) return;
      let topModel = { brand: '-', modelName: '-', units: 0 };
      v.modelUnits.forEach((m) => {
        if (m.units > topModel.units) topModel = m;
      });
      result.set(k, {
        cityId: v.cityId,
        cityName: v.cityName,
        provinceId: v.provinceId,
        lat: meta.lat,
        lng: meta.lng,
        isCapital: meta.isCapital,
        units: v.units,
        revenueMiliar: v.revenueMiliar,
        avgPriceJuta: v.units > 0 ? (v.revenueMiliar * 1000) / v.units : 0,
        yoyGrowth: v.units > 0 ? v.weightedYoySum / v.units : 0,
        topBrand: topModel.brand,
        topModel: topModel.modelName,
      });
    });

    return result;
  }, [mapScopedRecords]);

  // Compute KPI metrics + embedded micro-chart summaries
  const kpis = useMemo(() => {
    let units = 0;
    let revenueMiliar = 0;
    let weightedYoySum = 0;
    let minPriceJuta = Number.POSITIVE_INFINITY;
    let maxPriceJuta = 0;
    const catTotals: Record<CarCategory, number> = { MPV: 0, SUV: 0, Sedan: 0 };
    const quarterRev: Record<'Q1' | 'Q2' | 'Q3' | 'Q4', number> = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 };
    const modelUnits = new Map<
      string,
      { label: string; brand: string; category: CarCategory; units: number; revenueMiliar: number }
    >();
    const activeCities = new Set<string>();
    const activeProvinces = new Set<string>();

    for (const r of fullyScopedRecords) {
      units += r.units;
      revenueMiliar += r.revenueMiliar;
      weightedYoySum += r.yoyGrowth * r.units;
      if (r.unitPriceJuta > 0) {
        if (r.unitPriceJuta < minPriceJuta) minPriceJuta = r.unitPriceJuta;
        if (r.unitPriceJuta > maxPriceJuta) maxPriceJuta = r.unitPriceJuta;
      }
      catTotals[r.category] += r.units;
      quarterRev[r.quarter] += r.revenueMiliar;
      activeCities.add(r.cityId);
      activeProvinces.add(r.provinceId);

      const m = modelUnits.get(r.modelId) ?? {
        label: `${r.brand} ${r.modelName}`,
        brand: r.brand,
        category: r.category,
        units: 0,
        revenueMiliar: 0,
      };
      m.units += r.units;
      m.revenueMiliar += r.revenueMiliar;
      modelUnits.set(r.modelId, m);
    }

    let nationalTotalUnits = 0;
    for (const r of mapScopedRecords) {
      nationalTotalUnits += r.units;
    }

    let topModel = { label: '-', brand: '-', category: 'MPV' as CarCategory, units: 0, revenueMiliar: 0 };
    modelUnits.forEach((m) => {
      if (m.units > topModel.units) topModel = m;
    });

    const avgPriceJuta = units > 0 ? (revenueMiliar * 1000) / units : 0;
    const topModelAvgPriceJuta = topModel.units > 0 ? (topModel.revenueMiliar * 1000) / topModel.units : 0;
    const yoyGrowth = units > 0 ? weightedYoySum / units : 0;
    const regionSharePct = nationalTotalUnits > 0 ? (units / nationalTotalUnits) * 100 : 0;
    const topModelSharePct = units > 0 ? (topModel.units / units) * 100 : 0;

    const unitDenom = units || 1;
    const catMix = {
      MPV: (catTotals.MPV / unitDenom) * 100,
      SUV: (catTotals.SUV / unitDenom) * 100,
      Sedan: (catTotals.Sedan / unitDenom) * 100,
    };

    const revList = (['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => ({
      quarter: q,
      value: quarterRev[q],
    }));
    const maxRev = Math.max(...revList.map((x) => x.value), 1);
    const quarterSpark = revList.map((x) => ({
      quarter: x.quarter,
      pct: (x.value / maxRev) * 100,
      active: selectedQuarter === 'ALL' || selectedQuarter === x.quarter,
    }));

    return {
      units,
      revenueMiliar,
      avgPriceJuta,
      minPriceJuta: Number.isFinite(minPriceJuta) ? minPriceJuta : 0,
      maxPriceJuta,
      yoyGrowth,
      topModel,
      topModelAvgPriceJuta,
      topModelSharePct,
      activeProvinceCount: activeProvinces.size,
      activeCityCount: activeCities.size,
      regionSharePct,
      catMix,
      quarterSpark,
    };
  }, [fullyScopedRecords, mapScopedRecords, selectedQuarter]);

  const selectedProvinceMeta = useMemo(
    () => INDONESIA_PROVINCES.find((p) => p.id === selectedProvinceId) ?? null,
    [selectedProvinceId]
  );
  const selectedCityMeta = useMemo(
    () => INDONESIA_CITIES.find((c) => c.id === selectedCityId) ?? null,
    [selectedCityId]
  );

  const regionTitle = selectedCityMeta
    ? selectedCityMeta.name
    : selectedProvinceMeta
      ? selectedProvinceMeta.name
      : 'Seluruh Indonesia';

  const regionSubtitle = selectedCityMeta
    ? `${selectedProvinceMeta?.name ?? ''} · Fokus Kota / Kabupaten`
    : selectedProvinceMeta
      ? `Kepulauan ${selectedProvinceMeta.islandGroup} · ${provinceCities.length} Kota & Kabupaten`
      : `${INDONESIA_PROVINCES.length} Provinsi · ${INDONESIA_CITIES.length} Kota & Kabupaten`;

  // Handlers
  const handleCategoryChange = (cat: CarCategory | 'ALL') => {
    setSelectedCategory(cat);
    if (cat !== 'ALL') {
      const validBrand = availableModels.some(
        (m) => m.category === cat && m.brand === selectedBrand
      );
      if (!validBrand) {
        setSelectedBrand('ALL');
        setSelectedModelId('ALL');
      } else if (selectedModelId !== 'ALL') {
        const validModel = AUTOMOTIVE_MODELS.some(
          (m) => m.category === cat && m.id === selectedModelId
        );
        if (!validModel) setSelectedModelId('ALL');
      }
    }
  };

  const handleBrandChange = (brand: string | 'ALL') => {
    setSelectedBrand(brand);
    if (brand !== 'ALL' && selectedModelId !== 'ALL') {
      const validModel = AUTOMOTIVE_MODELS.some(
        (m) => m.brand === brand && m.id === selectedModelId
      );
      if (!validModel) setSelectedModelId('ALL');
    }
  };

  const handleModelChange = (modelId: string | 'ALL', brandHint?: string) => {
    setSelectedModelId(modelId);
    if (modelId !== 'ALL') {
      const model = availableModels.find((m) => m.id === modelId);
      if (model) {
        setSelectedBrand(brandHint ?? model.brand);
        if (selectedCategory !== 'ALL' && selectedCategory !== model.category) {
          setSelectedCategory(model.category);
        }
      }
    }
  };

  const handleSelectProvince = (provinceId: string | null) => {
    setSelectedProvinceId(provinceId);
    setSelectedCityId(null);
  };

  const handleSelectProvinceAndCity = (provinceId: string, cityId?: string) => {
    setSelectedProvinceId(provinceId);
    setSelectedCityId(cityId ?? null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetAll = () => {
    setSelectedCategory('ALL');
    setSelectedBrand('ALL');
    setSelectedModelId('ALL');
    setSelectedQuarter('ALL');
    setSelectedPriceTier('ALL');
    setSelectedProvinceId(null);
    setSelectedCityId(null);
  };

  const advancedFilterCount =
    (selectedBrand !== 'ALL' ? 1 : 0) +
    (selectedModelId !== 'ALL' ? 1 : 0) +
    (selectedPriceTier !== 'ALL' ? 1 : 0) +
    (selectedProvinceId !== null ? 1 : 0) +
    (selectedCityId !== null ? 1 : 0);

  const hasActiveFilter =
    selectedCategory !== 'ALL' ||
    selectedQuarter !== 'ALL' ||
    advancedFilterCount > 0;

  const handleExportData = (format: ExportFormat) => {
    const scopeSlug = selectedCityMeta?.id || selectedProvinceMeta?.id || 'indonesia';
    exportSalesData(fullyScopedRecords, regionTitle, scopeSlug, format);
    const label =
      format === 'xlsx'
        ? 'Excel (.xlsx)'
        : format === 'ods'
          ? 'Spreadsheet OpenDocument (.ods)'
          : 'Spreadsheet CSV (.csv)';
    setUploadNotice(`Berhasil mengunduh laporan ${label} untuk cakupan ${regionTitle}.`);
  };

  const handleCopySpreadsheet = async () => {
    try {
      const copiedRows = await copySalesForSpreadsheet(fullyScopedRecords, regionTitle);
      if (copiedRows === 0) {
        setUploadNotice('Tidak ada data pada filter aktif untuk disalin ke Spreadsheet.');
      } else {
        setUploadNotice(
          `Berhasil menyalin ${formatUnits(copiedRows)} baris ringkasan wilayah ke clipboard. Tempel langsung (Ctrl+V) di Google Sheets atau Spreadsheet Anda.`
        );
      }
    } catch {
      setUploadNotice('Gagal menyalin ke clipboard. Gunakan pilihan unduh Spreadsheet (.ods / .csv).');
    }
  };

  const handleDownloadTemplate = (format: ExportFormat) => {
    downloadTemplateFile(format);
  };

  const handleDownloadLookerCsv = () => {
    const scopeSlug = selectedCityMeta?.id || selectedProvinceMeta?.id || 'indonesia';
    const count = exportForLookerStudio(fullyScopedRecords, scopeSlug);
    setLookerModalOpen(false);
    if (count === 0) {
      setUploadNotice('Tidak ada data pada filter aktif untuk diekspor ke Looker Studio.');
    } else {
      setUploadNotice(
        `Berhasil mengunduh ${formatUnits(count)} baris CSV siap pakai Looker Studio (Date, Geo ISO & Lat/Lng, Harga IDR).`
      );
    }
  };

  const handleDownloadLookML = () => {
    downloadLookMLView();
    setLookerModalOpen(false);
    setUploadNotice('Berhasil mengunduh template View LookML (auto_heatmap_sales.view.lkml).');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseUploadedSpreadsheetFile(file);
      if (parsed.length === 0) {
        setUploadNotice('File tidak berisi baris valid. Gunakan format sheet Template_Input dari template yang tersedia.');
      } else {
        setCustomRecords(parsed);
        handleResetAll();
        setUploadNotice(`Berhasil memuat ${formatUnits(parsed.length)} baris data dari ${file.name}.`);
      }
    } catch {
      setUploadNotice('Gagal membaca file. Pastikan file berformat .xlsx, .xls, .ods, atau .csv yang valid.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 (hidden in Looker Embed Mode) */}
      {!isEmbedMode && (
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 transition-colors">
          <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single text element wordmark */}
            <a
              href="#peta-nasional"
              onClick={(e) => {
                e.preventDefault();
                handleResetAll();
              }}
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              Auto <span className="text-blue-600 dark:text-blue-400">HeatMap</span>
            </a>

            {/* Zone 2: Concise single-line nav links */}
            <nav className="hidden sm:flex items-center gap-5 lg:gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
              <a
                href="#peta-nasional"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Peta
              </a>
              <a
                href="#kategori-merek"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Merek &amp; Model
              </a>
              <a
                href="#tren-kuartal"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Grafik
              </a>
              <a
                href="#tabel-penjualan"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Tabel
              </a>
            </nav>

            {/* Zone 3: 1 primary action */}
            <div className="shrink-0">
              <ExportFormatMenu
                mode="export"
                variant="primary"
                label="Ekspor Data"
                onSelectFormat={handleExportData}
                onCopyClipboard={handleCopySpreadsheet}
                onOpenLooker={() => setLookerModalOpen(true)}
                align="right"
              />
            </div>
          </div>
        </header>
      )}

      {/* Main Workspace */}
      <main
        className={`flex-1 max-w-[1440px] w-full mx-auto space-y-6 ${
          isEmbedMode ? 'px-3 sm:px-4 py-3 sm:py-4' : 'px-6 py-6'
        }`}
      >
        {/* Workspace Header + Theme & Spreadsheet Template Actions */}
        <section id="peta-nasional" className="space-y-4">
          {!isEmbedMode && (
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Analitik Penjualan Otomotif Nasional ·{' '}
                  {customRecords ? 'Data Kustom Aktif' : 'Data Pasar 2026'} · {INDONESIA_PROVINCES.length} Provinsi ·{' '}
                  {INDONESIA_CITIES.length} Kota/Kabupaten
                </p>
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1 text-balance">
                  Dashboard Penjualan Mobil — {regionTitle}
                </h1>
              </div>

              {/* Theme Toggle + Template & Import Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsDark((prev) => !prev)}
                  aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isDark ? (
                      <motion.span
                        key="sun"
                        initial={{ rotate: -60, opacity: 0 }}
                        animate={{ rotate: 0, opacity: 1 }}
                        exit={{ rotate: 60, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                        <span>Terang</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="moon"
                        initial={{ rotate: 60, opacity: 0 }}
                        animate={{ rotate: 0, opacity: 1 }}
                        exit={{ rotate: -60, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <Moon className="w-3.5 h-3.5 text-slate-600" />
                        <span>Gelap</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>

                <ExportFormatMenu
                  mode="template"
                  variant="secondary"
                  label="Template"
                  onSelectFormat={handleDownloadTemplate}
                  align="right"
                />

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.ods,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  aria-label="Impor file Excel atau Spreadsheet"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Impor file Excel atau Spreadsheet"
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
                  <span>Impor Data</span>
                </button>

                {customRecords && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomRecords(null);
                      setUploadNotice(null);
                      handleResetAll();
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Data Simulasi</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <AnimatePresence>
            {uploadNotice && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 rounded-lg"
              >
                <span>{uploadNotice}</span>
                <button
                  type="button"
                  onClick={() => setUploadNotice(null)}
                  className="font-medium text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
                >
                  Tutup
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Simplified, Device-Consistent Filter Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-3.5 space-y-3 transition-colors">
            {/* Primary Row: Always Identical Structure Across Devices */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Segmented Category Filter */}
              <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700 overflow-x-auto max-w-full">
                <button
                  type="button"
                  onClick={() => handleCategoryChange('ALL')}
                  className={`relative px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {selectedCategory === 'ALL' && (
                    <motion.span
                      layoutId="category-pill-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
                    />
                  )}
                  <span className="relative z-10">Semua</span>
                </button>
                {CAR_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`relative px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'text-blue-700 dark:text-blue-400 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {selectedCategory === cat.id && (
                      <motion.span
                        layoutId="category-pill-bg"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{cat.label}</span>
                  </button>
                ))}
              </div>

              {/* Quarter + Advanced Filter Toggle + Reset */}
              <div className="flex flex-wrap items-center gap-2 ml-auto">
                <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700">
                  {(['ALL', 'Q1', 'Q2', 'Q3', 'Q4'] as QuarterFilter[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setSelectedQuarter(q)}
                      className={`relative px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedQuarter === q
                          ? 'text-slate-900 dark:text-slate-100 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {selectedQuarter === q && (
                        <motion.span
                          layoutId="quarter-pill-bg"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{q === 'ALL' ? '2026' : q}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters((prev) => !prev)}
                  aria-expanded={showAdvancedFilters}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showAdvancedFilters || advancedFilterCount > 0
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filter{advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ''}</span>
                </button>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Advanced Filter Dismiss Strip (Visible when advanced filters are active) */}
            {advancedFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Filter aktif:
                </span>
                {selectedBrand !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => handleBrandChange('ALL')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <span>Merek: {selectedBrand}</span>
                    <X className="w-3 h-3 text-slate-500" />
                  </button>
                )}
                {selectedModelId !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => handleModelChange('ALL')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <span>
                      Model:{' '}
                      {availableModels.find((m) => m.id === selectedModelId)?.name ??
                        selectedModelId}
                    </span>
                    <X className="w-3 h-3 text-slate-500" />
                  </button>
                )}
                {selectedPriceTier !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setSelectedPriceTier('ALL')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <span>
                      Harga:{' '}
                      {PRICE_TIERS.find((t) => t.id === selectedPriceTier)?.shortLabel ??
                        selectedPriceTier}
                    </span>
                    <X className="w-3 h-3 text-slate-500" />
                  </button>
                )}
                {selectedProvinceMeta && (
                  <button
                    type="button"
                    onClick={() => handleSelectProvince(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <span>Provinsi: {selectedProvinceMeta.name}</span>
                    <X className="w-3 h-3 text-slate-500" />
                  </button>
                )}
                {selectedCityMeta && (
                  <button
                    type="button"
                    onClick={() => setSelectedCityId(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <span>Kota/Kab: {selectedCityMeta.name}</span>
                    <X className="w-3 h-3 text-slate-500" />
                  </button>
                )}
              </div>
            )}

            {/* Collapsible Uniform 5-Column Advanced Filter Drawer */}
            <AnimatePresence initial={false}>
              {showAdvancedFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="brand-filter" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Merek
                      </label>
                      <select
                        id="brand-filter"
                        value={selectedBrand}
                        onChange={(e) => handleBrandChange(e.target.value)}
                        className="w-full h-9 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 cursor-pointer"
                      >
                        <option value="ALL">Semua Merek ({availableBrands.length})</option>
                        {availableBrands.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="model-filter" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Model
                      </label>
                      <select
                        id="model-filter"
                        value={selectedModelId}
                        onChange={(e) => handleModelChange(e.target.value)}
                        className="w-full h-9 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 cursor-pointer"
                      >
                        <option value="ALL">Semua Model ({availableModels.length})</option>
                        {availableModels.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.brand} {m.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="price-filter" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Harga OTR
                      </label>
                      <select
                        id="price-filter"
                        value={selectedPriceTier}
                        onChange={(e) => setSelectedPriceTier(e.target.value as PriceTierFilter)}
                        className="w-full h-9 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 cursor-pointer"
                      >
                        <option value="ALL">Semua Harga OTR</option>
                        {PRICE_TIERS.map((tier) => (
                          <option key={tier.id} value={tier.id}>
                            {tier.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="province-filter" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Provinsi
                      </label>
                      <select
                        id="province-filter"
                        value={selectedProvinceId ?? ''}
                        onChange={(e) => handleSelectProvince(e.target.value || null)}
                        className="w-full h-9 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 cursor-pointer"
                      >
                        <option value="">Seluruh Indonesia ({INDONESIA_PROVINCES.length})</option>
                        {INDONESIA_PROVINCES.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="city-filter" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Kota / Kabupaten
                      </label>
                      <select
                        id="city-filter"
                        value={selectedCityId ?? ''}
                        disabled={!selectedProvinceId}
                        onChange={(e) => setSelectedCityId(e.target.value || null)}
                        className="w-full h-9 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="">
                          {selectedProvinceId
                            ? `Semua Kab/Kota (${provinceCities.length})`
                            : 'Pilih provinsi dahulu'}
                        </option>
                        {provinceCities.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 4-Column Visual Telemetry KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Units + Animated Category Ratio Micro-Bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0 }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 dark:hover:shadow-slate-950/60 transition-all duration-200"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total Unit Terjual
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 text-xs font-mono font-semibold tabular-nums ${
                    kpis.yoyGrowth >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {kpis.yoyGrowth >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {kpis.yoyGrowth >= 0 ? '+' : ''}
                  {kpis.yoyGrowth.toFixed(1)}% YoY
                </span>
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                <AnimatedNumber value={kpis.units} formatter={(n) => formatUnits(Math.round(n))} />
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex gap-px">
                {kpis.catMix.MPV > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${kpis.catMix.MPV}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    style={{ backgroundColor: CATEGORY_COLORS.MPV }}
                    className="h-full"
                  />
                )}
                {kpis.catMix.SUV > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${kpis.catMix.SUV}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    style={{ backgroundColor: CATEGORY_COLORS.SUV }}
                    className="h-full"
                  />
                )}
                {kpis.catMix.Sedan > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${kpis.catMix.Sedan}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    style={{ backgroundColor: CATEGORY_COLORS.Sedan }}
                    className="h-full"
                  />
                )}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span>MPV {kpis.catMix.MPV.toFixed(0)}%</span>
                <span>SUV {kpis.catMix.SUV.toFixed(0)}%</span>
                <span>Sedan {kpis.catMix.Sedan.toFixed(0)}%</span>
              </div>
            </div>
          </motion.div>

          {/* KPI 2: Revenue + Indikator Harga OTR + Animated Q1-Q4 Sparkbars */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 dark:hover:shadow-slate-950/60 transition-all duration-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Nilai &amp; Harga OTR Rata-rata
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  <AnimatedNumber value={kpis.revenueMiliar} formatter={formatRevenueTriliun} />
                </div>
              </div>

              {/* Animated Mini Q1-Q4 Momentum Sparkbars */}
              <div className="flex items-end gap-1 h-10 pt-1 shrink-0" aria-hidden="true">
                {kpis.quarterSpark.map((q, idx) => (
                  <div key={q.quarter} className="flex flex-col items-center gap-0.5 h-full justify-end">
                    <motion.div
                      initial={{ height: '16%' }}
                      animate={{ height: `${Math.max(q.pct * 0.72, 16)}%` }}
                      transition={{ duration: 0.42, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                      className={`w-2 rounded-xs transition-colors ${
                        q.active
                          ? 'bg-blue-600 dark:bg-blue-400'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-xs tabular-nums">
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                Ø <AnimatedNumber value={kpis.avgPriceJuta} formatter={formatPriceJuta} /> / unit
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {kpis.minPriceJuta > 0
                  ? `${formatPriceJuta(kpis.minPriceJuta)}–${formatPriceJuta(kpis.maxPriceJuta)}`
                  : 'Q1–Q4'}
              </span>
            </div>
          </motion.div>

          {/* KPI 3: Top Model + Price & Animated Share Gauge Bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 dark:hover:shadow-slate-950/60 transition-all duration-200"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Model Paling Diminati
                </span>
                <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {kpis.topModel.category} · {formatPriceJuta(kpis.topModelAvgPriceJuta)}
                </span>
              </div>
              <div
                className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100 truncate"
                title={kpis.topModel.label}
              >
                {kpis.topModel.label}
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(Math.max(kpis.topModelSharePct * 2.5, 8), 100)}%` }}
                  transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: CATEGORY_COLORS[kpis.topModel.category],
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span>
                  <AnimatedNumber value={kpis.topModel.units} formatter={(n) => formatUnits(Math.round(n))} /> unit
                </span>
                <span>{kpis.topModelSharePct.toFixed(1)}% pangsa segmen</span>
              </div>
            </div>
          </motion.div>

          {/* KPI 4: Regional Share + Animated Circular SVG Radial Gauge */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.15 }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex items-center justify-between gap-4 hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 dark:hover:shadow-slate-950/60 transition-all duration-200"
          >
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Cakupan Wilayah Aktif
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                <AnimatedNumber value={kpis.regionSharePct} formatter={(n) => `${n.toFixed(1)}%`} />
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {kpis.activeProvinceCount} Provinsi · {kpis.activeCityCount} Kab/Kota
              </div>
            </div>

            {/* Embedded Animated Mini Radial Donut Indicator */}
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="22"
                  cy="22"
                  r="17"
                  fill="none"
                  className="stroke-slate-100 dark:stroke-slate-800"
                  strokeWidth="5"
                />
                <motion.circle
                  cx="22"
                  cy="22"
                  r="17"
                  fill="none"
                  className="stroke-blue-600 dark:stroke-blue-400"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 17}
                  initial={{ strokeDashoffset: 2 * Math.PI * 17 }}
                  animate={{
                    strokeDashoffset:
                      2 * Math.PI * 17 * (1 - Math.min(Math.max(kpis.regionSharePct, 0), 100) / 100),
                  }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <span className="absolute font-mono text-[10px] font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                {Math.round(kpis.regionSharePct)}%
              </span>
            </div>
          </motion.div>
        </section>

        {/* Consistent Focal Split Across All Devices: Hero HeatMap First + Category & Brand Explorer */}
        <section id="kategori-merek" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 xl:col-span-8">
            <IndonesiaMap
              provinceSummaries={provinceSummaries}
              citySummaries={citySummaries}
              selectedProvinceId={selectedProvinceId}
              selectedCityId={selectedCityId}
              isDark={isDark}
              onSelectProvince={handleSelectProvince}
              onSelectCity={setSelectedCityId}
            />
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <HierarchyPanel
              regionTitle={regionTitle}
              regionSubtitle={regionSubtitle}
              scopedRecords={fullyScopedRecords}
              categoryBreakdownRecords={categoryBreakdownRecords}
              selectedCategory={selectedCategory}
              selectedBrand={selectedBrand}
              selectedModelId={selectedModelId}
              selectedProvinceId={selectedProvinceId}
              selectedCityId={selectedCityId}
              onSelectCategory={handleCategoryChange}
              onSelectBrand={handleBrandChange}
              onSelectModel={handleModelChange}
              onSelectProvince={handleSelectProvince}
              onSelectCity={setSelectedCityId}
            />
          </div>
        </section>

        {/* Diverse Visual Insights Grid + Model Price vs Volume Scatter */}
        <section id="tren-kuartal">
          <VisualInsightsSection
            records={quarterlyScopedRecords}
            brandBreakdownRecords={brandBreakdownRecords}
            priceBreakdownRecords={priceBreakdownRecords}
            regionalBreakdownRecords={mapScopedRecords}
            activeQuarter={selectedQuarter}
            selectedBrand={selectedBrand}
            selectedModelId={selectedModelId}
            selectedPriceTier={selectedPriceTier}
            selectedProvinceId={selectedProvinceId}
            onSelectQuarter={setSelectedQuarter}
            onSelectBrand={handleBrandChange}
            onSelectModel={handleModelChange}
            onSelectPriceTier={setSelectedPriceTier}
            onSelectProvince={handleSelectProvince}
          />
        </section>

        {/* Detailed Searchable & Sortable Table */}
        <SalesDataTable
          records={fullyScopedRecords}
          selectedProvinceId={selectedProvinceId}
          selectedCityId={selectedCityId}
          onSelectProvinceCity={handleSelectProvinceAndCity}
          onResetFilters={handleResetAll}
          onExportData={handleExportData}
          onCopySpreadsheet={handleCopySpreadsheet}
          onDownloadTemplate={handleDownloadTemplate}
          onOpenLooker={() => setLookerModalOpen(true)}
        />
      </main>

      {/* Quiet Editorial Footer (hidden in Looker Embed Mode) */}
      {!isEmbedMode && (
        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-10 transition-colors">
          <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>Auto HeatMap · Analitik Pasar Otomotif Indonesia (MPV, SUV, Sedan)</span>
            <span>
              {INDONESIA_PROVINCES.length} Provinsi · {INDONESIA_CITIES.length} Kota/Kabupaten · Excel, Spreadsheet &amp; Looker Studio
            </span>
          </div>
        </footer>
      )}

      {/* Looker / Looker Studio Integration Dialog */}
      <LookerIntegrationModal
        open={lookerModalOpen}
        onClose={() => setLookerModalOpen(false)}
        recordCount={fullyScopedRecords.length}
        regionTitle={regionTitle}
        isDark={isDark}
        selectedCategory={selectedCategory}
        selectedQuarter={selectedQuarter}
        selectedBrand={selectedBrand}
        selectedPriceTier={selectedPriceTier}
        selectedProvinceId={selectedProvinceId}
        onDownloadLookerCsv={handleDownloadLookerCsv}
        onDownloadLookML={handleDownloadLookML}
      />
      </div>
    </MotionConfig>
  );
}
