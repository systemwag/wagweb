'use client';

import { useLayoutEffect, useRef, type MouseEvent, type RefObject } from 'react';
import Link, { useLinkStatus } from 'next/link';
import { openLayer } from '@/components/Overlay/layers';
import { useCloseWatcher } from '@/components/ui/useCloseWatcher';
import { EMAIL, PHONE, PHONE_HREF } from '@/lib/company-facts';
import { WAG_LOGO_PATH, WAG_LOGO_VIEWBOX } from '@/lib/wag-logo';
import { headerText, isActiveLink, isKk, NAV_LINKS, REQUEST_HREF } from './nav-links';
import styles from './MobileMenu.module.css';

/** Первые пять разделов — крупно, остальные — в два столбца под ними. */
const MAIN = 5;

/**
 * Меню телефона и планшета на весь экран. Всё остальное на странице под ним
 * `inert` (openLayer): Tab не выходит наружу, Esc и «назад» на Android
 * закрывают, фокус возвращается на кнопку, которая меню открыла.
 */
export default function MobileMenu({ pathname, trigger, onClose }: {
  pathname: string;
  /** Кнопка, открывшая меню: ей вернётся фокус. */
  trigger: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const text = headerText(pathname);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const opener = trigger.current;
    const release = openLayer(el, onClose);
    el.focus({ preventScroll: true });
    return () => release(opener);
  }, [onClose, trigger]);
  useCloseWatcher(onClose);

  /* Переход на другую страницу закроет меню сам (Header). Ссылка на эту же
     страницу адрес не меняет — закрываем здесь. */
  const onClick = (e: MouseEvent) => {
    const link = (e.target as Element).closest('a');
    if (link && new URL(link.href).pathname === pathname) onClose();
  };

  return (
    <div
      ref={root}
      lang={isKk(pathname) ? 'kk' : undefined}
      className={styles.menu}
      role="dialog"
      aria-modal="true"
      aria-label="Меню"
      tabIndex={-1}
      onClick={onClick}
    >
      <div className={styles.head}>
        <Link href="/" className={styles.brand} aria-label="West Arlan Group — на главную">
          <svg viewBox={WAG_LOGO_VIEWBOX} width="26" height="23" aria-hidden="true">
            <path fill="var(--gold)" d={WAG_LOGO_PATH} />
          </svg>
          <span className={styles.brandName}>West Arlan Group</span>
        </Link>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Закрыть меню">
          <svg viewBox="0 0 14 14" fill="none" width="16" height="16" aria-hidden="true">
            <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className={styles.scroller} data-window-scroller="">
        <nav className={styles.nav} aria-label="Разделы сайта">
          {NAV_LINKS.map((link, i) => (
            <Link
              key={link.href}
              href={link.href}
              className={styles.link}
              data-main={i < MAIN || undefined}
              aria-current={isActiveLink(link.href, pathname) ? 'page' : undefined}
            >
              {text.nav[link.href]}
              <Pending />
            </Link>
          ))}
          <Link href="/kz" lang="kk" className={styles.link} aria-current={pathname === '/kz' ? 'page' : undefined}>
            Қазақша
            <Pending />
          </Link>
        </nav>

        <div className={styles.actions}>
          <a href={PHONE_HREF} className={styles.phone}>
            <span className={styles.phoneNum}>{PHONE}</span>
            <span className={styles.hours}>{text.hours}</span>
          </a>
          <Link href={REQUEST_HREF} className={`btn btn-primary ${styles.request}`}>
            {text.request}
            <Pending />
          </Link>
          <div className={styles.minor}>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <a href="/portfolio.pdf">{text.portfolio}</a>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Страница ещё грузится: под нажатым пунктом чертится линия. */
function Pending() {
  const { pending } = useLinkStatus();
  return <span className={styles.pending} data-on={pending || undefined} aria-hidden="true" />;
}
