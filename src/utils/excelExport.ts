import * as XLSX from 'xlsx';
import { AUTOMOTIVE_MODELS, PRICE_TIERS, getPriceTier } from '../data/automotiveCatalog';
import { INDONESIA_CITIES, INDONESIA_PROVINCES } from '../data/indonesiaRegions';
import { CarCategory, SalesRecord } from '../types/sales';

export type ExportFormat = 'xlsx' | 'ods' | 'csv';

function buildExportSheets(records: SalesRecord[], scopeLabel: string) {
  // Sheet 1: Ringkasan per Kota & Provinsi
  const regionMap = new Map<
    string,
    {
      provinceName: string;
      cityName: string;
      units: number;
      revenueMiliar: number;
      weightedYoySum: number;
      catUnits: Record<CarCategory, number>;
      brandUnits: Map<string, number>;
    }
  >();

  for (const r of records) {
    const entry = regionMap.get(r.cityId) ?? {
      provinceName: r.provinceName,
      cityName: r.cityName,
      units: 0,
      revenueMiliar: 0,
      weightedYoySum: 0,
      catUnits: { MPV: 0, SUV: 0, Sedan: 0 },
      brandUnits: new Map(),
    };
    entry.units += r.units;
    entry.revenueMiliar += r.revenueMiliar;
    entry.weightedYoySum += r.yoyGrowth * r.units;
    entry.catUnits[r.category] += r.units;
    entry.brandUnits.set(r.brand, (entry.brandUnits.get(r.brand) ?? 0) + r.units);
    regionMap.set(r.cityId, entry);
  }

  const regionRows = Array.from(regionMap.values())
    .sort((a, b) => b.units - a.units)
    .map((item) => {
      const topCat = (['MPV', 'SUV', 'Sedan'] as CarCategory[]).sort(
        (a, b) => item.catUnits[b] - item.catUnits[a]
      )[0];
      let topBrand = '-';
      let topBrandUnits = -1;
      item.brandUnits.forEach((u, b) => {
        if (u > topBrandUnits) {
          topBrandUnits = u;
          topBrand = b;
        }
      });

      return {
        'Cakupan Filter': scopeLabel,
        Provinsi: item.provinceName,
        'Kota / Kabupaten': item.cityName,
        'Total Unit': item.units,
        'MPV (Unit)': item.catUnits.MPV,
        'SUV (Unit)': item.catUnits.SUV,
        'Sedan (Unit)': item.catUnits.Sedan,
        'Kategori Utama': topCat,
        'Merek Terlaris': topBrand,
        'Harga Rata-rata (Rp Juta)': Number(
          (item.units > 0 ? (item.revenueMiliar * 1000) / item.units : 0).toFixed(1)
        ),
        'Estimasi Nilai (Rp Miliar)': Number(item.revenueMiliar.toFixed(2)),
        'Rata-rata YoY (%)': Number((item.units > 0 ? item.weightedYoySum / item.units : 0).toFixed(1)),
      };
    });

  // Sheet 2: Ringkasan Kategori, Merek & Model
  const modelMap = new Map<
    string,
    {
      category: CarCategory;
      brand: string;
      modelName: string;
      units: number;
      revenueMiliar: number;
      weightedYoySum: number;
    }
  >();

  for (const r of records) {
    const entry = modelMap.get(r.modelId) ?? {
      category: r.category,
      brand: r.brand,
      modelName: r.modelName,
      units: 0,
      revenueMiliar: 0,
      weightedYoySum: 0,
    };
    entry.units += r.units;
    entry.revenueMiliar += r.revenueMiliar;
    entry.weightedYoySum += r.yoyGrowth * r.units;
    modelMap.set(r.modelId, entry);
  }

  const totalModelUnits = Array.from(modelMap.values()).reduce((s, x) => s + x.units, 0) || 1;
  const modelRows = Array.from(modelMap.values())
    .sort((a, b) => b.units - a.units)
    .map((m) => {
      const avgPrice = m.units > 0 ? (m.revenueMiliar * 1000) / m.units : 0;
      const tierLabel = PRICE_TIERS.find((t) => t.id === getPriceTier(avgPrice))?.shortLabel ?? '-';
      return {
        Kategori: m.category,
        Merek: m.brand,
        Model: m.modelName,
        'Total Unit': m.units,
        'Pangsa Pasar (%)': Number(((m.units / totalModelUnits) * 100).toFixed(2)),
        'Harga OTR Rata-rata (Rp Juta)': Number(avgPrice.toFixed(1)),
        'Segmen Harga': tierLabel,
        'Estimasi Nilai (Rp Miliar)': Number(m.revenueMiliar.toFixed(2)),
        'YoY (%)': Number((m.units > 0 ? m.weightedYoySum / m.units : 0).toFixed(1)),
      };
    });

  // Sheet 3: Detail Transaksi Lengkap
  const tierShortMap = new Map(PRICE_TIERS.map((t) => [t.id, t.shortLabel]));
  const detailRows = records.map((r) => ({
    Kode_Provinsi: r.provinceId,
    Provinsi: r.provinceName,
    Kota_Kabupaten: r.cityName,
    Kategori: r.category,
    Merek: r.brand,
    Model: r.modelName,
    Kuartal: r.quarter,
    Unit_Terjual: r.units,
    Harga_OTR_Juta: r.unitPriceJuta,
    Segmen_Harga: tierShortMap.get(r.priceTier) ?? r.priceTier,
    Estimasi_Nilai_Miliar: r.revenueMiliar,
    Pertumbuhan_YoY_Persen: r.yoyGrowth,
  }));

  return { regionRows, modelRows, detailRows };
}

