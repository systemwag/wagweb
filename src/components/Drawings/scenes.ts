/**
 * Перечень сцен-чертежей. Линии лежат в scenes/*.json (собирает
 * scripts/build-drawing-scenes.py) и попадают к посетителю только по запросу:
 * отсюда берётся один адрес файла с хешем, в JS-бандл данные не входят.
 */
export type SceneId = 'bridge' | 'road' | 'powerline' | 'plant' | 'networks' | 'railway';
export type SceneVariant = 'full' | 'mobile';

export interface SceneMeta {
  id: SceneId;
  /** Короткое имя для кнопок и подписи. */
  title: string;
  /** Что именно начерчено. */
  caption: string;
  /** Описание для программ чтения с экрана. */
  alt: string;
  data: Record<SceneVariant, string>;
}

const url = (u: URL) => u.href;

export const SCENES: Record<SceneId, SceneMeta> = {
  bridge: {
    id: 'bridge',
    title: 'Мост',
    caption: 'Фасад и продольный разрез, схема 3 × 21 м',
    alt: 'Чертёж моста: грунты, буронабивные сваи, ростверки, опоры, три пролёта, перила и размеры',
    data: {
      full: url(new URL('./scenes/bridge.full.json', import.meta.url)),
      mobile: url(new URL('./scenes/bridge.mobile.json', import.meta.url)),
    },
  },
  road: {
    id: 'road',
    title: 'Автодорога',
    caption: 'Поперечный профиль и план трассы в горизонталях',
    alt: 'Чертёж автомобильной дороги: рельеф, ось с пикетами, бровки, откосы и поперечный профиль дорожной одежды',
    data: {
      full: url(new URL('./scenes/road.full.json', import.meta.url)),
      mobile: url(new URL('./scenes/road.mobile.json', import.meta.url)),
    },
  },
  powerline: {
    id: 'powerline',
    title: 'ЛЭП 110 кВ',
    caption: 'Участок трассы, вид на опоры и провода',
    alt: 'Чертёж линии электропередачи 110 кВ: фундаменты, решётчатые опоры, траверсы, изоляторы и провода',
    data: {
      full: url(new URL('./scenes/powerline.full.json', import.meta.url)),
      mobile: url(new URL('./scenes/powerline.mobile.json', import.meta.url)),
    },
  },
  plant: {
    id: 'plant',
    title: 'Промышленный объект',
    caption: 'Аксонометрия завода по генплану, высоты условные',
    alt: 'Чертёж завода: проезды, корпуса, печь, силосы, галереи и железнодорожные пути',
    data: {
      full: url(new URL('./scenes/plant.full.json', import.meta.url)),
      mobile: url(new URL('./scenes/plant.mobile.json', import.meta.url)),
    },
  },
  networks: {
    id: 'networks',
    title: 'Инженерные сети',
    caption: 'Сводный план сетей промышленной площадки',
    alt: 'Сводный план инженерных сетей: здания, проезды, водопровод, канализация, ливневая сеть и эстакады',
    data: {
      full: url(new URL('./scenes/networks.full.json', import.meta.url)),
      mobile: url(new URL('./scenes/networks.mobile.json', import.meta.url)),
    },
  },
  railway: {
    id: 'railway',
    title: 'Железная дорога',
    caption: 'Земляное полотно, шпалы, рельсы и стрелочный перевод',
    alt: 'Чертёж железнодорожного пути: земляное полотно, балласт, шпалы, рельсы, стрелочный перевод и размеры',
    data: {
      full: url(new URL('./scenes/railway.full.json', import.meta.url)),
      mobile: url(new URL('./scenes/railway.mobile.json', import.meta.url)),
    },
  },
};

/** Порядок показа на сайте: железная дорога последней. */
export const SCENE_ORDER: SceneId[] = ['bridge', 'road', 'powerline', 'plant', 'networks', 'railway'];

/** Готовый чертёж картинкой: без JS и при отказе загрузки. */
export const sceneSvg = (id: SceneId, variant: SceneVariant) => `/drawings/${id}.${variant}.svg`;
