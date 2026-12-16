/**
 * Чертежи раздела /design в «синьке» — светлые линии на тёмном фоне страницы.
 * Тонирует тот же маршрут, что и для брошюры (src/app/portfolio/print/img/route.ts),
 * поэтому dev-сервер должен быть запущен. Запускать, когда в
 * public/portfolio/design/ добавили листы:
 *
 *   node scripts/bake-design-blueprints.mjs          # только новые
 *   node scripts/bake-design-blueprints.mjs --all    # все заново
 *
 * Результат: public/portfolio/design/blueprint/<имя>.webp и список готовых
 * src/app/design/blueprints.json. Листа нет в списке — сайт покажет оригинал.
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'public/portfolio/design');
const OUT = join(SRC, 'blueprint');
const ORIGIN = process.env.ORIGIN ?? 'http://localhost:3000';
const ALL = process.argv.includes('--all');
/** Окно карточки шириной до 800 px, с запасом на плотные экраны. */
const MAX = 1600;

mkdirSync(OUT, { recursive: true });
const sheets = readdirSync(SRC).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort();
const done = [];
for (const file of sheets) {
  const name = parse(file).name;
  const out = join(OUT, `${name}.webp`);
  if (ALL || !existsSync(out)) {
    const url = `${ORIGIN}/portfolio/print/img?tone=blueprint&src=${encodeURIComponent(`/portfolio/design/${file}`)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    const { size } = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78, effort: 6 })
      .toFile(out);
    console.log(`${name}.webp  ${Math.round(size / 1024)} КБ`);
  }
  done.push(file);
}
writeFileSync(join(ROOT, 'src/app/design/blueprints.json'), `${JSON.stringify(done, null, 2)}\n`);
console.log(`Готово: ${done.length} листов`);
