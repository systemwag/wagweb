import { describe, expect, it } from 'vitest';
import { BEVEL, buildColumns, buildLines, buildMark, HALF, LINE_STRIDE, STRIDE } from '@/components/HeroMark/geometry';
import { createPose, FIRST, FLOORS, LENGTH, pose, STILL, type Act, type Pose } from '@/components/HeroMark/motion';
import { DISTANCE } from '@/components/HeroMark/shaders';

type Vec = [number, number, number];
const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Треугольники плиты заданной толщины: те же действия, что в вершинном шейдере. */
function triangles(data: Float32Array, half: number, bevel: number) {
  const vertex = (i: number) => {
    const [x, y, dx, dy, inset, side, round, , nx, ny, nz] = data.subarray(i * STRIDE, (i + 1) * STRIDE);
    return { at: [x - dx * bevel * inset, y - dy * bevel * inset, side * half - round * bevel] as Vec, normal: [nx, ny, nz] as Vec };
  };
  return Array.from({ length: data.length / STRIDE / 3 }, (_, i) => [vertex(3 * i), vertex(3 * i + 1), vertex(3 * i + 2)]);
}

describe('объёмный знак', () => {
  it.each([
    ['цельный знак', buildMark(), HALF, BEVEL],
    ['перекрытие', buildMark(), HALF / FLOORS, 0.009],
    ['колонны', buildColumns(), 0.7, 0.003],
  ])('%s — закрытое тело, грани смотрят наружу', (_, data, half, bevel) => {
    /** Сколько раз ребро пройдено в одну сторону минус в другую: у тела без дырок — ноль. */
    const edges = new Map<string, number>(), name = (v: Vec) => v.map((x) => Math.round(x * 1e5)).join();
    let volume = 0, area = 0, wrong = 0;
    for (const [a, b, c] of triangles(data, half, bevel)) {
      const outward = cross(minus(b.at, a.at), minus(c.at, a.at));
      for (const [from, to] of [[a, b], [b, c], [c, a]].map((ends) => ends.map((v) => name(v.at)))) {
        if (from < to) edges.set(`${from} ${to}`, (edges.get(`${from} ${to}`) ?? 0) + 1);
        else if (from > to) edges.set(`${to} ${from}`, (edges.get(`${to} ${from}`) ?? 0) - 1);
      }
      volume += dot(a.at, cross(b.at, c.at)) / 6;
      area += Math.hypot(...outward);
      if (dot(outward, a.normal) < 0) wrong += Math.hypot(...outward);
    }
    expect([...edges.values()].filter(Boolean)).toHaveLength(0);
    expect(volume).toBeGreaterThan(0);
    expect(wrong / area).toBeLessThan(5e-5); // на тугих изгибах кромки — доли пикселя
  });

  it('перо обводит контур целиком: от подошвы до вершины', () => {
    const data = buildMark(), way = Array.from({ length: data.length / STRIDE }, (_, i) => data[i * STRIDE + 7]);
    expect(Math.min(...way)).toBe(0);
    expect(Math.max(...way)).toBe(1);
  });

  it('чертёж: контур лица замкнут, сечения — отрезки внутри знака', () => {
    const { edges, contour, sections } = buildLines();
    const rows = (data: Float32Array) => Array.from({ length: data.length / LINE_STRIDE }, (_, i) => [...data.subarray(i * LINE_STRIDE, (i + 1) * LINE_STRIDE)]);
    const face = rows(edges).slice(0, contour);
    face.forEach((line, i) => {
      const next = face[(i + 1) % contour];
      expect(line.slice(3, 6)).toEqual(next.slice(0, 3));
      expect(line[7]).toBe(next[6]);
    });
    for (const [x, y, z, u, v, w] of [...rows(edges), ...rows(sections)]) {
      for (const value of [x, y, z, u, v, w]) expect(Math.abs(value)).toBeLessThan(1.14);
    }
    for (const [x, y, , u, v] of rows(sections)) {
      expect(y).toBe(v);
      expect(Math.abs(u - x)).toBeLessThan(1.1);
    }
  });
});

