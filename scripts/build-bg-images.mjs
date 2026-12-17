/**
 * Лёгкие копии фоновых фото из public/images → public/images/bg.
 *
 *   <имя>-mobile.webp   кадр для телефона (до 640 px), обычно вертикальный
 *   <имя>-desktop.webp  весь кадр, не шире 2560 px
 *
 * Зачем отдельный кадр: снимки панорамные (3:1), а экран телефона вертикальный.
 * Видна узкая полоса, поэтому просто уменьшенная панорама там мутная, а полная
 * качается целиком ради шестой части кадра.
 *
 * Запуск: node scripts/build-bg-images.mjs. Оригиналы не меняются.
 */
import { mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'public/images';
const OUT = 'public/images/bg';

/** focus — где кадр телефона стоит на панораме (0 — левый край, 1 — правый): по человеку.
    aspect — его ширина к высоте, если фото занимает не весь экран. */
const PHOTOS = [
  { file: '1.webp', name: '1', focus: 0.62 },
  { file: '2.webp', name: '2', focus: 0.67 },
  { file: '6.webp', name: 'partners', focus: 0.52, aspect: 1.2 },
  { file: '7.webp', name: '7' },
  { file: '8.webp', name: '8', focus: 0.38 },
  { file: '9.webp', name: '9' },
  { file: 'Gemini_Generated_Image_ruq4dwruq4dwruq4.webp', name: 'design-hero', focus: 0.61 },
  { file: 'Gemini_Generated_Image_nlvoxnlvoxnlvoxn.webp', name: 'services', focus: 0.6 },
  { file: 'maintenance-hero.webp', name: 'maintenance-hero', focus: 0.64 },
];

/** Ширина к высоте: с запасом для экранов 360×640 … 430×932 и сдвига фона. */
const MOBILE_ASPECT = 0.8;
const MOBILE_HEIGHT = 1100;
const DESKTOP_WIDTH = 2560;

mkdirSync(OUT, { recursive: true });
const kb = (file) => `${Math.round(statSync(file).size / 1024)} КБ`;

for (const { file, name, focus = 0.5, aspect = MOBILE_ASPECT } of PHOTOS) {
  const src = path.join(SRC, file);
  const { width, height } = await sharp(src).metadata();

  const cropWidth = Math.round(height * aspect);
  const mobile = path.join(OUT, `${name}-mobile.webp`);
  await sharp(src)
    .extract({ left: Math.round((width - cropWidth) * focus), top: 0, width: cropWidth, height })
    .resize({ height: MOBILE_HEIGHT, withoutEnlargement: true })
    .webp({ quality: 62, effort: 6 })
    .toFile(mobile);

  const desktop = path.join(OUT, `${name}-desktop.webp`);
  await sharp(src)
    .resize({ width: DESKTOP_WIDTH, withoutEnlargement: true })
    .webp({ quality: 72, effort: 6 })
    .toFile(desktop);

  console.log(`${file} (${kb(src)}) → телефон ${kb(mobile)}, компьютер ${kb(desktop)}`);
}
