import { AXIS, BEVEL, HALF } from './geometry';

/**
 * Движение знака — чистая функция времени, всё в секундах.
 *
 * Сперва перо обводит контур, за ним течёт золото — и знак стоит готовый.
 * Дальше номера идут по очереди, каждый начинается вместе со сменой чертежа.
 * «Здание»: знак ложится на землю и становится планом, по плану поднимаются
 * этажи, здание кланяется зрителю, этажи смыкаются — и это снова знак.
 * «Оборот»: знак делает полный круг, а золото тем временем сверху вниз становится
 * чертежом и заливается заново.
 * Между номерами знак медленно поворачивается из стороны в сторону.
 */

export const FLOORS = 5;

export interface Act {
  kind: 'build' | 'turn';
  start: number;
  /** С какого момента знак поворачивался сам по себе до этого номера. */
  rest: number;
}

/** Самое первое «здание»: до него перо чертит знак, и он недолго стоит золотым. */
export const FIRST: Act = { kind: 'build', start: 1.9, rest: -Infinity };
/** Когда после начала номера знак снова свободен. */
export const LENGTH = { build: 6.4, turn: 6.2 };
/** Неподвижный знак для тех, кто отключил анимацию. */
export const STILL = 11;

export interface Pose {
  /** Поворот 3 × 3 по столбцам и сдвиг. */
  turn: Float32Array;
  shift: Float32Array;
  /** Высота поля в единицах знака: сам знак — 2. */
  field: number;
  /** Плиты сверху вниз, по четыре числа — см. uSlab и uGap в шейдере. */
  count: number;
  slab: Float32Array;
  gap: Float32Array;
  /** Колонны: середина и половина высоты; нет — высота 0. */
  columns: [number, number];
  /** Чертёж: докуда дошло перо, яркость пера и карандаша. */
  pen: [number, number, number];
  /** Чертёж становится золотом от подошвы к вершине, 0…1. */
  fill: number;
  /** Луч вдоль ленты: место, сила, направление. Свет снизу вверх по этажам: место и сила. */
  beam: [number, number, number];
  rise: [number, number];
  /** Срез — золото ниже, чертёж выше: направление, место (9 — среза нет) и накал. */
  cut: [number, number, number, number];
}

export const createPose = (): Pose => ({
  turn: new Float32Array(9), shift: new Float32Array(3), field: 3.2, count: 0, slab: new Float32Array(FLOORS * 4), gap: new Float32Array(FLOORS * 4),
  columns: [0, 0], pen: [0, 0, 0], fill: 1, beam: [0, 0, 1], rise: [0, 0], cut: [0, 1, 9, 0],
});

