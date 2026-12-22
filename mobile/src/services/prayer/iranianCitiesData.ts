import { CalculationMethodId } from './types.ts';
import type { CityLocation } from './types.ts';

type IranianCityTuple = [
  id: string,
  nameEn: string,
  nameFa: string,
  nameAr: string,
  latitude: number,
  longitude: number,
  elevation: number,
];

const IRANIAN_CITY_ROWS: IranianCityTuple[] = [
  ['tehran', 'Tehran', 'تهران', 'طهران', 35.7, 51.42, 1200],
  ['mashhad', 'Mashhad', 'مشهد', 'مشهد', 36.3, 59.6, 999],
  ['isfahan', 'Isfahan', 'اصفهان', 'أصفهان', 32.65, 51.67, 1574],
  ['tabriz', 'Tabriz', 'تبریز', 'تبريز', 38.08, 46.29, 1361],
  ['shiraz', 'Shiraz', 'شیراز', 'شيراز', 29.61, 52.54, 1540],
  ['qom', 'Qom', 'قم', 'قم', 34.64, 50.88, 933],
  ['ahvaz', 'Ahvaz', 'اهواز', 'الأهواز', 31.32, 48.68, 20],
  ['kermanshah', 'Kermanshah', 'کرمانشاه', 'كرمانشاه', 34.33, 47.08, 1374],
  ['rasht', 'Rasht', 'رشت', 'رشت', 37.28, 49.58, 5],
  ['kerman', 'Kerman', 'کرمان', 'كرمان', 30.29, 57.06, 1756],
  ['zahedan', 'Zahedan', 'زاهدان', 'زاهدان', 29.5, 60.86, 1378],
  ['hamadan', 'Hamadan', 'همدان', 'همدان', 34.8, 48.51, 1850],
  ['yazd', 'Yazd', 'یزد', 'يزد', 31.89, 54.37, 1216],
  ['ardabil', 'Ardabil', 'اردبیل', 'أردبيل', 38.25, 48.3, 1351],
  ['bandar-abbas', 'Bandar Abbas', 'بندرعباس', 'بندر عباس', 27.19, 56.28, 10],
  ['arak', 'Arak', 'اراک', 'أراك', 34.09, 49.7, 1750],
  ['zanjan', 'Zanjan', 'زنجان', 'زنجان', 36.68, 48.48, 1638],
  ['sanandaj', 'Sanandaj', 'سنندج', 'سنندج', 35.31, 47.0, 1538],
  ['qazvin', 'Qazvin', 'قزوین', 'قزوين', 36.27, 50.0, 1297],
  ['khorramabad', 'Khorramabad', 'خرم‌آباد', 'خرم آباد', 33.49, 48.35, 1148],
  ['gorgan', 'Gorgan', 'گرگان', 'جرجان', 36.84, 54.44, 155],
  ['sari', 'Sari', 'ساری', 'ساري', 36.57, 53.06, 43],
  ['bojnord', 'Bojnord', 'بجنورد', 'بجنورد', 37.47, 57.33, 1070],
  ['birjand', 'Birjand', 'بیرجند', 'بيرجند', 32.87, 59.22, 1491],
  ['bushehr', 'Bushehr', 'بوشهر', 'بوشهر', 28.97, 50.84, 10],
  ['ilam', 'Ilam', 'ایلام', 'إيلام', 33.64, 46.42, 1337],
  ['shahr-e-kord', 'Shahr-e Kord', 'شهرکرد', 'شهركرد', 32.33, 50.86, 2070],
  ['semnan', 'Semnan', 'سمنان', 'سمنان', 35.58, 53.39, 1138],
  ['yasuj', 'Yasuj', 'یاسوج', 'ياسوج', 30.67, 51.59, 1870],
  ['urmia', 'Urmia', 'ارومیه', 'أرومية', 37.55, 45.08, 1332],
  ['karaj', 'Karaj', 'کرج', 'كرج', 35.83, 50.99, 1312],
];

const IRANIAN_CITIES: CityLocation[] = IRANIAN_CITY_ROWS.map(
  ([id, nameEn, nameFa, nameAr, latitude, longitude, elevation]) => ({
    id,
    nameEn,
    nameFa,
    nameAr,
    nameNative: nameFa,
    countryCode: 'IR',
    countryNameEn: 'Iran',
    latitude,
    longitude,
    elevation,
    timeZone: 'Asia/Tehran',
    defaultMethod: CalculationMethodId.TEHRAN,
    isIranianCapital: true,
  }),
);

export default IRANIAN_CITIES;
