import { VIEWBOX } from '@/lib/geo/projection';

/** Что видно: центр в координатах карты, кратность и идёт ли движение. */
export interface MapView {
  k: number;
  cx: number;
  cy: number;
  /** Щипок или полёт: подписи в это время не раскладываются. */
  moving: boolean;
}

interface Point { x: number; y: number }

export const WHOLE: MapView = { k: 1, cx: VIEWBOX.w / 2, cy: VIEWBOX.h / 2, moving: false };
const MAX_ZOOM = 8;
/** Палец сдвинулся дальше — это перетаскивание, а не нажатие. */
const DRAG_PX = 7;
const FLY_MS = 320;

const zoomLimit = (k: number) => Math.min(MAX_ZOOM, Math.max(1, k));
const clamp = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

/**
 * Камера карты: щипок, перетаскивание, Ctrl + колесо, кнопки.
 *
 * Страницу карта не держит. Пока видна вся страна, один палец прокручивает
 * страницу как обычно (touch-action: pan-y), два — приближают. На приближенной
 * карте один палец двигает её, а дойдя до края — дальше прокручивает страницу.
 */
export class MapCamera {
  private view = WHOLE;
  private el: HTMLElement | null = null;
  private frame = 0;
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  snapshot = () => this.view;

  /** Пикселей экрана в единице карты. */
  pxPerUnit(k = this.view.k) {
    return this.el ? Math.min(this.el.clientWidth / VIEWBOX.w, this.el.clientHeight / VIEWBOX.h) * k : k;
  }

  /** Точка экрана → координаты карты. */
  toMap(p: Point): Point {
    const off = this.offset(p, this.view.k);
    return { x: this.view.cx + off.x, y: this.view.cy + off.y };
  }

  zoomBy(factor: number) {
    this.flyTo({ ...this.view, k: this.view.k * factor });
  }

  reset() {
    this.flyTo(WHOLE);
  }

  /** Показать точки карты целиком, с полем вокруг. */
  fit(points: Point[], pad = 70) {
    if (!this.el || !points.length) return;
    const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
    const x1 = Math.min(...xs) - pad, x2 = Math.max(...xs) + pad;
    const y1 = Math.min(...ys) - pad, y2 = Math.max(...ys) + pad;
    const s = Math.min(this.el.clientWidth / (x2 - x1), this.el.clientHeight / (y2 - y1));
    this.flyTo({ k: Math.min(5, s / this.pxPerUnit(1)), cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 });
  }

  /** Сдвиг точки экрана от центра карты, в единицах карты при кратности `k`. */
  private offset(p: Point, k: number): Point {
    const r = this.el!.getBoundingClientRect();
    const s = this.pxPerUnit(k);
    return { x: (p.x - r.left - r.width / 2) / s, y: (p.y - r.top - r.height / 2) / s };
  }

  /** За край страны карта не уходит. */
  private bound({ k, cx, cy }: Omit<MapView, 'moving'>) {
    k = zoomLimit(k);
    if (!this.el || k < 1.01) return WHOLE;
    const s = this.pxPerUnit(k);
    const hx = this.el.clientWidth / s / 2;
    const hy = this.el.clientHeight / s / 2;
    return { k, cx: clamp(cx, hx, VIEWBOX.w - hx), cy: clamp(cy, hy, VIEWBOX.h - hy) };
  }

  private set(next: Omit<MapView, 'moving'>, moving = false) {
    this.view = { ...next, moving };
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(this.emit);
  }
  private emit = () => { this.listeners.forEach((listener) => listener()); };

  /** Увеличить так, чтобы точка карты `anchor` осталась под точкой экрана `at`. */
  private zoomAround(anchor: Point, at: Point, k: number, moving: boolean) {
    k = zoomLimit(k);
    const off = this.offset(at, k);
    this.set(this.bound({ k, cx: anchor.x - off.x, cy: anchor.y - off.y }), moving);
  }