type Span = readonly [from: number, to: number];
const share = ([from, to]: Span, t: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
/** Разгон и торможение. */
const ease = (span: Span, t: number) => { const x = share(span, t); return x * x * x * (x * (x * 6 - 15) + 10); };
/** Плавно туда и обратно. */
const swell = (span: Span, t: number) => { const x = share(span, t); return 16 * x * x * (1 - x) * (1 - x); };
/** Маховик: разгон, ровный ход, долгое торможение. */
const flywheel = (span: Span, t: number) => {
  const up = 0.3, down = 0.45, x = share(span, t), area = 1 - (up + down) / 2, ramp = (y: number) => y * y * y - (y * y * y * y) / 2;
  return (x < up ? up * ramp(x / up) : x < 1 - down ? up / 2 + x - up : area - down * ramp((1 - x) / down)) / area;
};
/** Меньшее из двух, без излома там, где они сравниваются. */
const softMin = (a: number, b: number) => {
  if (b <= 0) return 0;
  const r = 0.04, h = Math.max(0, r - Math.abs(a - b)) / r;
  return Math.min(a, b) - h * h * r * 0.25;
};

/* Вступление: перо, следом золото, следом толщина */
const PEN: Span = [-0.25, 1.1], FILL: Span = [0.2, 1.35], THICKEN: Span = [0.95, 1.55];

/* «Здание» */
const LIE: Span = [0.2, 1.55], GROW: Span = [1.4, 3.3], BOW: Span = [3.55, 4.95], FOLD: Span = [4.2, 5.15];
const SHUT = FOLD[1];
/** Отметки перекрытий над землёй: первый этаж выше остальных. */
const LEVELS = [0, 0.4, 0.74, 1.08, 1.42], ROOF = LEVELS[FLOORS - 1];
const SLAB = (2 * HALF) / FLOORS; // толщина одной плиты
/** Подъём крыши: у каждой отметки чуть притормаживает — этаж встал. */
const lifted = (b: number) => {
  const n = (FLOORS - 1) * ease(GROW, b), m = n - 0.1 * Math.sin(2 * Math.PI * n), k = Math.min(FLOORS - 2, Math.floor(m));
  return LEVELS[k] + (LEVELS[k + 1] - LEVELS[k]) * (m - k);
};
/** Сколько осталось до смыкания: этажи падают на крышу всё быстрее. */
const folded = (b: number) => ROOF * (1 - share(FOLD, b) ** 2.4);
/** Когда величина дойдёт до значения. */
const reaches = (value: (b: number) => number, target: number, [from, to]: Span) => {
  const up = value(to) > value(from);
  for (let i = 0; i < 30; i++) {
    const b = (from + to) / 2;
    if (value(b) < target === up) from = b; else to = b;
  }
  return from;
};
/** Моменты, когда плита встаёт на отметку и когда смыкается со следующей. */
const SETS = LEVELS.map((level) => reaches(lifted, level - 0.004, GROW));
const SHUTS = LEVELS.map((_, k) => (k < FLOORS - 1 ? reaches(folded, ROOF - LEVELS[k + 1] + 0.004, FOLD) : SHUT));
const spark = (t: number) => (t < 0 ? 0 : Math.exp(-t * 7) * Math.min(1, t * 40));
/** Отдача после того, как этажи сомкнулись; к концу номера затихает совсем. */
const recoil = (b: number, speed: number, damping: number) => {
  const t = b - SHUT;
  return t <= 0 ? 0 : Math.exp(-damping * speed * t) * Math.sin(speed * Math.sqrt(1 - damping * damping) * t) * (1 - ease([SHUT + 0.5, LENGTH.build], b));
};

/* «Оборот»: золото уходит до подошвы и поднимается обратно, весь знак при этом кружится */
/* Ниже всего срез, когда знак повёрнут к зрителю изнанкой: ребром он остаётся золотым больше чем наполовину */
const DRAIN: Span = [0.7, 2.75], POUR: Span = [2.75, 4.4];
const BASE = -0.42, CREST = 1.02;
const level = (b: number) => {
  const x = b < DRAIN[1] ? 1 - share(DRAIN, b) : share(POUR, b);
  return BASE + (CREST - BASE) * x * x * (3 - 2 * x);
};
/** Срез на этой высоте правой наклонной. У подошвы почти горизонтальный, выше встаёт поперёк наклонной. */
const section = (y: number): [number, number, number] => {
  const tilt = 0.05 + 0.47 * ease([-0.75, 0.75], y), [corner, shoulder] = [AXIS[4], AXIS[5]];
  const x = shoulder[0] + ((corner[0] - shoulder[0]) * (y - shoulder[1])) / (corner[1] - shoulder[1]), nx = -Math.sin(tilt), ny = Math.cos(tilt);
  return [nx, ny, nx * x + ny * y];
};

/** Свободный поворот через x секунд после номера: знак смотрит на текст слева и медленно оборачивается к зрителю. */
const sway = (x: number) => -0.2 - 0.32 * Math.cos(0.55 * x);

export function pose(t: number, act: Act, lean: { x: number; y: number }, out: Pose): Pose {
  const b = t - act.start, first = act === FIRST, build = act.kind === 'build';
  const before = first ? -0.3 * ease([0.9, 2.4], t) : sway(t - act.rest), after = sway(b - LENGTH[act.kind]);

  let yaw: number, lie = 0, flat = 0, look = 0, aside = 0, up = 0, dock = 0;
  out.field = 3.2;
  out.fill = 1;
  out.pen[1] = out.pen[2] = 0;
  out.beam[1] = out.rise[1] = 0;
  out.cut[2] = 9;
  out.cut[3] = 0;

  if (build) {
    const stage = -0.72 + 0.07 * (b - 3.75); // углом к зрителю: видно, что это здание
    yaw = before + (stage - before) * ease([0.15, 3.75], b);
    yaw += (after - yaw) * ease([3.35, 5.6], b) + 0.038 * recoil(b, 7, 0.3);
    lie = (Math.PI / 2) * (ease(LIE, b) - ease(BOW, b));
    flat = Math.sin(lie);
    lie -= 0.08 * swell([0, 0.85], b) + 0.07 * swell([4.55, 5.9], b) + 0.042 * recoil(b, 9, 0.3); // замах, перелёт, отдача
    look = ease([0.1, 1.5], b);
    up = 0.25 * look * (1 - ease([3.5, 4.6], b)) + 0.28 * swell([3.5, 4.75], b);
    look *= 1 - ease([3.65, 5], b);
    aside = 0.2 * look; // здание стоит углом: так оно посередине поля
    dock = 0.1 * recoil(b, 10, 0.35);
    out.field += 0.5 * (ease([1, 2.8], b) - ease([4.2, 5.2], b)) + 0.34 * swell([0.1, 1.5], b) + 0.5 * swell([3.5, 4.9], b);
    const beam = share([5.2, 6.4], b);
    out.beam = [beam, Math.sin(Math.PI * beam), 1];
    out.rise[0] = -0.3 + 2.1 * share([2.75, 3.75], b);
    out.rise[1] = swell([2.7, 3.8], b);
  } else {
    const done = flywheel([0.7, 5.1], b);
    yaw = before + (after + 2 * Math.PI - before) * done;
    yaw -= 0.2 * (Math.sin(2 * yaw) - Math.sin(2 * before) * (1 - done) - Math.sin(2 * after) * done); // мимо «ребра» быстрее, у лица и изнанки медленнее
    yaw += 0.06 * swell([4.4, 6.2], b) - 0.12 * swell([0.2, 1.6], b);
    const bow = swell([0.5, 5], b); // видно срез сверху
    look = 0.5 * bow;
    up = 0.2 * bow;
    out.field += 0.34 * bow;
    if (b > DRAIN[0] && b < POUR[1]) out.cut = [...section(level(b)), ease([0.7, 1.1], b)];
    // Плоскость уходит через вершину и отдаёт свет металлу: он бежит по ленте вниз
    const back = share([POUR[1] - 0.1, 5.6], b);
    if (back > 0) out.beam = [1.08 - 1.3 * back * (2 - back), 1 - back * back, -1];
  }

  // Плиты: растут от земли, смыкаются к крыше
  const growing = b < FOLD[0], height = build ? (growing ? lifted(b) : folded(b)) : 0, roof = build ? ROOF * ease([3.45, 4.75], b) : 0;
  if (height <= 4e-4) {
    let thick = 1;
    if (first && t < THICKEN[1]) {
      thick = 0.03 + 0.97 * ease(THICKEN, t);
      out.fill = ease(FILL, t);
      out.pen[0] = 1.03 * ease(PEN, t);
      out.pen[1] = 1 - ease([1.2, 1.55], t);
      out.pen[2] = 0.32 * out.pen[1];
    }
    const half = HALF * thick;
    out.count = out.fill > 0 ? 1 : 0;
    out.slab.set([half - HALF, half, Math.min(BEVEL, half * 1.2), BEVEL * thick]);
    out.gap.set([9, 9, build && !growing ? 1.1 * Math.max(...SHUTS.map((shut) => spark(b - shut))) : 0, 0]); // удар: стенки ещё светятся
    out.columns[1] = 0;
  } else {
    const top = FLOORS - 1;
    const above = (k: number) => {
      if (growing) return k === top ? height : softMin(height, LEVELS[k]);
      return ROOF - (k === 0 ? height : softMin(height, ROOF - LEVELS[k]));
    };
    const at = (k: number) => (k + 0.5) * SLAB - HALF + above(k) - roof;
    const loose = share([0, 0.12], height), outer = BEVEL + (0.009 - BEVEL) * loose, inner = (gap: number) => Math.min(0.009, gap * 0.3);
    out.count = FLOORS;
    for (let i = 0; i < FLOORS; i++) {
      const k = top - i, z = at(k), over = k === top ? 9 : at(k + 1) - z - SLAB, under = k ? z - at(k - 1) - SLAB : 9;
      out.slab.set([z, SLAB / 2, k === top ? outer : inner(over), k ? inner(under) : outer], 4 * i);
      out.gap.set([over, under, 0.9 * ((k ? spark(b - SETS[k]) : 0) + spark(b - SHUTS[k])), (k + 0.5) * SLAB - HALF], 4 * i);
    }
    out.columns[0] = (at(0) + at(top)) / 2;
    out.columns[1] = height < 0.03 ? 0 : (at(top) - at(0)) / 2;
  }

  // Место в пространстве: лёг → повернулся → камера приподнялась
  yaw += lean.x;
  const view = 0.14 * (first ? ease([0.6, 2], t) : 1) + 0.46 * look + lean.y;
  const cl = Math.cos(lie), sl = Math.sin(lie), cy = Math.cos(yaw), sy = Math.sin(yaw), cv = Math.cos(view), sv = Math.sin(view);
  const place = (x: number, y: number, z: number, ground = 0) => {
    const y1 = cl * y + sl * z + ground, z1 = cl * z - sl * y, z2 = cy * z1 - sy * x;
    return [cy * x + sy * z1, cv * y1 - sv * z2, sv * y1 + cv * z2];
  };
  out.turn.set([...place(1, 0, 0), ...place(0, 1, 0), ...place(0, 0, 1)]);
  out.shift.set(place(0, 0.34 * flat, dock, cl - 1 + HALF * flat)); // нижнее ребро держится земли
  out.shift[0] += aside;
  out.shift[1] += up;
  return out;
}