function triggerUtf8BlobDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([`\uFEFF${content}`], { type: `${mimeType};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSalesData(
  records: SalesRecord[],
  scopeLabel: string,
  scopeSlug: string,
  format: ExportFormat = 'xlsx'
): void {
  const { regionRows, modelRows, detailRows } = buildExportSheets(records, scopeLabel);

  if (format === 'csv') {
    const wsCsv = XLSX.utils.json_to_sheet(detailRows.length > 0 ? detailRows : regionRows);
    const csvText = XLSX.utils.sheet_to_csv(wsCsv);
    triggerUtf8BlobDownload(
      csvText,
      `auto-heatmap-spreadsheet-${scopeSlug}-2026.csv`,
      'text/csv'
    );
    return;
  }

  const wb = XLSX.utils.book_new();

  const wsRegion = XLSX.utils.json_to_sheet(regionRows);
  wsRegion['!cols'] = [
    { wch: 24 },
    { wch: 24 },
    { wch: 28 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 15 },
    { wch: 16 },
    { wch: 24 },
    { wch: 24 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsRegion, 'Ringkasan Wilayah');

  const wsModel = XLSX.utils.json_to_sheet(modelRows);
  wsModel['!cols'] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 22 },
    { wch: 14 },
    { wch: 16 },
    { wch: 26 },
    { wch: 15 },
    { wch: 24 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsModel, 'Merek & Model');

  const wsDetail = XLSX.utils.json_to_sheet(detailRows);
  wsDetail['!cols'] = [
    { wch: 14 },
    { wch: 24 },
    { wch: 28 },
    { wch: 12 },
    { wch: 16 },
    { wch: 20 },
    { wch: 10 },
    { wch: 14 },
    { wch: 16 },
    { wch: 15 },
    { wch: 22 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail Penjualan');

  if (format === 'ods') {
    XLSX.writeFile(wb, `auto-heatmap-spreadsheet-${scopeSlug}-2026.ods`, { bookType: 'ods' });
  } else {
    XLSX.writeFile(wb, `auto-heatmap-penjualan-${scopeSlug}-2026.xlsx`, { bookType: 'xlsx' });
  }
}

export function exportSalesToExcel(
  records: SalesRecord[],
  scopeLabel: string,
  scopeSlug: string
): void {
  exportSalesData(records, scopeLabel, scopeSlug, 'xlsx');
}

const QUARTER_DATE_MAP: Record<'Q1' | 'Q2' | 'Q3' | 'Q4', string> = {
  Q1: '2026-01-01',
  Q2: '2026-04-01',
  Q3: '2026-07-01',
  Q4: '2026-10-01',
};

export function exportForLookerStudio(records: SalesRecord[], scopeSlug: string): number {
  const provinceMap = new Map(INDONESIA_PROVINCES.map((p) => [p.id, p]));
  const cityMap = new Map(INDONESIA_CITIES.map((c) => [c.id, c]));
  const tierLabelMap = new Map(PRICE_TIERS.map((t) => [t.id, t.label]));

  const rows = records.map((r) => {
    const prov = provinceMap.get(r.provinceId);
    const city = cityMap.get(r.cityId);
    const lat = city?.lat ?? 0;
    const lng = city?.lng ?? 0;
    const otrIdr = Math.round(r.unitPriceJuta * 1_000_000);
    const totalRevenueIdr = Math.round(r.revenueMiliar * 1_000_000_000);

    return {
      Date: QUARTER_DATE_MAP[r.quarter],
      Quarter: `2026-${r.quarter}`,
      Country: 'Indonesia',
      Island_Group: prov?.islandGroup ?? 'Lainnya',
      Province_ISO: r.provinceId,
      Province: r.provinceName,
      City: r.cityName,
      Latitude: lat,
      Longitude: lng,
      Lat_Lng: `${lat},${lng}`,
      Category: r.category,
      Brand: r.brand,
      Model: r.modelName,
      Price_Tier: tierLabelMap.get(r.priceTier) ?? r.priceTier,
      Units_Sold: r.units,
      OTR_Price_IDR: otrIdr,
      Total_Revenue_IDR: totalRevenueIdr,
      YoY_Growth_Rate: Number((r.yoyGrowth / 100).toFixed(4)),
    };
  });

  if (rows.length === 0) return 0;

  const ws = XLSX.utils.json_to_sheet(rows);
  const csvText = XLSX.utils.sheet_to_csv(ws);
  triggerUtf8BlobDownload(
    csvText,
    `auto-heatmap-looker-studio-${scopeSlug}-2026.csv`,
    'text/csv'
  );
  return rows.length;
}

export function downloadLookMLView(): void {
  const lkml = `view: auto_heatmap_sales {
  sql_table_name: \`your_project.your_dataset.auto_heatmap_sales\` ;;

  dimension_group: period {
    type: time
    timeframes: [raw, date, quarter, year]
    convert_tz: no
    datatype: date
    sql: \${TABLE}.Date ;;
  }

  dimension: quarter_label {
    type: string
    sql: \${TABLE}.Quarter ;;
  }

  dimension: country {
    type: string
    map_layer_name: countries
    sql: \${TABLE}.Country ;;
  }

  dimension: island_group {
    type: string
    sql: \${TABLE}.Island_Group ;;
  }

  dimension: province_iso {
    type: string
    sql: \${TABLE}.Province_ISO ;;
  }

  dimension: province {
    type: string
    sql: \${TABLE}.Province ;;
  }

  dimension: city {
    type: string
    sql: \${TABLE}.City ;;
  }

  dimension: location {
    type: location
    sql_latitude: \${TABLE}.Latitude ;;
    sql_longitude: \${TABLE}.Longitude ;;
  }

  dimension: category {
    type: string
    sql: \${TABLE}.Category ;;
  }

  dimension: brand {
    type: string
    sql: \${TABLE}.Brand ;;
  }

  dimension: model {
    type: string
    sql: \${TABLE}.Model ;;
  }

  dimension: price_tier {
    type: string
    sql: \${TABLE}.Price_Tier ;;
  }

  measure: total_units_sold {
    type: sum
    sql: \${TABLE}.Units_Sold ;;
    value_format_name: decimal_0
  }

  measure: total_revenue_idr {
    type: sum
    sql: \${TABLE}.Total_Revenue_IDR ;;
    value_format: "\\"Rp \\"#,##0"
  }

  measure: avg_otr_price_idr {
    type: number
    sql: SAFE_DIVIDE(\${total_revenue_idr}, \${total_units_sold}) ;;
    value_format: "\\"Rp \\"#,##0"
  }

  measure: avg_yoy_growth {
    type: average
    sql: \${TABLE}.YoY_Growth_Rate ;;
    value_format_name: percent_1
  }
}
`;

  triggerUtf8BlobDownload(lkml, 'auto_heatmap_sales.view.lkml', 'text/plain');
}

export async function copySalesForSpreadsheet(
  records: SalesRecord[],
  scopeLabel: string
): Promise<number> {
  const { regionRows } = buildExportSheets(records, scopeLabel);
  if (regionRows.length === 0) return 0;

  const headers = Object.keys(regionRows[0]);
  const lines = [
    headers.join('\t'),
    ...regionRows.map((row) =>
      headers
        .map((key) => String((row as Record<string, unknown>)[key] ?? '').replace(/[\t\r\n]+/g, ' '))
        .join('\t')
    ),
  ];
  const tsv = lines.join('\n');

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(tsv);
  } else {
    const textarea = document.createElement('textarea');
    textarea.value = tsv;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }

  return regionRows.length;
}

export function downloadTemplateFile(format: ExportFormat = 'xlsx'): void {
  const sampleRows = [
    {
      Kode_Provinsi: 'ID-JK',
      Nama_Provinsi: 'DKI Jakarta',
      Kota_Kabupaten: 'Jakarta Selatan',
      Kategori: 'MPV',
      Merek: 'Toyota',
      Model: 'Innova Zenix',
      Kuartal: 'Q1',
      Unit_Terjual: 845,
      Harga_OTR_Juta: 490,
      Estimasi_Nilai_Miliar: 414.05,
      Pertumbuhan_YoY_Persen: 12.4,
    },
    {
      Kode_Provinsi: 'ID-JB',
      Nama_Provinsi: 'Jawa Barat',
      Kota_Kabupaten: 'Kota Bandung',
      Kategori: 'SUV',
      Merek: 'Honda',
      Model: 'HR-V',
      Kuartal: 'Q1',
      Unit_Terjual: 512,
      Harga_OTR_Juta: 425,
      Estimasi_Nilai_Miliar: 217.6,
      Pertumbuhan_YoY_Persen: 9.8,
    },
    {
      Kode_Provinsi: 'ID-JI',
      Nama_Provinsi: 'Jawa Timur',
      Kota_Kabupaten: 'Kota Surabaya',
      Kategori: 'Sedan',
      Merek: 'BYD',
      Model: 'Seal EV',
      Kuartal: 'Q2',
      Unit_Terjual: 240,
      Harga_OTR_Juta: 665,
      Estimasi_Nilai_Miliar: 159.6,
      Pertumbuhan_YoY_Persen: 38.5,
    },
    {
      Kode_Provinsi: 'ID-SU',
      Nama_Provinsi: 'Sumatera Utara',
      Kota_Kabupaten: 'Kota Medan',
      Kategori: 'SUV',
      Merek: 'Mitsubishi',
      Model: 'Pajero Sport',
      Kuartal: 'Q2',
      Unit_Terjual: 315,
      Harga_OTR_Juta: 664,
      Estimasi_Nilai_Miliar: 209.16,
      Pertumbuhan_YoY_Persen: 6.2,
    },
  ];

  const wsTemplate = XLSX.utils.json_to_sheet(sampleRows);

  if (format === 'csv') {
    const csvText = XLSX.utils.sheet_to_csv(wsTemplate);
    triggerUtf8BlobDownload(csvText, 'Template_Spreadsheet_Auto_HeatMap.csv', 'text/csv');
    return;
  }

  const wb = XLSX.utils.book_new();
  wsTemplate['!cols'] = [
    { wch: 15 },
    { wch: 24 },
    { wch: 28 },
    { wch: 12 },
    { wch: 16 },
    { wch: 22 },
    { wch: 10 },
    { wch: 14 },
    { wch: 16 },
    { wch: 22 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTemplate, 'Template_Input');

  // Sheet 2: Panduan Pengisian
  const guideRows = [
    { Kolom: 'Kode_Provinsi', Keterangan: 'Kode ISO provinsi (mis. ID-JK, ID-JB, ID-JI). Lihat sheet Daftar_Wilayah.', Wajib: 'Ya' },
    { Kolom: 'Nama_Provinsi', Keterangan: 'Nama provinsi sesuai referensi (mis. DKI Jakarta, Jawa Barat).', Wajib: 'Ya' },
    { Kolom: 'Kota_Kabupaten', Keterangan: 'Nama Kota atau Kabupaten di dalam provinsi tersebut.', Wajib: 'Ya' },
    { Kolom: 'Kategori', Keterangan: 'Salah satu dari: MPV, SUV, atau Sedan.', Wajib: 'Ya' },
    { Kolom: 'Merek', Keterangan: 'Nama merek mobil (mis. Toyota, Honda, Mitsubishi, BYD, BMW, dll).', Wajib: 'Ya' },
    { Kolom: 'Model', Keterangan: 'Nama model mobil (mis. Avanza, Innova Zenix, HR-V, Civic RS).', Wajib: 'Ya' },
    { Kolom: 'Kuartal', Keterangan: 'Periode kuartal: Q1, Q2, Q3, atau Q4.', Wajib: 'Ya' },
    { Kolom: 'Unit_Terjual', Keterangan: 'Angka bulat jumlah unit terjual.', Wajib: 'Ya' },
    { Kolom: 'Harga_OTR_Juta', Keterangan: 'Harga OTR satuan dalam Rp Juta (mis. 272 untuk Rp 272 juta). Dihitung otomatis jika kosong.', Wajib: 'Opsional' },
    { Kolom: 'Estimasi_Nilai_Miliar', Keterangan: 'Total nilai transaksi dalam Rp Miliar (otomatis dari Unit x Harga OTR jika kosong).', Wajib: 'Opsional' },
    { Kolom: 'Pertumbuhan_YoY_Persen', Keterangan: 'Persentase pertumbuhan Year-on-Year (mis. 8.5 atau -2.1).', Wajib: 'Opsional' },
  ];
  const wsGuide = XLSX.utils.json_to_sheet(guideRows);
  wsGuide['!cols'] = [{ wch: 24 }, { wch: 68 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Panduan_Pengisian');

  // Sheet 3: Daftar Wilayah Resmi (34 Provinsi & semua Kota/Kabupaten)
  const provinceNameMap = new Map(INDONESIA_PROVINCES.map((p) => [p.id, p]));
  const regionRefRows = INDONESIA_CITIES.map((c) => {
    const prov = provinceNameMap.get(c.provinceId);
    return {
      Kode_Provinsi: c.provinceId,
      Nama_Provinsi: prov?.name ?? '',
      Gugus_Kepulauan: prov?.islandGroup ?? '',
      ID_Kota_Kab: c.id,
      Nama_Kota_Kabupaten: c.name,
    };
  });
  const wsRefRegions = XLSX.utils.json_to_sheet(regionRefRows);
  wsRefRegions['!cols'] = [{ wch: 15 }, { wch: 26 }, { wch: 22 }, { wch: 22 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, wsRefRegions, 'Daftar_Wilayah');

  // Sheet 4: Daftar Kategori, Merek & Model
  const catalogRefRows = AUTOMOTIVE_MODELS.map((m) => ({
    Kategori: m.category,
    Merek: m.brand,
    Model: m.name,
    'Harga Rata-Rata (Rp Juta)': m.avgPriceJuta,
  }));
  const wsRefCatalog = XLSX.utils.json_to_sheet(catalogRefRows);
  wsRefCatalog['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 22 }, { wch: 26 }];
  XLSX.utils.book_append_sheet(wb, wsRefCatalog, 'Daftar_Katalog');

  if (format === 'ods') {
    XLSX.writeFile(wb, 'Template_Spreadsheet_Auto_HeatMap.ods', { bookType: 'ods' });
  } else {
    XLSX.writeFile(wb, 'Template_Excel_Auto_HeatMap.xlsx', { bookType: 'xlsx' });
  }
}

export function downloadExcelTemplate(): void {
  downloadTemplateFile('xlsx');
}

export async function parseUploadedSpreadsheetFile(file: File): Promise<SalesRecord[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', codepage: 65001 });
  const sheetName = wb.SheetNames.includes('Template_Input')
    ? 'Template_Input'
    : wb.SheetNames.includes('Detail Penjualan')
      ? 'Detail Penjualan'
      : wb.SheetNames[0];

  const ws = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);

  const provinceById = new Map(INDONESIA_PROVINCES.map((p) => [p.id.toLowerCase(), p]));
  const provinceByName = new Map(INDONESIA_PROVINCES.map((p) => [p.name.toLowerCase(), p]));
  const cityByName = new Map(INDONESIA_CITIES.map((c) => [c.name.toLowerCase(), c]));
  const modelByName = new Map(
    AUTOMOTIVE_MODELS.map((m) => [`${m.brand.toLowerCase()} ${m.name.toLowerCase()}`, m])
  );

  const parsed: SalesRecord[] = [];

  for (const rawRow of rawRows) {
    // Normalize keys in case CSV headers include BOM or extra whitespace
    const row: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawRow)) {
      row[k.replace(/^\uFEFF/, '').trim()] = v;
    }

    const rawProvCode = String(row['Kode_Provinsi'] ?? '').trim().toLowerCase();
    const rawProvName = String(row['Nama_Provinsi'] ?? row['Provinsi'] ?? '').trim().toLowerCase();
    const prov = provinceById.get(rawProvCode) || provinceByName.get(rawProvName);
    if (!prov) continue;

    const rawCityName = String(row['Kota_Kabupaten'] ?? row['Kota / Kabupaten'] ?? '').trim();
    const matchedCity =
      cityByName.get(rawCityName.toLowerCase()) ||
      INDONESIA_CITIES.find(
        (c) =>
          c.provinceId === prov.id &&
          c.name.toLowerCase().includes(rawCityName.toLowerCase())
      ) ||
      INDONESIA_CITIES.find((c) => c.provinceId === prov.id);

    if (!matchedCity) continue;

    const rawCat = String(row['Kategori'] ?? 'MPV').trim();
    const category: CarCategory =
      rawCat.toLowerCase() === 'suv'
        ? 'SUV'
        : rawCat.toLowerCase() === 'sedan'
          ? 'Sedan'
          : 'MPV';

    const brand = String(row['Merek'] ?? 'Lainnya').trim();
    const modelName = String(row['Model'] ?? 'Standar').trim();
    const matchedModel = modelByName.get(`${brand.toLowerCase()} ${modelName.toLowerCase()}`);

    const rawQ = String(row['Kuartal'] ?? 'Q1').trim().toUpperCase();
    const quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4' =
      rawQ === 'Q2' || rawQ === 'Q3' || rawQ === 'Q4' ? rawQ : 'Q1';

    const units = Math.max(0, Math.round(Number(row['Unit_Terjual'] ?? row['Total Unit'] ?? 0)));
    if (units <= 0) continue;

    const defaultAvgPrice = matchedModel?.avgPriceJuta ?? 320;
    const rawUnitPrice = Number(row['Harga_OTR_Juta'] ?? row['Harga_Juta'] ?? 0);
    const rawRev = Number(row['Estimasi_Nilai_Miliar'] ?? 0);

    const unitPriceJuta =
      Number.isFinite(rawUnitPrice) && rawUnitPrice > 0
        ? Math.round(rawUnitPrice)
        : Number.isFinite(rawRev) && rawRev > 0
          ? Math.round((rawRev * 1000) / units)
          : defaultAvgPrice;

    const revenueMiliar =
      Number.isFinite(rawRev) && rawRev > 0
        ? rawRev
        : Number(((units * unitPriceJuta) / 1000).toFixed(2));

    const yoyGrowth = Number(row['Pertumbuhan_YoY_Persen'] ?? 5.0);

    parsed.push({
      provinceId: prov.id,
      provinceName: prov.name,
      cityId: matchedCity.id,
      cityName: rawCityName || matchedCity.name,
      category,
      brand,
      modelId: matchedModel?.id ?? `${brand.toLowerCase()}-${modelName.toLowerCase().replace(/\s+/g, '-')}`,
      modelName,
      quarter,
      units,
      unitPriceJuta,
      priceTier: getPriceTier(unitPriceJuta),
      revenueMiliar: Number.isFinite(revenueMiliar) ? revenueMiliar : 0,
      yoyGrowth: Number.isFinite(yoyGrowth) ? yoyGrowth : 0,
    });
  }

  return parsed;
}

export const parseUploadedExcelTemplate = parseUploadedSpreadsheetFile;
