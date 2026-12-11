import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { CATEGORY_COLORS, formatPriceJuta } from '../data/automotiveCatalog';
import { formatUnits } from '../data/salesDataGenerator';
import { CarCategory, SalesRecord } from '../types/sales';

interface BrandStackedBarChartProps {
  records: SalesRecord[];
  selectedBrand: string | 'ALL';
  onSelectBrand: (brand: string | 'ALL') => void;
}

interface BrandBarEntry {
  brand: string;
  units: number;
  revenueMiliar: number;
  avgPriceJuta: number;
  yoy: number;
  share: number;
  MPV: number;
  SUV: number;
  Sedan: number;
}

export const BrandStackedBarChart: React.FC<BrandStackedBarChartProps> = ({
  records,
  selectedBrand,
  onSelectBrand,
}) => {
  const [hoveredBrand, setHoveredBrand] = useState<string | null>(null);

  const { brandRows, maxUnits } = useMemo(() => {
    const map = new Map<
      string,
      {
        brand: string;
        units: number;
        revenueMiliar: number;
        yoyWeighted: number;
        MPV: number;
        SUV: number;
        Sedan: number;
      }
    >();

    let grandTotal = 0;
    for (const r of records) {
      grandTotal += r.units;
      const cur = map.get(r.brand) ?? {
        brand: r.brand,
        units: 0,
        revenueMiliar: 0,
        yoyWeighted: 0,
        MPV: 0,
        SUV: 0,
        Sedan: 0,
      };
      cur.units += r.units;
      cur.revenueMiliar += r.revenueMiliar;
      cur.yoyWeighted += r.yoyGrowth * r.units;
      cur[r.category] += r.units;
      map.set(r.brand, cur);
    }

    const totalDenom = grandTotal || 1;
    const sorted = Array.from(map.values())
      .map((item): BrandBarEntry => ({
        brand: item.brand,
        units: item.units,
        revenueMiliar: item.revenueMiliar,
        avgPriceJuta: item.units > 0 ? (item.revenueMiliar * 1000) / item.units : 0,
        yoy: item.units > 0 ? item.yoyWeighted / item.units : 0,
        share: (item.units / totalDenom) * 100,
        MPV: item.MPV,
        SUV: item.SUV,
        Sedan: item.Sedan,
      }))
      .sort((a, b) => b.units - a.units);

    const top = sorted.slice(0, 6);
    const rest = sorted.slice(6);

    if (rest.length > 0) {
      const restUnits = rest.reduce((s, b) => s + b.units, 0);
      const restRev = rest.reduce((s, b) => s + b.revenueMiliar, 0);
      const restYoy = restUnits > 0 ? rest.reduce((s, b) => s + b.yoy * b.units, 0) / restUnits : 0;
      if (restUnits > 0) {
        top.push({
          brand: `Lainnya (${rest.length})`,
          units: restUnits,
          revenueMiliar: restRev,
          avgPriceJuta: (restRev * 1000) / restUnits,
          yoy: restYoy,
          share: (restUnits / totalDenom) * 100,
          MPV: rest.reduce((s, b) => s + b.MPV, 0),
          SUV: rest.reduce((s, b) => s + b.SUV, 0),
          Sedan: rest.reduce((s, b) => s + b.Sedan, 0),
        });
      }
    }

    return {
      brandRows: top,
      maxUnits: top[0]?.units || 1,
    };
  }, [records]);

  const focusedRow = useMemo(() => {
    if (hoveredBrand) return brandRows.find((b) => b.brand === hoveredBrand) ?? brandRows[0];
    if (selectedBrand !== 'ALL') {
      return brandRows.find((b) => b.brand === selectedBrand) ?? brandRows[0];
    }
    return brandRows[0];
  }, [brandRows, hoveredBrand, selectedBrand]);

  if (brandRows.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
        Belum ada data merek pada filter aktif.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Live Hover / Active Brand Breakdown Strip */}
      {focusedRow && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {focusedRow.brand}
            </span>
            <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
              Ø {formatPriceJuta(focusedRow.avgPriceJuta)}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
            <span>MPV {formatUnits(focusedRow.MPV)}</span>
            <span>SUV {formatUnits(focusedRow.SUV)}</span>
            <span>Sedan {formatUnits(focusedRow.Sedan)}</span>
          </div>
        </div>
      )}

      {/* Animated Category-Segmented Horizontal Bars */}
      <div className="space-y-2">
        {brandRows.map((row, idx) => {
          const isOther = row.brand.startsWith('Lainnya');
          const isSelected = selectedBrand === row.brand;
          const isHovered = hoveredBrand === row.brand;
          const isDimmed =
            (hoveredBrand !== null && !isHovered) ||
            (hoveredBrand === null && selectedBrand !== 'ALL' && !isSelected);

          const totalBarPct = Math.max((row.units / maxUnits) * 100, 3);
          const denom = row.units || 1;
          const mpvPct = (row.MPV / denom) * 100;
          const suvPct = (row.SUV / denom) * 100;
          const sedanPct = Math.max(100 - mpvPct - suvPct, 0);

          return (
            <motion.button
              key={row.brand}
              type="button"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: isDimmed ? 0.45 : 1, x: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.035 }}
              onMouseEnter={() => setHoveredBrand(row.brand)}
              onMouseLeave={() => setHoveredBrand((prev) => (prev === row.brand ? null : prev))}
              onClick={() => {
                if (isOther) {
                  onSelectBrand('ALL');
                } else {
                  onSelectBrand(isSelected ? 'ALL' : row.brand);
                }
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-blue-50/90 dark:bg-blue-950/60 ring-1 ring-blue-500/40 dark:ring-blue-400/40'
                  : isHovered
                    ? 'bg-slate-100/80 dark:bg-slate-800/70'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 w-4 tabular-nums">
                    {idx + 1}.
                  </span>
                  <span
                    className={`font-semibold truncate ${
                      isSelected
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {row.brand}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                  <span
                    className={`inline-flex items-center text-[11px] ${
                      row.yoy >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {row.yoy >= 0 ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : (
                      <ArrowDownRight className="w-3 h-3" />
                    )}
                    {row.yoy >= 0 ? '+' : ''}
                    {row.yoy.toFixed(1)}%
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 w-14 text-right">
                    {formatUnits(row.units)}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 w-10 text-right">
                    {row.share.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="pl-6">
                <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${totalBarPct}%` }}
                    transition={{ duration: 0.48, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-full overflow-hidden flex gap-px"
                  >
                    {row.MPV > 0 && (
                      <div
                        style={{ width: `${mpvPct}%`, backgroundColor: CATEGORY_COLORS.MPV }}
                        className="h-full"
                      />
                    )}
                    {row.SUV > 0 && (
                      <div
                        style={{ width: `${suvPct}%`, backgroundColor: CATEGORY_COLORS.SUV }}
                        className="h-full"
                      />
                    )}
                    {row.Sedan > 0 && (
                      <div
                        style={{ width: `${sedanPct}%`, backgroundColor: CATEGORY_COLORS.Sedan }}
                        className="h-full"
                      />
                    )}
                  </motion.div>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Category Composition Legend */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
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
        <span>Komposisi segmen per merek</span>
      </div>
    </div>
  );
};
