/**
 * Плоттер: чертит сцену линиями на двух canvas.
 *
 * Нижний холст накапливает готовые линии и больше не перерисовывается, верхний
 * каждый кадр держит только те, что под пером (≤ 40). Поэтому кадр стоит
 * одинаково мало и на сотне линий, и на нескольких тысячах.
 *
 * Картинка — функция от progress 0…1: движение по времени и по прокрутке,
 * вперёд и назад, идёт через один метод draw().
 */

/** [токен цвета, толщина, прозрачность, штрих?] */
type Style = [string, number, number, number[]?];
/** [название этапа, начало 0…1, конец 0…1, сколько перьев одновременно] */
type Group = [string, number, number, number];
/** [этап, стиль, ломаная, ломаная…]; ломаная = [x, y, dx, dy, dx, dy…] */
type Item = [number, number, ...number[][]];

export interface SceneData {
  w: number;
  h: number;
  scale: number;
  /** Длительность черчения, с. */
  duration: number;
  styles: Style[];
  groups: Group[];
  items: Item[];
}

/** Те же значения, что PALETTE в scripts/drawing_scenes/lib.py. */
const PALETTE: Record<string, string> = {
  gold: '#E3B84F',
  teal: '#2CCDB6',
  white: '#DDE3EE',
  water: '#4FB3FF',
  sewer: '#F08A4B',
  storm: '#7BD88F',
  heat: '#FF6B6B',
  power: '#C79BFF',
};

interface Stroke {
  start: number;
  end: number;
  style: number;
  group: number;
  lead: boolean;
  subs: Float32Array[];
  /** Длины частей; total — вместе. */
  lens: number[];
  total: number;
}

/** Перо разгоняется и тормозит на каждой линии. */
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

function prepare(data: SceneData): Stroke[] {
  const strokes: Stroke[] = [];
  const byGroup: Stroke[][] = data.groups.map(() => []);
  for (const [group, style, ...paths] of data.items) {
    const subs: Float32Array[] = [];
    const lens: number[] = [];
    let total = 0;
    for (const d of paths) {
      const pts = new Float32Array(d.length);
      pts[0] = d[0];
      pts[1] = d[1];
      let len = 0;
      for (let i = 2; i < d.length; i += 2) {
        pts[i] = pts[i - 2] + d[i];
        pts[i + 1] = pts[i - 1] + d[i + 1];
        len += Math.hypot(d[i], d[i + 1]);
      }
      subs.push(pts);
      lens.push(len);
      total += len;
    }
    const s: Stroke = { start: 0, end: 0, style, group, lead: false, subs, lens, total };
    strokes.push(s);
    byGroup[group].push(s);
  }
  // Внутри этапа линии по очереди разбирают свободные перья.
  byGroup.forEach((list, g) => {
    const [, t0, t1, pens] = data.groups[g];
    const free = new Array<number>(Math.max(1, Math.min(pens, list.length))).fill(0);
    // Перья стартуют не разом, а лесенкой.
    const cost = (s: Stroke) => Math.pow(s.total / data.scale + 24, 0.62);
    const avg = list.reduce((a, s) => a + cost(s), 0) / Math.max(1, list.length);
    free.forEach((_, i) => { free[i] = (i * avg) / free.length; });
    let last = 0;
    for (const s of list) {
      let pen = 0;
      for (let i = 1; i < free.length; i++) if (free[i] < free[pen]) pen = i;
      s.start = free[pen];
      s.end = s.start + cost(s);
      s.lead = pen === 0;
      free[pen] = s.end;
      last = Math.max(last, s.end);
    }
    const k = (t1 - t0) / (last || 1);
    for (const s of list) {
      s.start = t0 + s.start * k;
      s.end = t0 + s.end * k;
    }
  });
  return strokes.sort((a, b) => a.end - b.end);
}

export class Plotter {
  readonly data: SceneData;
  private readonly strokes: Stroke[];
  private readonly base: CanvasRenderingContext2D;
  private readonly live: CanvasRenderingContext2D;
  private glow: HTMLCanvasElement | null = null;
  /** Сколько линий уже лежит на нижнем холсте. */
  private done = 0;
  private k = 1;
  private ox = 0;
  private oy = 0;
  private dpr = 1;
  private p = 0;
  private liveDirty = false;

  constructor(data: SceneData, base: HTMLCanvasElement, live: HTMLCanvasElement) {
    this.data = data;
    this.strokes = prepare(data);
    this.base = base.getContext('2d')!;
    this.live = live.getContext('2d')!;
  }

  /** Название этапа, который идёт при данном progress. */
  stage(p: number): string {
    const g = this.data.groups;
    let i = 0;
    while (i < g.length - 1 && g[i + 1][1] <= p) i++;
    return g[i][0];
  }

  /** Размер области в CSS-пикселях. Кадр вписывается целиком, по центру. */
  resize(width: number, height: number, dpr: number) {
    this.dpr = dpr;
    const W = Math.max(1, Math.round(width * dpr));
    const H = Math.max(1, Math.round(height * dpr));
    for (const { canvas } of [this.base, this.live]) {
      canvas.width = W;
      canvas.height = H;
    }
    const { w, h, scale } = this.data;
    const fit = Math.min(W / w, H / h);
    this.k = fit / scale;
    this.ox = (W - w * fit) / 2;
    this.oy = (H - h * fit) / 2;
    this.done = 0;
    this.liveDirty = false;
    this.draw(this.p);
  }

