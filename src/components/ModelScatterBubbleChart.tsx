import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { CATEGORY_COLORS, formatPriceJuta } from '../data/automotiveCatalog';
import { formatRevenueTriliun, formatUnits } from '../data/salesDataGenerator';
import { CarCategory, SalesRecord } from '../types/sales';

interface ModelScatterBubbleChartProps {
  records: SalesRecord[];
  selectedModelId: string | 'ALL';
  onSelectModel: (modelId: string | 'ALL', brandHint?: string) => void;
}

interface ModelBubbleNode {
  modelId: string;
  modelName: string;
  brand: string;
  category: CarCategory;
  units: number;
  revenueMiliar: number;
  avgPriceJuta: number;
  yoy: number;
}

export const ModelScatterBubbleChart: React.FC<ModelScatterBubbleChartProps> = ({
  records,
  selectedModelId,
  onSelectModel,
}) => {
  const [hoveredModelId, setHoveredModelId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CarCategory | 'ALL'>('ALL');

  const { nodes, minPrice, maxPrice, maxUnits, avgPriceAll, avgUnitsAll, maxRev } = useMemo(() => {
    const map = new Map<
      string,
      {
        modelId: string;
        modelName: string;
        brand: string;
        category: CarCategory;
        units: number;
        revenueMiliar: number;
        yoyWeighted: number;
      }
    >();

    for (const r of records) {
      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) continue;
      const cur = map.get(r.modelId) ?? {
        modelId: r.modelId,
        modelName: r.modelName,
        brand: r.brand,
        category: r.category,
        units: 0,
        revenueMiliar: 0,
        yoyWeighted: 0,
      };
      cur.units += r.units;
      cur.revenueMiliar += r.revenueMiliar;
      cur.yoyWeighted += r.yoyGrowth * r.units;
      map.set(r.modelId, cur);
    }

    const list: ModelBubbleNode[] = Array.from(map.values())
      .filter((m) => m.units > 0)
      .map((m) => ({
        modelId: m.modelId,
        modelName: m.modelName,
        brand: m.brand,
        category: m.category,
        units: m.units,
        revenueMiliar: m.revenueMiliar,
        avgPriceJuta: (m.revenueMiliar * 1000) / m.units,
        yoy: m.yoyWeighted / m.units,
      }))
      .sort((a, b) => b.revenueMiliar - a.revenueMiliar);

    if (list.length === 0) {
      return {
        nodes: [],
        minPrice: 150,
        maxPrice: 1100,
        maxUnits: 100,
        avgPriceAll: 450,
        avgUnitsAll: 50,
        maxRev: 1,
      };
    }

    const prices = list.map((n) => n.avgPriceJuta);
    const minP = Math.max(Math.floor((Math.min(...prices) - 60) / 50) * 50, 100);
    const maxP = Math.ceil((Math.max(...prices) + 80) / 50) * 50;
    const maxU = Math.max(...list.map((n) => n.units), 1) * 1.12;
    const maxR = Math.max(...list.map((n) => n.revenueMiliar), 1);

    const sumP = list.reduce((s, n) => s + n.avgPriceJuta, 0);
    const sumU = list.reduce((s, n) => s + n.units, 0);

    return {
      nodes: list,
      minPrice: minP,
      maxPrice: Math.max(maxP, minP + 100),
      maxUnits: maxU,
      avgPriceAll: sumP / list.length,
      avgUnitsAll: sumU / list.length,
      maxRev: maxR,
    };
  }, [records, categoryFilter]);

  // SVG Coordinate system
  const svgW = 860;
  const svgH = 290;
  const padL = 62;
  const padR = 24;
  const padT = 22;
  const padB = 38;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const toX = (priceJuta: number) =>
    padL + ((priceJuta - minPrice) / (maxPrice - minPrice)) * plotW;
  const toY = (units: number) => padT + plotH - (units / maxUnits) * plotH;
  const toR = (revMiliar: number) => 6.5 + Math.sqrt(revMiliar / maxRev) * 16.5;

  const plotted = useMemo(() => {
    return nodes.map((n, idx) => ({
      ...n,
      cx: toX(n.avgPriceJuta),
      cy: toY(n.units),
      r: toR(n.revenueMiliar),
      idx,
    }));
  }, [nodes, minPrice, maxPrice, maxUnits, maxRev]);

  const focusedNode = useMemo(() => {
    if (hoveredModelId) return plotted.find((n) => n.modelId === hoveredModelId) ?? null;
    if (selectedModelId !== 'ALL') {
      return plotted.find((n) => n.modelId === selectedModelId) ?? null;
    }
    return null;
  }, [plotted, hoveredModelId, selectedModelId]);

  const xTicks = useMemo(() => {
    const count = 5;
    return Array.from({ length: count + 1 }, (_, i) =>
      Math.round(minPrice + ((maxPrice - minPrice) * i) / count)
    );
  }, [minPrice, maxPrice]);

  const yTicks = useMemo(() => {
    return [0.25, 0.5, 0.75, 1].map((t) => Math.round(maxUnits * t));
  }, [maxUnits]);

  const medianX = toX(avgPriceAll);
  const medianY = toY(avgUnitsAll);

  // Label top 5 models cleanly without cluttering
  const topLabeledIds = useMemo(
    () => new Set(plotted.slice(0, 5).map((n) => n.modelId)),
    [plotted]
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 transition-colors">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Peta Posisi Model: Harga OTR vs Volume Penjualan
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ukuran gelembung mencerminkan nilai penjualan (Rp) · Klik gelembung untuk memfilter model
          </p>
        </div>

        {/* Category Filter Tabs + Reset */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/80 dark:border-slate-700">
            {(['ALL', 'MPV', 'SUV', 'Sedan'] as const).map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`relative px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="scatter-cat-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white dark:bg-slate-900 rounded-md shadow-xs"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {cat !== 'ALL' && (
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                      />
                    )}
                    {cat === 'ALL' ? 'Semua' : cat}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedModelId !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectModel('ALL')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              Reset model
            </button>
          )}
        </div>
      </div>

      {plotted.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
          Tidak ada model yang cocok untuk kombinasi filter saat ini.
        </div>
      ) : (
        <div className="relative w-full overflow-x-auto">
          <div className="min-w-[620px] relative">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label="Grafik sebaran harga OTR dan volume penjualan model mobil"
            >
              {/* Horizontal Grid Lines + Y Ticks */}
              {yTicks.map((val) => {
                const y = toY(val);
                return (
                  <g key={`y-${val}`}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      className="stroke-slate-100 dark:stroke-slate-800/80"
                      strokeWidth={1}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-500 font-mono"
                      fontSize={9.5}
                    >
                      {formatUnits(val)}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Grid Lines + X Ticks */}
              {xTicks.map((price) => {
                const x = toX(price);
                return (
                  <g key={`x-${price}`}>
                    <line
                      x1={x}
                      y1={padT}
                      x2={x}
                      y2={padT + plotH}
                      className="stroke-slate-100 dark:stroke-slate-800/80"
                      strokeWidth={1}
                    />
                    <text
                      x={x}
                      y={padT + plotH + 16}
                      textAnchor="middle"
                      className="fill-slate-400 dark:fill-slate-500 font-mono"
                      fontSize={9.5}
                    >
                      {price >= 1000 ? `${(price / 1000).toFixed(1)}M` : `${price}jt`}
                    </text>
                  </g>
                );
              })}

              {/* Quadrant Average Crosshairs */}
              <line
                x1={medianX}
                y1={padT}
                x2={medianX}
                y2={padT + plotH}
                className="stroke-slate-300/80 dark:stroke-slate-700"
                strokeDasharray="4 4"
                strokeWidth={1}
              />
              <line
                x1={padL}
                y1={medianY}
                x2={svgW - padR}
                y2={medianY}
                className="stroke-slate-300/80 dark:stroke-slate-700"
                strokeDasharray="4 4"
                strokeWidth={1}
              />

              {/* Subtle Quadrant Annotations */}
              <text
                x={padL + 6}
                y={padT + 12}
                className="fill-slate-400/80 dark:fill-slate-600 font-medium"
                fontSize={9}
              >
                Volume Massal
              </text>
              <text
                x={svgW - padR - 6}
                y={padT + 12}
                textAnchor="end"
                className="fill-slate-400/80 dark:fill-slate-600 font-medium"
                fontSize={9}
              >
                Premium Populer
              </text>
              <text
                x={svgW - padR - 6}
                y={padT + plotH - 6}
                textAnchor="end"
                className="fill-slate-400/80 dark:fill-slate-600 font-medium"
                fontSize={9}
              >
                Segmen Eksklusif
              </text>

              {/* Axes Baseline */}
              <line
                x1={padL}
                y1={padT + plotH}
                x2={svgW - padR}
                y2={padT + plotH}
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth={1.2}
              />
              <line
                x1={padL}
                y1={padT}
                x2={padL}
                y2={padT + plotH}
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth={1.2}
              />

              {/* X-Axis Caption */}
              <text
                x={padL + plotW / 2}
                y={svgH - 4}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 font-medium"
                fontSize={10}
              >
                Harga OTR Rata-Rata (Juta / Miliar Rp)
              </text>

              {/* Animated Model Bubbles (render smaller on top of larger) */}
              {[...plotted]
                .sort((a, b) => b.r - a.r)
                .map((node) => {
                  const isHovered = hoveredModelId === node.modelId;
                  const isSelected = selectedModelId === node.modelId;
                  const isFocused = isHovered || isSelected;
                  const isDimmed =
                    (hoveredModelId !== null && !isHovered) ||
                    (hoveredModelId === null && selectedModelId !== 'ALL' && !isSelected);
                  const color = CATEGORY_COLORS[node.category];

                  return (
                    <motion.g
                      key={node.modelId}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{
                        scale: isFocused ? 1.18 : 1,
                        opacity: isDimmed ? 0.28 : 0.9,
                      }}
                      transition={{
                        type: 'spring',
                        stiffness: 280,
                        damping: 22,
                        delay: Math.min(node.idx * 0.02, 0.35),
                      }}
                      style={{ transformOrigin: `${node.cx}px ${node.cy}px` }}
                      onMouseEnter={() => setHoveredModelId(node.modelId)}
                      onMouseLeave={() =>
                        setHoveredModelId((prev) => (prev === node.modelId ? null : prev))
                      }
                      onClick={() =>
                        onSelectModel(
                          isSelected ? 'ALL' : node.modelId,
                          node.brand
                        )
                      }
                      className="cursor-pointer"
                    >
                      {isFocused && (
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={node.r + 4}
                          fill="none"
                          stroke={color}
                          strokeOpacity={0.4}
                          strokeWidth={2}
                        />
                      )}
                      <circle
                        cx={node.cx}
                        cy={node.cy}
                        r={node.r}
                        fill={color}
                        fillOpacity={isFocused ? 0.95 : 0.72}
                        className="stroke-white dark:stroke-slate-900"
                        strokeWidth={isFocused ? 2 : 1.4}
                      />

                      {(topLabeledIds.has(node.modelId) || isFocused) && (
                        <text
                          x={node.cx}
                          y={node.cy - node.r - 5}
                          textAnchor="middle"
                          className="fill-slate-800 dark:fill-slate-200 font-semibold pointer-events-none"
                          fontSize={isFocused ? 10.5 : 9}
                        >
                          {node.modelName}
                        </text>
                      )}
                    </motion.g>
                  );
                })}
            </svg>

            {/* Focused Model Telemetry Bar */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 text-xs">
              {focusedNode ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: CATEGORY_COLORS[focusedNode.category] }}
                    />
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {focusedNode.brand} {focusedNode.modelName}
                    </span>
                    <span className="text-slate-400 dark:text-slate-500">
                      ({focusedNode.category})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatUnits(focusedNode.units)} unit
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      OTR {formatPriceJuta(focusedNode.avgPriceJuta)}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {formatRevenueTriliun(focusedNode.revenueMiliar)}
                    </span>
                    <span
                      className={`inline-flex items-center ${
                        focusedNode.yoy >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {focusedNode.yoy >= 0 ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      {focusedNode.yoy >= 0 ? '+' : ''}
                      {focusedNode.yoy.toFixed(1)}% YoY
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-slate-500 dark:text-slate-400">
                    Menampilkan <strong className="text-slate-800 dark:text-slate-200">{plotted.length} model</strong> aktif · Arahkan kursor atau klik gelembung untuk detail harga &amp; volume
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Rata-rata pasar: {formatPriceJuta(avgPriceAll)} · {formatUnits(Math.round(avgUnitsAll))} unit/model
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
