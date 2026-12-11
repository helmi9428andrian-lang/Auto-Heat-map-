import React, { useMemo, useState, useRef } from 'react';
import { geoMercator, geoPath, GeoPermissibleObjects } from 'd3-geo';
import indonesiaGeoRaw from '@amcharts/amcharts4-geodata/indonesiaHigh';
import { motion, AnimatePresence } from 'motion/react';
import { ZoomIn, ZoomOut, RotateCcw, MapPin, ChevronRight, Maximize2, Move } from 'lucide-react';
import { INDONESIA_CITIES, INDONESIA_PROVINCES } from '../data/indonesiaRegions';
import { formatPriceJuta } from '../data/automotiveCatalog';
import { formatUnits } from '../data/salesDataGenerator';
import { CarCategory } from '../types/sales';

interface GeoFeature {
  type: 'Feature';
  id?: string;
  properties: {
    id: string;
    name: string;
    CNTRY: string;
    NAME_ENG?: string;
    TYPE?: string;
  };
  geometry: GeoJSON.Geometry;
}

interface GeoCollection {
  type: 'FeatureCollection';
  features: GeoFeature[];
}

export interface ProvinceSummary {
  provinceId: string;
  provinceName: string;
  units: number;
  revenueMiliar: number;
  avgPriceJuta: number;
  yoyGrowth: number;
  topCategory: CarCategory;
  topBrand: string;
  topModel: string;
}

export interface CitySummary {
  cityId: string;
  cityName: string;
  provinceId: string;
  lat: number;
  lng: number;
  units: number;
  revenueMiliar: number;
  avgPriceJuta: number;
  yoyGrowth: number;
  topBrand: string;
  topModel: string;
  isCapital?: boolean;
}

interface IndonesiaMapProps {
  provinceSummaries: Map<string, ProvinceSummary>;
  citySummaries: Map<string, CitySummary>;
  selectedProvinceId: string | null;
  selectedCityId: string | null;
  isDark: boolean;
  onSelectProvince: (provinceId: string | null) => void;
  onSelectCity: (cityId: string | null) => void;
}

const SVG_WIDTH = 960;
const SVG_HEIGHT = 420;

// Small-area provinces that benefit from an expanded click hit-target at national zoom
const SMALL_AREA_PROVINCE_IDS = new Set([
  'ID-JK',
  'ID-YO',
  'ID-BA',
  'ID-BT',
  'ID-KR',
  'ID-BB',
  'ID-GO',
]);

function getChoroplethColor(units: number, maxUnits: number, isSelected: boolean, isDark: boolean): string {
  if (isDark) {
    if (isSelected) return '#3B82F6';
    if (units <= 0 || maxUnits <= 0) return '#1E293B';
    const ratio = Math.pow(units / maxUnits, 0.52);
    if (ratio > 0.78) return '#60A5FA';
    if (ratio > 0.55) return '#3B82F6';
    if (ratio > 0.36) return '#2563EB';
    if (ratio > 0.20) return '#1D4ED8';
    if (ratio > 0.10) return '#1E40AF';
    return '#172554';
  }
  if (isSelected) return '#1D4ED8';
  if (units <= 0 || maxUnits <= 0) return '#E2E8F0';
  const ratio = Math.pow(units / maxUnits, 0.52);
  if (ratio > 0.78) return '#1E3A8A';
  if (ratio > 0.55) return '#1D4ED8';
  if (ratio > 0.36) return '#2563EB';
  if (ratio > 0.20) return '#60A5FA';
  if (ratio > 0.10) return '#93C5FD';
  return '#DBEAFE';
}