  draw(progress: number, pen = true) {
    const p = Math.min(1, Math.max(0, progress));
    const { strokes, base, live } = this;
    const back = p < this.p;
    this.p = p;

    // Готовые линии. Назад — холст собирается заново.
    let n = this.done;
    if (back && n > 0 && strokes[n - 1].end > p) {
      base.setTransform(1, 0, 0, 1, 0, 0);
      base.clearRect(0, 0, base.canvas.width, base.canvas.height);
      n = this.done = 0;
    }
    while (n < strokes.length && strokes[n].end <= p) n++;
    if (n > this.done) {
      const batch = new Map<number, Stroke[]>();
      for (let i = this.done; i < n; i++) {
        const s = strokes[i];
        const list = batch.get(s.style);
        if (list) list.push(s);
        else batch.set(s.style, [s]);
      }
      base.setTransform(this.k, 0, 0, this.k, this.ox, this.oy);
      batch.forEach((list, style) => {
        this.setStyle(base, style);
        base.beginPath();
        for (const s of list) for (const pts of s.subs) trace(base, pts);
        base.stroke();
      });
      this.done = n;
    }

    // Линии под пером.
    if (this.liveDirty) {
      live.setTransform(1, 0, 0, 1, 0, 0);
      live.clearRect(0, 0, live.canvas.width, live.canvas.height);
      this.liveDirty = false;
    }
    if (p <= 0 || p >= 1) return;
    live.setTransform(this.k, 0, 0, this.k, this.ox, this.oy);
    const tips: number[] = [];
    let style = -1;
    for (let i = n; i < strokes.length; i++) {
      const s = strokes[i];
      if (s.start >= p) continue;
      if (s.style !== style) {
        style = s.style;
        this.setStyle(live, style);
      }
      const tip = this.partial(s, ease((p - s.start) / (s.end - s.start)) * s.total);
      if (s.lead) tips.push(tip[0], tip[1]);
      this.liveDirty = true;
    }
    if (pen && tips.length) {
      live.setTransform(1, 0, 0, 1, 0, 0);
      const g = this.glowSprite();
      for (let i = 0; i < tips.length; i += 2) {
        live.drawImage(g, tips[i] * this.k + this.ox - g.width / 2, tips[i + 1] * this.k + this.oy - g.height / 2);
      }
    }
  }

  private setStyle(c: CanvasRenderingContext2D, i: number) {
    const [color, width, alpha, dash] = this.data.styles[i];
    const { scale } = this.data;
    // Не тоньше одного физического пикселя: иначе на узком экране линия мерцает.
    c.lineWidth = Math.max(width * scale, 0.9 / this.k);
    c.strokeStyle = PALETTE[color] ?? color;
    c.globalAlpha = alpha;
    c.setLineDash(dash ? dash.map(v => v * scale) : []);
    c.lineCap = 'round';
    c.lineJoin = 'round';
  }

  /** Чертит первые `len` единиц линии, возвращает положение пера. */
  private partial(s: Stroke, len: number): [number, number] {
    const c = this.live;
    c.beginPath();
    let tip: [number, number] = [s.subs[0][0], s.subs[0][1]];
    for (let j = 0; j < s.subs.length; j++) {
      const pts = s.subs[j];
      if (len >= s.lens[j]) {
        trace(c, pts);
        tip = [pts[pts.length - 2], pts[pts.length - 1]];
        len -= s.lens[j];
        continue;
      }
      let x = pts[0];
      let y = pts[1];
      c.moveTo(x, y);
      for (let i = 2; i < pts.length; i += 2) {
        const dx = pts[i] - x;
        const dy = pts[i + 1] - y;
        const d = Math.hypot(dx, dy);
        if (d >= len) {
          x += (dx * len) / (d || 1);
          y += (dy * len) / (d || 1);
          c.lineTo(x, y);
          break;
        }
        len -= d;
        x = pts[i];
        y = pts[i + 1];
        c.lineTo(x, y);
      }
      tip = [x, y];
      break;
    }
    c.stroke();
    return tip;
  }

  private glowSprite() {
    const size = Math.round(22 * this.dpr);
    if (this.glow?.width === size) return this.glow;
    const g = document.createElement('canvas');
    g.width = g.height = size;
    const c = g.getContext('2d')!;
    const r = size / 2;
    const f = c.createRadialGradient(r, r, 0, r, r, r);
    f.addColorStop(0, 'rgba(255,248,225,1)');
    f.addColorStop(0.16, 'rgba(255,236,180,.95)');
    f.addColorStop(0.3, 'rgba(240,200,90,.35)');
    f.addColorStop(1, 'rgba(240,200,90,0)');
    c.fillStyle = f;
    c.fillRect(0, 0, size, size);
    this.glow = g;
    return g;
  }
}

function trace(c: CanvasRenderingContext2D, pts: Float32Array) {
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
}

const cache = new Map<string, Promise<SceneData>>();

/** Загружает линии сцены один раз за визит. */
export function loadScene(url: string): Promise<SceneData> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then(r => {
      if (!r.ok) throw new Error(`Сцена не загрузилась: ${r.status}`);
      return r.json() as Promise<SceneData>;
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}
