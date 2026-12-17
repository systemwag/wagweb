import mesh from './mark-mesh.generated.json';

/**
 * Перекрытие здания в форме знака и колонны под ним. Единица — половина высоты знака.
 *
 * Толщину плиты и скругление кромки задаёт шейдер, поэтому одна и та же сетка
 * бывает и тонким этажом, и цельным слитком.
 */

/** Половина толщины знака и радиус скругления его кромки. */
export const HALF = mesh.half;
export const BEVEL = mesh.bevel;
/** Ось ленты, из которой сложен знак: от подошвы к вершине. */
export const AXIS = mesh.axis;
/** Половина ширины ленты. */
const RIBBON = 0.14;
/**
 * Чисел на вершину — 13: точка контура и куда уходит кромка; доля ухода, сторона,
 * доля скругления, путь пера; нормаль; сколько света у середины стенки и у кромки.
 * У лица вместо нормали — куда и насколько наклонить его поперёк звена, от середины к краю 0…1.
 */
export const STRIDE = 13;

type Point = number[];

interface Slab {
  outline: Point[];
  inward: Point[];
  /** Куда смотрит каждая стенка. */
  wall: Point[];
  /** Номера острых углов: на них блик ломается. */
  sharp: number[];
  /** Треугольники лица, отдельно для каждого звена. */
  face: number[][];
  /** Наклон лица в точке звена. */
  crown?: (point: Point, link: number) => Point;
  /** По четыре числа на отрезок контура: в начале и в конце, у середины стенки и у кромки. */
  light: number[];
  way: number[];
}

/** angles — профиль кромки в градусах: 0 — стенка, 90 — лицо. */
function slab({ outline, inward, wall, sharp, face, crown = () => [0, 0], light, way }: Slab, angles: number[]): Float32Array {
  const out: number[] = [], n = outline.length;
  /** Нормаль стенки в точке: на плавном изгибе общая с соседней стенкой, на остром углу своя. */
  const normal = (point: number, own: number) => {
    const a = wall[(point - 1 + n) % n], b = wall[point], l = Math.hypot(a[0] + b[0], a[1] + b[1]);
    return sharp.includes(point) ? wall[own] : [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
  };
  const rings = angles.map((degrees) => {
    const c = Math.cos((degrees * Math.PI) / 180), s = Math.sin((degrees * Math.PI) / 180);
    return { inset: 1 - c, round: 1 - s, out: s < 1 ? c : 1, up: s }; // последнее кольцо принадлежит уже лицу и наклонено, как его край
  });
  type Ring = (typeof rings)[number];
  const put = (i: number, [x, y]: Point, r: Ring, side: number, middle: number, edge: number) =>
    out.push(...outline[i], ...inward[i], r.inset, side, r.round * side, way[i], x * r.out, y * r.out, r.up * side, middle, edge);

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = normal(i, i), b = normal(j, i);
    const from = (r: Ring, side: number) => put(i, a, r, side, light[4 * i], light[4 * i + 1]);
    const to = (r: Ring, side: number) => put(j, b, r, side, light[4 * i + 2], light[4 * i + 3]);
    const strip = (low: Ring, lowSide: number, high: Ring, highSide: number) => {
      from(low, lowSide); to(low, lowSide); to(high, highSide);
      from(low, lowSide); to(high, highSide); from(high, highSide);
    };
    strip(rings[0], -1, rings[0], 1);
    for (let k = 1; k < rings.length; k++) {
      strip(rings[k - 1], 1, rings[k], 1);
      strip(rings[k], -1, rings[k - 1], -1);
    }
  }
  const top = rings[rings.length - 1];
  face.forEach((triangles, link) => {
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = triangles.slice(i, i + 3);
      for (const k of [a, b, c]) put(k, crown(outline[k], link), top, 1, 1, 1);
      for (const k of [a, c, b]) put(k, crown(outline[k], link), top, -1, 1, 1);
    }
  });
  return new Float32Array(out);
}

const pairs = (list: number[]): Point[] => Array.from({ length: list.length / 2 }, (_, i) => [list[2 * i] / 1e4, list[2 * i + 1] / 1e4]);
const outline = pairs(mesh.outline), inner = pairs(mesh.inner), way = mesh.way.map((v) => v / 1000);

/** Грань звена слегка выпукла поперёк: свет ложится вдоль ленты и ломается на стыках. */
const crown = ([x, y]: Point, link: number): Point => {
  const [a, b] = [AXIS[link], AXIS[link + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l;
  const across = ((y - a[1]) * u - (x - a[0]) * v) / RIBBON;
  return [-v * across, u * across];
};

export function buildMark(): Float32Array {
  return slab({
    outline,
    inward: outline.map(([x, y], i) => [(x - inner[i][0]) / BEVEL, (y - inner[i][1]) / BEVEL]),
    wall: mesh.wall.map((v) => [Math.cos((v * Math.PI) / 1800), Math.sin((v * Math.PI) / 1800)]),
    sharp: mesh.sharp,
    face: mesh.face,
    crown,
    light: mesh.open.map((v) => v / 99),
    way,
  }, [0, 45, 90]);
}

/** Колонны: стоят на оси ленты, по углам и посередине пролётов. */
const COLUMNS = [[-0.3, -0.86], [-0.93, -0.87], [-0.62, -0.33], [-0.31, 0.2], [0, -0.36], [0.27, -0.86], [0.95, -0.87], [0.62, -0.33], [0.31, 0.2], [0.03, 0.75]];
const COLUMN = 0.017; // половина стороны

export function buildColumns(): Float32Array {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]], all = COLUMNS.map(([x, y]) => slab({
    outline: corners.map(([u, v]) => [x + u * COLUMN, y + v * COLUMN]),
    inward: corners,
    wall: [[0, -1], [1, 0], [0, 1], [-1, 0]],
    sharp: [0, 1, 2, 3],
    face: [[0, 1, 2, 0, 2, 3]],
    light: Array(16).fill(1),
    way: [0, 0, 0, 0],
  }, [0, 90]));
  const out = new Float32Array(all.length * all[0].length);
  all.forEach((column, i) => out.set(column, i * column.length));
  return out;
}

/** Чисел на отрезок чертежа — 8: начало и конец (x, y, доля толщины −1…1), путь пера в начале и в конце. */
export const LINE_STRIDE = 8;

/** Чертёж знака: рёбра (первые contour из них — контур лица) и горизонтальные сечения. */
export function buildLines() {
  const edges: number[] = [], sections: number[] = [], n = outline.length, next = (i: number) => (i + 1) % n;
  const add = (out: number[], a: Point, from: number, b: Point, to: number, start = 0, end = start) => out.push(a[0], a[1], from, b[0], b[1], to, start, end);

  const rim = 1 - (0.3 * BEVEL) / HALF; // линия — там, где скругление кромки смотрит наискось
  for (const side of [rim, -rim]) outline.forEach((p, i) => add(edges, p, side, outline[next(i)], side, way[i], way[next(i)]));
  for (const i of mesh.edges) add(edges, outline[i], rim, outline[i], -rim, way[i]);

  for (const y of [0.74, 0.37, 0, -0.37]) {
    const across = outline.flatMap((a, i) => { // где горизонталь пересекает контур, слева направо
      const b = outline[next(i)];
      return a[1] > y === b[1] > y ? [] : [[a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y]];
    }).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < across.length; i += 2) for (const side of [1, -1]) add(sections, across[i], side, across[i + 1], side);
    for (const p of across) add(sections, p, rim, p, -rim);
  }
  return { edges: new Float32Array(edges), contour: n, sections: new Float32Array(sections) };
}
