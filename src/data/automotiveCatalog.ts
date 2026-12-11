import { CarCategory, CarModel, PriceTier } from '../types/sales';

export const CAR_CATEGORIES: { id: CarCategory; label: string; description: string }[] = [
  { id: 'MPV', label: 'MPV', description: 'Multi Purpose Vehicle' },
  { id: 'SUV', label: 'SUV', description: 'Sport Utility Vehicle' },
  { id: 'Sedan', label: 'Sedan', description: 'Eksekutif & Kompak' },
];

export const PRICE_TIERS: {
  id: PriceTier;
  label: string;
  shortLabel: string;
  rangeLabel: string;
  color: string;
}[] = [
  {
    id: 'ENTRY',
    label: 'Ekonomis (< Rp 300 jt)',
    shortLabel: '< 300 Jt',
    rangeLabel: 'Rp 150–299 jt',
    color: '#10B981',
  },
  {
    id: 'MID',
    label: 'Menengah (Rp 300–500 jt)',
    shortLabel: '300–500 Jt',
    rangeLabel: 'Rp 300–500 jt',
    color: '#2563EB',
  },
  {
    id: 'UPPER_MID',
    label: 'Menengah Atas (Rp 500–800 jt)',
    shortLabel: '500–800 Jt',
    rangeLabel: 'Rp 501–800 jt',
    color: '#D97706',
  },
  {
    id: 'PREMIUM',
    label: 'Premium (> Rp 800 jt)',
    shortLabel: '> 800 Jt',
    rangeLabel: '> Rp 800 jt',
    color: '#E11D48',
  },
];

export function getPriceTier(priceJuta: number): PriceTier {
  if (priceJuta < 300) return 'ENTRY';
  if (priceJuta <= 500) return 'MID';
  if (priceJuta <= 800) return 'UPPER_MID';
  return 'PREMIUM';
}

export function formatPriceJuta(priceJuta: number): string {
  if (!Number.isFinite(priceJuta) || priceJuta <= 0) return 'Rp 0 jt';
  if (priceJuta >= 1000) {
    return `Rp ${(priceJuta / 1000).toLocaleString('id-ID', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} M`;
  }
  return `Rp ${Math.round(priceJuta).toLocaleString('id-ID')} jt`;
}

