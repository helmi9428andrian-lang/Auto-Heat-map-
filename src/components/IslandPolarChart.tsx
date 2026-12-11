import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, ChevronRight } from 'lucide-react';
import { formatPriceJuta } from '../data/automotiveCatalog';
import { formatUnits } from '../data/salesDataGenerator';

export interface ProvincePolarItem {
  provinceId: string;
  provinceName: string;
  units: number;
  revenueMiliar: number;
  avgPriceJuta: number;
  yoy: number;
  cityCount: number;
  color: string;
}

export interface IslandPolarItem {
  name: string;
  units: number;
  revenueMiliar: number;
  avgPriceJuta: number;
  yoy: number;
  topProvinceId: string;
  topProvinceName: string;
  color: string;
  provinces: ProvincePolarItem[];
}

interface IslandPolarChartProps {
  items: IslandPolarItem[];
  focusedIsland: string | null;
  selectedProvinceId: string | null;
  onFocusIsland: (islandName: string | null) => void;
  onSelectProvince: (provinceId: string | null) => void;
}

interface PolarPetalNode {
  id: string;
  label: string;
  shortLabel: string;
  units: number;
  avgPriceJuta: number;
  yoy: number;
  share: number;
  color: string;
  sublabel: string;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  outerR: number;
  path: string;
}

