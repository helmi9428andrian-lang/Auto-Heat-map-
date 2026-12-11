import { CityMeta, ProvinceMeta } from '../types/sales';

export const INDONESIA_PROVINCES: ProvinceMeta[] = [
  { id: 'ID-JK', name: 'DKI Jakarta', islandGroup: 'Jawa', marketShareWeight: 0.215, categoryBias: { MPV: 0.44, SUV: 0.36, Sedan: 0.20 }, yoyBase: 9.2 },
  { id: 'ID-JB', name: 'Jawa Barat', islandGroup: 'Jawa', marketShareWeight: 0.148, categoryBias: { MPV: 0.54, SUV: 0.34, Sedan: 0.12 }, yoyBase: 8.4 },
  { id: 'ID-JI', name: 'Jawa Timur', islandGroup: 'Jawa', marketShareWeight: 0.124, categoryBias: { MPV: 0.55, SUV: 0.34, Sedan: 0.11 }, yoyBase: 7.8 },
  { id: 'ID-JT', name: 'Jawa Tengah', islandGroup: 'Jawa', marketShareWeight: 0.088, categoryBias: { MPV: 0.59, SUV: 0.32, Sedan: 0.09 }, yoyBase: 6.5 },
  { id: 'ID-BT', name: 'Banten', islandGroup: 'Jawa', marketShareWeight: 0.068, categoryBias: { MPV: 0.49, SUV: 0.36, Sedan: 0.15 }, yoyBase: 10.1 },
  { id: 'ID-SU', name: 'Sumatera Utara', islandGroup: 'Sumatera', marketShareWeight: 0.048, categoryBias: { MPV: 0.50, SUV: 0.40, Sedan: 0.10 }, yoyBase: 6.9 },
  { id: 'ID-SN', name: 'Sulawesi Selatan', islandGroup: 'Sulawesi', marketShareWeight: 0.036, categoryBias: { MPV: 0.51, SUV: 0.40, Sedan: 0.09 }, yoyBase: 9.8 },
  { id: 'ID-RI', name: 'Riau', islandGroup: 'Sumatera', marketShareWeight: 0.031, categoryBias: { MPV: 0.46, SUV: 0.46, Sedan: 0.08 }, yoyBase: 7.5 },
  { id: 'ID-KI', name: 'Kalimantan Timur', islandGroup: 'Kalimantan', marketShareWeight: 0.030, categoryBias: { MPV: 0.38, SUV: 0.53, Sedan: 0.09 }, yoyBase: 15.4 },
  { id: 'ID-BA', name: 'Bali', islandGroup: 'Bali & Nusa Tenggara', marketShareWeight: 0.026, categoryBias: { MPV: 0.50, SUV: 0.37, Sedan: 0.13 }, yoyBase: 11.2 },
  { id: 'ID-SS', name: 'Sumatera Selatan', islandGroup: 'Sumatera', marketShareWeight: 0.024, categoryBias: { MPV: 0.49, SUV: 0.44, Sedan: 0.07 }, yoyBase: 5.9 },
  { id: 'ID-YO', name: 'DI Yogyakarta', islandGroup: 'Jawa', marketShareWeight: 0.021, categoryBias: { MPV: 0.54, SUV: 0.33, Sedan: 0.13 }, yoyBase: 8.1 },
  { id: 'ID-LA', name: 'Lampung', islandGroup: 'Sumatera', marketShareWeight: 0.019, categoryBias: { MPV: 0.56, SUV: 0.38, Sedan: 0.06 }, yoyBase: 6.2 },
  { id: 'ID-KR', name: 'Kepulauan Riau', islandGroup: 'Sumatera', marketShareWeight: 0.017, categoryBias: { MPV: 0.48, SUV: 0.39, Sedan: 0.13 }, yoyBase: 9.4 },
  { id: 'ID-KS', name: 'Kalimantan Selatan', islandGroup: 'Kalimantan', marketShareWeight: 0.015, categoryBias: { MPV: 0.43, SUV: 0.50, Sedan: 0.07 }, yoyBase: 7.9 },
  { id: 'ID-KB', name: 'Kalimantan Barat', islandGroup: 'Kalimantan', marketShareWeight: 0.014, categoryBias: { MPV: 0.47, SUV: 0.46, Sedan: 0.07 }, yoyBase: 6.4 },
  { id: 'ID-SB', name: 'Sumatera Barat', islandGroup: 'Sumatera', marketShareWeight: 0.013, categoryBias: { MPV: 0.53, SUV: 0.40, Sedan: 0.07 }, yoyBase: 5.3 },
  { id: 'ID-SA', name: 'Sulawesi Utara', islandGroup: 'Sulawesi', marketShareWeight: 0.011, categoryBias: { MPV: 0.50, SUV: 0.42, Sedan: 0.08 }, yoyBase: 8.6 },
  { id: 'ID-JA', name: 'Jambi', islandGroup: 'Sumatera', marketShareWeight: 0.010, categoryBias: { MPV: 0.48, SUV: 0.46, Sedan: 0.06 }, yoyBase: 5.8 },
  { id: 'ID-AC', name: 'Aceh', islandGroup: 'Sumatera', marketShareWeight: 0.009, categoryBias: { MPV: 0.52, SUV: 0.42, Sedan: 0.06 }, yoyBase: 4.7 },
  { id: 'ID-NB', name: 'Nusa Tenggara Barat', islandGroup: 'Bali & Nusa Tenggara', marketShareWeight: 0.0085, categoryBias: { MPV: 0.55, SUV: 0.38, Sedan: 0.07 }, yoyBase: 7.3 },
  { id: 'ID-KT', name: 'Kalimantan Tengah', islandGroup: 'Kalimantan', marketShareWeight: 0.0075, categoryBias: { MPV: 0.42, SUV: 0.52, Sedan: 0.06 }, yoyBase: 8.8 },
  { id: 'ID-PA', name: 'Papua', islandGroup: 'Maluku & Papua', marketShareWeight: 0.0068, categoryBias: { MPV: 0.36, SUV: 0.58, Sedan: 0.06 }, yoyBase: 7.1 },
  { id: 'ID-ST', name: 'Sulawesi Tengah', islandGroup: 'Sulawesi', marketShareWeight: 0.0062, categoryBias: { MPV: 0.45, SUV: 0.49, Sedan: 0.06 }, yoyBase: 10.4 },
  { id: 'ID-SG', name: 'Sulawesi Tenggara', islandGroup: 'Sulawesi', marketShareWeight: 0.0055, categoryBias: { MPV: 0.46, SUV: 0.48, Sedan: 0.06 }, yoyBase: 8.2 },
  { id: 'ID-BB', name: 'Kepulauan Bangka Belitung', islandGroup: 'Sumatera', marketShareWeight: 0.0050, categoryBias: { MPV: 0.51, SUV: 0.42, Sedan: 0.07 }, yoyBase: 4.1 },
  { id: 'ID-NT', name: 'Nusa Tenggara Timur', islandGroup: 'Bali & Nusa Tenggara', marketShareWeight: 0.0046, categoryBias: { MPV: 0.44, SUV: 0.51, Sedan: 0.05 }, yoyBase: 6.5 },
  { id: 'ID-BE', name: 'Bengkulu', islandGroup: 'Sumatera', marketShareWeight: 0.0042, categoryBias: { MPV: 0.52, SUV: 0.43, Sedan: 0.05 }, yoyBase: 4.9 },
  { id: 'ID-PB', name: 'Papua Barat', islandGroup: 'Maluku & Papua', marketShareWeight: 0.0038, categoryBias: { MPV: 0.38, SUV: 0.57, Sedan: 0.05 }, yoyBase: 6.8 },
  { id: 'ID-KU', name: 'Kalimantan Utara', islandGroup: 'Kalimantan', marketShareWeight: 0.0035, categoryBias: { MPV: 0.40, SUV: 0.54, Sedan: 0.06 }, yoyBase: 9.1 },
  { id: 'ID-GO', name: 'Gorontalo', islandGroup: 'Sulawesi', marketShareWeight: 0.0032, categoryBias: { MPV: 0.54, SUV: 0.40, Sedan: 0.06 }, yoyBase: 6.0 },
  { id: 'ID-MA', name: 'Maluku', islandGroup: 'Maluku & Papua', marketShareWeight: 0.0030, categoryBias: { MPV: 0.48, SUV: 0.46, Sedan: 0.06 }, yoyBase: 5.4 },
  { id: 'ID-MU', name: 'Maluku Utara', islandGroup: 'Maluku & Papua', marketShareWeight: 0.0028, categoryBias: { MPV: 0.43, SUV: 0.52, Sedan: 0.05 }, yoyBase: 11.8 },
  { id: 'ID-SR', name: 'Sulawesi Barat', islandGroup: 'Sulawesi', marketShareWeight: 0.0025, categoryBias: { MPV: 0.50, SUV: 0.45, Sedan: 0.05 }, yoyBase: 5.7 },
];

