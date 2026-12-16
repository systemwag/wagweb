'use client';

import {
  addTransitionType, Fragment, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  ViewTransition, type MouseEvent, type ReactNode,
} from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { isOver, isTopLayer, openLayer, STRAY_CLICK_MS } from './layers';
import { clearNames, inSight, pinPage, setNames, underlay } from './morph';
import { cardOrder } from './card-order';
import { WindowContext, type OpenCard } from './window-context';
import { useSheetSwipe } from './useSheetSwipe';
import styles from './WindowHost.module.css';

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

      const card = swap || isSheet() ? null : cardFor(next.path);
      if (card) {
        setNames({
          'wag-window': card,
          'wag-photo': card.querySelector<HTMLElement>('[data-card-photo]'),
        });
      }
      pinPage();
      startTransition(() => {
        addTransitionType('window');
        if (swap) addTransitionType(direction.current);
        else if (!card) addTransitionType('window-alone');
        setWasOpen(true);
        setShown({ ...next, order });
      });
    };

    const close = () => {
      const was = current.current;
      current.current = null;
      if (!was) return;
      landing.current = cardFor(was.path);
      const flies = landing.current !== null && !isSheet();
      if (landing.current && flies) {
        const photo = landing.current.querySelector<HTMLElement>('[data-card-photo]');
        const mine = root.current?.querySelector<HTMLElement>('[data-window-photo]');
        // Прокрученное внутри окна фото не летит: его не видно
        setNames({ 'wag-photo': photo && mine && inSight(mine) ? mine : null });
      }
      pinPage();
      startTransition(() => {
        addTransitionType('window');
        if (!flies) addTransitionType('window-alone');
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
        data-overlay=""
        tabIndex={-1}
        {...(visible && { role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'window-title' })}
      >
        {wasOpen && <Veil card={visible?.path ?? null} onClose={requestClose} />}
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
function Veil({ card, onClose }: { card: string | null; onClose: () => void }) {
  const since = useRef(0);
  useLayoutEffect(() => { since.current = performance.now(); }, [card]);

  const press = (e: MouseEvent) => {
    if (performance.now() - since.current <= STRAY_CLICK_MS) return;
    // Следом за затемнением в разметке стоит рамка окна
    if (!isOver(e.currentTarget.nextElementSibling, e)) onClose();
  };
  return <div className={styles.veil} data-on={card !== null || undefined} onClick={press} aria-hidden="true" />;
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
      });
    };
  }, [root, pressed, landing, onClose]);

  useLayoutEffect(() => {
    root.current?.querySelector('[data-window-scroller]')?.scrollTo({ top: 0, behavior: 'instant' });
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
    // detail 0 — нажатие с клавиатуры, оно случайным не бывает
    if (e.detail === 0 || performance.now() - born.current > STRAY_CLICK_MS) return;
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
          {/* Рамка прокрутки остаётся, меняется только содержимое: новую рамку на
              далеко прокрученной странице Chrome в переходе не рисует */}
          <ViewTransition
            update={{ 'window-next': 'window-next', 'window-prev': 'window-prev', default: 'none' }}
            default="none"
          >
            <div className={styles.scroller} data-window-scroller="">
              <Fragment key={card.path}>{card.node}</Fragment>
            </div>
          </ViewTransition>
        </div>
      </ViewTransition>

      <nav className={styles.dock} aria-label="Соседние карточки" onClickCapture={swallowStray}>
        <Step to={prev} label="Предыдущая карточка" onGo={() => onStep('window-prev')} path="M10 3L5 8l5 5" />
        {index > 0 && <span className={styles.count}>{index} / {total}</span>}
        <Step to={next} label="Следующая карточка" onGo={() => onStep('window-next')} path="M6 3l5 5-5 5" />
        <a className={styles.asPage} href={card.path}>Открыть страницей</a>
      </nav>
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