export const AUTOMOTIVE_MODELS: CarModel[] = [
  // MPV
  { id: 'toyota-avanza', name: 'Avanza', brand: 'Toyota', category: 'MPV', avgPriceJuta: 272, baseWeight: 1.55, yoyTrend: 6.4 },
  { id: 'toyota-innova-zenix', name: 'Innova Zenix', brand: 'Toyota', category: 'MPV', avgPriceJuta: 495, baseWeight: 1.38, yoyTrend: 14.2 },
  { id: 'mitsubishi-xpander', name: 'Xpander', brand: 'Mitsubishi', category: 'MPV', avgPriceJuta: 298, baseWeight: 1.18, yoyTrend: 5.1 },
  { id: 'daihatsu-sigra', name: 'Sigra', brand: 'Daihatsu', category: 'MPV', avgPriceJuta: 168, baseWeight: 1.24, yoyTrend: 3.8 },
  { id: 'daihatsu-xenia', name: 'Xenia', brand: 'Daihatsu', category: 'MPV', avgPriceJuta: 245, baseWeight: 0.72, yoyTrend: -1.4 },
  { id: 'suzuki-ertiga', name: 'Ertiga Hybrid', brand: 'Suzuki', category: 'MPV', avgPriceJuta: 282, baseWeight: 0.65, yoyTrend: 4.5 },
  { id: 'hyundai-stargazer', name: 'Stargazer', brand: 'Hyundai', category: 'MPV', avgPriceJuta: 305, baseWeight: 0.62, yoyTrend: 11.6 },
  { id: 'wuling-confero', name: 'Confero S', brand: 'Wuling', category: 'MPV', avgPriceJuta: 215, baseWeight: 0.41, yoyTrend: -2.8 },

  // SUV
  { id: 'toyota-rush', name: 'Rush', brand: 'Toyota', category: 'SUV', avgPriceJuta: 302, baseWeight: 1.08, yoyTrend: 4.9 },
  { id: 'toyota-fortuner', name: 'Fortuner', brand: 'Toyota', category: 'SUV', avgPriceJuta: 635, baseWeight: 0.76, yoyTrend: 8.7 },
  { id: 'honda-hrv', name: 'HR-V', brand: 'Honda', category: 'SUV', avgPriceJuta: 425, baseWeight: 0.94, yoyTrend: 9.3 },
  { id: 'honda-brv', name: 'BR-V N7X', brand: 'Honda', category: 'SUV', avgPriceJuta: 328, baseWeight: 0.64, yoyTrend: 3.2 },
  { id: 'honda-crv', name: 'CR-V Hybrid', brand: 'Honda', category: 'SUV', avgPriceJuta: 795, baseWeight: 0.36, yoyTrend: 16.5 },
  { id: 'mitsubishi-pajero', name: 'Pajero Sport', brand: 'Mitsubishi', category: 'SUV', avgPriceJuta: 645, baseWeight: 0.68, yoyTrend: 6.1 },
  { id: 'mitsubishi-xforce', name: 'Xforce', brand: 'Mitsubishi', category: 'SUV', avgPriceJuta: 412, baseWeight: 0.52, yoyTrend: 18.4 },
  { id: 'suzuki-xl7', name: 'XL7 Hybrid', brand: 'Suzuki', category: 'SUV', avgPriceJuta: 295, baseWeight: 0.61, yoyTrend: 7.4 },
  { id: 'hyundai-creta', name: 'Creta', brand: 'Hyundai', category: 'SUV', avgPriceJuta: 375, baseWeight: 0.54, yoyTrend: 8.1 },
  { id: 'chery-omoda5', name: 'Omoda 5', brand: 'Chery', category: 'SUV', avgPriceJuta: 398, baseWeight: 0.44, yoyTrend: 24.6 },
  { id: 'wuling-almaz', name: 'Almaz RS', brand: 'Wuling', category: 'SUV', avgPriceJuta: 418, baseWeight: 0.35, yoyTrend: 5.2 },

  // Sedan
  { id: 'honda-civic', name: 'Civic RS', brand: 'Honda', category: 'Sedan', avgPriceJuta: 618, baseWeight: 0.34, yoyTrend: 9.8 },
  { id: 'honda-city', name: 'City Sedan', brand: 'Honda', category: 'Sedan', avgPriceJuta: 402, baseWeight: 0.24, yoyTrend: 2.1 },
  { id: 'toyota-camry', name: 'Camry Hybrid', brand: 'Toyota', category: 'Sedan', avgPriceJuta: 938, baseWeight: 0.26, yoyTrend: 11.3 },
  { id: 'toyota-vios', name: 'Vios', brand: 'Toyota', category: 'Sedan', avgPriceJuta: 368, baseWeight: 0.29, yoyTrend: -1.9 },
  { id: 'byd-seal', name: 'Seal EV', brand: 'BYD', category: 'Sedan', avgPriceJuta: 665, baseWeight: 0.38, yoyTrend: 42.5 },
  { id: 'bmw-320i', name: '320i M Sport', brand: 'BMW', category: 'Sedan', avgPriceJuta: 1045, baseWeight: 0.19, yoyTrend: 12.7 },
  { id: 'mercedes-c200', name: 'C200 Avantgarde', brand: 'Mercedes-Benz', category: 'Sedan', avgPriceJuta: 1090, baseWeight: 0.16, yoyTrend: 8.4 },
];

export const CATEGORY_COLORS: Record<CarCategory, string> = {
  MPV: '#2563EB',
  SUV: '#0F766E',
  Sedan: '#D97706',
};
