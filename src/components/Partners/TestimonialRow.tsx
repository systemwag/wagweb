'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './Partners.module.css';

/** Горизонтальный ряд отзывов: нативная прокрутка с прилипанием + кнопки. */
export default function TestimonialRow({ children }: { children: ReactNode }) {
  const rowRef = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const sync = () =>
      setEdge({
        start: row.scrollLeft < 8,
        end: row.scrollLeft > row.scrollWidth - row.clientWidth - 8,
      });
    sync();
    row.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      row.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  const step = (dir: 1 | -1) => {
    const row = rowRef.current;
    const card = row?.firstElementChild as HTMLElement | null;
    if (!row || !card) return;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    row.scrollBy({ left: dir * (card.offsetWidth + gap) });
  };

  return (
    <div className={styles.testWrap}>
      <ul ref={rowRef} className={styles.testRow} tabIndex={0} aria-label="Отзывы клиентов">
        {children}
      </ul>
      <div className={styles.testNav}>
        <button type="button" aria-label="Предыдущий отзыв" disabled={edge.start} onClick={() => step(-1)}>
          <svg viewBox="0 0 16 16" fill="none" width="18" height="18" aria-hidden="true">
            <path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button type="button" aria-label="Следующий отзыв" disabled={edge.end} onClick={() => step(1)}>
          <svg viewBox="0 0 16 16" fill="none" width="18" height="18" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
