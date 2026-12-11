import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { CATEGORY_COLORS, PRICE_TIERS, formatPriceJuta } from '../data/automotiveCatalog';
import { INDONESIA_CITIES, INDONESIA_PROVINCES } from '../data/indonesiaRegions';
import { formatRevenueTriliun, formatUnits } from '../data/salesDataGenerator';
import { CarCategory, PriceTier, PriceTierFilter, QuarterFilter, SalesRecord } from '../types/sales';
import { InteractivePieChart, PieSliceItem } from './InteractivePieChart';
import { BrandStackedBarChart } from './BrandStackedBarChart';
import { IslandPolarChart, IslandPolarItem, ProvincePolarItem } from './IslandPolarChart';
import { ModelScatterBubbleChart } from './ModelScatterBubbleChart';

interface VisualInsightsSectionProps {
  records: SalesRecord[];
  brandBreakdownRecords: SalesRecord[];
  priceBreakdownRecords: SalesRecord[];
  regionalBreakdownRecords: SalesRecord[];
  activeQuarter: QuarterFilter;
  selectedBrand: string | 'ALL';
  selectedModelId: string | 'ALL';
  selectedPriceTier: PriceTierFilter;
  selectedProvinceId: string | null;
  onSelectQuarter: (q: QuarterFilter) => void;
  onSelectBrand: (brand: string | 'ALL') => void;
  onSelectModel: (modelId: string | 'ALL', brandHint?: string) => void;
  onSelectPriceTier: (tier: PriceTierFilter) => void;
  onSelectProvince: (provinceId: string | null) => void;
}

type QuarterMetricMode = 'units' | 'revenue' | 'price';

const QUARTERS: Array<'Q1' | 'Q2' | 'Q3' | 'Q4'> = ['Q1', 'Q2', 'Q3', 'Q4'];

const ISLAND_POLAR_PALETTE = [
  '#2563EB',
  '#0D9488',
  '#D97706',
  '#0284C7',
  '#E11D48',
  '#6366F1',
];

const PROVINCE_POLAR_PALETTE = [
  '#2563EB',
  '#0D9488',
  '#D97706',
  '#0284C7',
  '#E11D48',
  '#6366F1',
  '#059669',
  '#EA580C',
  '#7C3AED',
  '#0891B2',
];

function buildSmoothCurvePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    path += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return path;
}

