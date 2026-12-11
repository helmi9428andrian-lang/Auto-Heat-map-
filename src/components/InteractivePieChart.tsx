import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { formatUnits } from '../data/salesDataGenerator';

export interface PieSliceItem {
  id: string;
  label: string;
  value: number;
  color: string;
  sublabel?: string;
}

interface InteractivePieChartProps {
  items: PieSliceItem[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  variant?: 'pie' | 'donut';
  size?: number;
  centerLabel?: string;
  unitSuffix?: string;
  layout?: 'side' | 'stacked';
  emptyMessage?: string;
}

interface ComputedSlice extends PieSliceItem {
  share: number;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  path: string;
  labelX: number;
  labelY: number;
}

function polarToCartesian(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function buildSlicePath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const angleSpan = endAngle - startAngle;

  // Handle full 360° circle safely (two 180° arcs)
  if (angleSpan >= Math.PI * 1.999) {
    const mid = startAngle + Math.PI;
    const p1 = polarToCartesian(cx, cy, outerR, startAngle);
    const p2 = polarToCartesian(cx, cy, outerR, mid);
    if (innerR <= 0) {
      return `M ${p1.x} ${p1.y} A ${outerR} ${outerR} 0 1 1 ${p2.x} ${p2.y} A ${outerR} ${outerR} 0 1 1 ${p1.x} ${p1.y} Z`;
    }
    const i1 = polarToCartesian(cx, cy, innerR, startAngle);
    const i2 = polarToCartesian(cx, cy, innerR, mid);
    return [
      `M ${p1.x} ${p1.y}`,
      `A ${outerR} ${outerR} 0 1 1 ${p2.x} ${p2.y}`,
      `A ${outerR} ${outerR} 0 1 1 ${p1.x} ${p1.y}`,
      `M ${i1.x} ${i1.y}`,
      `A ${innerR} ${innerR} 0 1 0 ${i2.x} ${i2.y}`,
      `A ${innerR} ${innerR} 0 1 0 ${i1.x} ${i1.y}`,
      'Z',
    ].join(' ');
  }

  const startOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const endOuter = polarToCartesian(cx, cy, outerR, endAngle);
  const largeArcFlag = angleSpan > Math.PI ? 1 : 0;

  if (innerR <= 0) {
    return `M ${cx} ${cy} L ${startOuter.x} ${startOuter.y} A ${outerR} ${outerR} 0 ${largeArcFlag} 1 ${endOuter.x} ${endOuter.y} Z`;
  }

  const startInner = polarToCartesian(cx, cy, innerR, endAngle);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${outerR} ${outerR} 0 ${largeArcFlag} 1 ${endOuter.x} ${endOuter.y}`,
    `L ${startInner.x} ${startInner.y}`,
    `A ${innerR} ${innerR} 0 ${largeArcFlag} 0 ${endInner.x} ${endInner.y}`,
    'Z',
  ].join(' ');
}

export const InteractivePieChart: React.FC<InteractivePieChartProps> = ({
  items,
  selectedId = null,
  onSelect,
  variant = 'pie',
  size = 180,
  centerLabel = 'Total Unit',
  unitSuffix = 'unit',
  layout = 'side',
  emptyMessage = 'Belum ada data untuk ditampilkan.',
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const validItems = useMemo(() => items.filter((item) => item.value > 0), [items]);
  const total = useMemo(
    () => validItems.reduce((sum, item) => sum + item.value, 0),
    [validItems]
  );

  const cx = 100;
  const cy = 100;
  const outerR = 82;
  const innerR = variant === 'donut' ? 48 : 0;

  const slices: ComputedSlice[] = useMemo(() => {
    if (total <= 0) return [];
    let currentAngle = -Math.PI / 2;

    return validItems.map((item) => {
      const share = (item.value / total) * 100;
      const sliceAngle = (item.value / total) * Math.PI * 2;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sliceAngle;
      const midAngle = startAngle + sliceAngle / 2;
      currentAngle = endAngle;

      const labelRadius = innerR > 0 ? (outerR + innerR) / 2 : outerR * 0.62;
      const labelPos = polarToCartesian(cx, cy, labelRadius, midAngle);

      return {
        ...item,
        share,
        startAngle,
        endAngle,
        midAngle,
        path: buildSlicePath(cx, cy, outerR, innerR, startAngle, endAngle),
        labelX: labelPos.x,
        labelY: labelPos.y,
      };
    });
  }, [validItems, total, innerR]);

  const activeFocusSlice = useMemo(() => {
    if (hoveredId) {
      return slices.find((s) => s.id === hoveredId) ?? null;
    }
    if (selectedId) {
      return slices.find((s) => s.id === selectedId) ?? null;
    }
    return null;
  }, [slices, hoveredId, selectedId]);

  if (total <= 0 || slices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center text-xs text-slate-500 dark:text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div
      className={
        layout === 'side'
          ? 'flex flex-col sm:flex-row items-center gap-5'
          : 'flex flex-col items-center gap-4'
      }
    >
      {/* Interactive SVG Pie / Donut Canvas */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={centerLabel}
        >
          {/* Subtle outer halo ring */}
          <circle
            cx={cx}
            cy={cy}
            r={outerR + 4}
            fill="none"
            className="stroke-slate-100 dark:stroke-slate-800/80"
            strokeWidth={1}
          />
          <circle
            cx={cx}
            cy={cy}
            r={outerR}
            className="fill-slate-100/70 dark:fill-slate-800/40"
          />

          {slices.map((slice, idx) => {
            const isHovered = hoveredId === slice.id;
            const isSelected = selectedId === slice.id;
            const isExploded = (isHovered || isSelected) && slices.length > 1;
            const isDimmed =
              (hoveredId !== null && !isHovered) ||
              (hoveredId === null && selectedId !== null && !isSelected);

            const offset = isExploded ? 7 : 0;
            const dx = Math.cos(slice.midAngle) * offset;
            const dy = Math.sin(slice.midAngle) * offset;

            return (
              <motion.g
                key={slice.id}
                initial={{ opacity: 0, scale: 0.8, rotate: -14 }}
                animate={{
                  x: dx,
                  y: dy,
                  opacity: isDimmed ? 0.45 : 1,
                  scale: isHovered ? 1.04 : 1,
                  rotate: 0,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 310,
                  damping: 24,
                  delay: idx * 0.045,
                }}
                style={{ transformOrigin: `${cx}px ${cy}px` }}
                onMouseEnter={() => setHoveredId(slice.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === slice.id ? null : prev))}
                onClick={() => onSelect?.(slice.id)}
                className={onSelect ? 'cursor-pointer' : 'cursor-default'}
              >
                <path
                  d={slice.path}
                  fill={slice.color}
                  className="stroke-white dark:stroke-slate-900 transition-colors"
                  strokeWidth={slices.length > 1 ? 2.2 : 0}
                  strokeLinejoin="round"
                />

                {/* Percentage label inside large solid pie slices */}
                {variant === 'pie' && slice.share >= 9.5 && (
                  <text
                    x={slice.labelX}
                    y={slice.labelY}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#FFFFFF"
                    fontSize={slice.share >= 20 ? 11 : 9.5}
                    fontWeight={700}
                    className="font-mono pointer-events-none select-none"
                    style={{ textShadow: '0 1px 2px rgba(15,23,42,0.45)' }}
                  >
                    {slice.share.toFixed(0)}%
                  </text>
                )}
              </motion.g>
            );
          })}

          {/* Center cutout telemetry for Donut variant */}
          {variant === 'donut' && (
            <g className="pointer-events-none select-none">
              <circle
                cx={cx}
                cy={cy}
                r={innerR - 2}
                className="fill-white dark:fill-slate-900 transition-colors"
              />
              {activeFocusSlice ? (
                <>
                  <text
                    x={cx}
                    y={cy - 12}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400"
                    fontSize={10}
                    fontWeight={600}
                  >
                    {activeFocusSlice.label.length > 12
                      ? `${activeFocusSlice.label.slice(0, 11)}…`
                      : activeFocusSlice.label}
                  </text>
                  <text
                    x={cx}
                    y={cy + 5}
                    textAnchor="middle"
                    className="fill-slate-900 dark:fill-slate-100 font-mono"
                    fontSize={18}
                    fontWeight={700}
                  >
                    {activeFocusSlice.share.toFixed(1)}%
                  </text>
                  <text
                    x={cx}
                    y={cy + 20}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 font-mono"
                    fontSize={9.5}
                  >
                    {formatUnits(activeFocusSlice.value)}
                  </text>
                </>
              ) : (
                <>
                  <text
                    x={cx}
                    y={cy - 10}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400"
                    fontSize={9.5}
                    fontWeight={600}
                  >
                    {centerLabel}
                  </text>
                  <text
                    x={cx}
                    y={cy + 8}
                    textAnchor="middle"
                    className="fill-slate-900 dark:fill-slate-100 font-mono"
                    fontSize={15.5}
                    fontWeight={700}
                  >
                    {formatUnits(total)}
                  </text>
                  <text
                    x={cx}
                    y={cy + 22}
                    textAnchor="middle"
                    className="fill-slate-400 dark:fill-slate-500"
                    fontSize={9}
                  >
                    {unitSuffix}
                  </text>
                </>
              )}
            </g>
          )}
        </svg>
      </div>

      {/* Synchronized Interactive Legend */}
      <div className="flex-1 w-full min-w-0 space-y-1.5">
        {slices.map((slice) => {
          const isHovered = hoveredId === slice.id;
          const isSelected = selectedId === slice.id;
          const isDimmed =
            (hoveredId !== null && !isHovered) ||
            (hoveredId === null && selectedId !== null && !isSelected);

          return (
            <button
              key={slice.id}
              type="button"
              onMouseEnter={() => setHoveredId(slice.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === slice.id ? null : prev))}
              onClick={() => onSelect?.(slice.id)}
              disabled={!onSelect}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-all ${
                onSelect ? 'cursor-pointer' : 'cursor-default'
              } ${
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
                  style={{ backgroundColor: slice.color }}
                />
                <div className="min-w-0">
                  <div
                    className={`truncate font-semibold ${
                      isSelected
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {slice.label}
                  </div>
                  {slice.sublabel && (
                    <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                      {slice.sublabel}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-baseline gap-2 shrink-0 tabular-nums font-mono">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatUnits(slice.value)}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 w-11 text-right">
                  {slice.share.toFixed(1)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
