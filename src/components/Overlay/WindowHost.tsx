'use client';

import {
  addTransitionType, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  ViewTransition, type MouseEvent, type ReactNode,
} from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { isTopLayer, openLayer } from './layers';
import { clearNames, inSight, setNames, underlay } from './morph';
import { cardOrder } from './card-order';
import { WindowContext, type OpenCard } from './window-context';
import { useSheetSwipe } from './useSheetSwipe';
import styles from './WindowHost.module.css';

/** Второй щелчок двойного клика приходит уже в окно — столько его не слушаем. */
const STRAY_CLICK_MS = 500;

/** На телефоне окно — лист снизу, карточка в него не превращается. */
const isSheet = () => window.matchMedia('(max-width: 767px)').matches;

/**
 * Идёт ли переход по истории («Назад», «Вперёд», закрытие окна). Такие переходы
 * React рисует без анимации, поэтому окно в этом случае закрывается шагом позже
 * своим переходом. При уходе по ссылке оно исчезает вместе со старой страницей.
 */
let traversing = false;

/** Соседняя карточка, к которой листают: до её прихода окно показывает прежнюю. */
let swapTo: string | null = null;

const linkPath = (a: HTMLAnchorElement) => new URL(a.href, location.href).pathname;

/**
 * Окно карточки поверх страницы: объекты, обслуживание, проекты, новости.
 * Подключается в корневом layout; содержимое приходит из слота `@modal`
 * (CardWindow). Открывается с любой страницы, где есть ссылка на карточку.
 */