describe('движение знака', () => {
  const STEP = 1 / 240, still = { x: 0, y: 0 };
  const at = (t: number, act: Act) => pose(t, act, still, createPose());
  /** Где на экране точки знака: на лице (оно же крыша здания) и на изнанке (она же пол первого этажа). 1 — край поля. */
  const side = (p: Pose, z: number) => [[-1.1, -1], [1.1, -1], [0, 1], [-0.3, 0.4]].flatMap(([x, y]) => {
    const [a, b, depth] = [0, 1, 2].map((i) => p.turn[i] * x + p.turn[3 + i] * y + p.turn[6 + i] * z + p.shift[i]), scale = (2 * DISTANCE) / p.field / (DISTANCE - depth);
    return [a * scale, b * scale];
  });
  const roof = (p: Pose) => side(p, p.slab[0] + p.slab[1]);
  const floor = (p: Pose) => side(p, p.slab[4 * p.count - 4] - p.slab[4 * p.count - 3]);
  const farthest = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

  const turn: Act = { kind: 'turn', start: 9.3, rest: FIRST.start + LENGTH.build };
  const build: Act = { kind: 'build', start: 18.6, rest: turn.start + LENGTH.turn };

  it.each([
    ['первое здание', FIRST, 1.6, 9.3, 1],
    ['оборот', turn, 9.3, 18.6, 0],
    ['здание', build, 18.6, 40, 1],
  ])('%s: крыша идёт плавно, толчок только от удара сомкнувшихся этажей', (_, act, from, to, blows) => {
    let before = at(from, act), speed: number[] | null = null;
    const jolts: number[] = [];
    for (let t = from + STEP; t <= to; t += STEP) {
      const now = at(t, act), was = roof(before), moved = roof(now).map((v, i) => (v - was[i]) / STEP);
      if (speed && farthest(moved, speed) > 0.1) jolts.push(t - act.start);
      expect(farthest(floor(now), floor(before)) / STEP).toBeLessThan(4.5);
      speed = moved;
      before = now;
    }
    expect(jolts).toHaveLength(blows);
    for (const t of jolts) expect(t).toBeCloseTo(5.15, 1);
  });

  it('номера стыкуются, когда бы ни сменился чертёж', () => {
    for (const start of [FIRST.start + LENGTH.build, 9.3, 12, 33.3]) {
      const next: Act = { kind: 'turn', start, rest: FIRST.start + LENGTH.build }, after: Act = { kind: 'build', start: start + 8, rest: start + LENGTH.turn };
      for (const [t, one, other] of [[start, FIRST, next], [start + 8, next, after]] as const) {
        expect(farthest(roof(at(t, one)), roof(at(t, other)))).toBeLessThan(1e-3);
        expect(farthest(floor(at(t, one)), floor(at(t, other)))).toBeLessThan(1e-3);
      }
    }
  });

  it('после номера знак цельный и стоит лицом к зрителю, сколько бы ни ждал', () => {
    for (const act of [FIRST, turn, build]) {
      for (let t = act.start + LENGTH[act.kind]; t < act.start + 60; t += 0.25) {
        const p = at(t, act);
        expect(p.count).toBe(1);
        expect(p.slab[1]).toBeCloseTo(HALF, 5);
        expect(p.turn[8]).toBeGreaterThan(0.8);
      }
    }
    expect(STILL).toBeGreaterThan(FIRST.start + LENGTH.build);
  });

  it('знак сразу золотой: перо, золото и толщина плавно готовы к полутора секундам', () => {
    const look = (p: Pose) => [p.fill, p.slab[1] / HALF, p.pen[1], p.pen[2]];
    let before = look(at(0, FIRST));
    expect(before[0]).toBe(0);
    for (let t = 1 / 60; t < FIRST.start; t += 1 / 60) {
      const p = at(t, FIRST), now = look(p);
      expect(farthest(now, before)).toBeLessThan(0.1);
      expect(p.turn[8]).toBeGreaterThan(0.9);
      if (t > 1.6) expect(farthest(now, [1, 1, 0, 0])).toBeLessThan(1e-5);
      before = now;
    }
  });

  it('оборот полный, а золото уходит вниз и возвращается целиком, без скачков', () => {
    const body = triangles(buildMark(), HALF, BEVEL), face = body.filter(([a, b, c]) => [a, b, c].every((v) => v.normal[2] === 1));
    const spots = face.map(([a, b, c]) => ({
      at: [0, 1].map((i) => (a.at[i] + b.at[i] + c.at[i]) / 3), area: Math.abs(cross(minus(b.at, a.at), minus(c.at, a.at))[2]),
    })), whole = spots.reduce((sum, { area }) => sum + area, 0);
    /** Какая доля лица остаётся золотой. */
    const golden = (p: Pose) => {
      const [x, y, place] = p.cut;
      return spots.reduce((sum, { at: [u, v], area }) => sum + (x * u + y * v < place ? area : 0), 0) / whole;
    };
    /** Насколько самая верхняя точка знака выступает над срезом. */
    const bare = ({ cut: [x, y, place] }: Pose) => Math.max(...body.flat().map(({ at: [u, v] }) => x * u + y * v)) - place;
    const cuts: Pose[] = [];
    let before = 1, least = 1, facing = 1;
    for (let t = turn.start; t < turn.start + LENGTH.turn; t += 1 / 60) {
      const p = at(t, turn), now = golden(p);
      expect(Math.abs(now - before)).toBeLessThan(0.12);
      if (Math.abs(p.turn[8]) < 0.2) expect(now).toBeGreaterThan(0.5); // ребром знак узкий: золота в нём больше половины
      if (p.cut[2] < 9) cuts.push(p);
      least = Math.min(least, now);
      facing = Math.min(facing, p.turn[8]);
      before = now;
    }
    for (const p of [cuts[0], cuts[cuts.length - 1]]) expect(bare(p)).toBeLessThan(0); // срез приходит и уходит через вершину, а не возникает на полпути
    expect(facing).toBeLessThan(-0.9); // знак побывал к зрителю изнанкой
    expect(least).toBeGreaterThan(0.2);
    expect(least).toBeLessThan(0.5);
    for (const act of [FIRST, build]) for (let t = act.start; t < act.start + 9; t += 0.1) expect(at(t, act).cut[2]).toBe(9);
  });

  it('посреди здания стоят все этажи сверху вниз, на колоннах', () => {
    const p = at(FIRST.start + 3.4, FIRST), z = Array.from({ length: FLOORS }, (_, i) => p.slab[4 * i]);
    expect(p.count).toBe(FLOORS);
    expect([...z].sort((a, b) => b - a)).toEqual(z);
    expect(p.columns[1]).toBeGreaterThan(0.6);
  });
});