export const INDONESIA_CITIES: CityMeta[] = [
  // Aceh (ID-AC)
  { id: 'ac-banda-aceh', name: 'Kota Banda Aceh', provinceId: 'ID-AC', lat: 5.5483, lng: 95.3238, weight: 0.34, isCapital: true },
  { id: 'ac-aceh-besar', name: 'Kab. Aceh Besar', provinceId: 'ID-AC', lat: 5.448, lng: 95.485, weight: 0.12 },
  { id: 'ac-lhokseumawe', name: 'Kota Lhokseumawe', provinceId: 'ID-AC', lat: 5.1801, lng: 97.1507, weight: 0.16 },
  { id: 'ac-bireuen', name: 'Kab. Bireuen', provinceId: 'ID-AC', lat: 5.203, lng: 96.7009, weight: 0.10 },
  { id: 'ac-langsa', name: 'Kota Langsa', provinceId: 'ID-AC', lat: 4.4683, lng: 97.9683, weight: 0.11 },
  { id: 'ac-takengon', name: 'Kab. Aceh Tengah', provinceId: 'ID-AC', lat: 4.6272, lng: 96.8466, weight: 0.08 },
  { id: 'ac-meulaboh', name: 'Kab. Aceh Barat', provinceId: 'ID-AC', lat: 4.1363, lng: 96.1285, weight: 0.09 },

  // Sumatera Utara (ID-SU)
  { id: 'su-medan', name: 'Kota Medan', provinceId: 'ID-SU', lat: 3.5952, lng: 98.6722, weight: 0.42, isCapital: true, sedanBoost: 1.25 },
  { id: 'su-deli-serdang', name: 'Kab. Deli Serdang', provinceId: 'ID-SU', lat: 3.5164, lng: 98.8768, weight: 0.15 },
  { id: 'su-binjai', name: 'Kota Binjai', provinceId: 'ID-SU', lat: 3.6001, lng: 98.4854, weight: 0.08 },
  { id: 'su-pematangsiantar', name: 'Kota Pematangsiantar', provinceId: 'ID-SU', lat: 2.96, lng: 99.06, weight: 0.10 },
  { id: 'su-tebing-tinggi', name: 'Kota Tebing Tinggi', provinceId: 'ID-SU', lat: 3.3285, lng: 99.1625, weight: 0.06 },
  { id: 'su-asahan', name: 'Kab. Asahan (Kisaran)', provinceId: 'ID-SU', lat: 2.9815, lng: 99.6261, weight: 0.07 },
  { id: 'su-rantauprapat', name: 'Kab. Labuhanbatu', provinceId: 'ID-SU', lat: 2.0942, lng: 99.8322, weight: 0.06 },
  { id: 'su-padangsidimpuan', name: 'Kota Padangsidimpuan', provinceId: 'ID-SU', lat: 1.3667, lng: 99.2667, weight: 0.06 },

  // Sumatera Barat (ID-SB)
  { id: 'sb-padang', name: 'Kota Padang', provinceId: 'ID-SB', lat: -0.9471, lng: 100.4172, weight: 0.44, isCapital: true },
  { id: 'sb-bukittinggi', name: 'Kota Bukittinggi', provinceId: 'ID-SB', lat: -0.3055, lng: 100.3692, weight: 0.17 },
  { id: 'sb-payakumbuh', name: 'Kota Payakumbuh', provinceId: 'ID-SB', lat: -0.2167, lng: 100.6333, weight: 0.11 },
  { id: 'sb-pariaman', name: 'Kota Pariaman', provinceId: 'ID-SB', lat: -0.619, lng: 100.1205, weight: 0.09 },
  { id: 'sb-solok', name: 'Kota Solok', provinceId: 'ID-SB', lat: -0.8007, lng: 100.6542, weight: 0.10 },
  { id: 'sb-dharmasraya', name: 'Kab. Dharmasraya', provinceId: 'ID-SB', lat: -1.031, lng: 101.601, weight: 0.09 },

  // Riau (ID-RI)
  { id: 'ri-pekanbaru', name: 'Kota Pekanbaru', provinceId: 'ID-RI', lat: 0.5071, lng: 101.4478, weight: 0.48, isCapital: true, suvBoost: 1.15 },
  { id: 'ri-dumai', name: 'Kota Dumai', provinceId: 'ID-RI', lat: 1.667, lng: 101.45, weight: 0.15, suvBoost: 1.2 },
  { id: 'ri-bengkalis', name: 'Kab. Bengkalis (Duri)', provinceId: 'ID-RI', lat: 1.281, lng: 101.201, weight: 0.11 },
  { id: 'ri-kampar', name: 'Kab. Kampar', provinceId: 'ID-RI', lat: 0.335, lng: 101.025, weight: 0.10 },
  { id: 'ri-siak', name: 'Kab. Siak', provinceId: 'ID-RI', lat: 0.8012, lng: 102.0472, weight: 0.08 },
  { id: 'ri-inhil', name: 'Kab. Indragiri Hilir', provinceId: 'ID-RI', lat: -0.321, lng: 103.162, weight: 0.08 },

  // Kepulauan Riau (ID-KR)
  { id: 'kr-batam', name: 'Kota Batam', provinceId: 'ID-KR', lat: 1.0456, lng: 104.0305, weight: 0.64, sedanBoost: 1.25 },
  { id: 'kr-tanjungpinang', name: 'Kota Tanjungpinang', provinceId: 'ID-KR', lat: 0.9167, lng: 104.45, weight: 0.16, isCapital: true },
  { id: 'kr-bintan', name: 'Kab. Bintan', provinceId: 'ID-KR', lat: 1.095, lng: 104.585, weight: 0.09 },
  { id: 'kr-karimun', name: 'Kab. Karimun', provinceId: 'ID-KR', lat: 1.0, lng: 103.4333, weight: 0.08 },
  { id: 'kr-natuna', name: 'Kab. Natuna', provinceId: 'ID-KR', lat: 3.945, lng: 108.382, weight: 0.03 },

  // Jambi (ID-JA)
  { id: 'ja-jambi', name: 'Kota Jambi', provinceId: 'ID-JA', lat: -1.6101, lng: 103.6131, weight: 0.50, isCapital: true },
  { id: 'ja-muaro-jambi', name: 'Kab. Muaro Jambi', provinceId: 'ID-JA', lat: -1.495, lng: 103.845, weight: 0.14 },
  { id: 'ja-bungo', name: 'Kab. Bungo', provinceId: 'ID-JA', lat: -1.495, lng: 102.125, weight: 0.15, suvBoost: 1.2 },
  { id: 'ja-sarolangun', name: 'Kab. Sarolangun', provinceId: 'ID-JA', lat: -2.301, lng: 102.712, weight: 0.10 },
  { id: 'ja-sungai-penuh', name: 'Kota Sungai Penuh', provinceId: 'ID-JA', lat: -2.065, lng: 101.391, weight: 0.11 },

  // Sumatera Selatan (ID-SS)
  { id: 'ss-palembang', name: 'Kota Palembang', provinceId: 'ID-SS', lat: -2.9761, lng: 104.7754, weight: 0.48, isCapital: true },
  { id: 'ss-banyuasin', name: 'Kab. Banyuasin', provinceId: 'ID-SS', lat: -2.885, lng: 104.382, weight: 0.11 },
  { id: 'ss-prabumulih', name: 'Kota Prabumulih', provinceId: 'ID-SS', lat: -3.4328, lng: 104.2356, weight: 0.11 },
  { id: 'ss-muara-enim', name: 'Kab. Muara Enim', provinceId: 'ID-SS', lat: -3.655, lng: 103.775, weight: 0.10, suvBoost: 1.2 },
  { id: 'ss-lubuklinggau', name: 'Kota Lubuklinggau', provinceId: 'ID-SS', lat: -3.2967, lng: 102.8617, weight: 0.10 },
  { id: 'ss-lahat', name: 'Kab. Lahat', provinceId: 'ID-SS', lat: -3.7864, lng: 103.5419, weight: 0.10, suvBoost: 1.25 },

  // Bangka Belitung (ID-BB)
  { id: 'bb-pangkalpinang', name: 'Kota Pangkalpinang', provinceId: 'ID-BB', lat: -2.1316, lng: 106.1169, weight: 0.46, isCapital: true },
  { id: 'bb-bangka', name: 'Kab. Bangka (Sungailiat)', provinceId: 'ID-BB', lat: -1.8569, lng: 106.1186, weight: 0.18 },
  { id: 'bb-bangka-tengah', name: 'Kab. Bangka Tengah', provinceId: 'ID-BB', lat: -2.472, lng: 106.342, weight: 0.12 },
  { id: 'bb-belitung', name: 'Kab. Belitung', provinceId: 'ID-BB', lat: -2.7433, lng: 107.6386, weight: 0.24 },

  // Bengkulu (ID-BE)
  { id: 'be-bengkulu', name: 'Kota Bengkulu', provinceId: 'ID-BE', lat: -3.7928, lng: 102.2608, weight: 0.56, isCapital: true },
  { id: 'be-rejang-lebong', name: 'Kab. Rejang Lebong', provinceId: 'ID-BE', lat: -3.4703, lng: 102.5214, weight: 0.18 },
  { id: 'be-bengkulu-utara', name: 'Kab. Bengkulu Utara', provinceId: 'ID-BE', lat: -3.418, lng: 102.185, weight: 0.14 },
  { id: 'be-bengkulu-selatan', name: 'Kab. Bengkulu Selatan', provinceId: 'ID-BE', lat: -4.4631, lng: 102.9114, weight: 0.12 },

  // Lampung (ID-LA)
  { id: 'la-bandar-lampung', name: 'Kota Bandar Lampung', provinceId: 'ID-LA', lat: -5.4292, lng: 105.261, weight: 0.44, isCapital: true },
  { id: 'la-metro', name: 'Kota Metro', provinceId: 'ID-LA', lat: -5.1131, lng: 105.3067, weight: 0.15 },
  { id: 'la-lampung-selatan', name: 'Kab. Lampung Selatan', provinceId: 'ID-LA', lat: -5.662, lng: 105.588, weight: 0.14 },
  { id: 'la-lampung-tengah', name: 'Kab. Lampung Tengah', provinceId: 'ID-LA', lat: -4.9383, lng: 105.2175, weight: 0.15 },
  { id: 'la-lampung-utara', name: 'Kab. Lampung Utara', provinceId: 'ID-LA', lat: -4.8289, lng: 104.8806, weight: 0.12 },

  // DKI Jakarta (ID-JK) - All 6 Kota/Kabupaten Administrasi
  { id: 'jk-selatan', name: 'Jakarta Selatan', provinceId: 'ID-JK', lat: -6.278, lng: 106.805, weight: 0.28, sedanBoost: 1.45, suvBoost: 1.15 },
  { id: 'jk-pusat', name: 'Jakarta Pusat', provinceId: 'ID-JK', lat: -6.183, lng: 106.832, weight: 0.21, isCapital: true, sedanBoost: 1.35 },
  { id: 'jk-barat', name: 'Jakarta Barat', provinceId: 'ID-JK', lat: -6.165, lng: 106.752, weight: 0.19 },
  { id: 'jk-utara', name: 'Jakarta Utara', provinceId: 'ID-JK', lat: -6.125, lng: 106.875, weight: 0.16, suvBoost: 1.2 },
  { id: 'jk-timur', name: 'Jakarta Timur', provinceId: 'ID-JK', lat: -6.235, lng: 106.905, weight: 0.14 },
  { id: 'jk-kep-seribu', name: 'Kab. Kep. Seribu', provinceId: 'ID-JK', lat: -5.798, lng: 106.505, weight: 0.02 },

  // Banten (ID-BT) - All 8 Kota/Kabupaten
  { id: 'bt-tangsel', name: 'Kota Tangerang Selatan', provinceId: 'ID-BT', lat: -6.298, lng: 106.712, weight: 0.28, sedanBoost: 1.35 },
  { id: 'bt-tangerang', name: 'Kota Tangerang', provinceId: 'ID-BT', lat: -6.1783, lng: 106.6319, weight: 0.25 },
  { id: 'bt-kab-tangerang', name: 'Kab. Tangerang', provinceId: 'ID-BT', lat: -6.225, lng: 106.482, weight: 0.18 },
  { id: 'bt-serang', name: 'Kota Serang', provinceId: 'ID-BT', lat: -6.12, lng: 106.1503, weight: 0.10, isCapital: true },
  { id: 'bt-kab-serang', name: 'Kab. Serang', provinceId: 'ID-BT', lat: -6.192, lng: 106.032, weight: 0.06 },
  { id: 'bt-cilegon', name: 'Kota Cilegon', provinceId: 'ID-BT', lat: -6.0025, lng: 106.0111, weight: 0.07 },
  { id: 'bt-lebak', name: 'Kab. Lebak', provinceId: 'ID-BT', lat: -6.564, lng: 106.252, weight: 0.03 },
  { id: 'bt-pandeglang', name: 'Kab. Pandeglang', provinceId: 'ID-BT', lat: -6.309, lng: 106.106, weight: 0.03 },

  // Jawa Barat (ID-JB) - Comprehensive Kab/Kota
  { id: 'jb-bandung', name: 'Kota Bandung', provinceId: 'ID-JB', lat: -6.9175, lng: 107.6191, weight: 0.20, isCapital: true, sedanBoost: 1.25 },
  { id: 'jb-bekasi', name: 'Kota Bekasi', provinceId: 'ID-JB', lat: -6.2383, lng: 106.9756, weight: 0.16 },
  { id: 'jb-kab-bekasi', name: 'Kab. Bekasi', provinceId: 'ID-JB', lat: -6.265, lng: 107.145, weight: 0.10 },
  { id: 'jb-depok', name: 'Kota Depok', provinceId: 'ID-JB', lat: -6.4025, lng: 106.7942, weight: 0.11 },
  { id: 'jb-bogor', name: 'Kota Bogor', provinceId: 'ID-JB', lat: -6.5971, lng: 106.806, weight: 0.09 },
  { id: 'jb-kab-bogor', name: 'Kab. Bogor', provinceId: 'ID-JB', lat: -6.545, lng: 106.645, weight: 0.08 },
  { id: 'jb-kab-bandung', name: 'Kab. Bandung', provinceId: 'ID-JB', lat: -7.022, lng: 107.528, weight: 0.06 },
  { id: 'jb-cimahi', name: 'Kota Cimahi', provinceId: 'ID-JB', lat: -6.8722, lng: 107.5425, weight: 0.04 },
  { id: 'jb-karawang', name: 'Kab. Karawang', provinceId: 'ID-JB', lat: -6.3227, lng: 107.3376, weight: 0.05 },
  { id: 'jb-cirebon', name: 'Kota Cirebon', provinceId: 'ID-JB', lat: -6.732, lng: 108.5523, weight: 0.04 },
  { id: 'jb-tasikmalaya', name: 'Kota Tasikmalaya', provinceId: 'ID-JB', lat: -7.3274, lng: 108.2207, weight: 0.03 },
  { id: 'jb-sukabumi', name: 'Kota Sukabumi', provinceId: 'ID-JB', lat: -6.9277, lng: 106.93, weight: 0.02 },
  { id: 'jb-garut', name: 'Kab. Garut', provinceId: 'ID-JB', lat: -7.2279, lng: 107.9087, weight: 0.02 },

  // Jawa Tengah (ID-JT)
  { id: 'jt-semarang', name: 'Kota Semarang', provinceId: 'ID-JT', lat: -7.0051, lng: 110.4381, weight: 0.25, isCapital: true, sedanBoost: 1.2 },
  { id: 'jt-solo', name: 'Kota Surakarta (Solo)', provinceId: 'ID-JT', lat: -7.5755, lng: 110.8243, weight: 0.16 },
  { id: 'jt-banyumas', name: 'Kab. Banyumas (Purwokerto)', provinceId: 'ID-JT', lat: -7.4243, lng: 109.2302, weight: 0.10 },
  { id: 'jt-tegal', name: 'Kota Tegal', provinceId: 'ID-JT', lat: -6.8694, lng: 109.1402, weight: 0.08 },
  { id: 'jt-pekalongan', name: 'Kota Pekalongan', provinceId: 'ID-JT', lat: -6.8898, lng: 109.6746, weight: 0.07 },
  { id: 'jt-magelang', name: 'Kota Magelang', provinceId: 'ID-JT', lat: -7.4797, lng: 110.2177, weight: 0.07 },
  { id: 'jt-kudus', name: 'Kab. Kudus', provinceId: 'ID-JT', lat: -6.8048, lng: 110.8405, weight: 0.07 },
  { id: 'jt-cilacap', name: 'Kab. Cilacap', provinceId: 'ID-JT', lat: -7.7279, lng: 109.0059, weight: 0.06 },
  { id: 'jt-salatiga', name: 'Kota Salatiga', provinceId: 'ID-JT', lat: -7.3305, lng: 110.5084, weight: 0.05 },
  { id: 'jt-klaten', name: 'Kab. Klaten', provinceId: 'ID-JT', lat: -7.7058, lng: 110.6063, weight: 0.05 },
  { id: 'jt-pati', name: 'Kab. Pati', provinceId: 'ID-JT', lat: -6.7559, lng: 111.038, weight: 0.04 },

  // DI Yogyakarta (ID-YO) - All 5 Kota/Kabupaten
  { id: 'yo-yogyakarta', name: 'Kota Yogyakarta', provinceId: 'ID-YO', lat: -7.7956, lng: 110.3695, weight: 0.34, isCapital: true, sedanBoost: 1.2 },
  { id: 'yo-sleman', name: 'Kab. Sleman', provinceId: 'ID-YO', lat: -7.705, lng: 110.3556, weight: 0.32 },
  { id: 'yo-bantul', name: 'Kab. Bantul', provinceId: 'ID-YO', lat: -7.895, lng: 110.3324, weight: 0.18 },
  { id: 'yo-kulon-progo', name: 'Kab. Kulon Progo', provinceId: 'ID-YO', lat: -7.826, lng: 110.164, weight: 0.09 },
  { id: 'yo-gunungkidul', name: 'Kab. Gunungkidul', provinceId: 'ID-YO', lat: -7.992, lng: 110.602, weight: 0.07 },

  // Jawa Timur (ID-JI)
  { id: 'ji-surabaya', name: 'Kota Surabaya', provinceId: 'ID-JI', lat: -7.2575, lng: 112.7521, weight: 0.33, isCapital: true, sedanBoost: 1.35 },
  { id: 'ji-sidoarjo', name: 'Kab. Sidoarjo', provinceId: 'ID-JI', lat: -7.4478, lng: 112.7183, weight: 0.13 },
  { id: 'ji-malang', name: 'Kota Malang', provinceId: 'ID-JI', lat: -7.9666, lng: 112.6326, weight: 0.13 },
  { id: 'ji-gresik', name: 'Kab. Gresik', provinceId: 'ID-JI', lat: -7.1566, lng: 112.6555, weight: 0.07 },
  { id: 'ji-kediri', name: 'Kota Kediri', provinceId: 'ID-JI', lat: -7.8166, lng: 112.0116, weight: 0.06 },
  { id: 'ji-mojokerto', name: 'Kota Mojokerto', provinceId: 'ID-JI', lat: -7.4704, lng: 112.4401, weight: 0.05 },
  { id: 'ji-pasuruan', name: 'Kota Pasuruan', provinceId: 'ID-JI', lat: -7.6469, lng: 112.8999, weight: 0.04 },
  { id: 'ji-madiun', name: 'Kota Madiun', provinceId: 'ID-JI', lat: -7.6298, lng: 111.5239, weight: 0.05 },
  { id: 'ji-jember', name: 'Kab. Jember', provinceId: 'ID-JI', lat: -8.1724, lng: 113.7007, weight: 0.06 },
  { id: 'ji-banyuwangi', name: 'Kab. Banyuwangi', provinceId: 'ID-JI', lat: -8.2192, lng: 114.3691, weight: 0.05 },
  { id: 'ji-batu', name: 'Kota Batu', provinceId: 'ID-JI', lat: -7.8671, lng: 112.5239, weight: 0.03 },

  // Bali (ID-BA) - All 9 Kota/Kabupaten
  { id: 'ba-denpasar', name: 'Kota Denpasar', provinceId: 'ID-BA', lat: -8.6705, lng: 115.2126, weight: 0.40, isCapital: true, sedanBoost: 1.2 },
  { id: 'ba-badung', name: 'Kab. Badung', provinceId: 'ID-BA', lat: -8.562, lng: 115.1771, weight: 0.23, suvBoost: 1.15 },
  { id: 'ba-gianyar', name: 'Kab. Gianyar', provinceId: 'ID-BA', lat: -8.5373, lng: 115.3255, weight: 0.11 },
  { id: 'ba-tabanan', name: 'Kab. Tabanan', provinceId: 'ID-BA', lat: -8.541, lng: 115.125, weight: 0.07 },
  { id: 'ba-buleleng', name: 'Kab. Buleleng (Singaraja)', provinceId: 'ID-BA', lat: -8.112, lng: 115.0882, weight: 0.07 },
  { id: 'ba-karangasem', name: 'Kab. Karangasem', provinceId: 'ID-BA', lat: -8.448, lng: 115.612, weight: 0.04 },
  { id: 'ba-klungkung', name: 'Kab. Klungkung', provinceId: 'ID-BA', lat: -8.534, lng: 115.402, weight: 0.03 },
  { id: 'ba-jembrana', name: 'Kab. Jembrana', provinceId: 'ID-BA', lat: -8.356, lng: 114.635, weight: 0.03 },
  { id: 'ba-bangli', name: 'Kab. Bangli', provinceId: 'ID-BA', lat: -8.454, lng: 115.354, weight: 0.02 },

  // Nusa Tenggara Barat (ID-NB)
  { id: 'nb-mataram', name: 'Kota Mataram', provinceId: 'ID-NB', lat: -8.5833, lng: 116.1167, weight: 0.48, isCapital: true },
  { id: 'nb-lombok-barat', name: 'Kab. Lombok Barat', provinceId: 'ID-NB', lat: -8.672, lng: 116.135, weight: 0.14 },
  { id: 'nb-lombok-tengah', name: 'Kab. Lombok Tengah', provinceId: 'ID-NB', lat: -8.705, lng: 116.275, weight: 0.11 },
  { id: 'nb-sumbawa', name: 'Kab. Sumbawa', provinceId: 'ID-NB', lat: -8.4932, lng: 117.4202, weight: 0.13 },
  { id: 'nb-bima', name: 'Kota Bima', provinceId: 'ID-NB', lat: -8.46, lng: 118.7267, weight: 0.14 },

  // Nusa Tenggara Timur (ID-NT)
  { id: 'nt-kupang', name: 'Kota Kupang', provinceId: 'ID-NT', lat: -10.1772, lng: 123.607, weight: 0.46, isCapital: true },
  { id: 'nt-manggarai-barat', name: 'Kab. Manggarai Barat (Labuan Bajo)', provinceId: 'ID-NT', lat: -8.4964, lng: 119.8877, weight: 0.20, suvBoost: 1.25 },
  { id: 'nt-sikka', name: 'Kab. Sikka (Maumere)', provinceId: 'ID-NT', lat: -8.6199, lng: 122.2123, weight: 0.13 },
  { id: 'nt-ende', name: 'Kab. Ende', provinceId: 'ID-NT', lat: -8.8432, lng: 121.6623, weight: 0.11 },
  { id: 'nt-sumba-timur', name: 'Kab. Sumba Timur', provinceId: 'ID-NT', lat: -9.655, lng: 120.264, weight: 0.10 },

  // Kalimantan Barat (ID-KB)
  { id: 'kb-pontianak', name: 'Kota Pontianak', provinceId: 'ID-KB', lat: -0.0263, lng: 109.3425, weight: 0.50, isCapital: true },
  { id: 'kb-kubu-raya', name: 'Kab. Kubu Raya', provinceId: 'ID-KB', lat: -0.142, lng: 109.425, weight: 0.12 },
  { id: 'kb-singkawang', name: 'Kota Singkawang', provinceId: 'ID-KB', lat: 0.9056, lng: 108.9844, weight: 0.14 },
  { id: 'kb-ketapang', name: 'Kab. Ketapang', provinceId: 'ID-KB', lat: -1.8333, lng: 109.9833, weight: 0.14, suvBoost: 1.25 },
  { id: 'kb-sintang', name: 'Kab. Sintang', provinceId: 'ID-KB', lat: 0.068, lng: 111.498, weight: 0.10 },

  // Kalimantan Tengah (ID-KT)
  { id: 'kt-palangkaraya', name: 'Kota Palangka Raya', provinceId: 'ID-KT', lat: -2.2136, lng: 113.9108, weight: 0.42, isCapital: true },
  { id: 'kt-kotim', name: 'Kab. Kotawaringin Timur (Sampit)', provinceId: 'ID-KT', lat: -2.5315, lng: 112.9496, weight: 0.25, suvBoost: 1.25 },
  { id: 'kt-kobar', name: 'Kab. Kotawaringin Barat (Pangkalan Bun)', provinceId: 'ID-KT', lat: -2.6832, lng: 111.6259, weight: 0.20 },
  { id: 'kt-kapuas', name: 'Kab. Kapuas', provinceId: 'ID-KT', lat: -3.009, lng: 114.387, weight: 0.13 },

  // Kalimantan Selatan (ID-KS)
  { id: 'ks-banjarmasin', name: 'Kota Banjarmasin', provinceId: 'ID-KS', lat: -3.3194, lng: 114.5908, weight: 0.44, isCapital: true },
  { id: 'ks-banjarbaru', name: 'Kota Banjarbaru', provinceId: 'ID-KS', lat: -3.4424, lng: 114.8325, weight: 0.22 },
  { id: 'ks-banjar', name: 'Kab. Banjar (Martapura)', provinceId: 'ID-KS', lat: -3.412, lng: 114.855, weight: 0.11 },
  { id: 'ks-tanah-bumbu', name: 'Kab. Tanah Bumbu', provinceId: 'ID-KS', lat: -3.448, lng: 115.962, weight: 0.12, suvBoost: 1.2 },
  { id: 'ks-kotabaru', name: 'Kab. Kotabaru', provinceId: 'ID-KS', lat: -3.2371, lng: 116.2255, weight: 0.11, suvBoost: 1.2 },

  // Kalimantan Timur (ID-KI)
  { id: 'ki-balikpapan', name: 'Kota Balikpapan', provinceId: 'ID-KI', lat: -1.2379, lng: 116.8529, weight: 0.36, suvBoost: 1.25 },
  { id: 'ki-samarinda', name: 'Kota Samarinda', provinceId: 'ID-KI', lat: -0.5022, lng: 117.1536, weight: 0.31, isCapital: true },
  { id: 'ki-kutai-kartanegara', name: 'Kab. Kutai Kartanegara', provinceId: 'ID-KI', lat: -0.44, lng: 116.988, weight: 0.13 },
  { id: 'ki-bontang', name: 'Kota Bontang', provinceId: 'ID-KI', lat: 0.1333, lng: 117.5, weight: 0.11 },
  { id: 'ki-berau', name: 'Kab. Berau', provinceId: 'ID-KI', lat: 2.155, lng: 117.495, weight: 0.09, suvBoost: 1.2 },

  // Kalimantan Utara (ID-KU)
  { id: 'ku-tarakan', name: 'Kota Tarakan', provinceId: 'ID-KU', lat: 3.3274, lng: 117.5785, weight: 0.56 },
  { id: 'ku-bulungan', name: 'Kab. Bulungan (Tanjung Selor)', provinceId: 'ID-KU', lat: 2.8427, lng: 117.3728, weight: 0.24, isCapital: true },
  { id: 'ku-nunukan', name: 'Kab. Nunukan', provinceId: 'ID-KU', lat: 4.135, lng: 117.648, weight: 0.12 },
  { id: 'ku-malinau', name: 'Kab. Malinau', provinceId: 'ID-KU', lat: 3.583, lng: 116.638, weight: 0.08 },

  // Sulawesi Utara (ID-SA)
  { id: 'sa-manado', name: 'Kota Manado', provinceId: 'ID-SA', lat: 1.4748, lng: 124.8421, weight: 0.52, isCapital: true },
  { id: 'sa-bitung', name: 'Kota Bitung', provinceId: 'ID-SA', lat: 1.445, lng: 125.1825, weight: 0.16 },
  { id: 'sa-tomohon', name: 'Kota Tomohon', provinceId: 'ID-SA', lat: 1.3236, lng: 124.8398, weight: 0.12 },
  { id: 'sa-minahasa', name: 'Kab. Minahasa', provinceId: 'ID-SA', lat: 1.301, lng: 124.912, weight: 0.11 },
  { id: 'sa-kotamobagu', name: 'Kota Kotamobagu', provinceId: 'ID-SA', lat: 0.733, lng: 124.316, weight: 0.09 },

  // Gorontalo (ID-GO)
  { id: 'go-gorontalo', name: 'Kota Gorontalo', provinceId: 'ID-GO', lat: 0.5435, lng: 123.0568, weight: 0.58, isCapital: true },
  { id: 'go-kab-gorontalo', name: 'Kab. Gorontalo (Limboto)', provinceId: 'ID-GO', lat: 0.6303, lng: 122.9781, weight: 0.24 },
  { id: 'go-boalemo', name: 'Kab. Boalemo', provinceId: 'ID-GO', lat: 0.642, lng: 122.332, weight: 0.10 },
  { id: 'go-pohuwato', name: 'Kab. Pohuwato', provinceId: 'ID-GO', lat: 0.458, lng: 121.935, weight: 0.08 },

  // Sulawesi Tengah (ID-ST)
  { id: 'st-palu', name: 'Kota Palu', provinceId: 'ID-ST', lat: -0.8917, lng: 119.8707, weight: 0.48, isCapital: true },
  { id: 'st-banggai', name: 'Kab. Banggai (Luwuk)', provinceId: 'ID-ST', lat: -0.9516, lng: 122.7875, weight: 0.20, suvBoost: 1.2 },
  { id: 'st-morowali', name: 'Kab. Morowali', provinceId: 'ID-ST', lat: -2.538, lng: 121.965, weight: 0.18, suvBoost: 1.3 },
  { id: 'st-poso', name: 'Kab. Poso', provinceId: 'ID-ST', lat: -1.3959, lng: 120.7524, weight: 0.14 },

  // Sulawesi Barat (ID-SR)
  { id: 'sr-mamuju', name: 'Kab. Mamuju', provinceId: 'ID-SR', lat: -2.677, lng: 118.888, weight: 0.50, isCapital: true },
  { id: 'sr-polewali', name: 'Kab. Polewali Mandar', provinceId: 'ID-SR', lat: -3.4139, lng: 119.3435, weight: 0.30 },
  { id: 'sr-majene', name: 'Kab. Majene', provinceId: 'ID-SR', lat: -3.54, lng: 118.97, weight: 0.20 },

  // Sulawesi Selatan (ID-SN)
  { id: 'sn-makassar', name: 'Kota Makassar', provinceId: 'ID-SN', lat: -5.1477, lng: 119.4327, weight: 0.52, isCapital: true, sedanBoost: 1.2 },
  { id: 'sn-gowa', name: 'Kab. Gowa', provinceId: 'ID-SN', lat: -5.2367, lng: 119.4619, weight: 0.12 },
  { id: 'sn-maros', name: 'Kab. Maros', provinceId: 'ID-SN', lat: -5.006, lng: 119.572, weight: 0.09 },
  { id: 'sn-parepare', name: 'Kota Parepare', provinceId: 'ID-SN', lat: -4.0135, lng: 119.6255, weight: 0.09 },
  { id: 'sn-palopo', name: 'Kota Palopo', provinceId: 'ID-SN', lat: -2.9922, lng: 120.1969, weight: 0.09 },
  { id: 'sn-bone', name: 'Kab. Bone', provinceId: 'ID-SN', lat: -4.538, lng: 120.328, weight: 0.09 },

  // Sulawesi Tenggara (ID-SG)
  { id: 'sg-kendari', name: 'Kota Kendari', provinceId: 'ID-SG', lat: -3.9985, lng: 122.5129, weight: 0.50, isCapital: true },
  { id: 'sg-baubau', name: 'Kota Baubau', provinceId: 'ID-SG', lat: -5.4667, lng: 122.6333, weight: 0.18 },
  { id: 'sg-kolaka', name: 'Kab. Kolaka', provinceId: 'ID-SG', lat: -4.0531, lng: 121.5944, weight: 0.17, suvBoost: 1.25 },
  { id: 'sg-konawe', name: 'Kab. Konawe', provinceId: 'ID-SG', lat: -3.861, lng: 122.054, weight: 0.15 },

  // Maluku Utara (ID-MU)
  { id: 'mu-ternate', name: 'Kota Ternate', provinceId: 'ID-MU', lat: 0.7893, lng: 127.3634, weight: 0.54 },
  { id: 'mu-tidore', name: 'Kota Tidore Kepulauan (Sofifi)', provinceId: 'ID-MU', lat: 0.7373, lng: 127.5588, weight: 0.24, isCapital: true },
  { id: 'mu-halmahera-tengah', name: 'Kab. Halmahera Tengah', provinceId: 'ID-MU', lat: 0.478, lng: 127.912, weight: 0.13, suvBoost: 1.25 },
  { id: 'mu-halmahera-utara', name: 'Kab. Halmahera Utara', provinceId: 'ID-MU', lat: 1.728, lng: 127.995, weight: 0.09 },

  // Maluku (ID-MA)
  { id: 'ma-ambon', name: 'Kota Ambon', provinceId: 'ID-MA', lat: -3.6954, lng: 128.1814, weight: 0.62, isCapital: true },
  { id: 'ma-maluku-tengah', name: 'Kab. Maluku Tengah', provinceId: 'ID-MA', lat: -3.298, lng: 128.965, weight: 0.18 },
  { id: 'ma-tual', name: 'Kota Tual', provinceId: 'ID-MA', lat: -5.6333, lng: 132.75, weight: 0.20 },

  // Papua Barat (ID-PB)
  { id: 'pb-sorong', name: 'Kota Sorong', provinceId: 'ID-PB', lat: -0.8762, lng: 131.2558, weight: 0.50, suvBoost: 1.2 },
  { id: 'pb-manokwari', name: 'Kab. Manokwari', provinceId: 'ID-PB', lat: -0.8615, lng: 134.062, weight: 0.30, isCapital: true },
  { id: 'pb-fakfak', name: 'Kab. Fakfak', provinceId: 'ID-PB', lat: -2.926, lng: 132.298, weight: 0.11 },
  { id: 'pb-teluk-bintuni', name: 'Kab. Teluk Bintuni', provinceId: 'ID-PB', lat: -2.115, lng: 133.525, weight: 0.09 },

  // Papua (ID-PA)
  { id: 'pa-jayapura', name: 'Kota Jayapura', provinceId: 'ID-PA', lat: -2.5916, lng: 140.669, weight: 0.44, isCapital: true },
  { id: 'pa-mimika', name: 'Kab. Mimika (Timika)', provinceId: 'ID-PA', lat: -4.5468, lng: 136.887, weight: 0.26, suvBoost: 1.3 },
  { id: 'pa-merauke', name: 'Kab. Merauke', provinceId: 'ID-PA', lat: -8.4932, lng: 140.4018, weight: 0.16 },
  { id: 'pa-nabire', name: 'Kab. Nabire', provinceId: 'ID-PA', lat: -3.364, lng: 135.496, weight: 0.14 },
];
