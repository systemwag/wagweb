'use client';

import { useId, useState, type ReactNode } from 'react';
import styles from './Clamp.module.css';

/**
 * Длинный текст, который на телефоне (до 768 px) показан первыми строками, а
 * остальное открывает кнопка. На широком экране, при печати и без JavaScript
 * виден целиком; в HTML он есть всегда.
 *
 * `long` — стоит ли сворачивать: у короткого текста кнопка лишняя.
 */
export default function Clamp({ children, long = true, about }: {
  children: ReactNode;
  long?: boolean;
  /** О чём текст — для программ чтения с экрана: кнопок на странице много. */
  about?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!long) return children;

  return (
    <div className={styles.clamp} data-open={open || undefined}>
      <div id={id} className={styles.text}>{children}</div>
      <button
        type="button"
        className={styles.more}
        aria-expanded={open}
        aria-controls={id}
        aria-label={about && `${open ? 'Свернуть' : 'Читать полностью'}: ${about}`}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Свернуть' : 'Читать полностью'}
      </button>
    </div>
  );
}
