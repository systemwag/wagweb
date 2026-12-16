interface Layer {
  el: HTMLElement;
  onEscape: () => void;
}

const stack: Layer[] = [];

/**
 * Столько после открытия и листания щелчки мышью и касания не слушаем: второе
 * касание приходит уже в открытый слой (телефон не отмечает его как двойное).
 */
export const STRAY_CLICK_MS = 500;

/**
 * Пришёлся ли щелчок на место этого элемента. Пока идёт переход, он проходит
 * сквозь окно и фото на затемнение под ними — по цели события этого не видно.
 */
export function isOver(el: Element | null, e: { clientX: number; clientY: number }): boolean {
  if (!el) return false;
  const { left, right, top, bottom } = el.getBoundingClientRect();
  return e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom;
}

/** Объявления Next о смене страницы скринридер должен слышать и под окном. */
const SKIP = new Set(['SCRIPT', 'STYLE', 'NEXT-ROUTE-ANNOUNCER']);

/*
 * Прокрутка страницы под слоем. Обычный замок (`overflow: hidden` у <html>,
 * lib/scroll-lock) здесь не годится: пока он стоит, Chrome во время перехода
 * теряет всё, что `fixed`, — шапку, затемнение, кнопки окна. Поэтому страница
 * остаётся как есть, а колесо, палец и клавиши до неё не доходят.
 */
const scrolls = (el: Element) => {
  const { overflowX, overflowY } = getComputedStyle(el);
  const free = (value: string) => value === 'auto' || value === 'scroll';
  return (el.scrollHeight > el.clientHeight && free(overflowY)) || (el.scrollWidth > el.clientWidth && free(overflowX));
};

function onScrollAttempt(e: WheelEvent | TouchEvent) {
  // Щипок и Ctrl + колесо — это масштаб
  if (('touches' in e && e.touches.length > 1) || e.ctrlKey || !e.cancelable) return;
  const top = stack.at(-1)?.el;
  for (let el = e.target as Element | null; el && top?.contains(el); el = el.parentElement) {
    if (scrolls(el)) return;
  }
  e.preventDefault();
}

/** Клавиши прокрутки листают содержимое окна, где бы ни стоял фокус. */
function scrollByKey(e: KeyboardEvent) {
  const target = e.target as Element | null;
  if (e.altKey || e.ctrlKey || e.metaKey || target?.closest('input, textarea, select, iframe')) return;
  if (e.key === ' ' && target?.closest('a, button, summary')) return;
  const box = stack.at(-1)?.el.querySelector('[data-window-scroller]');
  const page = (box?.clientHeight ?? 0) * 0.85;
  const step: Record<string, number> = {
    ArrowDown: 60, ArrowUp: -60, PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page,
    Home: -1e6, End: 1e6,
  };
  if (!(e.key in step)) return;
  e.preventDefault();
  box?.scrollBy({ top: step[e.key], behavior: Math.abs(step[e.key]) > 60 ? 'smooth' : 'instant' });
}

function onKeyDown(e: KeyboardEvent) {
  const top = stack.at(-1);
  if (!top || e.defaultPrevented) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    top.onEscape();
  } else {
    scrollByKey(e);
  }
}

function listen(on: boolean) {
  const method = on ? 'addEventListener' : 'removeEventListener';
  const active = { passive: false };
  window[method]('keydown', onKeyDown as EventListener);
  window[method]('wheel', onScrollAttempt as EventListener, active);
  window[method]('touchmove', onScrollAttempt as EventListener, active);
}

/** Верхний ли это слой: клавиши окна молчат, пока над ним открыто фото. */
export function isTopLayer(el: HTMLElement | null): boolean {
  return el !== null && stack.at(-1)?.el === el;
}

/**
 * Кладёт поверх страницы модальный слой (окно карточки, фото во весь экран).
 * Всё остальное в <body> становится `inert`: ни Tab, ни клик, ни скринридер
 * туда не попадут; страница не прокручивается. Esc получает только верхний слой.
 * `el` — прямой потомок <body>. Возвращает функцию «убрать слой»: она снимает
 * ровно то, что поставила, и отдаёт фокус `returnTo` или тому, у кого он был.
 */
export function openLayer(el: HTMLElement, onEscape: () => void) {
  const opener = document.activeElement as HTMLElement | null;
  const behind = [...document.body.children].filter(
    (node): node is HTMLElement =>
      node instanceof HTMLElement && node !== el && !node.inert && !SKIP.has(node.tagName),
  );
  behind.forEach((node) => { node.inert = true; });

  const layer: Layer = { el, onEscape };
  if (stack.push(layer) === 1) listen(true);

  return (returnTo?: HTMLElement | null) => {
    const at = stack.indexOf(layer);
    if (at < 0) return;
    stack.splice(at, 1);
    if (stack.length === 0) listen(false);
    behind.forEach((node) => { node.inert = false; });
    // Шагом позже: React, убрав слой, сам возвращает фокус туда, где он был до этого
    const target = returnTo ?? opener;
    queueMicrotask(() => target?.focus({ preventScroll: true }));
    // Ушли по ссылке из окна: вернуть фокус некому, но и в пустом слое он не нужен
    setTimeout(() => { if (document.activeElement === el && !isTopLayer(el)) el.blur(); });
  };
}
