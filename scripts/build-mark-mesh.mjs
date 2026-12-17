/**
 * Контур логотипа (src/lib/wag-logo.ts) → данные для объёмного знака на главной:
 * src/components/HeroMark/mark-mesh.generated.json, около 3 КБ в сжатом виде.
 *
 * Кривые спрямляются, к контуру добавляется внутренний (между ними скругление
 * кромки), лицо разбивается на треугольники, для стенок считается затенение: в пазу
 * между наклонными света меньше. Сам объём собирает браузер — geometry.ts.
 *
 * Запуск: node scripts/build-mark-mesh.mjs — нужен, только если изменится логотип.
 */
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { ShapeUtils, Vector2 } from 'three';

const OUT = process.env.OUT ?? 'src/components/HeroMark/mark-mesh.generated.json';

/* Всё в единицах логотипа (высота 635.66). */
const HALF = 46;                        // половина толщины
const BEVEL = 8;                        // радиус скругления кромки
const TOLERANCE = 0.22;                 // насколько ломаная может отойти от кривой
const STEP = 46;                        // длинные прямые делятся: затенение хранится в вершинах
const SHARP = (24 * Math.PI) / 180;     // изгиб круче этого — острый угол, блик на нём ломается

const source = readFileSync('src/lib/wag-logo.ts', 'utf8');
const [, , W, H] = source.match(/VIEWBOX = '([^']+)'/)[1].split(' ').map(Number);
const path = [...source.split('WAG_LOGO_PATH =')[1].matchAll(/'([^']*)'/g)].map((m) => m[1]).join('');

/* ── Кривые → ломаная ──────────────────── */
function flatten(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.\d+|\.\d+|\d+)/g);
  const points = [];
  let i = 0, x = 0, y = 0, command = '';
  const num = () => Number(tokens[i++]);
  const go = (nx, ny) => {
    x = nx; y = ny;
    const last = points.at(-1);
    if (!last || Math.hypot(last[0] - x, last[1] - y) > 0.02) points.push([x, y]);
  };
  const cubic = (x1, y1, x2, y2, x3, y3) => {
    const x0 = x, y0 = y;
    const bend = Math.max(Math.hypot(x0 - 2 * x1 + x2, y0 - 2 * y1 + y2), Math.hypot(x1 - 2 * x2 + x3, y1 - 2 * y2 + y3));
    const n = Math.max(1, Math.ceil(Math.sqrt((0.75 * bend) / TOLERANCE)));
    for (let k = 1; k <= n; k++) {
      const t = k / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
      go(a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3);
    }
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) command = tokens[i++];
    if (command === 'M' || command === 'L') go(num(), num());
    else if (command === 'l') go(x + num(), y + num());
    else if (command === 'h') go(x + num(), y);
    else if (command === 'c') {
      const v = [num(), num(), num(), num(), num(), num()];
      cubic(x + v[0], y + v[1], x + v[2], y + v[3], x + v[4], y + v[5]);
    } else if (command === 'Z') {
      const a = points[0], b = points.at(-1);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) points.pop();
    } else throw new Error(`В контуре логотипа новая команда «${command}»: добавьте её в flatten()`);
  }
  return points;
}

const area = (p) => p.reduce((sum, [x, y], i) => {
  const [u, v] = p[(i + 1) % p.length];
  return sum + x * v - u * y;
}, 0) / 2;

/** Расстояние от точки до отрезка. */
const toSegment = (x, y, a, b) => {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t);
};

/** Угол поворота контура в точке i, −π…π. */
const turn = (p, i) => {
  const a = p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length];
  const t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  return Math.atan2(Math.sin(t), Math.cos(t));
};

/** Точки, без которых ломаная не уйдёт от контура дальше TOLERANCE (Рамер — Дуглас — Пекер). */
function thin(a, list, b) {
  let worst = 0, at = -1;
  list.forEach((p, i) => { const d = toSegment(...p, a, b); if (d > worst) { worst = d; at = i; } });
  return worst <= TOLERANCE ? [] : [...thin(a, list.slice(0, at), list[at]), list[at], ...thin(list[at], list.slice(at + 1), b)];
}

