'use client';

import { useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import styles from './Fold.module.css';

const PHONE = '(max-width: 768px)';

const subscribe = (notify: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};

/** Телефон ли это. На сервере — null: ещё неизвестно. */
export const usePhone = () =>
  useSyncExternalStore<boolean | null>(subscribe, () => window.matchMedia(PHONE).matches, () => null);

/**
 * Блок, который на телефоне (до 768 px) сворачивается в строку с заголовком,
 * а на планшете и компьютере всегда раскрыт и выглядит обычным разделом.
 *
 * Содержимое целиком приходит в HTML: его видят поиск, скринридер и печать.
 * Без JavaScript блок раскрыт на любом экране.
 */
export default function Fold({
  title, children, className = '', summaryClassName = '', open: startOpen = false,
}: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
  summaryClassName?: string;
  /** Раскрыт ли на телефоне с самого начала. */
  open?: boolean;
}) {
  const phone = usePhone();
  const [open, setOpen] = useState(startOpen);
  /** Высота едет только после нажатия: первое сворачивание при загрузке не показываем. */
  const [touched, setTouched] = useState(false);

  const onClick = (e: MouseEvent) => {
    if (phone) setTouched(true);
    else e.preventDefault();
  };

  return (
    <details
      className={`${styles.fold} ${className}`}
      open={phone ? open : true}
      onToggle={(e) => { if (phone) setOpen(e.currentTarget.open); }}
      data-live={touched || undefined}
      data-wait={(phone === null && !startOpen) || undefined}
    >
      <summary
        className={`${styles.summary} ${summaryClassName}`}
        tabIndex={phone === false ? -1 : undefined}
        onClick={onClick}
      >
        {title}
        <svg className={styles.mark} viewBox="0 0 16 16" fill="none" width="16" height="16" aria-hidden="true">
          <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className={styles.body}>{children}</div>
    </details>
  );
}
