import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { CATEGORY_COLORS, PRICE_TIERS, formatPriceJuta } from '../data/automotiveCatalog';
import { INDONESIA_PROVINCES } from '../data/indonesiaRegions';
import { formatRevenueTriliun, formatUnits } from '../data/salesDataGenerator';
import { CarCategory, PriceTier, PriceTierFilter, QuarterFilter, SalesRecord } from '../types/sales';
import { InteractivePieChart, PieSliceItem } from './InteractivePieChart';

interface VisualInsightsSectionProps {
  records: SalesRecord[];
  brandBreakdownRecords: SalesRecord[];
  priceBreakdownRecords: SalesRecord[];
  activeQuarter: QuarterFilter;
  selectedBrand: string | 'ALL';
  selectedPriceTier: PriceTierFilter;
  selectedProvinceId: string | null;
  onSelectQuarter: (q: QuarterFilter) => void;
  onSelectBrand: (brand: string | 'ALL') => void;
  onSelectPriceTier: (tier: PriceTierFilter) => void;
  onSelectProvince: (provinceId: string) => void;
}

const QUARTERS: Array<'Q1' | 'Q2' | 'Q3' | 'Q4'> = ['Q1', 'Q2', 'Q3', 'Q4'];

const BRAND_PIE_PALETTE = [
  '#1D4ED8',
  '#0284C7',
  '#059669',
  '#D97706',
  '#EA580C',
  '#64748B',
];

