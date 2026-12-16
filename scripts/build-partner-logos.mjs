/**
 * Логотипы партнёров для стены на главной.
 *
 *   node scripts/build-partner-logos.mjs
 *
 * Из исходных файлов public/partners/* (не меняются) делает пары одинакового
 * размера: public/partners/wall/<имя>-mono.webp — один светлый тон на
 * прозрачном фоне, <имя>-color.webp — исходные цвета на белом, для наведения.
 * Белая бумага JPG в тоне исчезает; заливки не слипаются в прямоугольник:
 * плотность тона берётся от яркости исходного цвета, белый рисунок внутри
 * заливки остаётся прорезью.
 *
 * Величина знаков выравнивается на глаз: одинаковая «площадь пятна», а не
 * одинаковая высота. Новый партнёр: добавить строку в LOGOS, запустить,
 * посмотреть глазами. Партнёр без строки показывается исходным файлом.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const DIR = join(process.cwd(), 'public', 'partners');
const OUT = join(DIR, 'wall');
const MANIFEST = join(process.cwd(), 'src', 'components', 'Partners', 'wall-logos.generated.ts');

/** Поле знака, px (на странице показывается вдвое мельче). */
const W = 400;
const H = 200;
/** Знак не выходит за эти размеры поля. */
const MAX_W = 344;
const MAX_H = 152;
/** Одинаковое «пятно»: ширина × высота × плотность^DENSITY. */
const AREA = 18500;
const DENSITY = 0.42;

const TONE = [226, 230, 239];

/**
 * chroma — насколько яркий цвет считать краской (жёлтый и голубой светлые, но
 * видны); gamma < 1 темнит полутона; scale — поправка величины на глаз;
 * crop — обрезка мусора исходника: [слева, сверху, справа, снизу], px;
 * erase — посторонняя полоска рядом со знаком: [x, y, ширина, высота], px.
 */
const LOGOS = [
  { file: '9.png', name: 'ktz' },
  { file: '1.png', name: 'rmk' },
  { file: '5554453.png', name: 'ural-sintez' },
  { file: '645b7c47-e4a5-4c84-b1ef-17bd24e7e09d.jpg', name: 'sintez-group' },
  { file: '4.png', name: 'shubarkol' },
  { file: '7.png', name: 'altynex' },
  { file: 'metprom-logo-rus-Photoroom.png', name: 'metprom' },
  { file: '1637e7d5-4f7c-42f8-a84d-5aeef15cf0a6.jpg', name: 'tengizchevroil' },
  { file: '20bd4962-9777-4243-9b6d-e953b080c142.jpg', name: 'khorgos-gateway' },
  { file: 'QB_-01_1__.png', name: 'qazaq-bitum', scale: 0.86 },
  { file: '5.png', name: 'nss' },
  { file: '3.png', name: 'sine-midas' },
  { file: '6.png', name: 'aktobe-steklo' },
  { file: 'Снимок экрана 2025-06-21 162017-Photoroom.png', name: 'spk-aktobe', crop: [0, 5, 0, 0] },
  { file: '7a29c2e4-bc43-4817-8212-f7e985ee9929.jpg', name: 'sps-energo' },
  { file: '2.png', name: 'zerde-keramika', erase: [166, 168, 85, 8] },
  { file: 'cinkler.png', name: 'cinkler' },
  { file: 'adala-group.png', name: 'adala-group' },
];

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

async function load({ file, crop = [0, 0, 0, 0], erase }) {
  const src = sharp(join(DIR, file)).rotate();
  const { width, height } = await src.metadata();
  const [l, t, r, b] = crop;
  const cut = { left: l, top: t, width: width - l - r, height: height - t - b };
  const out = await src.extract(cut).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (erase) {
    const [x, y, w, h] = erase;
    for (let row = y; row < y + h; row++) out.data.fill(0, (row * cut.width + x) * 4, (row * cut.width + x + w) * 4);
  }
  return out;
}

/** Плотность краски 0…1 в каждой точке. */
function inkOf(px, { chroma: k = 0.75, gamma = 1 }) {
  const ink = new Float32Array(px.length / 4);
  for (let i = 0, p = 0; i < px.length; i += 4, p++) {
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, a = px[i + 3] / 255;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    // 0.05 — шум бумаги в JPG.
    ink[p] = clamp01((Math.max(1 - lum, chroma * k) - 0.05) / 0.95) ** gamma * a;
  }
  // Самая плотная краска знака = полный тон: синие и чёрные знаки светят ровно,
  // а разница цветов внутри знака сохраняется.
  const strong = Array.from(ink).filter((v) => v > 0.3).sort((a, b) => a - b);
  const full = strong[Math.floor(strong.length * 0.85)] ?? 1;
  return ink.map((v) => Math.min(1, v / full));
}

function bounds(ink, width, height) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1, sum = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const v = ink[y * width + x];
      sum += v;
      if (v < 0.16) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  return { left: x0, top: y0, width: w, height: h, density: sum / (w * h) };
}

async function build(logo) {
  const { data, info } = await load(logo);
  const ink = inkOf(data, logo);
  const box = bounds(ink, info.width, info.height);
  const cut = { left: box.left, top: box.top, width: box.width, height: box.height };

  const ratio = box.width / box.height;
  const spot = (AREA / box.density ** DENSITY) * (logo.scale ?? 1) ** 2;
  const k = Math.min(1, MAX_W / Math.sqrt(spot * ratio), MAX_H / Math.sqrt(spot / ratio));
  const width = Math.round(Math.sqrt(spot * ratio) * k);
  const height = Math.round(Math.sqrt(spot / ratio) * k);
  const left = Math.round((W - width) / 2);
  const top = Math.round((H - height) / 2);
  const pad = { left, top, right: W - width - left, bottom: H - height - top };

  const mono = Buffer.alloc(data.length);
  for (let p = 0; p < ink.length; p++) {
    mono.set(TONE, p * 4);
    mono[p * 4 + 3] = Math.round(255 * ink[p]);
  }
  const raw = { raw: { width: info.width, height: info.height, channels: 4 } };
  const fit = (buf) => sharp(buf, raw).extract(cut).resize(width, height, { kernel: 'lanczos3', fit: 'fill' });

  await fit(mono)
    .extend({ ...pad, background: { r: TONE[0], g: TONE[1], b: TONE[2], alpha: 0 } })
    .webp({ quality: 90, alphaQuality: 92, effort: 6 })
    .toFile(join(OUT, `${logo.name}-mono.webp`));
  const color = await fit(data).png().toBuffer();
  await sharp(color)
    .flatten({ background: '#ffffff' })
    .extend({ ...pad, background: '#ffffff' })
    .webp({ quality: 88, effort: 6 })
    .toFile(join(OUT, `${logo.name}-color.webp`));
  console.log(logo.name.padEnd(16), `${width}×${height}`, 'плотность', box.density.toFixed(2));
}

await mkdir(OUT, { recursive: true });
for (const logo of LOGOS) await build(logo);

await writeFile(MANIFEST, `// Собрано scripts/build-partner-logos.mjs. Не править руками.

/** Размер всех картинок стены, px. */
export const WALL_SIZE = { width: ${W}, height: ${H} };

/** Исходный файл в public/partners → имя пары в public/partners/wall. */
export const WALL_LOGOS: Record<string, string> = {
${LOGOS.map(({ file, name }) => `  '${file}': '${name}',`).join('\n')}
};
`);
