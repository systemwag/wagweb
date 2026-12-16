/* English names for the brochure map. src/lib/geo keeps Russian labels only
   (the website map is Russian); hubs are keyed by Hub.id, regions by the code
   in kz-geo.generated.ts. A name missing here falls back to the Russian one. */

const PLACES_EN: Record<string, string> = {
  aktobe: 'Aktobe',
  khromtau: 'Khromtau · Koktau',
  uralsk: 'Uralsk',
  atyrau: 'Atyrau',
  baiganin: 'Baiganin',
  shubarkuduk: 'Shubarkuduk',
  zhem: 'Zhem',
  birshogyr: 'Birshogyr',
  irgiz: 'Irgiz',
  aitekebi: 'Aiteke Bi',
  karabulak: 'Karabulak',
  taskala: 'Taskala',
  beyneu: 'Beyneu',
  astana: 'Astana',
  shymkent: 'Shymkent',
  bakty: 'Bakty',
  khorgos: 'Khorgos',
  kospan: 'Kospan',
  novotroitsk: 'Novotroitsk · RF',
};

const REGIONS_EN: Record<string, string> = {
  AKT: 'AKTOBE',
  ZKO: 'WKR',
  ATY: 'ATYRAU',
  MAN: 'MANGYSTAU',
  KZY: 'KYZYLORDA',
  KUS: 'KOSTANAY',
  AKM: 'AKMOLA',
  SEV: 'NKR',
  PAV: 'PAVLODAR',
  KAR: 'KARAGANDA',
  ULY: 'ULYTAU',
  VKO: 'EKR',
  ABA: 'ABAI',
  ZHE: 'ZHETYSU',
  ALA: 'ALMATY',
  ZHA: 'ZHAMBYL',
  TUR: 'TURKISTAN',
};

export const placeName = (id: string, ru: string, locale: 'ru' | 'en') =>
  locale === 'en' ? PLACES_EN[id] ?? ru : ru;

export const regionName = (code: string, ru: string, locale: 'ru' | 'en') =>
  locale === 'en' ? REGIONS_EN[code] ?? ru : ru;
