import { AUTOMOTIVE_MODELS, getPriceTier } from './automotiveCatalog';
import { INDONESIA_CITIES, INDONESIA_PROVINCES } from './indonesiaRegions';
import { CarCategory, PriceTierFilter, ProvinceMeta, QuarterFilter, SalesRecord } from '../types/sales';

const QUARTERS: Array<'Q1' | 'Q2' | 'Q3' | 'Q4'> = ['Q1', 'Q2', 'Q3', 'Q4'];

const QUARTER_MULTIPLIER: Record<'Q1' | 'Q2' | 'Q3' | 'Q4', number> = {
  Q1: 0.23,
  Q2: 0.24,
  Q3: 0.27, // GIIAS & mid-year promo spike
  Q4: 0.26, // Year-end fleet & promo
};

function seededNoise(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const normalized = (h >>> 0) / 4294967295;
  return 0.88 + normalized * 0.24; // 0.88 .. 1.12
}

const TOTAL_NATIONAL_UNITS_BASE = 885000;

const ISLAND_PRICE_FACTOR: Record<ProvinceMeta['islandGroup'], number> = {
  Jawa: 1.0,
  'Bali & Nusa Tenggara': 1.03,
  Sumatera: 1.03,
  Kalimantan: 1.05,
  Sulawesi: 1.05,
  'Maluku & Papua': 1.07,
};

export function generateIndonesiaSalesDataset(): SalesRecord[] {
  const records: SalesRecord[] = [];

  const categoryTotals: Record<CarCategory, number> = {
    MPV: 0,
    SUV: 0,
    Sedan: 0,
  };

  for (const model of AUTOMOTIVE_MODELS) {
    categoryTotals[model.category] += model.baseWeight;
  }

  for (const province of INDONESIA_PROVINCES) {
    const cities = INDONESIA_CITIES.filter((c) => c.provinceId === province.id);
    const totalCityWeight = cities.reduce((acc, c) => acc + c.weight, 0) || 1;

    for (const city of cities) {
      const normalizedCityShare = city.weight / totalCityWeight;

      for (const model of AUTOMOTIVE_MODELS) {
        const categoryShareInProvince = province.categoryBias[model.category];
        const modelShareInCategory = model.baseWeight / categoryTotals[model.category];

        let cityBoost = 1;
        if (model.category === 'Sedan' && city.sedanBoost) {
          cityBoost = city.sedanBoost;
        } else if (model.category === 'SUV' && city.suvBoost) {
          cityBoost = city.suvBoost;
        }

        // Brand regional preference subtleties
        let regionalBrandFactor = 1;
        if (province.islandGroup !== 'Jawa' && (model.brand === 'Toyota' || model.brand === 'Mitsubishi')) {
          regionalBrandFactor = 1.14;
        }
        if (province.islandGroup === 'Jawa' && (model.brand === 'Hyundai' || model.brand === 'BYD' || model.brand === 'Chery' || model.brand === 'BMW' || model.brand === 'Mercedes-Benz')) {
          regionalBrandFactor = 1.24;
        }
        if (province.id !== 'ID-JK' && province.id !== 'ID-BT' && province.id !== 'ID-JB' && province.id !== 'ID-JI' && (model.brand === 'BMW' || model.brand === 'Mercedes-Benz')) {
          regionalBrandFactor = 0.42;
        }

        const annualModelUnits =
          TOTAL_NATIONAL_UNITS_BASE *
          province.marketShareWeight *
          normalizedCityShare *
          categoryShareInProvince *
          modelShareInCategory *
          cityBoost *
          regionalBrandFactor;

        for (const quarter of QUARTERS) {
          const noise = seededNoise(`${city.id}-${model.id}-${quarter}`);
          const rawUnits = Math.round(annualModelUnits * QUARTER_MULTIPLIER[quarter] * noise);

          // Keep even small provinces realistic with at least 1 unit for major models, 0 for ultra-niche luxury in remote areas
          const units = rawUnits;
          if (units <= 0) continue;

          const regionalPriceFactor =
            province.id === 'ID-JK' ? 0.99 : ISLAND_PRICE_FACTOR[province.islandGroup] ?? 1.0;
          const unitPriceJuta = Math.round(model.avgPriceJuta * regionalPriceFactor);
          const priceTier = getPriceTier(unitPriceJuta);
          const revenueMiliar = Number(((units * unitPriceJuta) / 1000).toFixed(2));
          const yoyGrowth = Number(
            (province.yoyBase * 0.45 + model.yoyTrend * 0.55 + (noise - 1) * 8).toFixed(1)
          );

          records.push({
            provinceId: province.id,
            provinceName: province.name,
            cityId: city.id,
            cityName: city.name,
            category: model.category,
            brand: model.brand,
            modelId: model.id,
            modelName: model.name,
            quarter,
            units,
            unitPriceJuta,
            priceTier,
            revenueMiliar,
            yoyGrowth,
          });
        }
      }
    }
  }

  return records;
}

export const SALES_DATASET: SalesRecord[] = generateIndonesiaSalesDataset();

export interface FilterCriteria {
  category: CarCategory | 'ALL';
  brand: string | 'ALL';
  modelId: string | 'ALL';
  quarter: QuarterFilter;
  priceTier: PriceTierFilter;
  provinceId: string | null;
  cityId: string | null;
}

export function filterSalesRecords(
  records: SalesRecord[],
  criteria: Partial<FilterCriteria>,
  options?: { ignoreRegion?: boolean; ignoreCategory?: boolean; ignoreBrand?: boolean; ignorePriceTier?: boolean }
): SalesRecord[] {
  return records.filter((r) => {
    if (!options?.ignoreCategory && criteria.category && criteria.category !== 'ALL' && r.category !== criteria.category) {
      return false;
    }
    if (!options?.ignoreBrand && criteria.brand && criteria.brand !== 'ALL' && r.brand !== criteria.brand) {
      return false;
    }
    if (criteria.modelId && criteria.modelId !== 'ALL' && r.modelId !== criteria.modelId) {
      return false;
    }
    if (criteria.quarter && criteria.quarter !== 'ALL' && r.quarter !== criteria.quarter) {
      return false;
    }
    if (!options?.ignorePriceTier && criteria.priceTier && criteria.priceTier !== 'ALL' && r.priceTier !== criteria.priceTier) {
      return false;
    }
    if (!options?.ignoreRegion) {
      if (criteria.provinceId && r.provinceId !== criteria.provinceId) {
        return false;
      }
      if (criteria.cityId && r.cityId !== criteria.cityId) {
        return false;
      }
    }
    return true;
  });
}

export function formatUnits(value: number): string {
  return new Intl.NumberFormat('id-ID').format(Math.round(value));
}

export function formatRevenueTriliun(miliar: number): string {
  if (miliar >= 1000) {
    return `Rp ${(miliar / 1000).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} T`;
  }
  return `Rp ${miliar.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M`;
}
