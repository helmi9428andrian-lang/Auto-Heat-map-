import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { formatPriceJuta } from '../data/automotiveCatalog';
import { formatUnits } from '../data/salesDataGenerator';

export interface IslandPolarItem {
  name: string;
  units: number;
  revenueMiliar: number;
  avgPriceJuta: number;
  topProvinceId: string;
  topProvinceName: string;
  color: string;
}

interface IslandPolarChartProps {
  items: IslandPolarItem[];
  activeIslandName: string | null;
  onSelectProvince: (provinceId: string) => void;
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

export const IslandPolarChart: React.FC<IslandPolarChartProps> = ({
  items,
  activeIslandName,
  onSelectProvince,
}) => {
  const [hoveredIsland, setHoveredIsland] = useState<string | null>(null);

  const totalUnits = useMemo(
    () => items.reduce((sum, item) => sum + item.units, 0),
    [items]
  );

  const cx = 110;
  const cy = 110;
  const minR = 24;
  const maxR = 92;

  const petals = useMemo(() => {
    if (items.length === 0) return [];
    const maxUnits = Math.max(...items.map((i) => i.units), 1);
    const sliceSpan = (Math.PI * 2) / items.length;
    const gap = 0.05;

    return items.map((item, idx) => {
      const startAngle = -Math.PI / 2 + idx * sliceSpan + gap / 2;
      const endAngle = startAngle + sliceSpan - gap;
      const midAngle = (startAngle + endAngle) / 2;
      // Square-root perceptual scaling keeps smaller corridors legible alongside Jawa
      const normalized = Math.sqrt(item.units / maxUnits);
      const outerR = minR + normalized * (maxR - minR);
      const share = totalUnits > 0 ? (item.units / totalUnits) * 100 : 0;

      return {
        ...item,
        share,
        startAngle,
        endAngle,
        midAngle,
        outerR,
        path: buildPetalPath(cx, cy, minR, outerR, startAngle, endAngle),
      };
    });
  }, [items, totalUnits]);

  const focusedPetal = useMemo(() => {
    if (hoveredIsland) return petals.find((p) => p.name === hoveredIsland) ?? null;
    if (activeIslandName) return petals.find((p) => p.name === activeIslandName) ?? null;
    return null;
  }, [petals, hoveredIsland, activeIslandName]);

  if (items.length === 0 || totalUnits <= 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
        Belum ada data gugus kepulauan untuk filter ini.
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      {/* Interactive Nightingale Rose Polar SVG */}
      <div className="relative shrink-0 w-[196px] h-[196px]">
        <svg
          viewBox="0 0 220 220"
          className="w-full h-full overflow-visible select-none"
          role="img"
          aria-label="Diagram polar kontribusi gugus kepulauan"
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
                key={`spoke-${petal.name}`}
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
            const isHovered = hoveredIsland === petal.name;
            const isSelected = activeIslandName === petal.name;
            const isFocused = isHovered || isSelected;
            const isDimmed =
              (hoveredIsland !== null && !isHovered) ||
              (hoveredIsland === null && activeIslandName !== null && !isSelected);

            const offset = isFocused ? 4.5 : 0;
            const dx = Math.cos(petal.midAngle) * offset;
            const dy = Math.sin(petal.midAngle) * offset;

            return (
              <motion.g
                key={petal.name}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{
                  scale: isFocused ? 1.04 : 1,
                  x: dx,
                  y: dy,
                  opacity: isDimmed ? 0.42 : 0.94,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 290,
                  damping: 22,
                  delay: idx * 0.04,
                }}
                style={{ transformOrigin: `${cx}px ${cy}px` }}
                onMouseEnter={() => setHoveredIsland(petal.name)}
                onMouseLeave={() =>
                  setHoveredIsland((prev) => (prev === petal.name ? null : prev))
                }
                onClick={() => onSelectProvince(petal.topProvinceId)}
                className="cursor-pointer"
              >
                <path
                  d={petal.path}
                  fill={petal.color}
                  className="stroke-white dark:stroke-slate-900"
                  strokeWidth={1.8}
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
              fontSize={focusedPetal ? 11 : 10}
              fontWeight={700}
            >
              {focusedPetal ? `${focusedPetal.share.toFixed(1)}%` : `${petals.length}`}
            </text>
            <text
              x={cx}
              y={cy + 9}
              textAnchor="middle"
              className="fill-slate-400 dark:fill-slate-500"
              fontSize={7.5}
              fontWeight={600}
            >
              {focusedPetal ? focusedPetal.name.slice(0, 9) : 'Koridor'}
            </text>
          </g>
        </svg>
      </div>

      {/* Synchronized Corridor List */}
      <div className="flex-1 w-full min-w-0 space-y-1.5">
        {petals.map((petal) => {
          const isHovered = hoveredIsland === petal.name;
          const isSelected = activeIslandName === petal.name;
          const isDimmed =
            (hoveredIsland !== null && !isHovered) ||
            (hoveredIsland === null && activeIslandName !== null && !isSelected);

          return (
            <button
              key={petal.name}
              type="button"
              onMouseEnter={() => setHoveredIsland(petal.name)}
              onMouseLeave={() =>
                setHoveredIsland((prev) => (prev === petal.name ? null : prev))
              }
              onClick={() => onSelectProvince(petal.topProvinceId)}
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
                    className={`truncate font-semibold ${
                      isSelected
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {petal.name}
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                    {petal.topProvinceName} · Ø {formatPriceJuta(petal.avgPriceJuta)}
                  </div>
                </div>
              </div>

              <div className="flex items-baseline gap-2 shrink-0 tabular-nums font-mono">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatUnits(petal.units)}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 w-10 text-right">
                  {petal.share.toFixed(1)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
