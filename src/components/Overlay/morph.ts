/**
 * «Одна и та же вещь в двух местах»: карточка → окно, миниатюра → фото во весь
 * экран. Имя получает элемент на старой картинке, затем — его пара на новой,
 * остальное браузер анимирует сам (правила — src/app/transitions.css).
 *
 * Имена ставятся руками, а не через `<ViewTransition name>`: карточка остаётся
 * на странице под окном, а React не допускает двух смонтированных границ
 * с одним именем. Движение при этом запускает React — его граница вокруг окна.
 */
export type MorphName = 'wag-window' | 'wag-photo' | 'wag-shot';

const named = new Set<HTMLElement>();
let sweep: ReturnType<typeof setTimeout> | undefined;

export function clearNames() {
  clearTimeout(sweep);
  named.forEach((el) => { el.style.viewTransitionName = ''; });
  named.clear();
}

/** Переносит имена на эти элементы, с прежних — снимает. */
export function setNames(parts: Partial<Record<MorphName, HTMLElement | null>>) {
  clearNames();
  for (const [name, el] of Object.entries(parts)) {
    if (!el) continue;
    el.style.viewTransitionName = name;
    named.add(el);
  }
  // Переход мог не состояться (вкладка скрыта, старый браузер) — имена не должны
  // дожить до следующего.
  sweep = setTimeout(clearNames, 1500);
}

/**
 * Запоминает, докуда прокручена страница. Звать перед каждым переходом окна или
 * фото: пока он идёт, они стоят не «на экране», а на этой высоте страницы
 * (transitions.css) — закреплённое Chrome теряет, если прокручено больше ~4000 px.
 */
export function pinPage() {
  document.documentElement.style.setProperty('--page-y', `${window.scrollY}px`);
}

/** На экране ли элемент хотя бы частично: к уехавшему из вида лететь некуда. */
export function inSight(el: Element | null | undefined): boolean {
  if (!el?.isConnected) return false;
  const box = el.getBoundingClientRect();
  return box.width > 4 && box.height > 4
    && box.bottom > 80 && box.top < window.innerHeight
    && box.right > 0 && box.left < window.innerWidth;
}

/**
 * Подкладывает под ещё не загруженное большое фото уже показанную миниатюру:
 * рамка не бывает пустой, крупный кадр ложится поверх.
 */
export function underlay(target: HTMLElement | null, from: Element | null | undefined) {
  const img = from instanceof HTMLImageElement ? from : from?.querySelector('img');
  if (!target || !img?.complete || !img.currentSrc) return;
  target.style.backgroundImage = `url("${img.currentSrc}")`;
}