// Центр в нуле, y вверх, обход против часовой
let P = flatten(path).map(([x, y]) => [x - W / 2, H / 2 - y]);
if (area(P) < 0) P.reverse();
{
  const corners = P.flatMap((_, i) => (Math.abs(turn(P, i)) > SHARP ? [i] : []));
  P = corners.flatMap((from, k) => {
    const to = corners[(k + 1) % corners.length], between = [];
    for (let i = (from + 1) % P.length; i !== to; i = (i + 1) % P.length) between.push(P[i]);
    return [P[from], ...thin(P[from], between, P[to])];
  });
}
P = P.flatMap((a, i) => {
  const b = P[(i + 1) % P.length], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP);
  return Array.from({ length: k }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
});

const n = P.length;
const next = (i) => (i + 1) % n, prev = (i) => (i - 1 + n) % n;
/** Нормаль отрезка i → i + 1, наружу. */
const normal = P.map((a, i) => {
  const b = P[next(i)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
});

/* ── Направления стенок для света ────────
   Обводка логотипа чуть гуляет, до 3°: в силуэте не видно, а на зеркальной стенке
   ломается блик. Соседние стенки, которые смотрят почти туда же, усредняются. */
const length = P.map((a, i) => Math.hypot(P[next(i)][0] - a[0], P[next(i)][1] - a[1]));
let calm = normal;
for (let pass = 0; pass < 4; pass++) {
  calm = calm.map((a, i) => {
    let x = a[0] * length[i], y = a[1] * length[i];
    for (const step of [next, prev]) {
      for (let j = step(i), way = length[i] / 2; way < 111; way += length[j], j = step(j)) {
        const b = calm[j], off = 1 - a[0] * b[0] - a[1] * b[1];
        if (off > 0.02) break; // дальше 11° — начался угол
        const weight = length[j] * Math.exp(-(((way + length[j] / 2) / 51) ** 2) - off / 0.0022);
        x += b[0] * weight;
        y += b[1] * weight;
      }
    }
    const l = Math.hypot(x, y);
    return [x / l, y / l];
  });
}

/* ── Внутренний контур, точка к точке ──── */
const shifted = P.map((p, i) => {
  const a = normal[prev(i)], b = normal[i], m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...m);
  const k = BEVEL / Math.max(0.25, (m[0] * a[0] + m[1] * a[1]) / l);
  return [p[0] - (m[0] / l) * k, p[1] - (m[1] / l) * k];
});
// На тугом изгибе сдвиг не помещается: такая точка садится на ближайшую годную
const fits = shifted.map((q) => Math.min(...P.map((a, i) => toSegment(...q, a, P[next(i)]))) > BEVEL * 0.97);
const Q = shifted.map((q, i) => {
  for (let k = 0; k < n; k++) {
    const a = (i + k) % n, b = (i - k + n) % n;
    if (fits[a] && fits[b]) return [(shifted[a][0] + shifted[b][0]) / 2, (shifted[a][1] + shifted[b][1]) / 2];
    if (fits[a] || fits[b]) return shifted[fits[a] ? a : b];
  }
  return q;
});

/* ── Лента, из которой сложен знак: подошва → углы → вершина ── */
const AXIS = [[340, 591], [62, 591], [260, 262], [447, 591], [650, 591], [370, 100], [358, 0]].map(([x, y]) => [x - W / 2, H / 2 - y]);
/* Стыки звеньев «на ус»: внешний и внутренний угол. Лицо режется по ним — грани у звеньев свои. */
const MITRES = [[[1, 630], [147, 547]], [[265, 189], [263, 353]], [[417, 635], [466, 547]], [[719, 635], [573, 546]]]
  .map((pair) => pair.map(([x, y]) => closest(P.keys(), [x - W / 2, H / 2 - y])));

/** Ближайшая к месту точка контура из перечисленных. */
function closest(list, [x, y]) {
  return [...list].reduce((best, i) => (Math.hypot(P[i][0] - x, P[i][1] - y) < Math.hypot(P[best][0] - x, P[best][1] - y) ? i : best));
}

/** Треугольники многоугольника из этих точек. Считаются по контуру на полпути между внешним и внутренним:
    на внутреннем часть точек совпадает, и у тонкой плиты на острых углах остались бы дырки. */
const triangulate = (list) => ShapeUtils.triangulateShape(list.map((i) => new Vector2((P[i][0] + Q[i][0]) / 2, (P[i][1] + Q[i][1]) / 2)), []).flatMap((t) => t.map((k) => list[k]));
let links = [P.map((_, i) => i)];
for (const [a, b] of MITRES) {
  links = links.flatMap((list) => {
    const i = list.indexOf(a), j = list.indexOf(b);
    if (i < 0 || j < 0) return [list];
    const [from, to] = [Math.min(i, j), Math.max(i, j)];
    return [list.slice(from, to + 1), [...list.slice(to), ...list.slice(0, from + 1)]];
  });
}
if (links.length !== MITRES.length + 1) throw new Error('Стыки звеньев не разрезали знак на пять частей');