function polarPt(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function buildPetalPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
): string {
  const p1 = polarPt(cx, cy, outerR, startAngle);
  const p2 = polarPt(cx, cy, outerR, endAngle);
  const i1 = polarPt(cx, cy, innerR, endAngle);
  const i2 = polarPt(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${i2.x} ${i2.y}`,
    'Z',
  ].join(' ');
}

function abbreviateRegionName(name: string): string {
  return name
    .replace(/^Sumatera /, 'Sum. ')
    .replace(/^Kalimantan /, 'Kal. ')
    .replace(/^Sulawesi /, 'Sul. ')
    .replace(/^Kepulauan /, 'Kep. ')
    .replace(/^Nusa Tenggara /, 'NT ')
    .replace(/^DI /, '')
    .replace(/^DKI /, '')
    .slice(0, 11);
}

export const IslandPolarChart: React.FC<IslandPolarChartProps> = ({
  items,
  focusedIsland,
  selectedProvinceId,
  onFocusIsland,
  onSelectProvince,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeIslandObj = useMemo(() => {
    if (!focusedIsland) return null;
    return items.find((item) => item.name === focusedIsland) ?? null;
  }, [items, focusedIsland]);

  const isProvinceLevel = activeIslandObj !== null;

  const cx = 110;
  const cy = 110;
  const minR = 25;
  const maxR = 92;

  const { petals, totalUnits } = useMemo(() => {
    if (activeIslandObj) {
      const provs = activeIslandObj.provinces;
      const total = provs.reduce((s, p) => s + p.units, 0);
      const maxU = Math.max(...provs.map((p) => p.units), 1);
      const sliceSpan = provs.length > 0 ? (Math.PI * 2) / provs.length : Math.PI * 2;
      const gap = provs.length > 7 ? 0.035 : 0.05;

      const built: PolarPetalNode[] = provs.map((prov, idx) => {
        const startAngle = -Math.PI / 2 + idx * sliceSpan + gap / 2;
        const endAngle = startAngle + sliceSpan - gap;
        const midAngle = (startAngle + endAngle) / 2;
        const normalized = Math.sqrt(prov.units / maxU);
        const outerR = minR + normalized * (maxR - minR);
        const share = total > 0 ? (prov.units / total) * 100 : 0;

        return {
          id: prov.provinceId,
          label: prov.provinceName,
          shortLabel: abbreviateRegionName(prov.provinceName),
          units: prov.units,
          avgPriceJuta: prov.avgPriceJuta,
          yoy: prov.yoy,
          share,
          color: prov.color,
          sublabel: `${prov.cityCount} Kab/Kota · Ø ${formatPriceJuta(prov.avgPriceJuta)}`,
          startAngle,
          endAngle,
          midAngle,
          outerR,
          path: buildPetalPath(cx, cy, minR, outerR, startAngle, endAngle),
        };
      });

      return { petals: built, totalUnits: total };
    }

    const total = items.reduce((s, i) => s + i.units, 0);
    const maxU = Math.max(...items.map((i) => i.units), 1);
    const sliceSpan = items.length > 0 ? (Math.PI * 2) / items.length : Math.PI * 2;
    const gap = 0.05;

    const built: PolarPetalNode[] = items.map((island, idx) => {
      const startAngle = -Math.PI / 2 + idx * sliceSpan + gap / 2;
      const endAngle = startAngle + sliceSpan - gap;
      const midAngle = (startAngle + endAngle) / 2;
      const normalized = Math.sqrt(island.units / maxU);
      const outerR = minR + normalized * (maxR - minR);
      const share = total > 0 ? (island.units / total) * 100 : 0;
      const topTwo = island.provinces
        .slice(0, 2)
        .map((p) => abbreviateRegionName(p.provinceName))
        .join(', ');

      return {
        id: island.name,
        label: island.name,
        shortLabel: island.name.split(' ')[0].slice(0, 10),
        units: island.units,
        avgPriceJuta: island.avgPriceJuta,
        yoy: island.yoy,
        share,
        color: island.color,
        sublabel: `${island.provinces.length} Prov · ${topTwo}`,
        startAngle,
        endAngle,
        midAngle,
        outerR,
        path: buildPetalPath(cx, cy, minR, outerR, startAngle, endAngle),
      };
    });

    return { petals: built, totalUnits: total };
  }, [activeIslandObj, items]);

  const activeSelectionId = isProvinceLevel ? selectedProvinceId : null;

  const focusedPetal = useMemo(() => {
    if (hoveredId) return petals.find((p) => p.id === hoveredId) ?? null;
    if (activeSelectionId) return petals.find((p) => p.id === activeSelectionId) ?? null;
    return null;
  }, [petals, hoveredId, activeSelectionId]);

  if (petals.length === 0 || totalUnits <= 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
        Belum ada data wilayah untuk filter saat ini.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Drilldown Breadcrumb & Live Hover Telemetry */}
      {isProvinceLevel && activeIslandObj && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => {
              setHoveredId(null);
              onFocusIsland(null);
            }}
            className="inline-flex items-center gap-1 font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Semua Kepulauan</span>
          </button>

          <div className="flex items-center gap-2 font-mono tabular-nums text-[11px]">
            <span className="font-semibold text-slate-800 dark:text-slate-200 font-sans">
              {focusedPetal ? focusedPetal.label : activeIslandObj.name}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {formatUnits(focusedPetal ? focusedPetal.units : totalUnits)} unit
            </span>
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
              Ø {formatPriceJuta(focusedPetal ? focusedPetal.avgPriceJuta : activeIslandObj.avgPriceJuta)}
            </span>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center gap-5">
        {/* Interactive Nightingale Rose Polar SVG */}
        <div className="relative shrink-0 w-[196px] h-[196px]">
          <svg
            viewBox="0 0 220 220"
            className="w-full h-full overflow-visible select-none"
            role="img"
            aria-label={
              isProvinceLevel && activeIslandObj
                ? `Diagram polar provinsi di ${activeIslandObj.name}`
                : 'Diagram polar kontribusi gugus kepulauan'
            }
          >
            {/* Concentric Polar Reference Rings */}
            {[0.25, 0.5, 0.75, 1].map((step) => {
              const r = minR + step * (maxR - minR);
              return (
                <circle
                  key={step}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  className="stroke-slate-200/80 dark:stroke-slate-800"
                  strokeDasharray="2.5 3"
                  strokeWidth={1}
                />
              );
            })}

            {/* Radial Axis Spokes */}
            {petals.map((petal) => {
              const end = polarPt(cx, cy, maxR + 4, petal.midAngle);
              return (
                <line
                  key={`spoke-${petal.id}`}
                  x1={cx}
                  y1={cy}
                  x2={end.x}
                  y2={end.y}
                  className="stroke-slate-100 dark:stroke-slate-800/70"
                  strokeWidth={1}
                />
              );
            })}

            {/* Polar Rose Petals */}
            {petals.map((petal, idx) => {
              const isHovered = hoveredId === petal.id;
              const isSelected = activeSelectionId === petal.id;
              const isFocused = isHovered || isSelected;
              const isDimmed =
                (hoveredId !== null && !isHovered) ||
                (hoveredId === null && activeSelectionId !== null && !isSelected);

              const offset = isFocused ? 5 : 0;
              const dx = Math.cos(petal.midAngle) * offset;
              const dy = Math.sin(petal.midAngle) * offset;

              return (
                <motion.g
                  key={`${focusedIsland ?? 'all'}-${petal.id}`}
                  initial={{ scale: 0.45, opacity: 0 }}
                  animate={{
                    scale: isFocused ? 1.04 : 1,
                    x: dx,
                    y: dy,
                    opacity: isDimmed ? 0.4 : 0.94,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 290,
                    damping: 22,
                    delay: idx * 0.03,
                  }}
                  style={{ transformOrigin: `${cx}px ${cy}px` }}
                  onMouseEnter={() => setHoveredId(petal.id)}
                  onMouseLeave={() =>
                    setHoveredId((prev) => (prev === petal.id ? null : prev))
                  }
                  onClick={() => {
                    if (isProvinceLevel) {
                      onSelectProvince(selectedProvinceId === petal.id ? null : petal.id);
                    } else {
                      setHoveredId(null);
                      onFocusIsland(petal.id);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <path
                    d={petal.path}
                    fill={petal.color}
                    className="stroke-white dark:stroke-slate-900"
                    strokeWidth={1.6}
                    strokeLinejoin="round"
                  />
                </motion.g>
              );
            })}

            {/* Inner Core Readout */}
            <circle
              cx={cx}
              cy={cy}
              r={minR - 2}
              className="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700"
              strokeWidth={1}
            />
            <g className="pointer-events-none">
              <text
                x={cx}
                y={cy - 3}
                textAnchor="middle"
                className="fill-slate-900 dark:fill-slate-100 font-mono"
                fontSize={focusedPetal ? 10.5 : 10}
                fontWeight={700}
              >
                {focusedPetal ? `${focusedPetal.share.toFixed(1)}%` : `${petals.length}`}
              </text>
              <text
                x={cx}
                y={cy + 9}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500"
                fontSize={7.2}
                fontWeight={600}
              >
                {focusedPetal
                  ? focusedPetal.shortLabel
                  : isProvinceLevel
                    ? 'Provinsi'
                    : 'Koridor'}
              </text>
            </g>
          </svg>
        </div>

        {/* Synchronized Corridor or Per-Province List */}
        <div className="flex-1 w-full min-w-0 max-h-[240px] overflow-y-auto pr-0.5 space-y-1">
          {petals.map((petal, idx) => {
            const isHovered = hoveredId === petal.id;
            const isSelected = activeSelectionId === petal.id;
            const isDimmed =
              (hoveredId !== null && !isHovered) ||
              (hoveredId === null && activeSelectionId !== null && !isSelected);

            return (
              <button
                key={petal.id}
                type="button"
                onMouseEnter={() => setHoveredId(petal.id)}
                onMouseLeave={() =>
                  setHoveredId((prev) => (prev === petal.id ? null : prev))
                }
                onClick={() => {
                  if (isProvinceLevel) {
                    onSelectProvince(selectedProvinceId === petal.id ? null : petal.id);
                  } else {
                    setHoveredId(null);
                    onFocusIsland(petal.id);
                  }
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-blue-950/60 ring-1 ring-blue-500/40 dark:ring-blue-400/40'
                    : isHovered
                      ? 'bg-slate-100/90 dark:bg-slate-800/80'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: petal.color }}
                  />
                  <div className="min-w-0">
                    <div
                      className={`truncate font-semibold flex items-center gap-1 ${
                        isSelected
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {isProvinceLevel && (
                        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                          {idx + 1}.
                        </span>
                      )}
                      <span className="truncate">{petal.label}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                      {petal.sublabel}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 tabular-nums font-mono">
                  {isProvinceLevel && (
                    <span
                      className={`hidden xl:inline-flex items-center text-[10px] ${
                        petal.yoy >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {petal.yoy >= 0 ? (
                        <ArrowUpRight className="w-2.5 h-2.5" />
                      ) : (
                        <ArrowDownRight className="w-2.5 h-2.5" />
                      )}
                      {Math.abs(petal.yoy).toFixed(1)}%
                    </span>
                  )}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatUnits(petal.units)}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 w-10 text-right">
                    {petal.share.toFixed(1)}%
                  </span>
                  {!isProvinceLevel && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