const ISLAND_PIE_PALETTE = [
  '#1E40AF',
  '#0D9488',
  '#D97706',
  '#0284C7',
  '#E11D48',
  '#4F46E5',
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
  activeQuarter,
  selectedBrand,
  selectedPriceTier,
  selectedProvinceId,
  onSelectQuarter,
  onSelectBrand,
  onSelectPriceTier,
  onSelectProvince,
}) => {
  const [hoveredQuarter, setHoveredQuarter] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4' | null>(null);

  // 1. Brand Market Share Pie Data
  const brandPieItems: PieSliceItem[] = useMemo(() => {
    const map = new Map<string, { units: number; revenueMiliar: number; yoyWeighted: number }>();
    for (const r of brandBreakdownRecords) {
      const cur = map.get(r.brand) ?? { units: 0, revenueMiliar: 0, yoyWeighted: 0 };
      cur.units += r.units;
      cur.revenueMiliar += r.revenueMiliar;
      cur.yoyWeighted += r.yoyGrowth * r.units;
      map.set(r.brand, cur);
    }

    const sorted = Array.from(map.entries())
      .map(([brand, stats]) => ({
        brand,
        units: stats.units,
        avgPriceJuta: stats.units > 0 ? (stats.revenueMiliar * 1000) / stats.units : 0,
        yoy: stats.units > 0 ? stats.yoyWeighted / stats.units : 0,
      }))
      .sort((a, b) => b.units - a.units);

    const topBrands = sorted.slice(0, 5);
    const otherBrands = sorted.slice(5);

    const items: PieSliceItem[] = topBrands.map((b, idx) => ({
      id: b.brand,
      label: b.brand,
      value: b.units,
      color: BRAND_PIE_PALETTE[idx % BRAND_PIE_PALETTE.length],
      sublabel: `Ø ${formatPriceJuta(b.avgPriceJuta)} · ${b.yoy >= 0 ? '+' : ''}${b.yoy.toFixed(1)}% YoY`,
    }));

    if (otherBrands.length > 0) {
      const otherUnits = otherBrands.reduce((s, b) => s + b.units, 0);
      if (otherUnits > 0) {
        items.push({
          id: '__OTHER_BRANDS__',
          label: 'Lainnya',
          value: otherUnits,
          color: BRAND_PIE_PALETTE[5],
          sublabel: `${otherBrands.length} merek lain`,
        });
      }
    }

    return items;
  }, [brandBreakdownRecords]);

  // 2. Price Tier (Indikator Harga OTR) Pie Data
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

  // 3. Quarterly Combo Area + Column Data (including Average OTR Price per Quarter)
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

    const maxTotal = Math.max(
      ...QUARTERS.map((q) => map[q].MPV + map[q].SUV + map[q].Sedan),
      1
    );

    return QUARTERS.map((q) => {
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
        ratio: total / maxTotal,
      };
    });
  }, [records]);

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
    const q1 = quarterlyStats[0]?.total ?? 0;
    const q4 = quarterlyStats[3]?.total ?? 0;
    if (q1 <= 0) return 0;
    return ((q4 - q1) / q1) * 100;
  }, [quarterlyStats]);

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

  // 4. Island Corridor Breakdown Pie Data (with regional average price)
  const { islandPieItems, islandTopProvinceMap, activeIslandName } = useMemo(() => {
    const provinceMetaMap = new Map(INDONESIA_PROVINCES.map((p) => [p.id, p]));
    const totals = new Map<
      string,
      {
        name: string;
        units: number;
        revenueMiliar: number;
        topProvinceId: string;
        topProvinceName: string;
        topProvinceUnits: number;
      }
    >();

    const provUnits = new Map<string, number>();
    for (const r of records) {
      provUnits.set(r.provinceId, (provUnits.get(r.provinceId) ?? 0) + r.units);
    }

    for (const r of records) {
      const prov = provinceMetaMap.get(r.provinceId);
      const island = prov?.islandGroup || 'Lainnya';
      const existing = totals.get(island) ?? {
        name: island,
        units: 0,
        revenueMiliar: 0,
        topProvinceId: r.provinceId,
        topProvinceName: r.provinceName,
        topProvinceUnits: -1,
      };
      existing.units += r.units;
      existing.revenueMiliar += r.revenueMiliar;
      const pUnits = provUnits.get(r.provinceId) ?? 0;
      if (pUnits > existing.topProvinceUnits) {
        existing.topProvinceUnits = pUnits;
        existing.topProvinceId = r.provinceId;
        existing.topProvinceName = r.provinceName;
      }
      totals.set(island, existing);
    }

    const sorted = Array.from(totals.values()).sort((a, b) => b.units - a.units);
    const topProvMap = new Map<string, string>();
    const items: PieSliceItem[] = sorted.map((item, idx) => {
      topProvMap.set(item.name, item.topProvinceId);
      const avgPrice = item.units > 0 ? (item.revenueMiliar * 1000) / item.units : 0;
      return {
        id: item.name,
        label: item.name,
        value: item.units,
        color: ISLAND_PIE_PALETTE[idx % ISLAND_PIE_PALETTE.length],
        sublabel: `${item.topProvinceName} · Ø ${formatPriceJuta(avgPrice)}`,
      };
    });

    const selectedIsland = selectedProvinceId
      ? provinceMetaMap.get(selectedProvinceId)?.islandGroup ?? null
      : null;

    return {
      islandPieItems: items,
      islandTopProvinceMap: topProvMap,
      activeIslandName: selectedIsland,
    };
  }, [records, selectedProvinceId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      {/* Card 1: Price Segment Indicator Pie Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Distribusi Segmen Harga OTR
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Klik irisan rentang harga untuk menganalisis daya beli &amp; proyeksi segmen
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
            size={172}
            centerLabel="Segmen Harga"
            layout="side"
          />
        </div>
      </div>

      {/* Card 2: Brand Share Interactive Pie Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Pangsa Pasar Merek
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Klik irisan pie untuk memfilter merek · lengkap dengan rata-rata harga OTR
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
          <InteractivePieChart
            items={brandPieItems}
            selectedId={selectedBrand === 'ALL' ? null : selectedBrand}
            onSelect={(id) => {
              if (id === '__OTHER_BRANDS__') {
                onSelectBrand('ALL');
              } else {
                onSelectBrand(selectedBrand === id ? 'ALL' : id);
              }
            }}
            variant="pie"
            size={172}
            centerLabel="Pangsa Merek"
            layout="side"
          />
        </div>
      </div>

      {/* Card 3: Interactive Quarterly Combo Area + Column Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tren Penjualan Kuartalan &amp; Harga OTR
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Klik kuartal untuk fokus periode 2026
            </p>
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
              {q1ToQ4Growth.toFixed(1)}% Q1–Q4
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onSelectQuarter('ALL')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Semua kuartal
            </button>
          )}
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

        {/* SVG Area Curve + Stacked Category Columns */}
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

            {/* Horizontal subtle grid lines */}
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

            {/* Baseline */}
            <line
              x1={padLeft}
              y1={padTop + plotH}
              x2={chartW - padRight}
              y2={padTop + plotH}
              className="stroke-slate-300 dark:stroke-slate-700"
              strokeWidth={1}
            />

            {/* Smooth Gradient Area Under Trend */}
            {areaPath && <path d={areaPath} fill="url(#quarterAreaGrad)" />}

            {/* Stacked Category Columns */}
            {curvePoints.map((pt) => {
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
                  {/* Wide invisible hit column */}
                  <rect
                    x={pt.x - colSlotW / 2}
                    y={padTop - 8}
                    width={colSlotW}
                    height={plotH + padBottom + 8}
                    fill="transparent"
                  />

                  {/* Highlight backdrop on hover/active */}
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

                  {/* Stacked Bars (Sedan top, SUV middle, MPV bottom) */}
                  <g>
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
                  </g>

                  {/* Unit count above node */}
                  <text
                    x={pt.x}
                    y={Math.max(colTop - 9, 11)}
                    textAnchor="middle"
                    className={`font-mono ${
                      isSelected || isHovered
                        ? 'fill-blue-700 dark:fill-blue-300 font-bold'
                        : 'fill-slate-700 dark:fill-slate-300 font-semibold'
                    }`}
                    fontSize={10}
                  >
                    {formatUnits(pt.total)}
                  </text>

                  {/* X-axis label */}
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

            {/* Smooth Trend Line Overlay */}
            {linePath && (
              <motion.path
                d={linePath}
                fill="none"
                className="stroke-blue-600 dark:stroke-blue-400 pointer-events-none"
                strokeWidth={2.2}
                strokeLinecap="round"
                initial={{ pathLength: 0.4, opacity: 0.6 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              />
            )}

            {/* Glowing Trend Nodes */}
            {curvePoints.map((pt) => {
              const isFocused = hoveredQuarter === pt.quarter || activeQuarter === pt.quarter;
              return (
                <circle
                  key={`node-${pt.quarter}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={isFocused ? 5 : 3.6}
                  className="fill-white dark:fill-slate-900 stroke-blue-600 dark:stroke-blue-400 pointer-events-none"
                  strokeWidth={2.2}
                />
              );
            })}
          </svg>
        </div>

        {/* Category Legend */}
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
            <span>Kurva Total</span>
          </span>
        </div>
      </div>

      {/* Card 4: Island Group Distribution Pie Chart */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between transition-colors">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Kontribusi Gugus Kepulauan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Klik gugus pulau untuk melompat ke pasar utamanya · disertai rata-rata harga OTR
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            6 Koridor
          </span>
        </div>

        <div className="my-auto">
          <InteractivePieChart
            items={islandPieItems}
            selectedId={activeIslandName}
            onSelect={(islandName) => {
              const provId = islandTopProvinceMap.get(islandName);
              if (provId) onSelectProvince(provId);
            }}
            variant="pie"
            size={172}
            centerLabel="Kepulauan"
            layout="side"
          />
        </div>
      </div>
    </div>
  );
};