export default function WindowHost({ modal, children }: { modal: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [shown, setShown] = useState<OpenCard | null>(null);
  const [wasOpen, setWasOpen] = useState(false);
  const visible = shown && (shown.path === pathname || traversing || swapTo === pathname) ? shown : null;

  const root = useRef<HTMLDivElement>(null);
  const current = useRef<OpenCard | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Ссылка, которую нажали последней: из неё окно вылетает. */
  const pressed = useRef<HTMLAnchorElement | null>(null);
  /** Куда окно летит при закрытии; null — закрывается без полёта. */
  const landing = useRef<HTMLAnchorElement | null>(null);
  const direction = useRef<Way>('window-next');
  const closing = useRef(false);

  useEffect(() => {
    const onClick = (e: globalThis.MouseEvent) => {
      traversing = false;
      const link = (e.target as Element | null)?.closest?.('a[href]');
      if (!(link instanceof HTMLAnchorElement)) return;
      if (!root.current?.contains(link)) pressed.current = link;
      else swapTo = 'card' in link.dataset ? linkPath(link) : null;
    };
    const onTraverse = () => { traversing = true; };
    const onNavigate = (e: Event) => {
      traversing = (e as Event & { navigationType?: string }).navigationType === 'traverse';
    };
    const navigation = (window as unknown as { navigation?: EventTarget }).navigation;
    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onTraverse, true);
    navigation?.addEventListener('navigate', onNavigate);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onTraverse, true);
      navigation?.removeEventListener('navigate', onNavigate);
    };
  }, []);

  /** Ссылка на странице, за которой стоит эта карточка. */
  const cardFor = useCallback((path: string): HTMLAnchorElement | null => {
    if (pressed.current && linkPath(pressed.current) === path && inSight(pressed.current)) return pressed.current;
    const links = [...document.querySelectorAll<HTMLAnchorElement>(`a[href="${CSS.escape(path)}"]`)]
      .filter((a) => !root.current?.contains(a) && inSight(a));
    return links.find((a) => 'card' in a.dataset) ?? links[0] ?? null;
  }, []);

  const api = useMemo(() => {
    const apply = (next: OpenCard) => {
      const swap = current.current !== null;
      current.current = next;
      closing.current = false;
      swapTo = null;

      // Соседи — в том порядке, в каком карточки стоят на странице (с учётом
      // фильтра); с главной или с карты — в порядке раздела.
      const onPage = [...document.querySelectorAll<HTMLAnchorElement>('a[data-card]')]
        .filter((a) => !root.current?.contains(a))
        .map(linkPath);
      const order = onPage.includes(next.path) ? cardOrder([...new Set(onPage)], next.path) : next.order;

      if (!swap && !isSheet()) {
        const card = cardFor(next.path);
        setNames({
          'wag-window': card,
          'wag-photo': card?.querySelector<HTMLElement>('[data-card-photo]'),
          'wag-title': card?.querySelector<HTMLElement>('[data-card-title]'),
        });
      }
      startTransition(() => {
        addTransitionType('window');
        if (swap) addTransitionType(direction.current);
        setWasOpen(true);
        setShown({ ...next, order });
      });
    };

    const close = () => {
      const was = current.current;
      current.current = null;
      if (!was) return;
      landing.current = cardFor(was.path);
      if (landing.current && !isSheet()) {
        const photo = landing.current.querySelector<HTMLElement>('[data-card-photo]');
        const title = landing.current.querySelector<HTMLElement>('[data-card-title]');
        // Прокрученные внутри окна части не летят: их не видно
        const mine = (sel: string) => {
          const el = root.current?.querySelector<HTMLElement>(sel);
          return el && inSight(el) ? el : null;
        };
        setNames({
          'wag-photo': photo && mine('[data-window-photo]'),
          'wag-title': title && mine('[data-window-title]'),
        });
      }
      startTransition(() => {
        addTransitionType('window');
        setShown(null);
      });
    };

    // Через таймер: переход, начатый внутри события popstate, React не анимирует.
    return {
      open: (next: OpenCard) => {
        clearTimeout(timer.current);
        if (current.current?.path === next.path) {
          current.current = next;
          // Тоже переходом: срочное обновление обогнало бы начатую смену карточки
          startTransition(() => setShown((was) => (was ? { ...next, order: was.order } : was)));
          return;
        }
        timer.current = setTimeout(apply, 0, next);
      },
      leave: () => {
        clearTimeout(timer.current);
        timer.current = setTimeout(close, 0);
      },
    };
  }, [cardFor]);

  const onStep = useCallback((way: Way) => { direction.current = way; }, []);

  const requestClose = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    router.back();
  }, [router]);

  return (
    <WindowContext value={api}>
      {children}
      {modal}
      <div
        ref={root}
        className={styles.root}
        tabIndex={-1}
        {...(visible && { role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'window-title' })}
      >
        {wasOpen && <Veil on={visible !== null} onClose={requestClose} />}
        {visible && (
          <Frame
            card={visible}
            root={root}
            pressed={pressed}
            landing={landing}
            onStep={onStep}
            onClose={requestClose}
          />
        )}
      </div>
    </WindowContext>
  );
}

/** Затемнение страницы под окном. Живёт постоянно и только проявляется. */
function Veil({ on, onClose }: { on: boolean; onClose: () => void }) {
  const since = useRef(0);
  useLayoutEffect(() => { if (on) since.current = performance.now(); }, [on]);

  const press = (e: MouseEvent) => {
    if (e.detail >= 2 && performance.now() - since.current < STRAY_CLICK_MS) return;
    onClose();
  };
  return <div className={styles.veil} data-on={on || undefined} onClick={press} aria-hidden="true" />;
}

type Box<T> = { current: T };

type Way = 'window-next' | 'window-prev';