  private flyTo(to: Omit<MapView, 'moving'>) {
    const from = this.view;
    const goal = this.bound(to);
    const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : FLY_MS;
    const start = performance.now();
    cancelAnimationFrame(this.frame);
    const step = (now: number) => {
      const t = ms ? Math.min(1, (now - start) / ms) : 1;
      if (t === 1) {
        this.view = { ...goal, moving: false };
      } else {
        const e = 1 - (1 - t) ** 3;
        // Масштаб меняется в разах, поэтому идёт по степеням, а не по прямой
        const k = from.k * (goal.k / from.k) ** e;
        const share = Math.abs(goal.k - from.k) < 0.01 ? e : (1 / from.k - 1 / k) / (1 / from.k - 1 / goal.k);
        this.view = {
          k,
          cx: from.cx + (goal.cx - from.cx) * share,
          cy: from.cy + (goal.cy - from.cy) * share,
          moving: true,
        };
        this.frame = requestAnimationFrame(step);
      }
      this.emit();
    };
    this.frame = requestAnimationFrame(step);
  }

  /** Слушать жесты на элементе. Возвращает отписку. */
  attach(el: HTMLElement) {
    this.el = el;
    const fingers = new Map<number, Point>();
    /** Начало щипка: расстояние между пальцами и точка карты под их серединой. */
    let pinch: { dist: number; k: number; anchor: Point } | null = null;
    let origin: Point | null = null;
    let dragged = false;

    const middle = () => {
      const [a, b] = [...fingers.values()];
      return { at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(a.x - b.x, a.y - b.y) };
    };

    const onDown = (e: PointerEvent) => {
      if (fingers.size === 0) dragged = false;
      if ((e.pointerType === 'mouse' && e.button !== 0) || (e.target as Element).closest('button, a')) return;
      if (fingers.size === 2) return;
      origin = { x: e.clientX, y: e.clientY };
      fingers.set(e.pointerId, origin);
      if (fingers.size === 2) {
        const { at, dist } = middle();
        pinch = { dist, k: this.view.k, anchor: this.toMap(at) };
        dragged = true;
      }
    };

    const onMove = (e: PointerEvent) => {
      const was = fingers.get(e.pointerId);
      if (!was) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pinch) {
        const { at, dist } = middle();
        this.zoomAround(pinch.anchor, at, (pinch.k * dist) / pinch.dist, true);
        return;
      }
      if (this.view.k === 1) return;
      if (!dragged) {
        if (!origin || Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < DRAG_PX) return;
        dragged = true;
        el.setPointerCapture(e.pointerId);
      }
      const s = this.pxPerUnit();
      const cy = this.view.cy - (e.clientY - was.y) / s;
      this.set(this.bound({ k: this.view.k, cx: this.view.cx - (e.clientX - was.x) / s, cy }));
      // Карта упёрлась в край — остаток движения достаётся странице
      const rest = (cy - this.view.cy) * s;
      if (e.pointerType === 'touch' && Math.abs(rest) > 0.5) window.scrollBy({ top: rest, behavior: 'instant' });
    };

    const onUp = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return;
      if (pinch) {
        pinch = null;
        this.set(this.view.k < 1.08 ? WHOLE : this.view);
      }
      origin = [...fingers.values()][0] ?? null;
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const at = { x: e.clientX, y: e.clientY };
      this.zoomAround(this.toMap(at), at, this.view.k * Math.exp(-e.deltaY / 180), false);
    };

    /* Без этого отпущенная после перетаскивания мышь «нажимает» на область */
    const onClick = (e: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      e.stopPropagation();
    };

    const off = new AbortController();
    const { signal } = off;
    el.addEventListener('pointerdown', onDown, { signal });
    el.addEventListener('pointermove', onMove, { signal });
    el.addEventListener('pointerup', onUp, { signal });
    el.addEventListener('pointercancel', onUp, { signal });
    el.addEventListener('wheel', onWheel, { signal, passive: false });
    el.addEventListener('click', onClick, { signal, capture: true });
    return () => {
      off.abort();
      cancelAnimationFrame(this.frame);
      this.el = null;
    };
  }
}