export const VisualInsightsSection: React.FC<VisualInsightsSectionProps> = ({
  records,
  brandBreakdownRecords,
  priceBreakdownRecords,
  regionalBreakdownRecords,
  activeQuarter,
  selectedBrand,
  selectedModelId,
  selectedPriceTier,
  selectedProvinceId,
  onSelectQuarter,
  onSelectBrand,
  onSelectModel,
  onSelectPriceTier,
  onSelectProvince,
}) => {
  const [hoveredQuarter, setHoveredQuarter] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4' | null>(null);
  const [quarterMetric, setQuarterMetric] = useState<QuarterMetricMode>('units');
  const [focusedIsland, setFocusedIsland] = useState<string | null>(null);

  // 1. Price Tier (Indikator Harga OTR) Pie Data
  const pricePieItems: PieSliceItem[] = useMemo(() => {
    const stats = new Map<PriceTier, { units: number; revenueMiliar: number; yoyWeighted: number }>();
    for (const tier of PRICE_TIERS) {
      stats.set(tier.id, { units: 0, revenueMiliar: 0, yoyWeighted: 0 });
    }

    for (const r of priceBreakdownRecords) {
      const cur = stats.get(r.priceTier) ?? { units: 0, revenueMiliar: 0, yoyWeighted: 0 };
      cur.units += r.units;
      cur.revenueMiliar += r.revenueMiliar;
      cur.yoyWeighted += r.yoyGrowth * r.units;
      stats.set(r.priceTier, cur);
    }

    return PRICE_TIERS.map((tier) => {
      const s = stats.get(tier.id) ?? { units: 0, revenueMiliar: 0, yoyWeighted: 0 };
      const avgPrice = s.units > 0 ? (s.revenueMiliar * 1000) / s.units : 0;
      const yoy = s.units > 0 ? s.yoyWeighted / s.units : 0;
      return {
        id: tier.id,
        label: tier.label,
        value: s.units,
        color: tier.color,
        sublabel:
          s.units > 0
            ? `Ø ${formatPriceJuta(avgPrice)} · ${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% YoY`
            : tier.rangeLabel,
      };
    });
  }, [priceBreakdownRecords]);

  // 2. Quarterly Combo Area + Column Data
  const quarterlyStats = useMemo(() => {
    const map: Record<
      'Q1' | 'Q2' | 'Q3' | 'Q4',
      { MPV: number; SUV: number; Sedan: number; revenueMiliar: number; yoyWeighted: number }
    > = {
      Q1: { MPV: 0, SUV: 0, Sedan: 0, revenueMiliar: 0, yoyWeighted: 0 },
      Q2: { MPV: 0, SUV: 0, Sedan: 0, revenueMiliar: 0, yoyWeighted: 0 },
      Q3: { MPV: 0, SUV: 0, Sedan: 0, revenueMiliar: 0, yoyWeighted: 0 },
      Q4: { MPV: 0, SUV: 0, Sedan: 0, revenueMiliar: 0, yoyWeighted: 0 },
    };

    for (const r of records) {
      const q = map[r.quarter];
      q[r.category] += r.units;
      q.revenueMiliar += r.revenueMiliar;
      q.yoyWeighted += r.yoyGrowth * r.units;
    }

    const baseRows = QUARTERS.map((q) => {
      const row = map[q];
      const total = row.MPV + row.SUV + row.Sedan;
      return {
        quarter: q,
        MPV: row.MPV,
        SUV: row.SUV,
        Sedan: row.Sedan,
        total,
        revenueMiliar: row.revenueMiliar,
        avgPriceJuta: total > 0 ? (row.revenueMiliar * 1000) / total : 0,
        yoy: total > 0 ? row.yoyWeighted / total : 0,
      };
    });

    const maxUnits = Math.max(...baseRows.map((r) => r.total), 1);
    const maxRev = Math.max(...baseRows.map((r) => r.revenueMiliar), 1);
    const maxPrice = Math.max(...baseRows.map((r) => r.avgPriceJuta), 1);
    const minPrice = Math.min(...baseRows.filter((r) => r.avgPriceJuta > 0).map((r) => r.avgPriceJuta), maxPrice);

    return baseRows.map((r) => {
      let ratio = r.total / maxUnits;
      if (quarterMetric === 'revenue') {
        ratio = r.revenueMiliar / maxRev;
      } else if (quarterMetric === 'price') {
        const span = Math.max(maxPrice - minPrice * 0.88, 1);
        ratio = r.avgPriceJuta > 0 ? Math.max((r.avgPriceJuta - minPrice * 0.88) / span, 0.12) : 0;
      }
      return { ...r, ratio };
    });
  }, [records, quarterMetric]);

  const focusedQuarterObj = useMemo(() => {
    if (hoveredQuarter) {
      return quarterlyStats.find((q) => q.quarter === hoveredQuarter) ?? quarterlyStats[0];
    }
    if (activeQuarter !== 'ALL') {
      return quarterlyStats.find((q) => q.quarter === activeQuarter) ?? quarterlyStats[0];
    }
    return [...quarterlyStats].sort((a, b) => b.total - a.total)[0];
  }, [quarterlyStats, hoveredQuarter, activeQuarter]);

  const q1ToQ4Growth = useMemo(() => {
    const getVal = (idx: number) => {
      const item = quarterlyStats[idx];
      if (!item) return 0;
      if (quarterMetric === 'revenue') return item.revenueMiliar;
      if (quarterMetric === 'price') return item.avgPriceJuta;
      return item.total;
    };
    const q1 = getVal(0);
    const q4 = getVal(3);
    if (q1 <= 0) return 0;
    return ((q4 - q1) / q1) * 100;
  }, [quarterlyStats, quarterMetric]);

  // SVG Coordinate geometry for Quarterly Combo Chart
  const chartW = 420;
  const chartH = 180;
  const padLeft = 20;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 26;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;
  const colSlotW = plotW / 4;
  const barW = 38;

  const curvePoints = quarterlyStats.map((q, idx) => {
    const cx = padLeft + colSlotW * idx + colSlotW / 2;
    const cy = padTop + plotH * (1 - q.ratio);
    return { x: cx, y: cy, ...q };
  });

  const linePath = buildSmoothCurvePath(curvePoints);
  const areaPath =
    curvePoints.length > 0
      ? `${linePath} L ${curvePoints[curvePoints.length - 1].x} ${padTop + plotH} L ${curvePoints[0].x} ${padTop + plotH} Z`
      : '';

  // 3. Island Corridor + Per-Province Polar Rose Data
  const { islandPolarItems, selectedProvinceIsland } = useMemo(() => {
    const provinceMetaMap = new Map(INDONESIA_PROVINCES.map((p) => [p.id, p]));
    const cityCountByProvince = new Map<string, number>();
    for (const c of INDONESIA_CITIES) {
      cityCountByProvince.set(c.provinceId, (cityCountByProvince.get(c.provinceId) ?? 0) + 1);
    }

    const islandMap = new Map<
      string,
      {
        name: string;
        units: number;
        revenueMiliar: number;
        yoyWeighted: number;
        provinces: Map<
          string,
          {
            provinceId: string;
            provinceName: string;
            units: number;
            revenueMiliar: number;
            yoyWeighted: number;
          }
        >;
      }
    >();

    for (const r of regionalBreakdownRecords) {
      const provMeta = provinceMetaMap.get(r.provinceId);
      const islandName = provMeta?.islandGroup || 'Lainnya';

      let islandEntry = islandMap.get(islandName);
      if (!islandEntry) {
        islandEntry = {
          name: islandName,
          units: 0,
          revenueMiliar: 0,
          yoyWeighted: 0,
          provinces: new Map(),
        };
        islandMap.set(islandName, islandEntry);
      }

      islandEntry.units += r.units;
      islandEntry.revenueMiliar += r.revenueMiliar;
      islandEntry.yoyWeighted += r.yoyGrowth * r.units;

      let provEntry = islandEntry.provinces.get(r.provinceId);
      if (!provEntry) {
        provEntry = {
          provinceId: r.provinceId,
          provinceName: r.provinceName,
          units: 0,
          revenueMiliar: 0,
          yoyWeighted: 0,
        };
        islandEntry.provinces.set(r.provinceId, provEntry);
      }
      provEntry.units += r.units;
      provEntry.revenueMiliar += r.revenueMiliar;
      provEntry.yoyWeighted += r.yoyGrowth * r.units;
    }

    const sortedIslands = Array.from(islandMap.values()).sort((a, b) => b.units - a.units);

    const items: IslandPolarItem[] = sortedIslands.map((island, idx) => {
      const sortedProvs: ProvincePolarItem[] = Array.from(island.provinces.values())
        .sort((a, b) => b.units - a.units)
        .map((p, pIdx) => ({
          provinceId: p.provinceId,
          provinceName: p.provinceName,
          units: p.units,
          revenueMiliar: p.revenueMiliar,
          avgPriceJuta: p.units > 0 ? (p.revenueMiliar * 1000) / p.units : 0,
          yoy: p.units > 0 ? p.yoyWeighted / p.units : 0,
          cityCount: cityCountByProvince.get(p.provinceId) ?? 1,
          color: PROVINCE_POLAR_PALETTE[pIdx % PROVINCE_POLAR_PALETTE.length],
        }));

      const topProv = sortedProvs[0];
      return {
        name: island.name,
        units: island.units,
        revenueMiliar: island.revenueMiliar,
        avgPriceJuta: island.units > 0 ? (island.revenueMiliar * 1000) / island.units : 0,
        yoy: island.units > 0 ? island.yoyWeighted / island.units : 0,
        topProvinceId: topProv?.provinceId ?? '',
        topProvinceName: topProv?.provinceName ?? '-',
        color: ISLAND_POLAR_PALETTE[idx % ISLAND_POLAR_PALETTE.length],
        provinces: sortedProvs,
      };
    });

    const provIsland = selectedProvinceId
      ? provinceMetaMap.get(selectedProvinceId)?.islandGroup ?? null
      : null;

    return {
      islandPolarItems: items,
      selectedProvinceIsland: provIsland,
    };
  }, [regionalBreakdownRecords, selectedProvinceId]);

  useEffect(() => {
    if (selectedProvinceIsland) {
      setFocusedIsland(selectedProvinceIsland);
    }
  }, [selectedProvinceIsland]);

  const activeIslandDetails = useMemo(
    () => (focusedIsland ? islandPolarItems.find((i) => i.name === focusedIsland) ?? null : null),
    [islandPolarItems, focusedIsland]
  );

  const cardMotionProps = (delay: number) => ({
    initial: { opacity: 0, y: 12 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.36, delay, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <div className="space-y-6">
      {/* 2x2 Diverse Visual Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Card 1: Exploded Interactive Pie Chart (Indikator Harga OTR) */}
        <motion.div
          {...cardMotionProps(0)}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Distribusi Segmen Harga OTR
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Diagram pie interaktif rentang harga · klik irisan untuk memfilter segmen
              </p>
            </div>
            {selectedPriceTier !== 'ALL' && (
              <button
                type="button"
                onClick={() => onSelectPriceTier('ALL')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Semua harga
              </button>
            )}
          </div>

          <div className="my-auto">
            <InteractivePieChart
              items={pricePieItems}
              selectedId={selectedPriceTier === 'ALL' ? null : selectedPriceTier}
              onSelect={(id) => {
                const tier = id as PriceTier;
                onSelectPriceTier(selectedPriceTier === tier ? 'ALL' : tier);
              }}
              variant="pie"
              size={174}
              centerLabel="Segmen Harga"
              layout="side"
            />
          </div>
        </motion.div>

        {/* Card 2: Category-Segmented Horizontal Brand Bar Chart */}
        <motion.div
          {...cardMotionProps(0.06)}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Peringkat &amp; Komposisi Merek
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Batang bertumpuk MPV · SUV · Sedan · klik merek untuk memfilter
              </p>
            </div>
            {selectedBrand !== 'ALL' && (
              <button
                type="button"
                onClick={() => onSelectBrand('ALL')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Semua merek
              </button>
            )}
          </div>

          <div className="my-auto">
            <BrandStackedBarChart
              records={brandBreakdownRecords}
              selectedBrand={selectedBrand}
              onSelectBrand={onSelectBrand}
            />
          </div>
        </motion.div>

        {/* Card 3: Multi-Metric Animated Quarterly Combo Area + Column Chart */}
        <motion.div
          {...cardMotionProps(0.12)}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tren Penjualan Kuartalan &amp; Harga OTR
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Klik kuartal untuk fokus periode 2026
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Metric Switcher with Spring LayoutId */}
              <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700">
                {(
                  [
                    { id: 'units', label: 'Unit' },
                    { id: 'revenue', label: 'Nilai Rp' },
                    { id: 'price', label: 'Ø OTR' },
                  ] as const
                ).map((m) => {
                  const isActive = quarterMetric === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setQuarterMetric(m.id)}
                      className={`relative px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'text-slate-900 dark:text-slate-100'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="quarter-metric-bg"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeQuarter === 'ALL' ? (
                <span
                  className={`inline-flex items-center gap-0.5 font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                    q1ToQ4Growth >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {q1ToQ4Growth >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {q1ToQ4Growth >= 0 ? '+' : ''}
                  {q1ToQ4Growth.toFixed(1)}%
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectQuarter('ALL')}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Live Focused Quarter Telemetry Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 text-xs mb-2">
            <div className="font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
              {focusedQuarterObj.quarter} 2026
              <span className="ml-1.5 font-normal text-slate-500 dark:text-slate-400">
                {hoveredQuarter
                  ? 'Sorotan'
                  : activeQuarter !== 'ALL'
                    ? 'Terpilih'
                    : 'Puncak'}
              </span>
            </div>
            <div className="flex items-baseline gap-3 font-mono tabular-nums whitespace-nowrap">
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {formatUnits(focusedQuarterObj.total)} unit
              </span>
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Ø {formatPriceJuta(focusedQuarterObj.avgPriceJuta)}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {formatRevenueTriliun(focusedQuarterObj.revenueMiliar)}
              </span>
            </div>
          </div>

          {/* SVG Area Curve + Animated Stacked Category Columns */}
          <div className="w-full">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-44 overflow-visible select-none"
              role="img"
              aria-label="Grafik tren penjualan kuartalan Q1 hingga Q4"
            >
              <defs>
                <linearGradient id="quarterAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75, 1].map((tick) => {
                const y = padTop + plotH * (1 - tick);
                return (
                  <line
                    key={tick}
                    x1={padLeft}
                    y1={y}
                    x2={chartW - padRight}
                    y2={y}
                    className="stroke-slate-200/80 dark:stroke-slate-800"
                    strokeDasharray="3 3"
                    strokeWidth={1}
                  />
                );
              })}

              <line
                x1={padLeft}
                y1={padTop + plotH}
                x2={chartW - padRight}
                y2={padTop + plotH}
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth={1}
              />

              {areaPath && <path d={areaPath} fill="url(#quarterAreaGrad)" />}

              {curvePoints.map((pt, idx) => {
                const isSelected = activeQuarter === pt.quarter;
                const isHovered = hoveredQuarter === pt.quarter;
                const isDimmed =
                  (activeQuarter !== 'ALL' && !isSelected) ||
                  (hoveredQuarter !== null && !isHovered && !isSelected);

                const colHeight = Math.max(plotH * pt.ratio, 4);
                const colTop = padTop + plotH - colHeight;
                const total = pt.total || 1;
                const sedanH = (pt.Sedan / total) * colHeight;
                const suvH = (pt.SUV / total) * colHeight;
                const mpvH = Math.max(colHeight - sedanH - suvH, 0);

                const topValueLabel =
                  quarterMetric === 'revenue'
                    ? formatRevenueTriliun(pt.revenueMiliar)
                    : quarterMetric === 'price'
                      ? formatPriceJuta(pt.avgPriceJuta)
                      : formatUnits(pt.total);

                return (
                  <g
                    key={pt.quarter}
                    onMouseEnter={() => setHoveredQuarter(pt.quarter)}
                    onMouseLeave={() =>
                      setHoveredQuarter((prev) => (prev === pt.quarter ? null : prev))
                    }
                    onClick={() =>
                      onSelectQuarter(activeQuarter === pt.quarter ? 'ALL' : pt.quarter)
                    }
                    className="cursor-pointer"
                    style={{ opacity: isDimmed ? 0.38 : 1, transition: 'opacity 180ms ease' }}
                  >
                    <rect
                      x={pt.x - colSlotW / 2}
                      y={padTop - 8}
                      width={colSlotW}
                      height={plotH + padBottom + 8}
                      fill="transparent"
                    />

                    {(isHovered || isSelected) && (
                      <rect
                        x={pt.x - barW / 2 - 6}
                        y={padTop - 2}
                        width={barW + 12}
                        height={plotH + 4}
                        rx={6}
                        className="fill-blue-50/70 dark:fill-blue-950/40"
                      />
                    )}

                    {/* Animated Stacked Bars Growing from Baseline */}
                    <motion.g
                      initial={{ scaleY: 0.15, opacity: 0.6 }}
                      animate={{ scaleY: 1, opacity: 1 }}
                      transition={{
                        duration: 0.45,
                        delay: idx * 0.06,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{ transformOrigin: `${pt.x}px ${padTop + plotH}px` }}
                    >
                      <rect
                        x={pt.x - barW / 2}
                        y={colTop}
                        width={barW}
                        height={sedanH}
                        fill={CATEGORY_COLORS.Sedan}
                        rx={1.5}
                      />
                      <rect
                        x={pt.x - barW / 2}
                        y={colTop + sedanH}
                        width={barW}
                        height={suvH}
                        fill={CATEGORY_COLORS.SUV}
                      />
                      <rect
                        x={pt.x - barW / 2}
                        y={colTop + sedanH + suvH}
                        width={barW}
                        height={mpvH}
                        fill={CATEGORY_COLORS.MPV}
                      />
                    </motion.g>

                    <text
                      x={pt.x}
                      y={Math.max(colTop - 9, 11)}
                      textAnchor="middle"
                      className={`font-mono ${
                        isSelected || isHovered
                          ? 'fill-blue-700 dark:fill-blue-300 font-bold'
                          : 'fill-slate-700 dark:fill-slate-300 font-semibold'
                      }`}
                      fontSize={9.5}
                    >
                      {topValueLabel}
                    </text>

                    <text
                      x={pt.x}
                      y={padTop + plotH + 17}
                      textAnchor="middle"
                      className={
                        isSelected
                          ? 'fill-blue-700 dark:fill-blue-400 font-bold'
                          : 'fill-slate-600 dark:fill-slate-400 font-semibold'
                      }
                      fontSize={11}
                    >
                      {pt.quarter}
                    </text>
                  </g>
                );
              })}

              {linePath && (
                <motion.path
                  key={`line-${quarterMetric}`}
                  d={linePath}
                  fill="none"
                  className="stroke-blue-600 dark:stroke-blue-400 pointer-events-none"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  initial={{ pathLength: 0.25, opacity: 0.5 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                />
              )}

              {curvePoints.map((pt) => {
                const isFocused = hoveredQuarter === pt.quarter || activeQuarter === pt.quarter;
                return (
                  <g key={`node-${pt.quarter}`} className="pointer-events-none">
                    {isFocused && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={8}
                        className="fill-blue-600/20 dark:fill-blue-400/25"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isFocused ? 5 : 3.6}
                      className="fill-white dark:fill-slate-900 stroke-blue-600 dark:stroke-blue-400"
                      strokeWidth={2.2}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-3">
              {(['MPV', 'SUV', 'Sedan'] as CarCategory[]).map((cat) => (
                <span key={cat} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-xs"
                    style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                  />
                  <span>{cat}</span>
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full" />
              <span>
                {quarterMetric === 'revenue'
                  ? 'Kurva Nilai Rp'
                  : quarterMetric === 'price'
                    ? 'Kurva Ø OTR'
                    : 'Kurva Total Unit'}
              </span>
            </span>
          </div>
        </motion.div>

        {/* Card 4: Nightingale Rose Polar Chart with Per-Province Drilldown */}
        <motion.div
          {...cardMotionProps(0.18)}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activeIslandDetails
                  ? `Detail Provinsi — ${activeIslandDetails.name}`
                  : 'Radar Polar Gugus Kepulauan'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeIslandDetails
                  ? `${activeIslandDetails.provinces.length} provinsi · klik provinsi untuk fokus peta & filter`
                  : 'Klik koridor pulau (mis. Sumatera) untuk melihat rincian per provinsi'}
              </p>
            </div>

            <select
              aria-label="Pilih koridor kepulauan untuk rincian per provinsi"
              value={focusedIsland ?? ''}
              onChange={(e) => setFocusedIsland(e.target.value || null)}
              className="text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 cursor-pointer shrink-0"
            >
              <option value="">Semua Koridor ({islandPolarItems.length})</option>
              {islandPolarItems.map((island) => (
                <option key={island.name} value={island.name}>
                  {island.name} ({island.provinces.length} Prov)
                </option>
              ))}
            </select>
          </div>

          <div className="my-auto">
            <IslandPolarChart
              items={islandPolarItems}
              focusedIsland={focusedIsland}
              selectedProvinceId={selectedProvinceId}
              onFocusIsland={setFocusedIsland}
              onSelectProvince={onSelectProvince}
            />
          </div>
        </motion.div>
      </div>

      {/* Full-Width 5th Visualization: Interactive Model Price vs Volume Bubble Matrix */}
      <motion.div {...cardMotionProps(0.2)}>
        <ModelScatterBubbleChart
          records={records}
          selectedModelId={selectedModelId}
          onSelectModel={onSelectModel}
        />
      </motion.div>
    </div>
  );
};
