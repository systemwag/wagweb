'use client';

import { useLayoutEffect, useRef, ViewTransition, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { openLayer } from '@/components/Overlay/layers';
import { useSheetSwipe } from '@/components/Overlay/useSheetSwipe';
import { useCloseWatcher } from '@/components/ui/useCloseWatcher';
import '@/components/ui/layer-transition.css';
import styles from './MapSheet.module.css';

/**
 * Список объектов карты на телефоне: лист снизу на 70 % экрана. Закрывается
 * свайпом вниз, крестиком, касанием мимо, Esc и «назад» на Android.
 * Окно карточки открывается поверх листа, после закрытия окна лист на месте.
 */
export default function MapSheet({ page, children, onClose }: {
  /** Что сейчас в листе: при смене прокрутка начинается сверху. */
  page: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = layer.current;
    if (!el) return;
    const release = openLayer(el, onClose);
    el.focus({ preventScroll: true });
    return () => release();
  }, [onClose]);
  useSheetSwipe(panel, onClose);
  useCloseWatcher(onClose);

  return createPortal(
    <ViewTransition exit="layer-out" default="none">
      <div ref={layer} className={styles.layer} role="dialog" aria-modal="true" aria-label="Объекты на карте" tabIndex={-1}>
        <div className={styles.veil} onClick={onClose} aria-hidden="true" />
        <div ref={panel} className={styles.panel}>
          <span className={styles.grip} aria-hidden="true" />
          <button type="button" className={styles.close} onClick={onClose} aria-label="Закрыть">
            <svg viewBox="0 0 14 14" fill="none" width="15" height="15" aria-hidden="true">
              <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <div key={page} className={styles.scroller} data-window-scroller="">{children}</div>
        </div>
      </div>
    </ViewTransition>,
    document.body,
  );
}
