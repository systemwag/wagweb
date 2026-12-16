interface Point { x: number; y: number }

interface ZoomOptions {
  /** Наибольшее увеличение относительно вписанного в экран листа. */
  max: number;
  /** Масштаб изменился: 1 — лист вписан целиком. */
  onScale: (scale: number) => void;
  /** Смахнули вбок: показать соседний лист. */
  onStep: (delta: 1 | -1) => void;
  /** Смахнули вниз: закрыть. */
  onClose: () => void;
}

const DOUBLE_TAP = 300;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** За краем лист тянется с сопротивлением. */
const rubber = (v: number, lo: number, hi: number) =>
  v < lo ? lo - (lo - v) * 0.35 : v > hi ? hi + (v - hi) * 0.35 : v;

/**
 * Жесты над листом во весь экран: щипок, двойное касание, перетаскивание с
 * инерцией, свайп вбок и вниз, Ctrl + колесо, двойной щелчок.
 *
 * `layer` — слой во весь экран, `box` — его потомок со снимком; двигается
 * только `transform` у `box`. Мимо React: он узнаёт лишь итоговый масштаб.
 */
export class ZoomCamera {
  private scale = 1;
  private x = 0;
  private y = 0;

  private readonly pointers = new Map<number, Point>();
  private mode: 'wait' | 'pan' | 'swipe' | 'dismiss' | 'pinch' | 'none' = 'none';
  private start = { x: 0, y: 0, scale: 1, camX: 0, camY: 0, gap: 1 };
  private speed = { x: 0, y: 0, at: 0 };
  private last: Point = { x: 0, y: 0 };
  private tap = { x: 0, y: 0, at: 0 };
  private dragged = false;
  private idle = 0;

  constructor(
    private readonly layer: HTMLElement,
    private readonly box: HTMLElement,
    private readonly options: ZoomOptions,
  ) {}

  attach() {
    const { layer } = this;
    layer.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('resize', this.onResize);
    layer.addEventListener('wheel', this.onWheel, { passive: false });
    layer.addEventListener('click', this.onClick, true);
    return () => {
      layer.removeEventListener('pointerdown', this.onDown);
      window.removeEventListener('pointermove', this.onMove);
      window.removeEventListener('pointerup', this.onUp);
      window.removeEventListener('pointercancel', this.onUp);
      window.removeEventListener('resize', this.onResize);
      layer.removeEventListener('wheel', this.onWheel);
      layer.removeEventListener('click', this.onClick, true);
      layer.style.removeProperty('--veil');
      clearTimeout(this.idle);
    };
  }

  /** Кнопки «+» и «−»: вокруг середины экрана. */
  zoomBy(factor: number) {
    this.freeze();
    this.zoomTo(this.scale * factor, this.layer.clientWidth / 2, this.floor() / 2);
  }

  reset() {
    this.freeze();
    this.zoomTo(1, 0, 0);
  }

  /** Стрелки на клавиатуре. false — лист вписан или уже у края. */
  panBy(dx: number, dy: number) {
    if (this.scale <= 1) return false;
    this.freeze();
    const { x, y } = this;
    this.moveTo(x + dx, y + dy);
    this.apply(200);
    return Math.abs(this.x - x) > 1 || Math.abs(this.y - y) > 1;
  }

  /* ── Геометрия: координаты от угла слоя, сдвиг от середины листа ── */

  private home(): Point {
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = this.box;
    return { x: offsetLeft + offsetWidth / 2, y: offsetTop + offsetHeight / 2 };
  }

  /** Нижняя граница показа: под ней подпись и кнопки. */
  private floor() {
    return this.layer.querySelector<HTMLElement>('[data-zoom-bar]')?.offsetTop ?? this.layer.clientHeight;
  }

