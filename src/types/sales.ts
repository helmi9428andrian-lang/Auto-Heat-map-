export type CarCategory = 'MPV' | 'SUV' | 'Sedan';

export type QuarterFilter = 'ALL' | 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type PriceTier = 'ENTRY' | 'MID' | 'UPPER_MID' | 'PREMIUM';

export type PriceTierFilter = 'ALL' | PriceTier;

export interface CarModel {
  id: string;
  name: string;
  brand: string;
  category: CarCategory;
  avgPriceJuta: number;
  baseWeight: number;
  yoyTrend: number;
}

export interface ProvinceMeta {
  id: string;
  name: string;
  islandGroup:
    | 'Sumatera'
    | 'Jawa'
    | 'Bali & Nusa Tenggara'
    | 'Kalimantan'
    | 'Sulawesi'
    | 'Maluku & Papua';
  marketShareWeight: number;
  categoryBias: Record<CarCategory, number>;
  yoyBase: number;
}

export interface CityMeta {
  id: string;
  name: string;
  provinceId: string;
  lat: number;
  lng: number;
  weight: number;
  isCapital?: boolean;
  sedanBoost?: number;
  suvBoost?: number;
}

export interface SalesRecord {
  provinceId: string;
  provinceName: string;
  cityId: string;
  cityName: string;
  category: CarCategory;
  brand: string;
  modelId: string;
  modelName: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  units: number;
  unitPriceJuta: number;
  priceTier: PriceTier;
  revenueMiliar: number;
  yoyGrowth: number;
}

export interface AggregatedMetric {
  units: number;
  revenueMiliar: number;
  yoyGrowth: number;
}
