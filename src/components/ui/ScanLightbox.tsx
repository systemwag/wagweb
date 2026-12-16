'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import { createPortal } from 'react-dom';
import { lockScroll } from '@/lib/scroll-lock';
import styles from './ScanLightbox.module.css';

/**
 * Полноэкранный просмотр одного скана (лицензии, аккредитации).
 *
 * Рисуется порталом в <body>: `.page-transition-wrapper` (globals.css)
 * объявляет `will-change`, а это делает его containing block для
 * `position: fixed` — оверлей внутри страницы растянулся бы на весь документ
 * и открывался бы вне экрана. Esc закрывает, фон не прокручивается, фокус
 * возвращается на карточку, с которой открыли.
 *
 * Монтировать только после клика (`{open && <ScanLightbox …/>}`) — на сервере
 * `document` нет.
 */
export default function ScanLightbox({
  src,
  alt,
  onClose,
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  const onEscape = useEffectEvent(() => onClose());
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Not autoFocus: it fires before this effect, and the opener would be lost.
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onEscape(); }
    };
    window.addEventListener('keydown', onKey);
    const unlock = lockScroll();
    return () => {
      window.removeEventListener('keydown', onKey);
      unlock();
      opener?.focus();
    };
  }, []);

  return createPortal(
    <div className={styles.lightbox} onClick={onClose} role="dialog" aria-modal="true" aria-label={alt}>
      <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="Закрыть">
        ✕
      </button>
      <img src={src} alt={alt} className={styles.img} onClick={(e) => e.stopPropagation()} />
    </div>,
    document.body,
  );
}