  private limits() {
    const c = this.home();
    const range = (size: number, room: number, centre: number): [number, number] => {
      const half = (size * this.scale) / 2;
      const a = room - half - centre;
      const b = half - centre;
      // Помещается целиком: стоит на своём месте, но за край не выходит
      return a < b ? [a, b] : [clamp(0, b, a), clamp(0, b, a)];
    };
    return {
      x: range(this.box.offsetWidth, this.layer.clientWidth, c.x),
      y: range(this.box.offsetHeight, this.floor(), c.y),
    };
  }

  private moveTo(x: number, y: number) {
    const lim = this.limits();
    this.x = clamp(x, ...lim.x);
    this.y = clamp(y, ...lim.y);
  }

  /** Плавно к масштабу; точка (px, py) остаётся под пальцем. */
  private zoomTo(scale: number, px: number, py: number, ms = 280) {
    const next = clamp(scale, 1, this.options.max);
    const c = this.home();
    const k = next / this.scale;
    this.scale = next;
    if (next === 1) { this.x = 0; this.y = 0; }
    else this.moveTo(px - c.x - (px - c.x - this.x) * k, py - c.y - (py - c.y - this.y) * k);
    this.apply(ms);
    this.options.onScale(next);
  }

  private apply(ms = 0) {
    const { style } = this.box;
    const rest = this.scale === 1 && !this.x && !this.y;
    style.willChange = 'transform';
    style.transition = ms ? `transform ${ms}ms var(--ease-out)` : 'none';
    style.transform = rest ? 'none' : `translate(${this.x}px, ${this.y}px) scale(${this.scale})`;
    // Слой снят — браузер перерисовывает лист в новом размере, текст снова резкий
    clearTimeout(this.idle);
    this.idle = window.setTimeout(() => { style.willChange = ''; }, ms + 120);
  }

  /** Палец коснулся летящего листа: он замирает там, где его поймали. */
  private freeze() {
    const at = getComputedStyle(this.box).transform;
    const m = new DOMMatrix(at === 'none' ? undefined : at);
    this.scale = m.a;
    this.x = m.e;
    this.y = m.f;
    this.apply();
  }

  /* ── Жесты ── */

