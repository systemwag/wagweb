import { createPose, FIRST, LENGTH, pose, STILL } from './motion';
import { createPainter } from './painter';

export interface MarkRenderer {
  play(on: boolean): void;
  /** Показать следующий номер. Если прошлый ещё идёт — сразу после него. */
  next(): void;
  dispose(): void;
}

interface Options {
  /** Один неподвижный кадр вместо движения. */
  still: boolean;
  /** false — видеокарта отняла холст, true — вернула. */
  onLive(live: boolean): void;
}

/** Точек холста на пиксель. Меньше полутора — по краю золота видны зубчики, больше двух глаз уже не различает. */
const density = () => Math.min(2, Math.max(1.5, devicePixelRatio));

/** Объёмный знак на холсте внутри host. null — видеокарта не справится. */
export async function createRenderer(host: HTMLElement, { still, onLive }: Options): Promise<MarkRenderer | null> {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  let paint = gl && await createPainter(gl);
  if (!gl || !paint) return null;

  const now = createPose(), lean = { x: 0, y: 0 }, cursor = { x: 0, y: 0 };
  const off = new AbortController(), { signal } = off;
  let time = still ? STILL : 0, act = FIRST, waiting = false;
  let frame = 0, last = 0;

  const show = () => paint?.(pose(time, act, lean, now));

  const tick = (at: number) => {
    const dt = last ? Math.min(0.05, (at - last) / 1000) : 0; // медленный кадр не съедает движение
    last = at;
    time += dt;
    const free = act.start + LENGTH[act.kind];
    if (waiting && time >= free) {
      act = { kind: act.kind === 'build' ? 'turn' : 'build', start: time, rest: free };
      waiting = false;
    }
    const follow = 1 - Math.exp(-dt * 3.5);
    lean.x += (cursor.x - lean.x) * follow;
    lean.y += (cursor.y - lean.y) * follow;
    show();
    frame = requestAnimationFrame(tick);
  };

  const size = new ResizeObserver(([{ contentRect }]) => {
    const side = Math.round(contentRect.width * density());
    if (!side) return;
    canvas.width = canvas.height = side;
    show();
  });
  size.observe(host);
  host.append(canvas);

  // Знак чуть поворачивается вслед за курсором
  if (!still && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      cursor.x = (e.clientX / innerWidth - 0.5) * 0.3;
      cursor.y = (e.clientY / innerHeight - 0.5) * 0.2;
    }, { signal, passive: true });
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // без этого браузер холст не вернёт
    paint = null;
    onLive(false);
  }, { signal });
  canvas.addEventListener('webglcontextrestored', async () => {
    paint = await createPainter(gl);
    if (!paint || signal.aborted) return;
    show();
    onLive(true);
  }, { signal });

  return {
    play(on) {
      cancelAnimationFrame(frame);
      last = 0;
      if (on && !still) frame = requestAnimationFrame(tick);
    },
    next() { waiting = true; },
    dispose() {
      off.abort();
      cancelAnimationFrame(frame);
      size.disconnect();
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext(); // браузер держит не больше 16 холстов
    },
  };
}