/* ── Затенение стенок: доля открытого неба над точкой ── */
function openness(i, wall, z) {
  const [nx, ny] = normal[wall], x = P[i][0] + nx * 0.2, y = P[i][1] + ny * 0.2, own = [wall, prev(i), i];
  let open = 0, all = 0;
  for (let k = 0; k < 24; k++) {
    const f = ((k + 0.5) / 24 - 0.5) * Math.PI;
    const dx = nx * Math.cos(f) - ny * Math.sin(f), dy = ny * Math.cos(f) + nx * Math.sin(f);
    let hit = Infinity; // до стенки напротив
    for (let j = 0; j < n; j++) {
      if (own.includes(j)) continue;
      const a = P[j], b = P[next(j)], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((a[0] - x) * ey - (a[1] - y) * ex) / den, u = ((a[0] - x) * dy - (a[1] - y) * dx) / den;
      if (t > 0.5 && u >= 0 && u <= 1 && t < hit) hit = t;
    }
    for (let j = 0; j < 12; j++) {
      const e = ((j + 0.5) / 12 - 0.5) * Math.PI, w = Math.cos(f) * Math.cos(e) ** 2;
      all += w;
      if (hit === Infinity || Math.abs(z + Math.tan(e) * hit) > HALF) open += w;
    }
  }
  return Math.round((open / all) * 99);
}

/* Перо обводит обе кромки ленты разом, от подошвы к вершине: путь каждой точки, 0…1000 */
const corners = P.flatMap((_, i) => (Math.abs(turn(P, i)) > SHARP ? [i] : []));
const foot = closest(corners, AXIS[0]), top = closest(corners, AXIS.at(-1)), way = Array(n).fill(0);
for (const step of [next, prev]) {
  const list = [foot];
  while (list.at(-1) !== top) list.push(step(list.at(-1)));
  let passed = 0;
  const marks = list.map((i, k) => (passed += k ? Math.hypot(P[i][0] - P[list[k - 1]][0], P[i][1] - P[list[k - 1]][1]) : 0));
  list.forEach((i, k) => { way[i] = Math.round((marks[k] / passed) * 1000); });
}

/* Рёбра, которыми на чертеже соединены лицо и изнанка: острые углы и середины закруглений */
const edges = [...corners];
for (let i = 0; i < n; i++) {
  const bent = (k) => !corners.includes(k) && Math.abs(turn(P, k)) > 0.06;
  if (!bent(i) || bent(prev(i))) continue;
  const bend = [];
  for (let j = i; bent(j); j = next(j)) bend.push(j);
  const total = bend.reduce((sum, j) => sum + turn(P, j), 0);
  let sum = 0;
  if (Math.abs(total) > 0.5) edges.push(bend.find((j) => Math.abs(sum += turn(P, j)) > Math.abs(total) / 2));
}

/* Звенья — в том порядке, в каком по ним идёт перо */
const middle = (list) => list.reduce((sum, i) => sum + way[i], 0) / list.length;
links.sort((a, b) => middle(a) - middle(b));

/* ── Запись: единица — половина высоты знака ── */
const unit = (v) => Math.round((v / (H / 2)) * 1e4);
writeFileSync(OUT, JSON.stringify({
  half: unit(HALF) / 1e4,
  bevel: unit(BEVEL) / 1e4,
  outline: P.flat().map(unit),                                           // x, y, ×10⁴
  inner: Q.flat().map(unit),
  sharp: corners,                                                        // номера острых углов
  wall: calm.map(([x, y]) => Math.round((Math.atan2(y, x) * 1800) / Math.PI)), // куда смотрит стенка, ×0,1°
  edges,                                                                 // номера точек, где на чертеже ребро
  face: links.map(triangulate),                                          // треугольники по номерам inner, отдельно для каждого звена
  // по четыре числа на отрезок: начало и конец, у середины стенки и у кромки
  open: P.flatMap((_, i) => [i, next(i)].flatMap((k) => [openness(k, i, 0), openness(k, i, HALF - BEVEL)])),
  way,
  axis: AXIS.map((p) => p.map((v) => unit(v) / 1e4)),
}) + '\n');

console.log(`${OUT}: точек ${n}, ${(statSync(OUT).size / 1024).toFixed(1)} КБ`);