  private begin(mode: typeof this.mode) {
    const [a, b] = [...this.pointers.values()];
    const p = b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
    this.mode = mode;
    this.last = p;
    this.speed = { x: 0, y: 0, at: performance.now() };
    this.start = {
      ...p, scale: this.scale, camX: this.x, camY: this.y,
      gap: b ? Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) : 1,
    };
  }

  private onDown = (e: PointerEvent) => {
    if (this.pointers.size === 0) this.dragged = false;
    if ((e.target as Element).closest('a, button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (this.pointers.size >= 2) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.freeze();
    this.begin(this.pointers.size === 2 ? 'pinch' : 'wait');
    if (this.mode === 'pinch') this.dragged = true;
  };

  private onMove = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const { start } = this;

    if (this.mode === 'pinch') {
      const [a, b] = [...this.pointers.values()];
      if (!b) return;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const { max, onScale } = this.options;
      const raw = start.scale * (Math.hypot(a.x - b.x, a.y - b.y) / start.gap);
      this.scale = raw < 1 ? 1 - (1 - raw) * 0.5 : raw > max ? max * (raw / max) ** 0.3 : raw;
      const c = this.home();
      const k = this.scale / start.scale;
      this.x = mid.x - c.x - (start.x - c.x - start.camX) * k;
      this.y = mid.y - c.y - (start.y - c.y - start.camY) * k;
      this.last = mid;
      this.apply();
      onScale(this.scale);
      return;
    }

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (this.mode === 'wait') {
      if (Math.hypot(dx, dy) < 8) return;
      this.dragged = true;
      if (this.scale > 1) this.mode = 'pan';
      else if (e.pointerType === 'mouse') this.mode = 'none';
      else this.mode = Math.abs(dx) > Math.abs(dy) ? 'swipe' : dy > 0 ? 'dismiss' : 'none';
    }
    if (this.mode === 'none') return;

    const now = performance.now();
    const dt = Math.max(1, now - this.speed.at);
    this.speed = {
      x: this.speed.x * 0.4 + ((e.clientX - this.last.x) / dt) * 0.6,
      y: this.speed.y * 0.4 + ((e.clientY - this.last.y) / dt) * 0.6,
      at: now,
    };
    this.last = { x: e.clientX, y: e.clientY };

    if (this.mode === 'pan') {
      const lim = this.limits();
      this.x = rubber(start.camX + dx, ...lim.x);
      this.y = rubber(start.camY + dy, ...lim.y);
    } else if (this.mode === 'swipe') {
      this.x = start.camX + dx;
    } else {
      const pull = Math.max(0, dy);
      this.x = start.camX + dx * 0.5;
      this.y = start.camY + pull;
      this.scale = 1 - Math.min(0.25, pull / 1600);
      this.veil(1 - Math.min(0.7, pull / 500));
    }
    this.apply();
  };

  private onUp = (e: PointerEvent) => {
    if (!this.pointers.delete(e.pointerId)) return;
    const { mode, last, speed, start, options } = this;

    if (mode === 'pinch') {
      if (this.pointers.size) { this.begin(this.scale > 1 ? 'pan' : 'none'); return; }
      this.zoomTo(this.scale, last.x, last.y);
      return;
    }
    this.mode = 'none';
    if (e.type === 'pointercancel') { this.settle(); return; }
    // Палец постоял перед тем, как подняться, — броска не было
    const flung = performance.now() - speed.at < 60 ? speed : { x: 0, y: 0 };

    if (mode === 'wait') this.onTap(e);
    else if (mode === 'pan') {
      this.moveTo(this.x + flung.x * 220, this.y + flung.y * 220);
      this.apply(450);
    } else if (mode === 'swipe') {
      const dx = last.x - start.x;
      const far = Math.abs(dx) > 70 || (Math.abs(dx) > 24 && Math.abs(flung.x) > 0.4);
      if (far) options.onStep(dx < 0 ? 1 : -1);
      this.settle();
    } else if (mode === 'dismiss') {
      const dy = last.y - start.y;
      if (dy > 110 || (dy > 30 && flung.y > 0.5)) options.onClose();
      else this.settle();
    } else if (this.scale <= 1) this.settle();
  };

  /** Лист возвращается на место. */
  private settle() {
    this.veil(1);
    this.zoomTo(this.scale, this.last.x, this.last.y, 240);
  }

  private veil(value: number) {
    this.layer.style.setProperty('--veil', String(value));
  }

  private onTap(e: PointerEvent) {
    if (!this.box.contains(e.target as Node)) return;
    const { tap } = this;
    const twice = e.timeStamp - tap.at < DOUBLE_TAP && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 40;
    this.tap = { x: e.clientX, y: e.clientY, at: twice ? 0 : e.timeStamp };
    if (twice) this.zoomTo(this.scale > 1.05 ? 1 : Math.min(3, this.options.max), e.clientX, e.clientY);
  }

  private onWheel = (e: WheelEvent) => {
    const px = e.deltaMode === 1 ? 24 : 1;
    if (e.ctrlKey) {
      e.preventDefault();
      this.zoomTo(this.scale * Math.exp(clamp(-e.deltaY * px, -60, 60) * 0.008), e.clientX, e.clientY, 0);
    } else if (this.scale > 1) {
      e.preventDefault();
      this.moveTo(this.x - e.deltaX * px, this.y - e.deltaY * px);
      this.apply();
    }
  };

  /** После перетаскивания браузер шлёт ещё и клик — он закрыл бы слой. */
  private onClick = (e: MouseEvent) => {
    if (!this.dragged) return;
    this.dragged = false;
    e.stopPropagation();
    e.preventDefault();
  };

  private onResize = () => {
    this.pointers.clear();
    this.zoomTo(1, 0, 0, 0);
  };
}