export const IndonesiaMap: React.FC<IndonesiaMapProps> = ({
  provinceSummaries,
  citySummaries,
  selectedProvinceId,
  selectedCityId,
  isDark,
  onSelectProvince,
  onSelectCity,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredProvinceId, setHoveredProvinceId] = useState<string | null>(null);
  const [hoveredCityId, setHoveredCityId] = useState<string | null>(null);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [manualZoomMultiplier, setManualZoomMultiplier] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ clientX: number; clientY: number; startPanX: number; startPanY: number; moved: boolean } | null>(null);
  const [showAllCitiesNational, setShowAllCitiesNational] = useState<boolean>(false);

  const geoCollection = useMemo(() => {
    const raw =
      (indonesiaGeoRaw as unknown as { default?: GeoCollection }).default ??
      (indonesiaGeoRaw as unknown as GeoCollection);
    return raw;
  }, []);

  const {
    indonesiaFeatures,
    neighborFeatures,
    projection,
    pathGenerator,
    provincePaths,
    provinceBounds,
    provinceCentroids,
  } = useMemo(() => {
    const idFeatures = geoCollection.features.filter((f) => f.properties?.CNTRY === 'Indonesia');
    const otherFeatures = geoCollection.features.filter((f) => f.properties?.CNTRY !== 'Indonesia');

    const idCollection = {
      type: 'FeatureCollection' as const,
      features: idFeatures,
    };

    const proj = geoMercator().fitExtent(
      [
        [24, 24],
        [SVG_WIDTH - 24, SVG_HEIGHT - 36],
      ],
      idCollection as unknown as GeoPermissibleObjects
    );

    const pathGen = geoPath().projection(proj);
    const paths = new Map<string, string>();
    const bounds = new Map<string, [[number, number], [number, number]]>();
    const centroids = new Map<string, [number, number]>();

    for (const f of idFeatures) {
      const id = f.properties.id;
      const d = pathGen(f as unknown as GeoPermissibleObjects) || '';
      paths.set(id, d);
      bounds.set(id, pathGen.bounds(f as unknown as GeoPermissibleObjects));
      centroids.set(id, pathGen.centroid(f as unknown as GeoPermissibleObjects));
    }

    return {
      indonesiaFeatures: idFeatures,
      neighborFeatures: otherFeatures,
      projection: proj,
      pathGenerator: pathGen,
      provincePaths: paths,
      provinceBounds: bounds,
      provinceCentroids: centroids,
    };
  }, [geoCollection]);

  const maxProvinceUnits = useMemo(() => {
    let max = 0;
    provinceSummaries.forEach((val) => {
      if (val.units > max) max = val.units;
    });
    return max;
  }, [provinceSummaries]);

  // Compute zoom transform for selected province + manual zoom + panOffset
  const viewTransform = useMemo(() => {
    if (!selectedProvinceId) {
      const s = manualZoomMultiplier;
      const x = (SVG_WIDTH * (1 - s)) / 2 + panOffset.x;
      const y = (SVG_HEIGHT * (1 - s)) / 2 + panOffset.y;
      return { x, y, scale: s };
    }

    // Use both the province polygon bounds AND the city coordinate bounds so all Kab/Kota fit comfortably!
    const b = provinceBounds.get(selectedProvinceId);
    if (!b) return { x: 0, y: 0, scale: 1 };

    let [[x0, y0], [x1, y1]] = b;
    const provCities = INDONESIA_CITIES.filter((c) => c.provinceId === selectedProvinceId);
    for (const c of provCities) {
      const pt = projection([c.lng, c.lat]);
      if (pt) {
        x0 = Math.min(x0, pt[0]);
        y0 = Math.min(y0, pt[1]);
        x1 = Math.max(x1, pt[0]);
        y1 = Math.max(y1, pt[1]);
      }
    }

    const dx = Math.max(x1 - x0, 4.5);
    const dy = Math.max(y1 - y0, 4.5);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;

    // Allow high zoom up to 44x for tiny provinces (DKI Jakarta, DIY, Bali) so every Kota/Kabupaten spreads out cleanly
    const baseScale = Math.min(0.66 / Math.max(dx / SVG_WIDTH, dy / SVG_HEIGHT), 44);
    const finalScale = Math.max(2.1, Math.min(baseScale * manualZoomMultiplier, 58));
    const tx = SVG_WIDTH / 2 - finalScale * cx + panOffset.x;
    const ty = SVG_HEIGHT / 2 - finalScale * cy + panOffset.y;

    return { x: tx, y: ty, scale: finalScale };
  }, [selectedProvinceId, provinceBounds, manualZoomMultiplier, panOffset, projection]);

  const visibleCities = useMemo(() => {
    if (selectedProvinceId) {
      return INDONESIA_CITIES.filter((c) => c.provinceId === selectedProvinceId);
    }
    if (showAllCitiesNational) {
      return INDONESIA_CITIES.filter((c) => c.isCapital || c.weight >= 0.25);
    }
    return [];
  }, [selectedProvinceId, showAllCitiesNational]);

  const maxVisibleCityUnits = useMemo(() => {
    let max = 0;
    for (const c of visibleCities) {
      const summary = citySummaries.get(c.id);
      if (summary && summary.units > max) max = summary.units;
    }
    return max || 1;
  }, [visibleCities, citySummaries]);

  // Compute screen-space label placement offsets to minimize overlapping city names when zoomed into dense provinces
  const cityLabelPositions = useMemo(() => {
    const positions = new Map<string, { dx: number; dy: number; anchor: 'middle' | 'start' | 'end' }>();
    if (!selectedProvinceId) return positions;

    const placed: Array<{ sx: number; sy: number }> = [];
    const sorted = [...visibleCities].sort((a, b) => {
      const ua = citySummaries.get(a.id)?.units ?? 0;
      const ub = citySummaries.get(b.id)?.units ?? 0;
      return ub - ua;
    });

    const candidateOffsets: Array<{ dx: number; dy: number; anchor: 'middle' | 'start' | 'end' }> = [
      { dx: 0, dy: -12, anchor: 'middle' },
      { dx: 0, dy: 16, anchor: 'middle' },
      { dx: 12, dy: 4, anchor: 'start' },
      { dx: -12, dy: 4, anchor: 'end' },
      { dx: 10, dy: -10, anchor: 'start' },
      { dx: -10, dy: -10, anchor: 'end' },
    ];

    for (const city of sorted) {
      const pt = projection([city.lng, city.lat]);
      if (!pt) continue;
      const sx = pt[0] * viewTransform.scale;
      const sy = pt[1] * viewTransform.scale;

      let chosen = candidateOffsets[0];
      for (const cand of candidateOffsets) {
        const lx = sx + cand.dx;
        const ly = sy + cand.dy;
        const overlaps = placed.some(
          (p) => Math.abs(p.sx - lx) < 62 && Math.abs(p.sy - ly) < 15
        );
        if (!overlaps) {
          chosen = cand;
          break;
        }
      }
      placed.push({ sx: sx + chosen.dx, sy: sy + chosen.dy });
      positions.set(city.id, chosen);
    }

    return positions;
  }, [visibleCities, selectedProvinceId, projection, viewTransform.scale, citySummaries]);

  const selectedProvinceMeta = useMemo(
    () => INDONESIA_PROVINCES.find((p) => p.id === selectedProvinceId) ?? null,
    [selectedProvinceId]
  );

  const selectedCityMeta = useMemo(
    () => INDONESIA_CITIES.find((c) => c.id === selectedCityId) ?? null,
    [selectedCityId]
  );

  const selectedProvinceSummary = selectedProvinceId
    ? provinceSummaries.get(selectedProvinceId)
    : undefined;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPointerPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });

    if (dragStartRef.current) {
      const dxPx = e.clientX - dragStartRef.current.clientX;
      const dyPx = e.clientY - dragStartRef.current.clientY;
      if (Math.abs(dxPx) > 3 || Math.abs(dyPx) > 3) {
        dragStartRef.current.moved = true;
        setIsDragging(true);
        const svgScaleX = SVG_WIDTH / Math.max(rect.width, 1);
        const svgScaleY = SVG_HEIGHT / Math.max(rect.height, 1);
        setPanOffset({
          x: dragStartRef.current.startPanX + dxPx * svgScaleX,
          y: dragStartRef.current.startPanY + dyPx * svgScaleY,
        });
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startPanX: panOffset.x,
      startPanY: panOffset.y,
      moved: false,
    };
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setTimeout(() => setIsDragging(false), 30);
  };

  const handleProvinceClick = (provinceId: string) => {
    if (isDragging) return;
    setManualZoomMultiplier(1);
    setPanOffset({ x: 0, y: 0 });
    if (selectedProvinceId === provinceId) {
      if (selectedCityId) {
        onSelectCity(null);
      } else {
        onSelectProvince(null);
      }
    } else {
      onSelectProvince(provinceId);
    }
  };

  const handleResetView = () => {
    setManualZoomMultiplier(1);
    setPanOffset({ x: 0, y: 0 });
    onSelectCity(null);
    onSelectProvince(null);
  };

  const activeTooltipProvince = hoveredProvinceId ? provinceSummaries.get(hoveredProvinceId) : null;
  const activeTooltipCity = hoveredCityId ? citySummaries.get(hoveredCityId) : null;

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden transition-colors">
      {/* Map Top Toolbar & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-1.5 text-sm min-w-0">
          <button
            type="button"
            onClick={handleResetView}
            className={`font-medium transition-colors whitespace-nowrap shrink-0 ${
              !selectedProvinceId
                ? 'text-slate-900 dark:text-slate-100 font-semibold'
                : 'text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline cursor-pointer'
            }`}
          >
            Seluruh Indonesia
          </button>

          {selectedProvinceMeta && (
            <>
              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
              <button
                type="button"
                onClick={() => {
                  setPanOffset({ x: 0, y: 0 });
                  onSelectCity(null);
                }}
                className={`font-medium transition-colors truncate max-w-[180px] ${
                  !selectedCityMeta
                    ? 'text-slate-900 dark:text-slate-100 font-semibold'
                    : 'text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline cursor-pointer'
                }`}
              >
                {selectedProvinceMeta.name}
              </button>
            </>
          )}

          {selectedCityMeta && (
            <>
              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[190px]">
                {selectedCityMeta.name}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md tabular-nums">
            <Maximize2 className="w-3 h-3 text-slate-400 dark:text-slate-500" />
            {viewTransform.scale.toFixed(1)}x
          </span>

          {!selectedProvinceId && (
            <button
              type="button"
              onClick={() => setShowAllCitiesNational((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showAllCitiesNational
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{showAllCitiesNational ? 'Sembunyikan Kota' : 'Tampilkan Titik Kota'}</span>
            </button>
          )}

          <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden bg-white dark:bg-slate-800">
            <button
              type="button"
              title="Perbesar peta"
              onClick={() => setManualZoomMultiplier((z) => Math.min(z * 1.4, 4))}
              className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors border-r border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Perkecil peta"
              onClick={() => {
                if (selectedProvinceId && manualZoomMultiplier <= 1.05) {
                  handleResetView();
                } else {
                  setManualZoomMultiplier((z) => Math.max(z / 1.4, 1));
                }
              }}
              className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
          </div>

          {(selectedProvinceId || manualZoomMultiplier > 1.05 || panOffset.x !== 0 || panOffset.y !== 0) && (
            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Perkecil ke Indonesia</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Access Strip for Compact Provinces (Jakarta, DIY, Bali, Banten, etc.) */}
      <div className="px-5 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          Akses Cepat Wilayah:
        </span>
        {[
          { id: 'ID-JK', label: 'DKI Jakarta' },
          { id: 'ID-JB', label: 'Jawa Barat' },
          { id: 'ID-BT', label: 'Banten' },
          { id: 'ID-JT', label: 'Jawa Tengah' },
          { id: 'ID-YO', label: 'DI Yogyakarta' },
          { id: 'ID-JI', label: 'Jawa Timur' },
          { id: 'ID-BA', label: 'Bali' },
          { id: 'ID-SU', label: 'Sumut' },
          { id: 'ID-SN', label: 'Sulsel' },
          { id: 'ID-KI', label: 'Kaltim' },
        ].map((item) => {
          const active = selectedProvinceId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleProvinceClick(item.id)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-blue-700 dark:bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Interactive Map Canvas */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative flex-1 min-h-[360px] sm:min-h-[420px] lg:min-h-[480px] touch-pan-y bg-gradient-to-b from-sky-50/40 via-slate-50 to-slate-100/60 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 select-none overflow-hidden ${
          isDragging ? 'cursor-grabbing' : selectedProvinceId || manualZoomMultiplier > 1.05 ? 'cursor-grab' : 'cursor-default'
        }`}
      >
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full h-full block"
          role="img"
          aria-label="Peta Penjualan Mobil Indonesia per Provinsi dan Kota"
        >
          <defs>
            <pattern id="ocean-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke={isDark ? '#1E293B' : '#CBD5E1'}
                strokeWidth="0.45"
                strokeOpacity={isDark ? 0.75 : 0.5}
              />
            </pattern>
            <filter id="land-shadow" x="-5%" y="-5%" width="110%" height="110%">
              <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#0F172A" floodOpacity={isDark ? 0.45 : 0.08} />
            </filter>
          </defs>

          <rect
            width={SVG_WIDTH}
            height={SVG_HEIGHT}
            fill="url(#ocean-grid)"
            onClick={() => {
              if (isDragging) return;
              if (selectedCityId) onSelectCity(null);
              else if (selectedProvinceId) handleResetView();
            }}
          />

          <motion.g
            initial={false}
            animate={{
              x: viewTransform.x,
              y: viewTransform.y,
              scale: viewTransform.scale,
            }}
            transition={
              isDragging
                ? { duration: 0 }
                : {
                    type: 'spring',
                    stiffness: 150,
                    damping: 24,
                    mass: 0.85,
                  }
            }
            style={{ originX: 0, originY: 0 }}
          >
            {/* Neighboring territories for geographical context */}
            {neighborFeatures.map((f, idx) => {
              const d = pathGenerator(f as unknown as GeoPermissibleObjects) || '';
              return (
                <path
                  key={`neighbor-${f.properties?.id || idx}`}
                  d={d}
                  fill={isDark ? '#1E293B' : '#E2E8F0'}
                  fillOpacity={isDark ? 0.4 : 0.55}
                  stroke={isDark ? '#334155' : '#CBD5E1'}
                  strokeWidth={0.5 / viewTransform.scale}
                  pointerEvents="none"
                />
              );
            })}

            {/* 34 Indonesian Provinces */}
            <g filter={selectedProvinceId ? undefined : 'url(#land-shadow)'}>
              {indonesiaFeatures.map((feature) => {
                const provId = feature.properties.id;
                const d = provincePaths.get(provId) || '';
                const summary = provinceSummaries.get(provId);
                const units = summary?.units ?? 0;
                const isSelected = selectedProvinceId === provId;
                const isHovered = hoveredProvinceId === provId;
                const isDimmed = selectedProvinceId !== null && !isSelected;

                const fill = isDimmed
                  ? isDark
                    ? '#1E293B'
                    : '#E2E8F0'
                  : getChoroplethColor(units, maxProvinceUnits, isSelected, isDark);

                const strokeColor =
                  isSelected || isHovered
                    ? isDark
                      ? '#F8FAFC'
                      : '#0F172A'
                    : isDark
                      ? '#0F172A'
                      : '#FFFFFF';

                return (
                  <motion.path
                    key={provId}
                    d={d}
                    fill={fill}
                    stroke={strokeColor}
                    strokeWidth={(isSelected ? 1.8 : isHovered ? 1.4 : 0.75) / viewTransform.scale}
                    strokeLinejoin="round"
                    initial={false}
                    animate={{
                      opacity: isDimmed ? 0.35 : 1,
                      fill,
                    }}
                    transition={{ duration: 0.25 }}
                    className="cursor-pointer outline-none"
                    onMouseEnter={() => setHoveredProvinceId(provId)}
                    onMouseLeave={() => setHoveredProvinceId((curr) => (curr === provId ? null : curr))}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProvinceClick(provId);
                    }}
                  />
                );
              })}
            </g>

            {/* Enhanced Interactive Hit Targets & Indicators for Small-Area Provinces on National Map */}
            {!selectedProvinceId &&
              indonesiaFeatures
                .filter((f) => SMALL_AREA_PROVINCE_IDS.has(f.properties.id))
                .map((feature) => {
                  const provId = feature.properties.id;
                  const centroid = provinceCentroids.get(provId);
                  if (!centroid || Number.isNaN(centroid[0])) return null;
                  const [cx, cy] = centroid;
                  const isHovered = hoveredProvinceId === provId;

                  return (
                    <g
                      key={`hit-${provId}`}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredProvinceId(provId)}
                      onMouseLeave={() => setHoveredProvinceId((curr) => (curr === provId ? null : curr))}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleProvinceClick(provId);
                      }}
                    >
                      <circle cx={cx} cy={cy} r={11 / viewTransform.scale} fill="transparent" />
                      {(provId === 'ID-JK' || provId === 'ID-YO' || provId === 'ID-BA') && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={(isHovered ? 7.5 : 5.5) / viewTransform.scale}
                          fill="none"
                          stroke={isHovered ? (isDark ? '#F8FAFC' : '#0F172A') : isDark ? '#93C5FD' : '#1E40AF'}
                          strokeOpacity={isHovered ? 0.95 : 0.65}
                          strokeWidth={1.1 / viewTransform.scale}
                          strokeDasharray={`${2 / viewTransform.scale} ${1.5 / viewTransform.scale}`}
                        />
                      )}
                    </g>
                  );
                })}

            {/* City / Kabupaten Markers Layer */}
            <AnimatePresence>
              {visibleCities.map((city, index) => {
                const coords = projection([city.lng, city.lat]);
                if (!coords) return null;
                const [cx, cy] = coords;
                const summary = citySummaries.get(city.id);
                const units = summary?.units ?? 0;
                const isCitySelected = selectedCityId === city.id;
                const isCityHovered = hoveredCityId === city.id;

                const normalizedSize = Math.sqrt(Math.max(units, 1) / maxVisibleCityUnits);
                const baseRadius = selectedProvinceId
                  ? 4.2 + normalizedSize * 7.2
                  : 2.6 + normalizedSize * 3.8;
                const scaledRadius = baseRadius / viewTransform.scale;
                const labelPos = cityLabelPositions.get(city.id) ?? {
                  dx: 0,
                  dy: -12,
                  anchor: 'middle' as const,
                };
                const fontSize = (isCitySelected || isCityHovered ? 11.5 : 9.8) / viewTransform.scale;

                return (
                  <motion.g
                    key={city.id}
                    initial={{ opacity: 0, scale: 0.2 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.2 }}
                    transition={{
                      type: 'spring',
                      stiffness: 280,
                      damping: 22,
                      delay: Math.min(index * 0.025, 0.28),
                    }}
                    style={{ originX: `${cx}px`, originY: `${cy}px` }}
                    className="cursor-pointer"
                    onMouseEnter={(e) => {
                      e.stopPropagation();
                      setHoveredCityId(city.id);
                    }}
                    onMouseLeave={() => setHoveredCityId((curr) => (curr === city.id ? null : curr))}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isDragging) return;
                      if (!selectedProvinceId) {
                        onSelectProvince(city.provinceId);
                        onSelectCity(city.id);
                      } else {
                        onSelectCity(isCitySelected ? null : city.id);
                      }
                    }}
                  >
                    {isCitySelected && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={scaledRadius * 1.85}
                        fill="#F59E0B"
                        fillOpacity={0.22}
                        stroke="#D97706"
                        strokeWidth={1.5 / viewTransform.scale}
                      />
                    )}

                    <circle
                      cx={cx}
                      cy={cy}
                      r={scaledRadius}
                      fill={isCitySelected ? '#D97706' : isCityHovered ? '#0F172A' : '#FFFFFF'}
                      stroke={isCitySelected ? '#FFFFFF' : '#0F172A'}
                      strokeWidth={1.3 / viewTransform.scale}
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={scaledRadius * 0.56}
                      fill={isCitySelected ? '#FFFFFF' : '#EA580C'}
                    />

                    {selectedProvinceId && (
                      <text
                        x={cx + labelPos.dx / viewTransform.scale}
                        y={cy + labelPos.dy / viewTransform.scale}
                        textAnchor={labelPos.anchor}
                        fontSize={fontSize}
                        fontWeight={isCitySelected || isCityHovered ? 700 : 600}
                        fill={
                          isCitySelected
                            ? isDark
                              ? '#FCD34D'
                              : '#92400E'
                            : isDark
                              ? '#F8FAFC'
                              : '#0F172A'
                        }
                        stroke={isDark ? '#0F172A' : '#FFFFFF'}
                        strokeWidth={3.1 / viewTransform.scale}
                        paintOrder="stroke"
                        className="pointer-events-none font-sans"
                      >
                        {city.name.replace(/^(Kota |Kab\. )/, '')}
                      </text>
                    )}
                  </motion.g>
                );
              })}
            </AnimatePresence>
          </motion.g>
        </svg>

        {/* Top-Left Floating Context Badge when zoomed into a province */}
        <AnimatePresence>
          {selectedProvinceMeta && selectedProvinceSummary && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className="absolute top-3.5 left-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 shadow-sm max-w-[260px]"
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {selectedProvinceMeta.islandGroup} · {visibleCities.length} Kota/Kabupaten
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {selectedProvinceMeta.name}
              </div>
              <div className="mt-1.5 flex items-baseline gap-2 text-xs tabular-nums">
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                  {formatUnits(selectedProvinceSummary.units)} unit
                </span>
                <span className="text-slate-400 dark:text-slate-600">·</span>
                <span className="text-slate-600 dark:text-slate-300 font-mono">
                  Ø {formatPriceJuta(selectedProvinceSummary.avgPriceJuta)}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Legend & Pan Guidance */}
        <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-600 dark:text-slate-300 shadow-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">Volume:</span>
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Rendah</span>
              <div className="flex items-center gap-0.5 mx-1">
                <span className="w-4 h-2.5 rounded-xs bg-[#DBEAFE] dark:bg-[#172554]" />
                <span className="w-4 h-2.5 rounded-xs bg-[#93C5FD] dark:bg-[#1E40AF]" />
                <span className="w-4 h-2.5 rounded-xs bg-[#60A5FA] dark:bg-[#2563EB]" />
                <span className="w-4 h-2.5 rounded-xs bg-[#1D4ED8] dark:bg-[#3B82F6]" />
                <span className="w-4 h-2.5 rounded-xs bg-[#1E3A8A] dark:bg-[#60A5FA]" />
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Tinggi</span>
            </div>
            {selectedProvinceId && (
              <>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-orange-600 ring-2 ring-slate-900 dark:ring-slate-100" />
                  <span>{visibleCities.length} Kab/Kota</span>
                </span>
              </>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 shadow-xs">
            {selectedProvinceId ? (
              <>
                <Move className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>Geser peta atau klik titik Kab/Kota untuk detail</span>
              </>
            ) : (
              <span>Klik provinsi pada peta atau Akses Cepat di atas untuk zoom ke Kab/Kota</span>
            )}
          </div>
        </div>

        {/* Interactive Hover Tooltip */}
        <AnimatePresence>
          {(activeTooltipCity || activeTooltipProvince) && !isDragging && (
            <motion.div
              key={activeTooltipCity ? activeTooltipCity.cityId : activeTooltipProvince?.provinceId}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              style={{
                left: Math.min(Math.max(pointerPos.x + 14, 12), (containerRef.current?.clientWidth ?? 600) - 235),
                top: Math.max(pointerPos.y - 92, 12),
              }}
              className="pointer-events-none absolute z-20 w-56 bg-slate-900 dark:bg-slate-800 text-white rounded-lg px-3.5 py-2.5 shadow-lg border border-slate-800 dark:border-slate-700"
            >
              {activeTooltipCity ? (
                <div>
                  <div className="text-[11px] text-slate-400">
                    {INDONESIA_PROVINCES.find((p) => p.id === activeTooltipCity.provinceId)?.name}
                  </div>
                  <div className="text-sm font-semibold text-white mt-0.5">{activeTooltipCity.cityName}</div>
                  <div className="mt-2 pt-2 border-t border-slate-800 dark:border-slate-700 flex items-baseline justify-between">
                    <span className="text-xs text-slate-300">Total Penjualan</span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-white">
                      {formatUnits(activeTooltipCity.units)} unit
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Harga Rata-rata</span>
                    <span className="font-mono text-emerald-300 font-medium tabular-nums">
                      {formatPriceJuta(activeTooltipCity.avgPriceJuta)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Model Terlaris</span>
                    <span className="text-slate-200 font-medium truncate max-w-[115px]">
                      {activeTooltipCity.topBrand} {activeTooltipCity.topModel}
                    </span>
                  </div>
                </div>
              ) : activeTooltipProvince ? (
                <div>
                  <div className="text-[11px] text-slate-400">
                    Provinsi · {INDONESIA_CITIES.filter((c) => c.provinceId === activeTooltipProvince.provinceId).length} Kab/Kota
                  </div>
                  <div className="text-sm font-semibold text-white mt-0.5">{activeTooltipProvince.provinceName}</div>
                  <div className="mt-2 pt-2 border-t border-slate-800 dark:border-slate-700 flex items-baseline justify-between">
                    <span className="text-xs text-slate-300">Total Penjualan</span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-white">
                      {formatUnits(activeTooltipProvince.units)} unit
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Harga Rata-rata</span>
                    <span className="font-mono text-emerald-300 font-medium tabular-nums">
                      {formatPriceJuta(activeTooltipProvince.avgPriceJuta)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Kategori Utama</span>
                    <span className="text-blue-300 font-medium">{activeTooltipProvince.topCategory}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Model Terlaris</span>
                    <span className="text-slate-200 font-medium truncate max-w-[115px]">
                      {activeTooltipProvince.topBrand} {activeTooltipProvince.topModel}
                    </span>
                  </div>
                </div>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Interactive Strip: All Kota/Kabupaten in selected province (appears when zoomed into a province) */}
      <AnimatePresence>
        {selectedProvinceId && visibleCities.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
          >
            <div className="px-5 py-2.5 flex items-center gap-2 overflow-x-auto">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                Kab/Kota ({visibleCities.length}):
              </span>
              {visibleCities.map((city) => {
                const isCityActive = selectedCityId === city.id;
                const cUnits = citySummaries.get(city.id)?.units ?? 0;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => onSelectCity(isCityActive ? null : city.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCityActive
                        ? 'bg-amber-600 text-white font-semibold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>{city.name}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isCityActive ? 'text-amber-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {formatUnits(cUnits)}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