function Frame({
  card, root, pressed, landing, onStep, onClose,
}: {
  card: OpenCard;
  root: Box<HTMLDivElement | null>;
  pressed: Box<HTMLAnchorElement | null>;
  landing: Box<HTMLAnchorElement | null>;
  /** Куда листают: от этого зависит, с какой стороны приедет новая карточка. */
  onStep: (way: Way) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const frame = useRef<HTMLDivElement>(null);
  const born = useRef(0);
  const { prev, next, index, total } = card.order;

  useSheetSwipe(frame, onClose);

  // Именно layout-эффекты: обычные React откладывает до конца перехода,
  // а имена и фокус нужны, пока браузер снимает новую картинку.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    born.current = performance.now();
    const release = openLayer(el, onClose);
    el.focus({ preventScroll: true });
    if (!isSheet()) {
      const from = pressed.current;
      setNames({
        'wag-photo': from?.querySelector('[data-card-photo]') ? el.querySelector<HTMLElement>('[data-window-photo]') : null,
        'wag-title': from?.querySelector('[data-card-title]') ? el.querySelector<HTMLElement>('[data-window-title]') : null,
      });
    }
    return () => {
      const card = landing.current;
      landing.current = null;
      release(card);
      if (!card || isSheet()) {
        clearNames();
        return;
      }
      setNames({
        'wag-window': card,
        'wag-photo': card.querySelector<HTMLElement>('[data-card-photo]'),
        'wag-title': card.querySelector<HTMLElement>('[data-card-title]'),
      });
    };
  }, [root, pressed, landing, onClose]);

  useLayoutEffect(() => {
    const same = [...document.querySelectorAll<HTMLAnchorElement>(`a[data-card][href="${CSS.escape(card.path)}"]`)]
      .find((a) => !root.current?.contains(a));
    underlay(
      root.current?.querySelector<HTMLElement>('[data-window-photo]') ?? null,
      same?.querySelector('[data-card-photo]'),
    );
  }, [card.path, root]);

  const go = useCallback((to: string | null, way: Way) => {
    if (!to) return;
    onStep(way);
    swapTo = to;
    router.replace(to, { scroll: false });
  }, [onStep, router]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !isTopLayer(root.current)) return;
      if (e.key === 'ArrowRight') go(next, 'window-next');
      else if (e.key === 'ArrowLeft') go(prev, 'window-prev');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, next, prev, root]);

  const swallowStray = (e: MouseEvent) => {
    if (e.detail < 2 || performance.now() - born.current > STRAY_CLICK_MS) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <>
      <ViewTransition
        name="wag-window"
        enter="window"
        exit="window"
        update={{ 'window-next': 'window-size', 'window-prev': 'window-size', default: 'none' }}
        default="none"
        onEnter={clearNames}
        onExit={clearNames}
      >
        <div ref={frame} className={styles.frame} onClickCapture={swallowStray}>
          <span className={styles.grip} aria-hidden="true" />
          <button type="button" className={styles.close} data-window-close="" onClick={onClose} aria-label="Закрыть">
            <svg viewBox="0 0 14 14" fill="none" width="15" height="15" aria-hidden="true">
              <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <ViewTransition
            key={card.path}
            enter={{ 'window-next': 'window-next', 'window-prev': 'window-prev', default: 'none' }}
            exit={{ 'window-next': 'window-next', 'window-prev': 'window-prev', default: 'none' }}
            default="none"
          >
            <div className={styles.scroller} data-window-scroller="">
              {card.node}
            </div>
          </ViewTransition>
        </div>
      </ViewTransition>

      <ViewTransition enter="window-dock" exit="window-dock" default="none">
        <nav className={styles.dock} aria-label="Соседние карточки">
          <Step to={prev} label="Предыдущая карточка" onGo={() => onStep('window-prev')} path="M10 3L5 8l5 5" />
          {index > 0 && <span className={styles.count}>{index} / {total}</span>}
          <Step to={next} label="Следующая карточка" onGo={() => onStep('window-next')} path="M6 3l5 5-5 5" />
          <a className={styles.asPage} href={card.path}>Открыть страницей</a>
        </nav>
      </ViewTransition>
    </>
  );
}

function Step({ to, label, path, onGo }: { to: string | null; label: string; path: string; onGo: () => void }) {
  const icon = (
    <svg viewBox="0 0 16 16" fill="none" width="18" height="18" aria-hidden="true">
      <path d={path} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  if (!to) return <span className={styles.step} data-off="" aria-hidden="true">{icon}</span>;
  return (
    <Link href={to} replace scroll={false} data-card="" className={styles.step} aria-label={label} onClick={onGo}>
      {icon}
    </Link>
  );
}
